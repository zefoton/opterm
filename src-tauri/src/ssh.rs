use std::collections::VecDeque;
use std::io::{Read, Write};
use std::sync::Arc;
use portable_pty::{native_pty_system, CommandBuilder, MasterPty, PtySize};
use tokio::process::Command;
use tokio::sync::Mutex;
use anyhow::{bail, Result};
use tauri::{AppHandle, Emitter};

use crate::models::HostConfig;
use crate::vault::VaultManager;
use crate::terminal::{TerminalManager, DEFAULT_SCROLLBACK};

pub struct PaneSession {
    pub pane_id: String,
    pub host_id: String,
    pub pty_master: Option<Box<dyn MasterPty + Send>>,
    pub pty_writer: Option<Box<dyn Write + Send>>,
    pub raw_history: String,
    pub ring_buffer: VecDeque<String>,
    pub is_connected: bool,
    pub cols: u16,
    pub rows: u16,
}

pub struct SshManager {
    app_handle: AppHandle,
    vault: Arc<VaultManager>,
    terminal: TerminalManager,
    panes: Arc<Mutex<std::collections::HashMap<String, PaneSession>>>,
}

impl SshManager {
    pub fn new(app_handle: AppHandle, vault: Arc<VaultManager>, terminal: TerminalManager) -> Self {
        Self {
            app_handle,
            vault,
            terminal,
            panes: Arc::new(Mutex::new(std::collections::HashMap::new())),
        }
    }

    pub async fn get_ring_buffer(&self, pane_id: &str) -> Vec<String> {
        let panes = self.panes.lock().await;
        if let Some(session) = panes.get(pane_id) {
            session.ring_buffer.iter().cloned().collect()
        } else {
            Vec::new()
        }
    }

