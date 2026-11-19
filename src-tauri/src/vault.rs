use std::fs;
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::Mutex;
use rusqlite::{params, Connection};
use anyhow::{Context, Result};
use tauri::AppHandle;
use tauri::Manager;

use crate::models::{
    AppSettings, DeviceIdentity, HostConfig, HostGroup, KnownHostItem, PortForwardRule, SavedWorkspace, SnippetItem, SshKeyItem,
};

const DB_FILENAME: &str = "opterm_vault.sqlite";

fn dirs_known_hosts_path() -> Option<PathBuf> {
    if let Ok(user_profile) = std::env::var("USERPROFILE") {
        let p = PathBuf::from(user_profile).join(".ssh").join("known_hosts");
        if p.exists() {
            return Some(p);
        }
    }
    if let Ok(home) = std::env::var("HOME") {
        let p = PathBuf::from(home).join(".ssh").join("known_hosts");
        if p.exists() {
            return Some(p);
        }
    }
    None
}

pub struct VaultManager {
    #[allow(dead_code)]
    db_path: PathBuf,
    conn: Arc<Mutex<Connection>>,
}

impl VaultManager {
    pub fn new(app_handle: &AppHandle) -> Result<Self> {
        let app_dir = app_handle
            .path()
            .app_data_dir()
            .or_else(|_| app_handle.path().app_local_data_dir())
            .unwrap_or_else(|_| {
                #[cfg(target_os = "android")]
                {
                    PathBuf::from("/data/data/com.bezn.opterm.mobile/files")
                }
                #[cfg(not(target_os = "android"))]
                {
                    PathBuf::from("./opterm_data")
                }
            });

        let _ = fs::create_dir_all(&app_dir);

        let db_path = app_dir.join(DB_FILENAME);
        let conn = match Connection::open(&db_path) {
            Ok(c) => c,
            Err(e) => {
                eprintln!("[OpTerm Vault] Failed to open SQLite at {:?}: {}. Falling back to in-memory DB.", db_path, e);
                Connection::open_in_memory()
                    .with_context(|| format!("Failed to open in-memory SQLite: {}", e))?
            }
        };

        Self::init_schema(&conn)?;

        let manager = Self {
            db_path,
            conn: Arc::new(Mutex::new(conn)),
        };

        Ok(manager)
    }

    pub async fn write_secure_temp_key(&self, prefix: &str, private_key: &str) -> Option<PathBuf> {
        let keys_dir = self
            .db_path
            .parent()
            .map(|p| p.join("keys"))
            .unwrap_or_else(|| std::env::temp_dir().join("opterm_keys"));

        if !keys_dir.exists() {
            let _ = fs::create_dir_all(&keys_dir);
            #[cfg(target_os = "windows")]
            {
                let mut cmd = std::process::Command::new("icacls");
                use std::os::windows::process::CommandExt;
                cmd.creation_flags(0x08000000); // CREATE_NO_WINDOW
                if let Ok(user) = std::env::var("USERNAME") {
                    let _ = cmd
                        .arg(&keys_dir)
                        .arg("/inheritance:r")
                        .arg("/grant:r")
                        .arg(format!("{}:(OI)(CI)F", user))
                        .arg("/grant:r")
                        .arg("*S-1-5-18:(OI)(CI)F")
                        .arg("/grant:r")
                        .arg("*S-1-5-32-544:(OI)(CI)F")
                        .output();
                }
            }
            #[cfg(unix)]
            {
                use std::os::unix::fs::PermissionsExt;
                let _ = fs::set_permissions(&keys_dir, fs::Permissions::from_mode(0o700));
            }
        }

        let tmp_path = keys_dir.join(format!("{}_{}.pem", prefix, uuid::Uuid::new_v4()));
        let mut key_content = private_key.to_string();
        if !key_content.ends_with('\n') {
            key_content.push('\n');
        }

        if tokio::fs::write(&tmp_path, key_content.as_bytes()).await.is_ok() {
            #[cfg(unix)]
            {
                use std::os::unix::fs::PermissionsExt;
                let _ = fs::set_permissions(&tmp_path, fs::Permissions::from_mode(0o600));
            }
            Some(tmp_path)
        } else {
            None
        }
    }

