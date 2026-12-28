use std::collections::{HashMap, VecDeque};
use std::io::{Read, Write};
use std::sync::Arc;
use std::time::Duration;
use portable_pty::{native_pty_system, CommandBuilder, MasterPty, PtySize};
use parking_lot::Mutex;
use anyhow::{bail, Result};
use tauri::{AppHandle, Emitter};
use tokio::sync::mpsc;

use crate::models::{HostConfig, KnownHostItem};
use crate::vault::VaultManager;

pub enum RemoteControlMsg {
    Data(Vec<u8>),
    Resize(u16, u16),
    Close,
}

pub struct PaneSession {
    pub pane_id: String,
    pub host_id: String,
    pub pty_master: Option<Box<dyn MasterPty + Send>>,
    pub pty_writer: Option<Box<dyn Write + Send>>,
    pub pty_child: Option<Box<dyn portable_pty::Child + Send + Sync>>,
    pub remote_tx: Option<mpsc::UnboundedSender<RemoteControlMsg>>,
    pub raw_history: String,
    pub ring_buffer: VecDeque<String>,
    pub is_connected: bool,
    pub cols: u16,
    pub rows: u16,
}

struct OptermSshHandler {
    hostname: String,
    port: u16,
    vault: Arc<VaultManager>,
    app_handle: AppHandle,
    status_event: String,
    mismatch_json: Arc<Mutex<Option<String>>>,
}

impl russh::client::Handler for OptermSshHandler {
    type Error = russh::Error;

    async fn check_server_key(
        &mut self,
        server_public_key: &russh::keys::PublicKeyOrCertificate,
    ) -> Result<bool, Self::Error> {
        let (fp, key_type) = match server_public_key {
            russh::keys::PublicKeyOrCertificate::PublicKey { key: pk, .. } => (
                pk.fingerprint(russh::keys::HashAlg::Sha256).to_string(),
                pk.algorithm().as_str().to_uppercase(),
            ),
            russh::keys::PublicKeyOrCertificate::Certificate(cert) => {
                let kd = cert.public_key();
                (
                    kd.fingerprint(russh::keys::HashAlg::Sha256).to_string(),
                    kd.algorithm().as_str().to_uppercase(),
                )
            }
        };

        let known = self.vault.get_known_hosts().await;
        if let Some(existing) = known.into_iter().find(|k| {
            k.hostname.eq_ignore_ascii_case(&self.hostname)
                && k.port == self.port
                && k.key_type.eq_ignore_ascii_case(&key_type)
        }) {
            if existing.trusted && existing.fingerprint == fp {
                return Ok(true);
            }
            let payload = serde_json::json!({
                "hostname": self.hostname,
                "port": self.port,
                "keyType": key_type,
                "expectedFingerprint": existing.fingerprint,
                "actualFingerprint": fp,
            });
            *self.mismatch_json.lock() = Some(payload.to_string());
            return Ok(false);
        }

        // Trust-On-First-Use (TOFU): record authentic server fingerprint in Vault
        let new_kh = KnownHostItem {
            id: format!("kh-{}-{}-{}", self.hostname, self.port, key_type.to_lowercase()),
            hostname: self.hostname.clone(),
            port: self.port,
            key_type,
            fingerprint: fp,
            trusted: true,
            first_seen: chrono::Utc::now().to_rfc3339(),
        };
        let _ = self.vault.save_known_host(new_kh).await;
        Ok(true)
    }
}

pub struct SshManager {
    app_handle: AppHandle,
    vault: Arc<VaultManager>,
    panes: Arc<Mutex<HashMap<String, PaneSession>>>,
}

impl SshManager {
    pub fn new(app_handle: AppHandle, vault: Arc<VaultManager>) -> Self {
        Self {
            app_handle,
            vault,
            panes: Arc::new(Mutex::new(HashMap::new())),
        }
    }