    pub async fn open_session(
        &self,
        pane_id: String,
        host_id: String,
        cols: u16,
        rows: u16,
        _use_tmux: bool,
        _tmux_session_name: Option<String>,
    ) -> Result<bool> {
        // If session already exists and connected, emit connected status and replay buffer
        {
            let panes = self.panes.lock().await;
            if let Some(existing) = panes.get(&pane_id) {
                if existing.is_connected {
                    let _ = self.app_handle.emit(&format!("pty-status-{}", pane_id), "connected");
                    if !existing.raw_history.is_empty() {
                        let _ = self.app_handle.emit(&format!("pty-output-{}", pane_id), &existing.raw_history);
                    }
                    return Ok(true);
                }
            }
        }

        let is_local = host_id.is_empty()
            || host_id == "host-local"
            || host_id == "local"
            || host_id.starts_with("local-");

        let host = if !is_local {
            let hosts = self.vault.get_hosts().await;
            hosts.into_iter().find(|h| h.id == host_id)
        } else {
            None
        };

        let _ = self.app_handle.emit(&format!("pty-status-{}", pane_id), "connecting");

        let mut temp_key_file: Option<std::path::PathBuf> = None;

        let safe_cols = cols.max(20);
        let safe_rows = rows.max(5);

        self.terminal.create(&pane_id, safe_cols as usize, safe_rows as usize, DEFAULT_SCROLLBACK);

        // Silent background OS distro probe if not yet identified
        if let Some(ref h) = host {
            if h.os_distro.is_none() || h.os_distro.as_deref() == Some("") || h.os_distro.as_deref() == Some("linux") {
                let host_clone = h.clone();
                let vault_bg = self.vault.clone();
                let app_bg = self.app_handle.clone();
                tokio::spawn(async move {
                    let ssh_path = if std::path::Path::new("C:\\Program Files\\Git\\usr\\bin\\ssh.exe").exists() {
                        "C:\\Program Files\\Git\\usr\\bin\\ssh.exe"
                    } else if std::path::Path::new("C:\\Windows\\System32\\OpenSSH\\ssh.exe").exists() {
                        "C:\\Windows\\System32\\OpenSSH\\ssh.exe"
                    } else {
                        "ssh"
                    };
                    let mut probe = Command::new(ssh_path);
                    #[cfg(target_os = "windows")]
                    probe.creation_flags(0x08000000);
                    probe.arg("-p").arg(host_clone.port.to_string())
                        .arg("-o").arg("StrictHostKeyChecking=accept-new")
                        .arg("-o").arg("ConnectTimeout=6")
                        .arg("-o").arg("BatchMode=yes")
                        .arg(format!("{}@{}", host_clone.username, host_clone.hostname))
                        .arg("cat /etc/os-release 2>/dev/null || uname -s");
                    if let Ok(out) = probe.output().await {
                        if out.status.success() {
                            let text = String::from_utf8_lossy(&out.stdout).to_lowercase();
                            let detected_distro = match text.as_str() {
                                s if s.contains("ubuntu") => Some("ubuntu"),
                                s if s.contains("debian") => Some("debian"),
                                s if s.contains("kali") => Some("kali"),
                                s if s.contains("fedora") => Some("fedora"),
                                s if s.contains("centos") => Some("centos"),
                                s if s.contains("rhel") || s.contains("rocky") || s.contains("alma") || s.contains("redhat") => Some("rhel"),
                                s if s.contains("arch") || s.contains("manjaro") => Some("arch"),
                                s if s.contains("alpine") => Some("alpine"),
                                s if s.contains("suse") || s.contains("opensuse") => Some("suse"),
                                s if s.contains("freebsd") || s.contains("bsd") => Some("freebsd"),
                                s if s.contains("oracle") => Some("oracle"),
                                s if s.contains("raspberry") || s.contains("raspbian") => Some("raspberry"),
                                s if s.contains("proxmox") => Some("proxmox"),
                                s if s.contains("amzn") || s.contains("amazon") => Some("amazon"),
                                s if s.contains("darwin") => Some("macos"),
                                s if s.contains("windows") || s.contains("msys") || s.contains("mingw") => Some("windows"),
                                _ => None,
                            };
                            if let Some(distro_str) = detected_distro {
                                let _ = vault_bg.update_host_os_distro(&host_clone.id, distro_str).await;
                                let _ = app_bg.emit("host-os-updated", serde_json::json!({
                                    "hostId": host_clone.id,
                                    "osDistro": distro_str
                                }));
                            }
                        }
                    }
                });
            }
        }

        let pty_system = native_pty_system();
        let pair = match pty_system.openpty(PtySize {
            rows: safe_rows,
            cols: safe_cols,
            pixel_width: 0,
            pixel_height: 0,
        }) {
            Ok(p) => p,
            Err(e) => {
                let _ = self.app_handle.emit(&format!("pty-status-{}", pane_id), "disconnected");
                let err_msg = format!("\r\n\x1b[1;31m[OpTerm Error]\x1b[0m Failed to open PTY: {}\r\n", e);
                let _ = self.app_handle.emit(&format!("pty-output-{}", pane_id), &err_msg);
                bail!("Failed to open PTY: {}", e);
            }
        };

        let mut cmd = if is_local {
            #[cfg(target_os = "windows")]
            {
                let mut c = CommandBuilder::new("powershell.exe");
                c.arg("-NoLogo");
                c
            }
            #[cfg(not(target_os = "windows"))]
            {
                let shell = std::env::var("SHELL").unwrap_or_else(|_| "/bin/bash".to_string());
                CommandBuilder::new(shell)
            }
        } else {
            let h = match host.as_ref() {
                Some(h_ref) => h_ref,
                None => {
                    let _ = self.app_handle.emit(&format!("pty-status-{}", pane_id), "disconnected");
                    let err_msg = "\r\n\x1b[1;31m[OpTerm Error]\x1b[0m Host configuration not found.\r\n";
                    let _ = self.app_handle.emit(&format!("pty-output-{}", pane_id), err_msg);
                    bail!("Host not found for pane {}", pane_id);
                }
            };
            #[cfg(target_os = "windows")]
            let ssh_path = if std::path::Path::new("C:\\Program Files\\Git\\usr\\bin\\ssh.exe").exists() {
                "C:\\Program Files\\Git\\usr\\bin\\ssh.exe"
            } else if std::path::Path::new("C:\\Windows\\System32\\OpenSSH\\ssh.exe").exists() {
                "C:\\Windows\\System32\\OpenSSH\\ssh.exe"
            } else {
                "ssh"
            };
            #[cfg(not(target_os = "windows"))]
            let ssh_path = "ssh";

            let mut c = CommandBuilder::new(ssh_path);
            c.args([
                "-tt",
                "-p",
                &h.port.to_string(),
                "-o",
                "StrictHostKeyChecking=accept-new",
                "-o",
                "ConnectTimeout=15",
                "-o",
                &format!("ServerAliveInterval={}", self.vault.get_settings().await.keep_alive_interval),
                "-o",
                "ServerAliveCountMax=20",
                "-o",
                "TCPKeepAlive=yes",
                "-o",
                "KexAlgorithms=curve25519-sha256,curve25519-sha256@libssh.org,ecdh-sha2-nistp521,ecdh-sha2-nistp384,ecdh-sha2-nistp256,diffie-hellman-group-exchange-sha256",
                "-o",
                "Ciphers=chacha20-poly1305@openssh.com,aes256-gcm@openssh.com,aes128-gcm@openssh.com,aes256-ctr,aes192-ctr,aes128-ctr",
                "-o",
                "MACs=hmac-sha2-512-etm@openssh.com,hmac-sha2-256-etm@openssh.com,hmac-sha2-512,hmac-sha2-256",
            ]);

            if let Some(ref key_id) = h.private_key_id {
                if !key_id.is_empty() {
                    let keys = self.vault.get_ssh_keys().await;
                    if let Some(key_item) = keys.into_iter().find(|k| &k.id == key_id) {
                        let tmp_path = std::env::temp_dir().join(format!("opterm_key_{}.pem", uuid::Uuid::new_v4()));
                        let mut key_content = key_item.private_key.clone();
                        if !key_content.ends_with('\n') {
                            key_content.push('\n');
                        }
                        if tokio::fs::write(&tmp_path, key_content.as_bytes()).await.is_ok() {
                            #[cfg(target_os = "windows")]
                            let normalized_path = tmp_path.to_string_lossy().replace('\\', "/");
                            #[cfg(not(target_os = "windows"))]
                            let normalized_path = tmp_path.to_string_lossy().to_string();
                            c.args(["-i", &normalized_path, "-o", "IdentitiesOnly=yes"]);
                            temp_key_file = Some(tmp_path);
                        }
                    }
                }
            }

            let secret_to_feed = h.password.as_ref().filter(|s| !s.is_empty())
                .or_else(|| h.passphrase.as_ref().filter(|s| !s.is_empty()));

            if let Some(secret) = secret_to_feed {
                if let Ok(exe_path) = std::env::current_exe() {
                    let exe_str = exe_path.to_string_lossy().replace('\\', "/");
                    c.env("SSH_ASKPASS", exe_str);
                    c.env("SSH_ASKPASS_REQUIRE", "force");
                    c.env("DISPLAY", "127.0.0.1:0.0");
                    c.env("OPTERM_ASKPASS_MODE", "1");
                    c.env("OPTERM_SSH_PASSWORD", secret);
                    c.args([
                        "-o", "PasswordAuthentication=yes",
                        "-o", "KbdInteractiveAuthentication=yes",
                        "-o", "PreferredAuthentications=publickey,password,keyboard-interactive",
                    ]);
                }
            } else {
                c.args(["-o", "BatchMode=yes"]);
            }

            let target = format!("{}@{}", h.username, h.hostname);
            c.arg(target);
            if let Some(ref script) = h.startup_script {
                if !script.trim().is_empty() {
                    c.arg(script.trim());
                }
            }
            c
        };

        cmd.env("TERM", "xterm-256color");
        cmd.env("COLORTERM", "truecolor");

        let mut child = match pair.slave.spawn_command(cmd) {
            Ok(c) => c,
            Err(e) => {
                if let Some(ref p) = temp_key_file {
                    let _ = tokio::fs::remove_file(p).await;
                }
                let _ = self.app_handle.emit(&format!("pty-status-{}", pane_id), "disconnected");
                let err_msg = format!("\r\n\x1b[1;31m[OpTerm Error]\x1b[0m Failed to spawn session: {}\r\n", e);
                let _ = self.app_handle.emit(&format!("pty-output-{}", pane_id), &err_msg);
                bail!("Failed to spawn session: {}", e);
            }
        };
        drop(pair.slave);

        let mut reader = match pair.master.try_clone_reader() {
            Ok(r) => r,
            Err(e) => {
                let _ = child.kill();
                bail!("Failed to attach PTY reader: {}", e);
            }
        };

        let writer = match pair.master.take_writer() {
            Ok(w) => w,
            Err(e) => {
                let _ = child.kill();
                bail!("Failed to attach PTY writer: {}", e);
            }
        };

        {
            let mut panes = self.panes.lock().await;
            panes.insert(
                pane_id.clone(),
                PaneSession {
                    pane_id: pane_id.clone(),
                    host_id: host_id.clone(),
                    pty_master: Some(pair.master),
                    pty_writer: Some(writer),
                    raw_history: String::new(),
                    ring_buffer: VecDeque::new(),
                    is_connected: true,
                    cols: safe_cols,
                    rows: safe_rows,
                },
            );
        }

        if is_local {
            let _ = self.app_handle.emit(&format!("pty-status-{}", pane_id), "connected");
        } else {
            let _ = self.app_handle.emit(&format!("pty-status-{}", pane_id), "connecting");
        }

        // Spawn async task to detect OS / Distro if remote host and update SQLite silently in background
        if !is_local {
            let host_id_clone = host_id.clone();
            let vault_clone = self.vault.clone();
            let app_handle_clone = self.app_handle.clone();
            tokio::spawn(async move {
                let hosts = vault_clone.get_hosts().await;
                if let Some(target_host) = hosts.into_iter().find(|h| h.id == host_id_clone) {
                    if let Some(distro) = probe_remote_os(&target_host, vault_clone.clone()).await {
                        if target_host.os_distro.as_deref() != Some(distro.as_str()) {
                            let _ = vault_clone.update_host_os_distro(&host_id_clone, &distro).await;
                        }
                        let _ = app_handle_clone.emit("host-os-updated", serde_json::json!({
                            "hostId": host_id_clone,
                            "osDistro": distro
                        }));
                    }
                }
            });
        }

        // Blocking PTY reader thread for zero-latency raw ConPTY / PTY streaming
        let app_handle_out = self.app_handle.clone();
        let pane_id_out = pane_id.clone();
        let panes_out = self.panes.clone();
        let host_id_out = host_id.clone();
        let vault_out = self.vault.clone();
        let terminal_out = self.terminal.clone();

        std::thread::spawn(move || {
            // Generous 64KB read buffer to gracefully swallow massive bursts (cat log, compilations)
            let mut buf = [0u8; 65536];
            let mut pending_utf8: Vec<u8> = Vec::with_capacity(8);
            let mut has_confirmed_connected = is_local;

            loop {
                match reader.read(&mut buf) {
                    Ok(0) => break,
                    Ok(n) => {
                        let mut text = decode_utf8_streaming(&mut pending_utf8, &buf[..n]);

                        // Intercept silent OS marker __OPTERM_OS__:<id>:__END_OS__
                        if let Some(start_idx) = text.find("__OPTERM_OS__:") {
                            if let Some(rel_end) = text[start_idx..].find(":__END_OS__") {
                                let end_idx = start_idx + rel_end;
                                let raw_os = text[start_idx + 14..end_idx].trim().to_lowercase();
                                let full_end = end_idx + 11;
                                text.replace_range(start_idx..full_end, "");

                                let detected_distro = match raw_os.as_str() {
                                    s if s.contains("ubuntu") => Some("ubuntu"),
                                    s if s.contains("debian") => Some("debian"),
                                    s if s.contains("kali") => Some("kali"),
                                    s if s.contains("fedora") => Some("fedora"),
                                    s if s.contains("centos") => Some("centos"),
                                    s if s.contains("rhel") || s.contains("rocky") || s.contains("alma") || s.contains("redhat") => Some("rhel"),
                                    s if s.contains("arch") || s.contains("manjaro") => Some("arch"),
                                    s if s.contains("alpine") => Some("alpine"),
                                    s if s.contains("suse") || s.contains("opensuse") => Some("suse"),
                                    s if s.contains("freebsd") || s.contains("bsd") => Some("freebsd"),
                                    s if s.contains("oracle") => Some("oracle"),
                                    s if s.contains("raspberry") || s.contains("raspbian") => Some("raspberry"),
                                    s if s.contains("proxmox") => Some("proxmox"),
                                    s if s.contains("amzn") || s.contains("amazon") => Some("amazon"),
                                    s if s.contains("darwin") || s.contains("mac") => Some("macos"),
                                    s if s.contains("win") || s.contains("msys") || s.contains("mingw") => Some("windows"),
                                    s if !s.is_empty() => Some("linux"),
                                    _ => None,
                                };

                                if let Some(distro_str) = detected_distro {
                                    let d_owned = distro_str.to_string();
                                    let hid = host_id_out.clone();
                                    let v = vault_out.clone();
                                    let app = app_handle_out.clone();
                                    tauri::async_runtime::spawn(async move {
                                        let _ = v.update_host_os_distro(&hid, &d_owned).await;
                                        let _ = app.emit("host-os-updated", serde_json::json!({
                                            "hostId": hid,
                                            "osDistro": d_owned
                                        }));
                                    });
                                }
                            }
                        }

                        if text.is_empty() {
                            continue;
                        }

                        // Feed custom terminal emulator state
                        terminal_out.process_bytes(&pane_id_out, text.as_bytes());

                        {
                            let mut panes = panes_out.blocking_lock();
                            if let Some(session) = panes.get_mut(&pane_id_out) {
                                session.is_connected = true;
                                session.raw_history.push_str(&text);
                                // Generous 32 MB replay history buffer for massive output resilience
                                const MAX_REPLAY_BYTES: usize = 32 * 1024 * 1024;
                                if session.raw_history.len() > MAX_REPLAY_BYTES {
                                    let mut cut = session.raw_history.len() - MAX_REPLAY_BYTES;
                                    while cut < session.raw_history.len() && !session.raw_history.is_char_boundary(cut) {
                                        cut += 1;
                                    }
                                    session.raw_history = session.raw_history.split_off(cut);
                                }
                                for line in text.lines() {
                                    session.ring_buffer.push_back(line.to_string());
                                    if session.ring_buffer.len() > 2000 {
                                        session.ring_buffer.pop_front();
                                    }
                                }
                            }
                        }

                        let _ = app_handle_out.emit(&format!("pty-output-{}", pane_id_out), &text);

                        // Only evaluate authentication errors BEFORE the interactive shell prompt is confirmed!
                        if !has_confirmed_connected {
                            let lower = text.to_lowercase();
                            let is_ssh_err = lower.contains("permission denied (publickey")
                                || lower.contains("authentication failed")
                                || lower.contains("connection refused")
                                || lower.contains("host key verification failed")
                                || lower.contains("could not resolve hostname")
                                || lower.contains("kex_exchange_identification")
                                || lower.contains("ssh: connect to host");
                            if is_ssh_err {
                                let _ = app_handle_out.emit(&format!("pty-status-{}", pane_id_out), "error");
                            } else {
                                let trimmed = text.trim();
                                let has_prompt = trimmed.ends_with('$')
                                    || trimmed.ends_with('#')
                                    || trimmed.ends_with('%')
                                    || trimmed.ends_with('>')
                                    || trimmed.contains('@')
                                    || trimmed.contains("Last login:")
                                    || trimmed.contains("Welcome to")
                                    || trimmed.contains("Linux");

                                if (has_prompt && !trimmed.is_empty()) || is_local {
                                    has_confirmed_connected = true;
                                    let _ = app_handle_out.emit(&format!("pty-status-{}", pane_id_out), "connected");
                                }
                            }
                        }
                    }
                    Err(_) => break,
                }
            }

            let _ = child.wait();
            if let Some(ref p) = temp_key_file {
                let _ = std::fs::remove_file(p);
            }

            {
                let mut panes = panes_out.blocking_lock();
                if let Some(session) = panes.get_mut(&pane_id_out) {
                    session.is_connected = false;
                    session.pty_writer = None;
                    session.pty_master = None;
                }
            }

            let _ = app_handle_out.emit(&format!("pty-status-{}", pane_id_out), "disconnected");
            let exit_note = "\r\n\x1b[2m[Session disconnected]\x1b[0m\r\n";
            let _ = app_handle_out.emit(&format!("pty-output-{}", pane_id_out), exit_note);
        });

        Ok(true)
    }