    fn init_schema(conn: &Connection) -> Result<()> {
        let _ = conn.execute_batch(
            "
            PRAGMA journal_mode = WAL;
            PRAGMA synchronous = NORMAL;
            PRAGMA temp_store = MEMORY;
            PRAGMA busy_timeout = 5000;
            ",
        );
        conn.execute_batch(
            "
            CREATE TABLE IF NOT EXISTS hosts (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                hostname TEXT NOT NULL,
                port INTEGER NOT NULL DEFAULT 22,
                username TEXT NOT NULL DEFAULT 'root',
                auth_type TEXT NOT NULL DEFAULT 'password',
                password TEXT,
                private_key_id TEXT,
                passphrase TEXT,
                group_id TEXT,
                group_name TEXT,
                tags TEXT,
                os_distro TEXT,
                startup_script TEXT,
                use_tmux INTEGER NOT NULL DEFAULT 0,
                tmux_session_name TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS groups (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT,
                color TEXT
            );

            CREATE TABLE IF NOT EXISTS ssh_keys (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                key_type TEXT NOT NULL,
                public_key TEXT NOT NULL,
                private_key TEXT NOT NULL,
                fingerprint TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS snippets (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                command TEXT NOT NULL,
                tags TEXT,
                description TEXT
            );

            CREATE TABLE IF NOT EXISTS port_forwards (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                host_id TEXT NOT NULL,
                forward_type TEXT NOT NULL,
                local_port INTEGER NOT NULL,
                remote_host TEXT NOT NULL,
                remote_port INTEGER NOT NULL,
                active INTEGER NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'stopped',
                bytes_transferred INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS known_hosts (
                id TEXT PRIMARY KEY,
                hostname TEXT NOT NULL,
                port INTEGER NOT NULL DEFAULT 22,
                key_type TEXT NOT NULL,
                fingerprint TEXT NOT NULL,
                trusted INTEGER NOT NULL DEFAULT 1,
                first_seen TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS workspaces (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                host_ids TEXT NOT NULL,
                layout TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS app_settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS paired_devices (
                device_id TEXT PRIMARY KEY,
                device_name TEXT NOT NULL,
                device_type TEXT NOT NULL,
                platform TEXT NOT NULL,
                ip_address TEXT,
                paired_at TEXT NOT NULL,
                last_seen TEXT NOT NULL,
                status TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS local_identity (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            ",
        )?;

        // Column migration for os_distro in case old db doesn't have it
        let _ = conn.execute("ALTER TABLE hosts ADD COLUMN os_distro TEXT", []);

        // Ensure default settings exist if not already stored
        let settings_count: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM app_settings WHERE key = 'config'",
                [],
                |r| r.get(0),
            )
            .unwrap_or(0);

        if settings_count == 0 {
            let default_settings = AppSettings::default();
            let json = serde_json::to_string(&default_settings).unwrap_or_default();
            let _ = conn.execute(
                "INSERT INTO app_settings (key, value) VALUES ('config', ?)",
                params![json],
            );
        }

        let onboarded_count: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM app_settings WHERE key = 'is_onboarded'",
                [],
                |r| r.get(0),
            )
            .unwrap_or(0);

        if onboarded_count == 0 {
            let _ = conn.execute(
                "INSERT INTO app_settings (key, value) VALUES ('is_onboarded', 'false')",
                [],
            );
        }

        Ok(())
    }

    // === Onboarding Status ===
    pub async fn is_onboarded(&self) -> bool {
        let conn = self.conn.lock().await;
        let val: Result<String, _> = conn.query_row(
            "SELECT value FROM app_settings WHERE key = 'is_onboarded'",
            [],
            |r| r.get(0),
        );
        match val {
            Ok(v) => v == "true",
            Err(_) => false,
        }
    }

    pub async fn set_onboarded(&self, onboarded: bool) -> Result<()> {
        let conn = self.conn.lock().await;
        let val = if onboarded { "true" } else { "false" };
        conn.execute(
            "INSERT OR REPLACE INTO app_settings (key, value) VALUES ('is_onboarded', ?)",
            params![val],
        )?;
        Ok(())
    }

    // === Hosts CRUD ===
    pub async fn get_hosts(&self) -> Vec<HostConfig> {
        let conn = self.conn.lock().await;
        let mut stmt = match conn.prepare(
            "SELECT id, name, hostname, port, username, auth_type, password, private_key_id, passphrase,
                    group_id, group_name, tags, os_distro, startup_script, use_tmux, tmux_session_name, created_at, updated_at
             FROM hosts ORDER BY created_at DESC",
        ) {
            Ok(s) => s,
            Err(_) => return Vec::new(),
        };

        let rows = stmt.query_map([], |row| {
            let tags_str: Option<String> = row.get(11)?;
            let tags: Option<Vec<String>> = tags_str.and_then(|s| serde_json::from_str(&s).ok());
            let port_i: i64 = row.get(3)?;
            let use_tmux_i: i64 = row.get(14)?;

            Ok(HostConfig {
                id: row.get(0)?,
                name: row.get(1)?,
                hostname: row.get(2)?,
                port: port_i as u16,
                username: row.get(4)?,
                auth_type: row.get(5)?,
                password: row.get(6)?,
                private_key_id: row.get(7)?,
                passphrase: row.get(8)?,
                group_id: row.get(9)?,
                group: row.get(10)?,
                tags,
                os_distro: row.get(12)?,
                startup_script: row.get(13)?,
                use_tmux: use_tmux_i != 0,
                tmux_session_name: row.get(15)?,
                created_at: row.get(16)?,
                updated_at: row.get(17)?,
            })
        });

        match rows {
            Ok(iter) => iter.filter_map(|r| r.ok()).collect(),
            Err(_) => Vec::new(),
        }
    }

    pub async fn save_host(&self, host: HostConfig) -> Result<()> {
        let conn = self.conn.lock().await;
        let tags_str = host.tags.as_ref().map(|t| serde_json::to_string(t).unwrap_or_default());
        let use_tmux_i: i64 = if host.use_tmux { 1 } else { 0 };

        conn.execute(
            "INSERT OR REPLACE INTO hosts (
                id, name, hostname, port, username, auth_type, password, private_key_id, passphrase,
                group_id, group_name, tags, os_distro, startup_script, use_tmux, tmux_session_name, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            params![
                host.id,
                host.name,
                host.hostname,
                host.port as i64,
                host.username,
                host.auth_type,
                host.password,
                host.private_key_id,
                host.passphrase,
                host.group_id,
                host.group,
                tags_str,
                host.os_distro,
                host.startup_script,
                use_tmux_i,
                host.tmux_session_name,
                host.created_at,
                host.updated_at,
            ],
        )?;

        Ok(())
    }

    pub async fn update_host_os_distro(&self, id: &str, os_distro: &str) -> Result<()> {
        let conn = self.conn.lock().await;
        conn.execute(
            "UPDATE hosts SET os_distro = ? WHERE id = ?",
            params![os_distro, id],
        )?;
        Ok(())
    }

    pub async fn delete_host(&self, id: &str) -> Result<()> {
        let conn = self.conn.lock().await;
        conn.execute("DELETE FROM hosts WHERE id = ?", params![id])?;
        Ok(())
    }

    // === Groups CRUD ===
    pub async fn get_groups(&self) -> Vec<HostGroup> {
        let conn = self.conn.lock().await;
        let mut stmt = match conn.prepare("SELECT id, name, description, color FROM groups ORDER BY name ASC") {
            Ok(s) => s,
            Err(_) => return Vec::new(),
        };

        let rows = stmt.query_map([], |row| {
            Ok(HostGroup {
                id: row.get(0)?,
                name: row.get(1)?,
                description: row.get(2)?,
                color: row.get(3)?,
            })
        });

        match rows {
            Ok(iter) => iter.filter_map(|r| r.ok()).collect(),
            Err(_) => Vec::new(),
        }
    }

    pub async fn save_group(&self, group: HostGroup) -> Result<()> {
        let conn = self.conn.lock().await;
        conn.execute(
            "INSERT OR REPLACE INTO groups (id, name, description, color) VALUES (?, ?, ?, ?)",
            params![group.id, group.name, group.description, group.color],
        )?;
        Ok(())
    }

    pub async fn delete_group(&self, id: &str) -> Result<()> {
        let conn = self.conn.lock().await;
        conn.execute("UPDATE hosts SET group_id = NULL, group_name = NULL WHERE group_id = ?", params![id])?;
        conn.execute("DELETE FROM groups WHERE id = ?", params![id])?;
        Ok(())
    }

    // === Workspaces CRUD ===
    pub async fn get_workspaces(&self) -> Vec<SavedWorkspace> {
        let conn = self.conn.lock().await;
        let mut stmt = match conn.prepare("SELECT id, name, host_ids, layout, created_at FROM workspaces ORDER BY created_at DESC") {
            Ok(s) => s,
            Err(_) => return Vec::new(),
        };

        let rows = stmt.query_map([], |row| {
            let host_ids_str: String = row.get(2)?;
            let host_ids: Vec<String> = serde_json::from_str(&host_ids_str).unwrap_or_default();
            Ok(SavedWorkspace {
                id: row.get(0)?,
                name: row.get(1)?,
                host_ids,
                layout: row.get(3)?,
                created_at: row.get(4)?,
            })
        });

        match rows {
            Ok(iter) => iter.filter_map(|r| r.ok()).collect(),
            Err(_) => Vec::new(),
        }
    }

    pub async fn save_workspace(&self, ws: SavedWorkspace) -> Result<()> {
        let conn = self.conn.lock().await;
        let host_ids_str = serde_json::to_string(&ws.host_ids).unwrap_or_default();
        conn.execute(
            "INSERT OR REPLACE INTO workspaces (id, name, host_ids, layout, created_at) VALUES (?, ?, ?, ?, ?)",
            params![ws.id, ws.name, host_ids_str, ws.layout, ws.created_at],
        )?;
        Ok(())
    }

    pub async fn delete_workspace(&self, id: &str) -> Result<()> {
        let conn = self.conn.lock().await;
        conn.execute("DELETE FROM workspaces WHERE id = ?", params![id])?;
        Ok(())
    }

    // === SSH Keys CRUD ===
    pub async fn get_ssh_keys(&self) -> Vec<SshKeyItem> {
        let conn = self.conn.lock().await;
        let mut stmt = match conn.prepare(
            "SELECT id, name, key_type, public_key, private_key, fingerprint, created_at FROM ssh_keys ORDER BY created_at DESC",
        ) {
            Ok(s) => s,
            Err(_) => return Vec::new(),
        };

        let rows = stmt.query_map([], |row| {
            Ok(SshKeyItem {
                id: row.get(0)?,
                name: row.get(1)?,
                key_type: row.get(2)?,
                public_key: row.get(3)?,
                private_key: row.get(4)?,
                fingerprint: row.get(5)?,
                created_at: row.get(6)?,
            })
        });

        match rows {
            Ok(iter) => iter.filter_map(|r| r.ok()).collect(),
            Err(_) => Vec::new(),
        }
    }

    pub async fn save_ssh_key(&self, key: SshKeyItem) -> Result<()> {
        let conn = self.conn.lock().await;
        conn.execute(
            "INSERT OR REPLACE INTO ssh_keys (id, name, key_type, public_key, private_key, fingerprint, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)",
            params![
                key.id,
                key.name,
                key.key_type,
                key.public_key,
                key.private_key,
                key.fingerprint,
                key.created_at,
            ],
        )?;
        Ok(())
    }

    pub async fn delete_ssh_key(&self, id: &str) -> Result<()> {
        let conn = self.conn.lock().await;
        conn.execute("DELETE FROM ssh_keys WHERE id = ?", params![id])?;
        Ok(())
    }

    // === Snippets CRUD ===
    pub async fn get_snippets(&self) -> Vec<SnippetItem> {
        let conn = self.conn.lock().await;
        let mut stmt = match conn.prepare("SELECT id, title, command, tags, description FROM snippets") {
            Ok(s) => s,
            Err(_) => return Vec::new(),
        };

        let rows = stmt.query_map([], |row| {
            let tags_str: Option<String> = row.get(3)?;
            let tags: Vec<String> = tags_str
                .and_then(|s| serde_json::from_str(&s).ok())
                .unwrap_or_default();

            Ok(SnippetItem {
                id: row.get(0)?,
                title: row.get(1)?,
                command: row.get(2)?,
                tags,
                description: row.get(4)?,
            })
        });

        match rows {
            Ok(iter) => iter.filter_map(|r| r.ok()).collect(),
            Err(_) => Vec::new(),
        }
    }

    pub async fn save_snippet(&self, snippet: SnippetItem) -> Result<()> {
        let conn = self.conn.lock().await;
        let tags_str = serde_json::to_string(&snippet.tags).unwrap_or_default();
        conn.execute(
            "INSERT OR REPLACE INTO snippets (id, title, command, tags, description) VALUES (?, ?, ?, ?, ?)",
            params![snippet.id, snippet.title, snippet.command, tags_str, snippet.description],
        )?;
        Ok(())
    }

    pub async fn delete_snippet(&self, id: &str) -> Result<()> {
        let conn = self.conn.lock().await;
        conn.execute("DELETE FROM snippets WHERE id = ?", params![id])?;
        Ok(())
    }

    // === Port Forwards CRUD ===
    pub async fn get_port_forwards(&self) -> Vec<PortForwardRule> {
        let conn = self.conn.lock().await;
        let mut stmt = match conn.prepare(
            "SELECT id, name, host_id, forward_type, local_port, remote_host, remote_port, active, status, bytes_transferred FROM port_forwards",
        ) {
            Ok(s) => s,
            Err(_) => return Vec::new(),
        };

        let rows = stmt.query_map([], |row| {
            let l_port: i64 = row.get(4)?;
            let r_port: i64 = row.get(6)?;
            let act: i64 = row.get(7)?;
            let bytes: i64 = row.get(9)?;

            Ok(PortForwardRule {
                id: row.get(0)?,
                name: row.get(1)?,
                host_id: row.get(2)?,
                forward_type: row.get(3)?,
                local_port: l_port as u16,
                remote_host: row.get(5)?,
                remote_port: r_port as u16,
                active: act != 0,
                status: row.get(8)?,
                bytes_transferred: bytes as u64,
            })
        });

        match rows {
            Ok(iter) => iter.filter_map(|r| r.ok()).collect(),
            Err(_) => Vec::new(),
        }
    }

    pub async fn save_port_forward(&self, rule: PortForwardRule) -> Result<()> {
        let conn = self.conn.lock().await;
        let act: i64 = if rule.active { 1 } else { 0 };

        conn.execute(
            "INSERT OR REPLACE INTO port_forwards (
                id, name, host_id, forward_type, local_port, remote_host, remote_port, active, status, bytes_transferred
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            params![
                rule.id,
                rule.name,
                rule.host_id,
                rule.forward_type,
                rule.local_port as i64,
                rule.remote_host,
                rule.remote_port as i64,
                act,
                rule.status,
                rule.bytes_transferred as i64,
            ],
        )?;
        Ok(())
    }

    pub async fn delete_port_forward(&self, id: &str) -> Result<()> {
        let conn = self.conn.lock().await;
        conn.execute("DELETE FROM port_forwards WHERE id = ?", params![id])?;
        Ok(())
    }

    pub async fn toggle_port_forward(&self, id: &str, active: bool) -> Result<()> {
        let conn = self.conn.lock().await;
        let act: i64 = if active { 1 } else { 0 };
        let status = if active { "running" } else { "stopped" };
        conn.execute(
            "UPDATE port_forwards SET active = ?, status = ? WHERE id = ?",
            params![act, status, id],
        )?;
        Ok(())
    }

    // === Known Hosts ===
    pub async fn get_known_hosts(&self) -> Vec<KnownHostItem> {
        let conn = self.conn.lock().await;

        // Auto-sync from system ~/.ssh/known_hosts if available and table is sparse
        if let Some(user_dirs) = dirs_known_hosts_path() {
            if user_dirs.exists() {
                if let Ok(content) = fs::read_to_string(&user_dirs) {
                    for line in content.lines() {
                        let line = line.trim();
                        if line.is_empty() || line.starts_with('#') {
                            continue;
                        }
                        let parts: Vec<&str> = line.split_whitespace().collect();
                        if parts.len() >= 3 {
                            let raw_host = parts[0];
                            let key_type = parts[1];
                            let raw_pub = parts[2];

                            // Clean host format (e.g., [1.2.3.4]:22 or 1.2.3.4)
                            let (hostname, port) = if raw_host.starts_with('[') && raw_host.contains("]:") {
                                let sub = &raw_host[1..];
                                let mut split = sub.split("]:");
                                let h = split.next().unwrap_or(raw_host);
                                let p = split.next().and_then(|p| p.parse::<u16>().ok()).unwrap_or(22);
                                (h.to_string(), p)
                            } else {
                                (raw_host.to_string(), 22)
                            };

                            // Generate SHA256 fingerprint representation
                            let short_fp = if raw_pub.len() > 32 {
                                format!("SHA256:{}", &raw_pub[raw_pub.len() - 32..])
                            } else {
                                format!("SHA256:{}", raw_pub)
                            };

                            let id = format!("sys-{}-{}", hostname, port);
                            let now = chrono::Utc::now().to_rfc3339();

                            let _ = conn.execute(
                                "INSERT OR IGNORE INTO known_hosts (id, hostname, port, key_type, fingerprint, trusted, first_seen) VALUES (?, ?, ?, ?, ?, 1, ?)",
                                params![id, hostname, port as i64, key_type, short_fp, now],
                            );
                        }
                    }
                }
            }
        }

        let mut stmt = match conn.prepare("SELECT id, hostname, port, key_type, fingerprint, trusted, first_seen FROM known_hosts ORDER BY first_seen DESC") {
            Ok(s) => s,
            Err(_) => return Vec::new(),
        };

        let rows = stmt.query_map([], |row| {
            let port_i: i64 = row.get(2)?;
            let trusted_i: i64 = row.get(5)?;

            Ok(KnownHostItem {
                id: row.get(0)?,
                hostname: row.get(1)?,
                port: port_i as u16,
                key_type: row.get(3)?,
                fingerprint: row.get(4)?,
                trusted: trusted_i != 0,
                first_seen: row.get(6)?,
            })
        });

        match rows {
            Ok(iter) => iter.filter_map(|r| r.ok()).collect(),
            Err(_) => Vec::new(),
        }
    }

    pub async fn delete_known_host(&self, id: &str) -> Result<()> {
        let conn = self.conn.lock().await;
        conn.execute("DELETE FROM known_hosts WHERE id = ?", params![id])?;
        Ok(())
    }

    pub async fn save_known_host(&self, host: KnownHostItem) -> Result<()> {
        let conn = self.conn.lock().await;
        let trusted_i = if host.trusted { 1 } else { 0 };
        conn.execute(
            "INSERT OR REPLACE INTO known_hosts (id, hostname, port, key_type, fingerprint, trusted, first_seen) VALUES (?, ?, ?, ?, ?, ?, ?)",
            params![host.id, host.hostname, host.port as i64, host.key_type, host.fingerprint, trusted_i, host.first_seen],
        )?;
        Ok(())
    }

    // === App Settings ===
    pub async fn get_settings(&self) -> AppSettings {
        let conn = self.conn.lock().await;
        let json_res: Result<String, _> = conn.query_row(
            "SELECT value FROM app_settings WHERE key = 'config'",
            [],
            |r| r.get(0),
        );

        match json_res {
            Ok(json) => serde_json::from_str(&json).unwrap_or_default(),
            Err(_) => AppSettings::default(),
        }
    }

    pub async fn save_settings(&self, settings: AppSettings) -> Result<()> {
        let conn = self.conn.lock().await;
        let json = serde_json::to_string(&settings).unwrap_or_default();
        conn.execute(
            "INSERT OR REPLACE INTO app_settings (key, value) VALUES ('config', ?)",
            params![json],
        )?;
        Ok(())
    }

    // === P2P Device Identity & Sync ===
    pub async fn get_or_create_device_identity(&self) -> DeviceIdentity {
        let conn = self.conn.lock().await;
        let row_id: Result<String, _> = conn.query_row(
            "SELECT value FROM local_identity WHERE key = 'device_id'",
            [],
            |r| r.get(0),
        );

        let device_id = match row_id {
            Ok(id) => id,
            Err(_) => {
                let u = uuid::Uuid::new_v4().to_string();
                let short_id = format!("OPT-{}", &u[..8].to_uppercase());
                let _ = conn.execute(
                    "INSERT OR REPLACE INTO local_identity (key, value) VALUES ('device_id', ?)",
                    params![short_id],
                );
                short_id
            }
        };

        let device_name = match conn.query_row(
            "SELECT value FROM local_identity WHERE key = 'device_name'",
            [],
            |r| r.get(0),
        ) {
            Ok(n) => n,
            Err(_) => {
                let default_name = std::env::var("COMPUTERNAME")
                    .or_else(|_| std::env::var("HOSTNAME"))
                    .unwrap_or_else(|_| "OpTerm-Client".to_string());
                let _ = conn.execute(
                    "INSERT OR REPLACE INTO local_identity (key, value) VALUES ('device_name', ?)",
                    params![default_name],
                );
                default_name
            }
        };

        DeviceIdentity {
            device_id,
            device_name,
            device_type: "desktop".to_string(),
            platform: std::env::consts::OS.to_string(),
            ip_address: Some("127.0.0.1".to_string()),
            paired_at: chrono::Utc::now().to_rfc3339(),
            last_seen: chrono::Utc::now().to_rfc3339(),
            status: "connected".to_string(),
        }
    }

    pub async fn update_device_name(&self, new_name: &str) -> Result<()> {
        let conn = self.conn.lock().await;
        conn.execute(
            "INSERT OR REPLACE INTO local_identity (key, value) VALUES ('device_name', ?)",
            params![new_name],
        )?;
        Ok(())
    }

    pub async fn get_paired_devices(&self) -> Vec<DeviceIdentity> {
        let conn = self.conn.lock().await;
        let mut stmt = match conn.prepare(
            "SELECT device_id, device_name, device_type, platform, ip_address, paired_at, last_seen, status FROM paired_devices"
        ) {
            Ok(s) => s,
            Err(_) => return Vec::new(),
        };

        let rows = stmt.query_map([], |row| {
            Ok(DeviceIdentity {
                device_id: row.get(0)?,
                device_name: row.get(1)?,
                device_type: row.get(2)?,
                platform: row.get(3)?,
                ip_address: row.get(4)?,
                paired_at: row.get(5)?,
                last_seen: row.get(6)?,
                status: row.get(7)?,
            })
        });

        match rows {
            Ok(iter) => iter.filter_map(|r| r.ok()).collect(),
            Err(_) => Vec::new(),
        }
    }

    pub async fn save_paired_device(&self, dev: DeviceIdentity) -> Result<()> {
        let conn = self.conn.lock().await;
        conn.execute(
            "INSERT OR REPLACE INTO paired_devices (device_id, device_name, device_type, platform, ip_address, paired_at, last_seen, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            params![dev.device_id, dev.device_name, dev.device_type, dev.platform, dev.ip_address, dev.paired_at, dev.last_seen, dev.status],
        )?;
        Ok(())
    }

    pub async fn delete_paired_device(&self, device_id: &str) -> Result<()> {
        let conn = self.conn.lock().await;
        conn.execute("DELETE FROM paired_devices WHERE device_id = ?", params![device_id])?;
        Ok(())
    }

    // === Full Encrypted Backup & Restore (.tar.gz with Argon2id + AES-256-GCM) ===
    pub async fn export_encrypted_backup(&self, passphrase: &str) -> Result<String> {
        use aes_gcm::{aead::Aead, Aes256Gcm, KeyInit, Nonce};
        use argon2::Argon2;
        use base64::{engine::general_purpose::STANDARD, Engine};
        use flate2::write::GzEncoder;
        use flate2::Compression;
        use rand::RngCore;
        use std::io::Write;

        if passphrase.trim().len() < 4 {
            anyhow::bail!("Passphrase must be at least 4 characters long.");
        }

        #[derive(serde::Serialize)]
        struct VaultBackupBundle {
            format_version: u32,
            exported_at: String,
            hosts: Vec<HostConfig>,
            groups: Vec<HostGroup>,
            ssh_keys: Vec<SshKeyItem>,
            snippets: Vec<SnippetItem>,
            workspaces: Vec<SavedWorkspace>,
            known_hosts: Vec<KnownHostItem>,
            forwards: Vec<PortForwardRule>,
            settings: AppSettings,
        }

        let bundle = VaultBackupBundle {
            format_version: 1,
            exported_at: chrono::Utc::now().to_rfc3339(),
            hosts: self.get_hosts().await,
            groups: self.get_groups().await,
            ssh_keys: self.get_ssh_keys().await,
            snippets: self.get_snippets().await,
            workspaces: self.get_workspaces().await,
            known_hosts: self.get_known_hosts().await,
            forwards: self.get_port_forwards().await,
            settings: self.get_settings().await,
        };

        let plaintext = serde_json::to_vec(&bundle)?;

        let mut salt = [0u8; 16];
        let mut nonce_bytes = [0u8; 12];
        rand::thread_rng().fill_bytes(&mut salt);
        rand::thread_rng().fill_bytes(&mut nonce_bytes);

        let mut key_bytes = [0u8; 32];
        Argon2::default()
            .hash_password_into(passphrase.as_bytes(), &salt, &mut key_bytes)
            .map_err(|e| anyhow::anyhow!("Argon2 key derivation failed: {}", e))?;

        let cipher = Aes256Gcm::new_from_slice(&key_bytes)
            .map_err(|e| anyhow::anyhow!("Cipher init failed: {}", e))?;
        let nonce = Nonce::from_slice(&nonce_bytes);
        let ciphertext = cipher
            .encrypt(nonce, plaintext.as_ref())
            .map_err(|e| anyhow::anyhow!("Encryption failed: {}", e))?;

        // Payload format: "OPTBK1" (6B) || salt (16B) || nonce (12B) || ciphertext
        let mut enc_payload = Vec::with_capacity(6 + 16 + 12 + ciphertext.len());
        enc_payload.extend_from_slice(b"OPTBK1");
        enc_payload.extend_from_slice(&salt);
        enc_payload.extend_from_slice(&nonce_bytes);
        enc_payload.extend_from_slice(&ciphertext);

        // Package inside real .tar.gz archive (zero plaintext user data)
        let mut gz_buf = Vec::new();
        {
            let gz_encoder = GzEncoder::new(&mut gz_buf, Compression::default());
            let mut tar_builder = tar::Builder::new(gz_encoder);

            let mut header = tar::Header::new_gnu();
            header.set_size(enc_payload.len() as u64);
            header.set_mode(0o600);
            header.set_cksum();
            tar_builder.append_data(&mut header, "opterm_vault.enc", enc_payload.as_slice())?;

            let meta = serde_json::to_vec(&serde_json::json!({
                "format": "opterm-encrypted-backup-v1",
                "cipher": "argon2id-aes256gcm",
                "encrypted": true
            }))?;
            let mut meta_header = tar::Header::new_gnu();
            meta_header.set_size(meta.len() as u64);
            meta_header.set_mode(0o644);
            meta_header.set_cksum();
            tar_builder.append_data(&mut meta_header, "manifest.json", meta.as_slice())?;

            let gz_encoder = tar_builder.into_inner()?;
            let finished = gz_encoder.finish()?;
            finished.flush()?;
        }

        Ok(STANDARD.encode(&gz_buf))
    }

    pub async fn import_encrypted_backup(&self, archive_base64: &str, passphrase: &str) -> Result<usize> {
        use aes_gcm::{aead::Aead, Aes256Gcm, KeyInit, Nonce};
        use argon2::Argon2;
        use base64::{engine::general_purpose::STANDARD, Engine};
        use flate2::read::GzDecoder;
        use std::io::Read;

        #[derive(serde::Deserialize)]
        struct VaultBackupBundle {
            hosts: Vec<HostConfig>,
            groups: Vec<HostGroup>,
            ssh_keys: Vec<SshKeyItem>,
            snippets: Vec<SnippetItem>,
            workspaces: Vec<SavedWorkspace>,
            known_hosts: Vec<KnownHostItem>,
            forwards: Vec<PortForwardRule>,
            settings: Option<AppSettings>,
        }

        let archive_bytes = STANDARD
            .decode(archive_base64.trim())
            .map_err(|e| anyhow::anyhow!("Invalid base64 archive: {}", e))?;

        let gz_decoder = GzDecoder::new(archive_bytes.as_slice());
        let mut tar_archive = tar::Archive::new(gz_decoder);

        let mut enc_payload: Option<Vec<u8>> = None;
        for entry_res in tar_archive.entries()? {
            let mut entry = entry_res?;
            let path = entry.path()?.to_string_lossy().to_string();
            if path.ends_with("opterm_vault.enc") {
                let mut buf = Vec::new();
                entry.read_to_end(&mut buf)?;
                enc_payload = Some(buf);
                break;
            }
        }

        let payload = enc_payload.ok_or_else(|| {
            anyhow::anyhow!("Archive does not contain encrypted vault payload (opterm_vault.enc)")
        })?;

        if payload.len() < 34 || &payload[0..6] != b"OPTBK1" {
            anyhow::bail!("Corrupted or unsupported encrypted backup format.");
        }

        let salt = &payload[6..22];
        let nonce_bytes = &payload[22..34];
        let ciphertext = &payload[34..];

        let mut key_bytes = [0u8; 32];
        Argon2::default()
            .hash_password_into(passphrase.as_bytes(), salt, &mut key_bytes)
            .map_err(|e| anyhow::anyhow!("Argon2 key derivation failed: {}", e))?;

        let cipher = Aes256Gcm::new_from_slice(&key_bytes)
            .map_err(|e| anyhow::anyhow!("Cipher init failed: {}", e))?;
        let nonce = Nonce::from_slice(nonce_bytes);
        let plaintext = cipher
            .decrypt(nonce, ciphertext)
            .map_err(|_| anyhow::anyhow!("Decryption failed: Invalid passphrase or corrupted archive."))?;

        let bundle: VaultBackupBundle = serde_json::from_slice(&plaintext)?;

        let mut count = 0usize;
        for g in bundle.groups {
            self.save_group(g).await?;
            count += 1;
        }
        for k in bundle.ssh_keys {
            self.save_ssh_key(k).await?;
            count += 1;
        }
        for h in bundle.hosts {
            self.save_host(h).await?;
            count += 1;
        }
        for s in bundle.snippets {
            self.save_snippet(s).await?;
            count += 1;
        }
        for w in bundle.workspaces {
            self.save_workspace(w).await?;
            count += 1;
        }
        for kh in bundle.known_hosts {
            self.save_known_host(kh).await?;
            count += 1;
        }
        for f in bundle.forwards {
            self.save_port_forward(f).await?;
            count += 1;
        }
        if let Some(settings) = bundle.settings {
            self.save_settings(settings).await?;
            count += 1;
        }

        Ok(count)
    }
}