    pub async fn get_ring_buffer(&self, pane_id: &str) -> Vec<String> {
        let panes = self.panes.lock();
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
    ) -> Result<bool> {
        let safe_cols = cols.max(20);
        let safe_rows = rows.max(5);

        {
            let mut panes = self.panes.lock();
            if let Some(existing) = panes.get_mut(&pane_id) {
                if existing.is_connected {
                    existing.cols = safe_cols;
                    existing.rows = safe_rows;
                    if let Some(ref tx) = existing.remote_tx {
                        let _ = tx.send(RemoteControlMsg::Resize(safe_cols, safe_rows));
                    }
                    let _ = self.app_handle.emit(&format!("pty-status-{}", pane_id), "connected");
                    // Note: In active TUI sessions, do not dump raw_history blindly to avoid corrupted buffer overlays.
                    return Ok(true);
                }
            }
        }

        let is_local = host_id.is_empty()
            || host_id == "host-local"
            || host_id == "local"
            || host_id.starts_with("local-");

        if is_local {
            return self.open_local_pty_session(pane_id, host_id, safe_cols, safe_rows).await;
        }

        let hosts = self.vault.get_hosts().await;
        let host = match hosts.into_iter().find(|h| h.id == host_id) {
            Some(h) => h,
            None => {
                let _ = self.app_handle.emit(&format!("pty-status-{}", pane_id), "disconnected");
                let err_msg = "\r\n\x1b[1;31m[OpTerm Error]\x1b[0m Host configuration not found.\r\n";
                let _ = self.app_handle.emit(&format!("pty-output-{}", pane_id), err_msg);
                bail!("Host not found for pane {}", pane_id);
            }
        };

        let _ = self.app_handle.emit(&format!("pty-status-{}", pane_id), "connecting");

        let (remote_tx, remote_rx) = mpsc::unbounded_channel::<RemoteControlMsg>();

        {
            let mut panes = self.panes.lock();
            panes.insert(
                pane_id.clone(),
                PaneSession {
                    pane_id: pane_id.clone(),
                    host_id: host_id.clone(),
                    pty_master: None,
                    pty_writer: None,
                    pty_child: None,
                    remote_tx: Some(remote_tx),
                    raw_history: String::with_capacity(65536),
                    ring_buffer: VecDeque::with_capacity(512),
                    is_connected: true,
                    cols: safe_cols,
                    rows: safe_rows,
                },
            );
        }

        let app_handle_out = self.app_handle.clone();
        let panes_out = self.panes.clone();
        let vault_out = self.vault.clone();
        let pane_id_out = pane_id.clone();

        // Spawn Pure-Rust In-Process SSH Session inside OpTerm process (Zero ssh.exe, Zero OpenConsole.exe!)
        tokio::spawn(async move {
            run_pure_rust_ssh_session(
                app_handle_out,
                vault_out,
                panes_out,
                pane_id_out,
                host,
                safe_cols,
                safe_rows,
                remote_rx,
            )
            .await;
        });

        Ok(true)
    }