    pub async fn write_data(&self, pane_id: &str, data: Vec<u8>) -> Result<()> {
        let mut panes = self.panes.lock().await;
        if let Some(session) = panes.get_mut(pane_id) {
            if let Some(ref mut writer) = session.pty_writer {
                writer.write_all(&data)?;
                writer.flush()?;
            }
        }
        Ok(())
    }

    pub async fn resize(&self, pane_id: &str, cols: u16, rows: u16) -> Result<()> {
        let safe_cols = cols.max(20);
        let safe_rows = rows.max(5);
        let mut panes = self.panes.lock().await;
        self.terminal.resize(pane_id, safe_cols as usize, safe_rows as usize);
        if let Some(session) = panes.get_mut(pane_id) {
            session.cols = safe_cols;
            session.rows = safe_rows;
            if let Some(ref master) = session.pty_master {
                let _ = master.resize(PtySize {
                    rows: safe_rows,
                    cols: safe_cols,
                    pixel_width: 0,
                    pixel_height: 0,
                });
            }
        }
        Ok(())
    }

    pub async fn close_session(&self, pane_id: &str) -> Result<()> {
        let mut panes = self.panes.lock().await;
        panes.remove(pane_id);
        self.terminal.close(pane_id);
        Ok(())
    }

    pub async fn list_tmux_sessions(&self, _host_id: &str) -> Vec<String> {
        vec!["opterm-session".to_string()]
    }
}

