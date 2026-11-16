use std::fs;
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::Mutex;
use rusqlite::{params, Connection};
use anyhow::{Context, Result};
use tauri::AppHandle;
use tauri::Manager;

use crate::models::{
    AppSettings, HostConfig, HostGroup, KnownHostItem, PortForwardRule, SavedWorkspace, SnippetItem, SshKeyItem,
};

const DB_FILENAME: &str = "opterm_vault.sqlite";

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
            .unwrap_or_else(|_| PathBuf::from("./opterm_data"));

        fs::create_dir_all(&app_dir)
            .with_context(|| format!("Failed to create app data directory: {:?}", app_dir))?;

        let db_path = app_dir.join(DB_FILENAME);
        let conn = Connection::open(&db_path)
            .with_context(|| format!("Failed to open SQLite database at {:?}", db_path))?;

        Self::init_schema(&conn)?;

        let manager = Self {
            db_path,
            conn: Arc::new(Mutex::new(conn)),
        };

        Ok(manager)
    }

    fn init_schema(conn: &Connection) -> Result<()> {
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

            CREATE TABLE IF NOT EXISTS connection_history (
                id TEXT PRIMARY KEY,
                host_id TEXT NOT NULL,
                host_name TEXT NOT NULL,
                hostname TEXT NOT NULL,
                connected_at TEXT NOT NULL,
                duration_seconds INTEGER DEFAULT 0,
                status TEXT NOT NULL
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
        conn.execute("DELETE FROM groups WHERE id = ?", params![id])?;
        conn.execute("UPDATE hosts SET group_id = NULL, group_name = NULL WHERE group_id = ?", params![id])?;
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
        let mut stmt = match conn.prepare("SELECT id, hostname, port, key_type, fingerprint, trusted, first_seen FROM known_hosts") {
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
}