    async fn open_local_pty_session(
        &self,
        pane_id: String,
        host_id: String,
        safe_cols: u16,
        safe_rows: u16,
    ) -> Result<bool> {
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
                let err_msg = format!("\r\n\x1b[1;31m[OpTerm Error]\x1b[0m Failed to open local PTY: {}\r\n", e);
                let _ = self.app_handle.emit(&format!("pty-output-{}", pane_id), &err_msg);
                bail!("Failed to open PTY: {}", e);
            }
        };

        let home_dir = {
            #[cfg(target_os = "windows")]
            {
                std::env::var_os("USERPROFILE")
                    .map(std::path::PathBuf::from)
                    .filter(|p| p.is_dir())
            }
            #[cfg(not(target_os = "windows"))]
            {
                std::env::var_os("HOME")
                    .map(std::path::PathBuf::from)
                    .filter(|p| p.is_dir())
            }
        };

        let build_shell_cmd = |program: &str, args: &[&str]| -> CommandBuilder {
            let mut c = CommandBuilder::new(program);
            for a in args {
                c.arg(a);
            }
            if let Some(ref dir) = home_dir {
                c.cwd(dir);
            }
            c.env("TERM", "xterm-256color");
            c.env("COLORTERM", "truecolor");
            c
        };

        let mut child = {
            #[cfg(target_os = "windows")]
            {
                match pair.slave.spawn_command(build_shell_cmd("powershell.exe", &["-NoLogo"])) {
                    Ok(c) => c,
                    Err(ps_err) => {
                        let comspec = std::env::var("COMSPEC").unwrap_or_else(|_| "cmd.exe".to_string());
                        match pair.slave.spawn_command(build_shell_cmd(&comspec, &[])) {
                            Ok(c) => c,
                            Err(cmd_err) => {
                                let _ = self.app_handle.emit(
                                    &format!("pty-status-{}", pane_id),
                                    format!("error:Failed to spawn local shell (PowerShell: {}; CMD: {})", ps_err, cmd_err),
                                );
                                bail!("Failed to spawn local shell: {} / {}", ps_err, cmd_err);
                            }
                        }
                    }
                }
            }
            #[cfg(not(target_os = "windows"))]
            {
                let shell = std::env::var("SHELL").unwrap_or_else(|_| "/bin/bash".to_string());
                match pair.slave.spawn_command(build_shell_cmd(&shell, &[])) {
                    Ok(c) => c,
                    Err(e) => {
                        let _ = self.app_handle.emit(
                            &format!("pty-status-{}", pane_id),
                            format!("error:Failed to spawn local shell: {}", e),
                        );
                        bail!("Failed to spawn local shell: {}", e);
                    }
                }
            }
        };
        drop(pair.slave);

        let mut reader = match pair.master.try_clone_reader() {
            Ok(r) => r,
            Err(e) => {
                let _ = child.kill();
                let _ = self.app_handle.emit(
                    &format!("pty-status-{}", pane_id),
                    format!("error:Failed to attach PTY reader: {}", e),
                );
                bail!("Failed to attach PTY reader: {}", e);
            }
        };

        let writer = match pair.master.take_writer() {
            Ok(w) => w,
            Err(e) => {
                let _ = child.kill();
                let _ = self.app_handle.emit(
                    &format!("pty-status-{}", pane_id),
                    format!("error:Failed to attach PTY writer: {}", e),
                );
                bail!("Failed to attach PTY writer: {}", e);
            }
        };

        let _ = pair.master.resize(PtySize {
            rows: safe_rows,
            cols: safe_cols,
            pixel_width: 0,
            pixel_height: 0,
        });

        {
            let mut panes = self.panes.lock();
            panes.insert(
                pane_id.clone(),
                PaneSession {
                    pane_id: pane_id.clone(),
                    host_id: host_id.clone(),
                    pty_master: Some(pair.master),
                    pty_writer: Some(writer),
                    pty_child: Some(child),
                    remote_tx: None,
                    raw_history: String::with_capacity(65536),
                    ring_buffer: VecDeque::with_capacity(512),
                    is_connected: true,
                    cols: safe_cols,
                    rows: safe_rows,
                },
            );
        }

        let _ = self.app_handle.emit(&format!("pty-status-{}", pane_id), "connected");

        let app_handle_out = self.app_handle.clone();
        let pane_id_out = pane_id.clone();
        let panes_out = self.panes.clone();

        std::thread::spawn(move || {
            let mut buf = [0u8; 65536];
            let mut pending_utf8: Vec<u8> = Vec::with_capacity(8);
            let status_event = format!("pty-status-{}", pane_id_out);
            let output_event = format!("pty-output-{}", pane_id_out);

            loop {
                match reader.read(&mut buf) {
                    Ok(0) => break,
                    Ok(n) => {
                        let text = decode_utf8_streaming(&mut pending_utf8, &buf[..n]);
                        if text.is_empty() {
                            continue;
                        }
                        let _ = app_handle_out.emit(&output_event, &text);
                        let mut panes = panes_out.lock();
                        if let Some(session) = panes.get_mut(&pane_id_out) {
                            session.raw_history.push_str(&text);
                            const MAX_REPLAY_BYTES: usize = 4 * 1024 * 1024;
                            if session.raw_history.len() > MAX_REPLAY_BYTES {
                                let mut cut = session.raw_history.len() - (MAX_REPLAY_BYTES / 2);
                                while cut < session.raw_history.len() && !session.raw_history.is_char_boundary(cut) {
                                    cut += 1;
                                }
                                session.raw_history.drain(..cut);
                            }
                            if text.len() <= 16384 {
                                for line in text.lines() {
                                    if !line.trim().is_empty() {
                                        session.ring_buffer.push_back(line.to_string());
                                        if session.ring_buffer.len() > 500 {
                                            session.ring_buffer.pop_front();
                                        }
                                    }
                                }
                            }
                        }
                    }
                    Err(_) => break,
                }
            }

            let (writer, master, mut child) = {
                let mut panes = panes_out.lock();
                if let Some(session) = panes.get_mut(&pane_id_out) {
                    session.is_connected = false;
                    (
                        session.pty_writer.take(),
                        session.pty_master.take(),
                        session.pty_child.take(),
                    )
                } else {
                    (None, None, None)
                }
            };
            drop(writer);
            if let Some(ref mut c) = child {
                let _ = c.kill();
            }
            drop(master);

            let _ = app_handle_out.emit(&status_event, "disconnected");
            let exit_note = "\r\n\x1b[2m[Session disconnected]\x1b[0m\r\n";
            let _ = app_handle_out.emit(&output_event, exit_note);
        });

        Ok(true)
    }

    pub async fn write_data(&self, pane_id: &str, data: Vec<u8>) -> Result<()> {
        let mut panes = self.panes.lock();
        if let Some(session) = panes.get_mut(pane_id) {
            if let Some(ref tx) = session.remote_tx {
                let _ = tx.send(RemoteControlMsg::Data(data));
                return Ok(());
            }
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
        let mut panes = self.panes.lock();
        if let Some(session) = panes.get_mut(pane_id) {
            if session.cols == safe_cols && session.rows == safe_rows {
                return Ok(());
            }
            session.cols = safe_cols;
            session.rows = safe_rows;
            if let Some(ref tx) = session.remote_tx {
                let _ = tx.send(RemoteControlMsg::Resize(safe_cols, safe_rows));
                return Ok(());
            }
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
        let session = {
            let mut panes = self.panes.lock();
            panes.remove(pane_id)
        };
        if let Some(mut session) = session {
            if let Some(ref tx) = session.remote_tx {
                let _ = tx.send(RemoteControlMsg::Close);
            }
            // Detached OS thread: never block panes mutex, Tokio runtime, or app exit on Windows ClosePseudoConsole()
            std::thread::spawn(move || {
                drop(session.pty_writer.take());
                if let Some(ref mut child) = session.pty_child {
                    let _ = child.kill();
                }
                drop(session.pty_master.take());
            });
        }
        Ok(())
    }
}

#[allow(clippy::too_many_arguments)]
async fn run_pure_rust_ssh_session(
    app_handle: AppHandle,
    vault: Arc<VaultManager>,
    panes: Arc<Mutex<HashMap<String, PaneSession>>>,
    pane_id: String,
    host: HostConfig,
    cols: u16,
    rows: u16,
    mut remote_rx: mpsc::UnboundedReceiver<RemoteControlMsg>,
) {
    let status_event = format!("pty-status-{}", pane_id);
    let output_event = format!("pty-output-{}", pane_id);

    let keep_alive_secs = vault.get_settings().await.keep_alive_interval.max(10) as u64;
    let config = Arc::new(russh::client::Config {
        keepalive_interval: Some(Duration::from_secs(keep_alive_secs)),
        keepalive_max: 20,
        nodelay: true,
        window_size: 4 * 1024 * 1024,
        maximum_packet_size: 32768,
        ..Default::default()
    });

    let addr = format!("{}:{}", host.hostname.trim(), host.port);
    let mismatch_json = Arc::new(Mutex::new(None));
    let ssh_handler = OptermSshHandler {
        hostname: host.hostname.trim().to_string(),
        port: host.port,
        vault: vault.clone(),
        app_handle: app_handle.clone(),
        status_event: status_event.clone(),
        mismatch_json: mismatch_json.clone(),
    };
    let connect_fut = russh::client::connect(config, addr.as_str(), ssh_handler);
    let mut handle = match tokio::time::timeout(Duration::from_secs(12), connect_fut).await {
        Ok(Ok(h)) => h,
        Ok(Err(e)) => {
            if let Some(json_str) = mismatch_json.lock().take() {
                let _ = app_handle.emit(
                    &status_event,
                    format!("error:FINGERPRINT_CHANGED|{}", json_str),
                );
            } else {
                let _ = app_handle.emit(
                    &status_event,
                    format!("error:Unable to establish SSH connection to {}: {}", addr, e),
                );
            }
            cleanup_remote_session(&panes, &pane_id);
            return;
        }
        Err(_) => {
            let _ = app_handle.emit(
                &status_event,
                format!("error:Connection timed out while connecting to {}.", addr),
            );
            cleanup_remote_session(&panes, &pane_id);
            return;
        }
    };

    // Authenticate in-memory (Zero temporary .pem files on disk!)
    const STEP_TIMEOUT: Duration = Duration::from_secs(15);
    let mut authenticated = false;
    let mut last_auth_err: Option<String> = None;

    // 1. Public Key Authentication in RAM if configured
    if let Some(ref key_id) = host.private_key_id {
        if !key_id.is_empty() {
            let keys = vault.get_ssh_keys().await;
            if let Some(key_item) = keys.into_iter().find(|k| &k.id == key_id) {
                let passphrase = host
                    .passphrase
                    .as_deref()
                    .filter(|s| !s.is_empty())
                    .or_else(|| host.password.as_deref().filter(|s| !s.is_empty()));

                match russh::keys::decode_secret_key(&key_item.private_key, passphrase) {
                    Ok(priv_key) => {
                        let key_arc = Arc::new(priv_key);
                        let rsa_hash = if key_arc.algorithm().is_rsa() {
                            match tokio::time::timeout(STEP_TIMEOUT, handle.best_supported_rsa_hash()).await {
                                Ok(Ok(Some(alg))) => alg,
                                _ => Some(russh::keys::HashAlg::Sha256),
                            }
                        } else {
                            None
                        };
                        let key_with_alg = russh::keys::PrivateKeyWithHashAlg::new(key_arc.clone(), rsa_hash);
                        match tokio::time::timeout(STEP_TIMEOUT, handle.authenticate_publickey(&host.username, key_with_alg)).await {
                            Ok(Ok(russh::client::AuthResult::Success)) => {
                                authenticated = true;
                            }
                            Ok(Ok(_)) => {
                                // Fallback for legacy RSA servers if sha2-256/512 was rejected
                                if key_arc.algorithm().is_rsa() && rsa_hash.is_some() {
                                    let legacy_key = russh::keys::PrivateKeyWithHashAlg::new(key_arc, None);
                                    if let Ok(Ok(russh::client::AuthResult::Success)) =
                                        tokio::time::timeout(STEP_TIMEOUT, handle.authenticate_publickey(&host.username, legacy_key)).await
                                    {
                                        authenticated = true;
                                    }
                                }
                                if !authenticated {
                                    last_auth_err = Some(
                                        "SSH Key rejected by remote server (Permission denied). Please verify username or select the matching SSH Key.".to_string(),
                                    );
                                }
                            }
                            Ok(Err(e)) => {
                                last_auth_err = Some(format!("SSH Key authentication error: {}", e));
                            }
                            Err(_) => {
                                last_auth_err = Some("SSH Key authentication timed out while waiting for server response.".to_string());
                            }
                        }
                    }
                    Err(e) => {
                        last_auth_err = Some(format!(
                            "Failed to decode SSH Private Key (invalid format or passphrase required): {}",
                            e
                        ));
                    }
                }
            } else {
                last_auth_err = Some("Configured SSH Key was not found in Vault.".to_string());
            }
        }
    }

    // 2. Password or Keyboard-Interactive Authentication in RAM
    if !authenticated {
        if let Some(ref pwd) = host.password {
            if !pwd.is_empty() {
                match tokio::time::timeout(STEP_TIMEOUT, handle.authenticate_password(&host.username, pwd)).await {
                    Ok(Ok(russh::client::AuthResult::Success)) => {
                        authenticated = true;
                    }
                    Err(_) => {
                        last_auth_err = Some("Password authentication timed out while waiting for server response.".to_string());
                    }
                    _ => {
                        if let Ok(Ok(mut resp)) =
                            tokio::time::timeout(STEP_TIMEOUT, handle.authenticate_keyboard_interactive_start(&host.username, None::<String>)).await
                        {
                            for _ in 0..3 {
                                match resp {
                                    russh::client::KeyboardInteractiveAuthResponse::Success => {
                                        authenticated = true;
                                        break;
                                    }
                                    russh::client::KeyboardInteractiveAuthResponse::Failure { .. } => {
                                        break;
                                    }
                                    russh::client::KeyboardInteractiveAuthResponse::InfoRequest { prompts, .. } => {
                                        let answers = vec![pwd.clone(); prompts.len()];
                                        match tokio::time::timeout(STEP_TIMEOUT, handle.authenticate_keyboard_interactive_respond(answers)).await {
                                            Ok(Ok(next_resp)) => resp = next_resp,
                                            _ => break,
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                if !authenticated && last_auth_err.is_none() {
                    last_auth_err = Some(
                        "Authentication failed (Wrong Password / Username). Please check your credentials and retry."
                            .to_string(),
                    );
                }
            }
        }
    }

    if !authenticated {
        let msg = last_auth_err.unwrap_or_else(|| {
            "Authentication failed (Permission denied). Please select a valid SSH Key or enter your password.".to_string()
        });
        let _ = app_handle.emit(&status_event, format!("error:{}", msg));
        cleanup_remote_session(&panes, &pane_id);
        return;
    }

    // Open interactive SSH session channel
    let mut channel = match tokio::time::timeout(STEP_TIMEOUT, handle.channel_open_session()).await {
        Ok(Ok(c)) => c,
        Ok(Err(e)) => {
            let _ = app_handle.emit(&status_event, format!("error:Failed to open SSH session channel: {}", e));
            cleanup_remote_session(&panes, &pane_id);
            return;
        }
        Err(_) => {
            let _ = app_handle.emit(&status_event, "error:Timed out opening SSH session channel.");
            cleanup_remote_session(&panes, &pane_id);
            return;
        }
    };

    // Request xterm-256color PTY with exact dimensions
    let pixel_width = (cols as u32) * 9;
    let pixel_height = (rows as u32) * 18;
    match tokio::time::timeout(
        STEP_TIMEOUT,
        channel.request_pty(false, "xterm-256color", cols as u32, rows as u32, pixel_width, pixel_height, &[]),
    )
    .await
    {
        Ok(Ok(())) => {}
        Ok(Err(e)) => {
            let _ = app_handle.emit(&status_event, format!("error:Failed to allocate remote PTY: {}", e));
            cleanup_remote_session(&panes, &pane_id);
            return;
        }
        Err(_) => {
            let _ = app_handle.emit(&status_event, "error:Timed out allocating remote PTY.");
            cleanup_remote_session(&panes, &pane_id);
            return;
        }
    }

    let _ = tokio::time::timeout(Duration::from_secs(3), channel.set_env(false, "COLORTERM", "truecolor")).await;

    // Request interactive shell
    match tokio::time::timeout(STEP_TIMEOUT, channel.request_shell(true)).await {
        Ok(Ok(())) => {}
        Ok(Err(e)) => {
            let _ = app_handle.emit(&status_event, format!("error:Failed to start remote shell: {}", e));
            cleanup_remote_session(&panes, &pane_id);
            return;
        }
        Err(_) => {
            let _ = app_handle.emit(&status_event, "error:Timed out starting remote interactive shell.");
            cleanup_remote_session(&panes, &pane_id);
            return;
        }
    }

    if let Some(ref script) = host.startup_script {
        let trimmed = script.trim();
        if !trimmed.is_empty() {
            let mut cmd_bytes = trimmed.as_bytes().to_vec();
            cmd_bytes.push(b'\r');
            let _ = channel.data(&cmd_bytes[..]).await;
        }
    }

    let needs_os_detect = host.os_distro.is_none()
        || host.os_distro.as_deref() == Some("")
        || host.os_distro.as_deref() == Some("linux");
    let mut os_detected = !needs_os_detect;
    let mut has_confirmed_connected = false;
    let mut pending_utf8: Vec<u8> = Vec::with_capacity(8);

    // Safety fallback timer: if the remote server has a silent prompt without newline/banner, lift overlay after 800ms once authenticated & shell granted
    let mut fallback_timer = Box::pin(tokio::time::sleep(Duration::from_millis(800)));
    let mut fallback_fired = false;

    // Adaptive PTY IPC micro-batching: 0ms latency on interactive input, 6ms/32KB coalescing under flood
    let mut emit_buf = String::new();
    let mut last_emit = std::time::Instant::now() - Duration::from_millis(20);
    let mut emit_timer = Box::pin(tokio::time::sleep(Duration::from_millis(6)));
    let mut emit_timer_armed = false;

    loop {
        tokio::select! {
            _ = &mut fallback_timer, if !has_confirmed_connected && !fallback_fired => {
                fallback_fired = true;
                has_confirmed_connected = true;
                let _ = app_handle.emit(&status_event, "connected");
            }
            _ = &mut emit_timer, if emit_timer_armed => {
                emit_timer_armed = false;
                if !emit_buf.is_empty() {
                    let _ = app_handle.emit(&output_event, &emit_buf);
                    emit_buf.clear();
                    last_emit = std::time::Instant::now();
                }
            }
            ctrl = remote_rx.recv() => {
                match ctrl {
                    Some(RemoteControlMsg::Data(bytes)) => {
                        if channel.data(&bytes[..]).await.is_err() {
                            break;
                        }
                    }
                    Some(RemoteControlMsg::Resize(c, r)) => {
                        let pw = (c as u32) * 9;
                        let ph = (r as u32) * 18;
                        let _ = channel.window_change(c as u32, r as u32, pw, ph).await;
                    }
                    Some(RemoteControlMsg::Close) | None => {
                        let _ = channel.close().await;
                        break;
                    }
                }
            }
            msg = channel.wait() => {
                match msg {
                    Some(russh::ChannelMsg::Data { ref data }) | Some(russh::ChannelMsg::ExtendedData { ref data, .. }) => {
                        let text = decode_utf8_streaming(&mut pending_utf8, data);
                        if text.is_empty() {
                            continue;
                        }

                        // Adaptive IPC emit: immediate on idle/interactive, coalesced under burst flood
                        if emit_buf.is_empty() && last_emit.elapsed() >= Duration::from_millis(8) {
                            let _ = app_handle.emit(&output_event, &text);
                            last_emit = std::time::Instant::now();
                        } else {
                            emit_buf.push_str(&text);
                            if emit_buf.len() >= 32768 {
                                emit_timer_armed = false;
                                let _ = app_handle.emit(&output_event, &emit_buf);
                                emit_buf.clear();
                                last_emit = std::time::Instant::now();
                            } else if !emit_timer_armed {
                                emit_timer = Box::pin(tokio::time::sleep(Duration::from_millis(6)));
                                emit_timer_armed = true;
                            }
                        }

                        // Lift connecting overlay as soon as the first real characters from the authenticated remote shell arrive
                        if !has_confirmed_connected {
                            let clean = strip_ansi_codes(&text);
                            if !clean.trim().is_empty() {
                                has_confirmed_connected = true;
                                let _ = app_handle.emit(&status_event, "connected");
                            }
                        }

                        // Passive zero-overhead OS distro detection from MOTD / Banner / Prompt
                        if !os_detected {
                            if let Some(distro_str) = detect_distro_from_banner(&text) {
                                os_detected = true;
                                let d_owned = distro_str.to_string();
                                let hid = host.id.clone();
                                let v = vault.clone();
                                let app = app_handle.clone();
                                tokio::spawn(async move {
                                    let _ = v.update_host_os_distro(&hid, &d_owned).await;
                                    let _ = app.emit(
                                        "host-os-updated",
                                        serde_json::json!({
                                            "hostId": hid,
                                            "osDistro": d_owned
                                        }),
                                    );
                                });
                            }
                        }

                        // Fast non-blocking ring buffer update
                        {
                            let mut locked = panes.lock();
                            if let Some(session) = locked.get_mut(&pane_id) {
                                session.is_connected = true;
                                session.raw_history.push_str(&text);
                                const MAX_REPLAY_BYTES: usize = 4 * 1024 * 1024;
                                if session.raw_history.len() > MAX_REPLAY_BYTES {
                                    let mut cut = session.raw_history.len() - (MAX_REPLAY_BYTES / 2);
                                    while cut < session.raw_history.len() && !session.raw_history.is_char_boundary(cut) {
                                        cut += 1;
                                    }
                                    session.raw_history.drain(..cut);
                                }
                                if text.len() <= 16384 {
                                    for line in text.lines() {
                                        if !line.trim().is_empty() {
                                            session.ring_buffer.push_back(line.to_string());
                                            if session.ring_buffer.len() > 500 {
                                                session.ring_buffer.pop_front();
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    Some(russh::ChannelMsg::Eof) | Some(russh::ChannelMsg::Close) | None => {
                        break;
                    }
                    _ => {}
                }
            }
        }
    }

    if !emit_buf.is_empty() {
        let _ = app_handle.emit(&output_event, &emit_buf);
        emit_buf.clear();
    }

    let _ = handle
        .disconnect(russh::Disconnect::ByApplication, "Session closed", "en")
        .await;
    cleanup_remote_session(&panes, &pane_id);
    let _ = app_handle.emit(&status_event, "disconnected");
    let exit_note = "\r\n\x1b[2m[Session disconnected]\x1b[0m\r\n";
    let _ = app_handle.emit(&output_event, exit_note);
}

fn cleanup_remote_session(panes: &Arc<Mutex<HashMap<String, PaneSession>>>, pane_id: &str) {
    let mut locked = panes.lock();
    if let Some(session) = locked.get_mut(pane_id) {
        session.is_connected = false;
        session.remote_tx = None;
    }
}

fn strip_ansi_codes(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    let mut chars = input.chars().peekable();
    while let Some(c) = chars.next() {
        if c == '\x1b' {
            match chars.peek() {
                Some(&'[') => {
                    chars.next();
                    while let Some(&nc) = chars.peek() {
                        chars.next();
                        if ('@'..='~').contains(&nc) {
                            break;
                        }
                    }
                }
                Some(&']') => {
                    chars.next();
                    while let Some(&nc) = chars.peek() {
                        chars.next();
                        if nc == '\x07' {
                            break;
                        }
                        if nc == '\x1b' && chars.peek() == Some(&'\\') {
                            chars.next();
                            break;
                        }
                    }
                }
                Some(_) => {
                    chars.next();
                }
                None => {}
            }
        } else if !c.is_control() || c == '\n' || c == '\r' || c == '\t' {
            out.push(c);
        }
    }
    out
}

fn decode_utf8_streaming(pending: &mut Vec<u8>, chunk: &[u8]) -> String {
    if pending.is_empty() {
        if let Ok(valid) = std::str::from_utf8(chunk) {
            return valid.to_string();
        }
    }
    pending.extend_from_slice(chunk);
    let mut out = String::with_capacity(pending.len());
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

fn detect_distro_from_banner(text: &str) -> Option<&'static str> {
    let lower = text.to_lowercase();
    if lower.contains("ubuntu") {
        Some("ubuntu")
    } else if lower.contains("debian") {
        Some("debian")
    } else if lower.contains("kali") {
        Some("kali")
    } else if lower.contains("fedora") {
        Some("fedora")
    } else if lower.contains("centos") {
        Some("centos")
    } else if lower.contains("rocky") || lower.contains("almalinux") || lower.contains("red hat") || lower.contains("rhel") {
        Some("rhel")
    } else if lower.contains("arch") || lower.contains("manjaro") {
        Some("arch")
    } else if lower.contains("alpine") {
        Some("alpine")
    } else if lower.contains("opensuse") || lower.contains("suse") {
        Some("suse")
    } else if lower.contains("freebsd") {
        Some("freebsd")
    } else if lower.contains("raspbian") || lower.contains("raspberry") {
        Some("raspberry")
    } else if lower.contains("proxmox") || lower.contains("pve") {
        Some("proxmox")
    } else if lower.contains("amzn") || lower.contains("amazon linux") {
        Some("amazon")
    } else if lower.contains("darwin") || lower.contains("macos") {
        Some("macos")
    } else {
        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_local_pty_spawns_and_outputs_and_closes_cleanly() {
        let pty_system = native_pty_system();
        let pair = pty_system
            .openpty(PtySize {
                rows: 24,
                cols: 80,
                pixel_width: 0,
                pixel_height: 0,
            })
            .expect("openpty should succeed");

        #[cfg(target_os = "windows")]
        let mut cmd = {
            let mut c = CommandBuilder::new("cmd.exe");
            c.args(["/C", "echo OPTERM_PTY_OK"]);
            c
        };
        #[cfg(not(target_os = "windows"))]
        let mut cmd = {
            let mut c = CommandBuilder::new("/bin/sh");
            c.args(["-c", "echo OPTERM_PTY_OK"]);
            c
        };
        cmd.env("TERM", "xterm-256color");

        let mut child = pair.slave.spawn_command(cmd).expect("spawn_command should succeed");
        drop(pair.slave);

        let mut reader = pair.master.try_clone_reader().expect("try_clone_reader");
        let mut writer = pair.master.take_writer().expect("take_writer");
        // Windows ConPTY with PSEUDOCONSOLE_INHERIT_CURSOR waits for CPR reply (\x1b[1;1R) to unblock stdout
        let _ = writer.write_all(b"\x1b[1;1R");
        let _ = writer.flush();

        let (tx, rx) = std::sync::mpsc::channel();
        std::thread::spawn(move || {
            let mut buf = [0u8; 4096];
            let mut collected = String::new();
            let mut sent = false;
            while let Ok(n) = reader.read(&mut buf) {
                if n == 0 {
                    break;
                }
                collected.push_str(&String::from_utf8_lossy(&buf[..n]));
                if !sent && collected.contains("OPTERM_PTY_OK") {
                    sent = true;
                    let _ = tx.send(collected.clone());
                }
            }
            if !sent {
                let _ = tx.send(collected);
            }
        });

        let out = rx
            .recv_timeout(Duration::from_secs(5))
            .expect("PTY should emit output within 5s");
        assert!(out.contains("OPTERM_PTY_OK"), "unexpected PTY output: {}", out);

        drop(writer);
        let _ = child.kill();
        std::thread::spawn(move || {
            drop(pair.master);
        });
    }
}