fn decode_utf8_streaming(pending: &mut Vec<u8>, chunk: &[u8]) -> String {
    pending.extend_from_slice(chunk);
    let mut out = String::new();
    loop {
        match std::str::from_utf8(pending) {
            Ok(valid) => {
                out.push_str(valid);
                pending.clear();
                break;
            }
            Err(e) => {
                let valid_up_to = e.valid_up_to();
                if valid_up_to > 0 {
                    if let Ok(valid) = std::str::from_utf8(&pending[..valid_up_to]) {
                        out.push_str(valid);
                    }
                    pending.drain(..valid_up_to);
                }
                if let Some(error_len) = e.error_len() {
                    out.push('\u{FFFD}');
                    pending.drain(..error_len);
                } else {
                    break;
                }
            }
        }
    }
    out
}

// Probing remote OS distribution
async fn probe_remote_os(host: &HostConfig, vault: Arc<VaultManager>) -> Option<String> {
    #[cfg(target_os = "windows")]
    let ssh_path = if std::path::Path::new("C:\\Program Files\\Git\\usr\\bin\\ssh.exe").exists() {
        "C:\\Program Files\\Git\\usr\\bin\\ssh.exe"
    } else if std::path::Path::new("C:\\Windows\\System32\\OpenSSH\\ssh.exe").exists() {
        "C:\\Windows\\System32\\OpenSSH\\ssh.exe"
    } else {
        "ssh"
    };

    #[cfg(not(target_os = "windows"))]
    let ssh_path = "ssh";

    let mut cmd = Command::new(ssh_path);
    #[cfg(target_os = "windows")]
    cmd.creation_flags(0x08000000);

    cmd.arg("-p")
        .arg(host.port.to_string())
        .arg("-o")
        .arg("StrictHostKeyChecking=accept-new")
        .arg("-o")
        .arg("ConnectTimeout=6");

    let mut tmp_key: Option<std::path::PathBuf> = None;
    if let Some(ref key_id) = host.private_key_id {
        if !key_id.is_empty() {
            let keys = vault.get_ssh_keys().await;
            if let Some(key_item) = keys.into_iter().find(|k| &k.id == key_id) {
                let tmp = std::env::temp_dir().join(format!("opterm_probe_{}.pem", uuid::Uuid::new_v4()));
                let mut key_content = key_item.private_key.clone();
                if !key_content.ends_with('\n') {
                    key_content.push('\n');
                }
                if tokio::fs::write(&tmp, key_content.as_bytes()).await.is_ok() {
                    cmd.arg("-i").arg(tmp.to_string_lossy().replace('\\', "/"));
                    cmd.arg("-o").arg("IdentitiesOnly=yes");
                    tmp_key = Some(tmp);
                }
            }
        }
    }

    let secret_to_feed = host.password.as_ref().filter(|s| !s.is_empty())
        .or_else(|| host.passphrase.as_ref().filter(|s| !s.is_empty()));

    if let Some(secret) = secret_to_feed {
        if let Ok(exe_path) = std::env::current_exe() {
            let exe_str = exe_path.to_string_lossy().replace('\\', "/");
            cmd.env("SSH_ASKPASS", exe_str);
            cmd.env("SSH_ASKPASS_REQUIRE", "force");
            cmd.env("DISPLAY", "127.0.0.1:0.0");
            cmd.env("OPTERM_ASKPASS_MODE", "1");
            cmd.env("OPTERM_SSH_PASSWORD", secret);
            cmd.arg("-o").arg("PasswordAuthentication=yes");
            cmd.arg("-o").arg("KbdInteractiveAuthentication=yes");
            cmd.arg("-o").arg("PreferredAuthentications=publickey,password,keyboard-interactive");
        }
    } else {
        cmd.arg("-o").arg("BatchMode=yes");
    }

    let target = format!("{}@{}", host.username, host.hostname);
    cmd.arg(target);
    cmd.arg("cat /etc/os-release 2>/dev/null || uname -s");

    let out_res = cmd.output().await;
    if let Some(ref p) = tmp_key {
        let _ = tokio::fs::remove_file(p).await;
    }

    if let Ok(out) = out_res {
        if out.status.success() {
            let text = String::from_utf8_lossy(&out.stdout).to_lowercase();
            // First check exact ID= line from /etc/os-release
            for line in text.lines() {
                let trimmed = line.trim();
                if let Some(val) = trimmed.strip_prefix("id=") {
                    let clean_id = val.trim_matches(|c| c == '"' || c == '\'');
                    match clean_id {
                        "ubuntu" => return Some("ubuntu".to_string()),
                        "debian" => return Some("debian".to_string()),
                        "kali" => return Some("kali".to_string()),
                        "fedora" => return Some("fedora".to_string()),
                        "centos" => return Some("centos".to_string()),
                        "rhel" | "rocky" | "almalinux" => return Some("rhel".to_string()),
                        "arch" | "manjaro" => return Some("arch".to_string()),
                        "alpine" => return Some("alpine".to_string()),
                        "amzn" | "amazon" => return Some("amazon".to_string()),
                        _ => {}
                    }
                }
            }
            if text.contains("kali") {
                return Some("kali".to_string());
            } else if text.contains("ubuntu") {
                return Some("ubuntu".to_string());
            } else if text.contains("debian") {
                return Some("debian".to_string());
            } else if text.contains("fedora") {
                return Some("fedora".to_string());
            } else if text.contains("centos") {
                return Some("centos".to_string());
            } else if text.contains("rhel") || text.contains("red hat") || text.contains("rocky") || text.contains("almalinux") {
                return Some("rhel".to_string());
            } else if text.contains("arch") {
                return Some("arch".to_string());
            } else if text.contains("alpine") {
                return Some("alpine".to_string());
            } else if text.contains("amzn") || text.contains("amazon") {
                return Some("amazon".to_string());
            } else if text.contains("darwin") {
                return Some("macos".to_string());
            } else if text.contains("windows") {
                return Some("windows".to_string());
            } else if text.contains("linux") {
                return Some("linux".to_string());
            }
        }
    }

    None
}
