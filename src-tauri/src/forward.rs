use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};
use tokio::sync::{broadcast, RwLock};
use anyhow::{bail, Context, Result};
use serde::Serialize;
use tauri::{AppHandle, Emitter};

use crate::vault::VaultManager;

#[derive(Debug, Clone, Serialize)]
pub struct PortForwardStatsPayload {
    #[serde(rename = "ruleId")]
    pub rule_id: String,
    #[serde(rename = "bytesSent")]
    pub bytes_sent: u64,
    #[serde(rename = "bytesReceived")]
    pub bytes_received: u64,
    #[serde(rename = "bytesTransferred")]
    pub bytes_transferred: u64,
}

pub struct ActiveForwardTunnel {
    pub rule_id: String,
    pub cancel_tx: broadcast::Sender<()>,
    pub tx_bytes: Arc<AtomicU64>,
    pub rx_bytes: Arc<AtomicU64>,
    pub task_handle: tokio::task::JoinHandle<()>,
}

pub struct ForwardManager {
    vault: Arc<VaultManager>,
    app_handle: Option<AppHandle>,
    active_tunnels: Arc<RwLock<HashMap<String, ActiveForwardTunnel>>>,
}

async fn pipe_with_meter(
    mut stream_a: TcpStream,
    mut stream_b: TcpStream,
    tx_counter: Arc<AtomicU64>,
    rx_counter: Arc<AtomicU64>,
) {
    let (mut a_read, mut a_write) = stream_a.split();
    let (mut b_read, mut b_write) = stream_b.split();

    let a_to_b = async {
        let mut buf = [0u8; 16384];
        loop {
            match a_read.read(&mut buf).await {
                Ok(0) => {
                    let _ = b_write.shutdown().await;
                    break;
                }
                Ok(n) => {
                    if b_write.write_all(&buf[..n]).await.is_err() {
                        break;
                    }
                    tx_counter.fetch_add(n as u64, Ordering::Relaxed);
                }
                Err(_) => break,
            }
        }
    };

    let b_to_a = async {
        let mut buf = [0u8; 16384];
        loop {
            match b_read.read(&mut buf).await {
                Ok(0) => {
                    let _ = a_write.shutdown().await;
                    break;
                }
                Ok(n) => {
                    if a_write.write_all(&buf[..n]).await.is_err() {
                        break;
                    }
                    rx_counter.fetch_add(n as u64, Ordering::Relaxed);
                }
                Err(_) => break,
            }
        }
    };

    tokio::join!(a_to_b, b_to_a);
}

impl ForwardManager {
    pub fn new(vault: Arc<VaultManager>, app_handle: Option<AppHandle>) -> Self {
        Self {
            vault,
            app_handle,
            active_tunnels: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    pub async fn start_tunnel(&self, rule_id: &str) -> Result<()> {
        // Stop existing tunnel if already running
        let existing_handle = {
            let mut lock = self.active_tunnels.write().await;
            if let Some(existing) = lock.remove(rule_id) {
                let _ = existing.cancel_tx.send(());
                Some(existing.task_handle)
            } else {
                None
            }
        };
        if let Some(handle) = existing_handle {
            let _ = tokio::time::timeout(std::time::Duration::from_millis(1000), handle).await;
        }

        let rules = self.vault.get_port_forwards().await;
        let r = rules
            .into_iter()
            .find(|rule| rule.id == rule_id)
            .with_context(|| format!("Port forward rule '{}' not found", rule_id))?;

        let hosts = self.vault.get_hosts().await;
        let host = hosts
            .into_iter()
            .find(|h| h.id == r.host_id)
            .with_context(|| format!("Target host for tunnel '{}' not found in SQLite Vault", r.name))?;

        // Allocate an ephemeral loopback port for metered proxying
        let ephemeral_listener = TcpListener::bind("127.0.0.1:0")
            .await
            .context("Failed to allocate ephemeral port for tunnel metering")?;
        let ephemeral_port = ephemeral_listener.local_addr()?.port();

        // For local (-L) and dynamic (-D), bind the user-facing local_port first
        // so we own it and fail fast if already in use.
        let mut user_listener: Option<TcpListener> = None;
        let mut remote_proxy_listener: Option<TcpListener> = None;

        match r.forward_type.as_str() {
            "remote" => {
                // Keep ephemeral_listener bound: ssh -R will connect to 127.0.0.1:ephemeral_port
                remote_proxy_listener = Some(ephemeral_listener);
            }
            _ => {
                let listener = TcpListener::bind(format!("127.0.0.1:{}", r.local_port))
                    .await
                    .with_context(|| format!("Local port {} is already in use", r.local_port))?;
                user_listener = Some(listener);
                // Drop ephemeral_listener so ssh can bind 127.0.0.1:ephemeral_port
                drop(ephemeral_listener);
            }
        }

        #[cfg(target_os = "windows")]
        let mut cmd = {
            let ssh_path = if std::path::Path::new("C:\\Windows\\System32\\OpenSSH\\ssh.exe").exists() {
                "C:\\Windows\\System32\\OpenSSH\\ssh.exe"
            } else if std::path::Path::new("C:\\Program Files\\Git\\usr\\bin\\ssh.exe").exists() {
                "C:\\Program Files\\Git\\usr\\bin\\ssh.exe"
            } else {
                "ssh"
            };
            let mut c = tokio::process::Command::new(ssh_path);
            c.creation_flags(0x08000000); // CREATE_NO_WINDOW
            c
        };

        #[cfg(not(target_os = "windows"))]
        let mut cmd = tokio::process::Command::new("ssh");

        cmd.arg("-N")
            .arg("-p")
            .arg(host.port.to_string())
            .arg("-o")
            .arg("ExitOnForwardFailure=yes")
            .arg("-o")
            .arg("StrictHostKeyChecking=accept-new")
            .arg("-o")
            .arg("ConnectTimeout=10")
            .arg("-o")
            .arg("GSSAPIAuthentication=no")
            .arg("-o")
            .arg("IPQoS=lowdelay")
            .arg("-o")
            .arg("ServerAliveInterval=15")
            .arg("-o")
            .arg("ServerAliveCountMax=20")
            .arg("-o")
            .arg("TCPKeepAlive=yes");

        match r.forward_type.as_str() {
            "remote" => {
                cmd.arg("-R").arg(format!(
                    "{}:127.0.0.1:{}",
                    r.remote_port, ephemeral_port
                ));
            }
            "dynamic" => {
                cmd.arg("-D").arg(format!("127.0.0.1:{}", ephemeral_port));
            }
            _ => {
                // Default: local (-L)
                cmd.arg("-L").arg(format!(
                    "127.0.0.1:{}:{}:{}",
                    ephemeral_port, r.remote_host, r.remote_port
                ));
            }
        }

        let mut temp_key_file: Option<std::path::PathBuf> = None;

        if let Some(ref key_id) = host.private_key_id {
            if !key_id.is_empty() {
                let keys = self.vault.get_ssh_keys().await;
                if let Some(key_item) = keys.into_iter().find(|k| &k.id == key_id) {
                    if let Some(tmp_path) = self.vault.write_secure_temp_key("opterm_fwd_key", &key_item.private_key).await {
                        let normalized_path = tmp_path.to_string_lossy().replace('\\', "/");
                        cmd.arg("-i").arg(normalized_path);
                        cmd.arg("-o").arg("IdentitiesOnly=yes");
                        temp_key_file = Some(tmp_path);
                    }
                }
            }
        }

        let secret_to_feed = host
            .password
            .as_ref()
            .filter(|s| !s.is_empty())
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
                cmd.arg("-o")
                    .arg("PreferredAuthentications=publickey,password,keyboard-interactive");
            }
        } else {
            cmd.arg("-o").arg("BatchMode=yes");
        }

        let clean_user = host.username.trim();
        let clean_host = host.hostname.trim();
        if clean_user.starts_with('-')
            || clean_host.starts_with('-')
            || clean_user.chars().any(char::is_whitespace)
            || clean_host.chars().any(char::is_whitespace)
        {
            bail!("Invalid SSH username or hostname");
        }

        cmd.arg("--").arg(format!("{}@{}", clean_user, clean_host));
        cmd.stdin(std::process::Stdio::null());
        cmd.stdout(std::process::Stdio::piped());
        cmd.stderr(std::process::Stdio::piped());

        let mut child = cmd
            .spawn()
            .with_context(|| format!("Failed to spawn SSH tunnel for {}", r.name))?;

        // Give the SSH handshake & port bind a short window to verify it didn't immediately fail
        tokio::time::sleep(std::time::Duration::from_millis(1200)).await;

        if let Ok(Some(exit_status)) = child.try_wait() {
            let mut err_buf = String::new();
            if let Some(mut stderr) = child.stderr.take() {
                let _ = stderr.read_to_string(&mut err_buf).await;
            }
            if let Some(p) = temp_key_file {
                let _ = tokio::fs::remove_file(p).await;
            }
            let _ = self.vault.toggle_port_forward(rule_id, false).await;
            bail!(
                "SSH Tunnel '{}' exited immediately ({}): {}",
                r.name,
                exit_status,
                err_buf.trim()
            );
        }

        let (cancel_tx, mut cancel_rx) = broadcast::channel::<()>(1);
        let tx_bytes = Arc::new(AtomicU64::new(0));
        let rx_bytes = Arc::new(AtomicU64::new(0));

        self.vault.toggle_port_forward(rule_id, true).await?;
        let _ = self.vault.update_port_forward_bytes(rule_id, 0, 0).await;

        let rid = rule_id.to_string();
        let vault_clone = self.vault.clone();
        let active_tunnels_clone = self.active_tunnels.clone();
        let app_handle_clone = self.app_handle.clone();
        let tx_clone = tx_bytes.clone();
        let rx_clone = rx_bytes.clone();
        let remote_host = r.remote_host.clone();
        let local_port = r.local_port;
        let mut proxy_cancel_rx = cancel_tx.subscribe();
        let mut stats_cancel_rx = cancel_tx.subscribe();
        let cancel_tx_for_wait = cancel_tx.clone();

        // Spawn TCP metering proxy loop
        tokio::spawn(async move {
            if let Some(listener) = user_listener {
                let target_addr = format!("127.0.0.1:{}", ephemeral_port);
                loop {
                    tokio::select! {
                        _ = proxy_cancel_rx.recv() => break,
                        res = listener.accept() => {
                            if let Ok((client_stream, _)) = res {
                                let target = target_addr.clone();
                                let txc = tx_clone.clone();
                                let rxc = rx_clone.clone();
                                tokio::spawn(async move {
                                    if let Ok(ssh_stream) = TcpStream::connect(&target).await {
                                        pipe_with_meter(client_stream, ssh_stream, txc, rxc).await;
                                    }
                                });
                            } else {
                                break;
                            }
                        }
                    }
                }
            } else if let Some(listener) = remote_proxy_listener {
                let target_addr = format!("{}:{}", remote_host, local_port);
                loop {
                    tokio::select! {
                        _ = proxy_cancel_rx.recv() => break,
                        res = listener.accept() => {
                            if let Ok((ssh_stream, _)) = res {
                                let target = target_addr.clone();
                                let txc = tx_clone.clone();
                                let rxc = rx_clone.clone();
                                tokio::spawn(async move {
                                    if let Ok(local_stream) = TcpStream::connect(&target).await {
                                        pipe_with_meter(local_stream, ssh_stream, txc, rxc).await;
                                    }
                                });
                            } else {
                                break;
                            }
                        }
                    }
                }
            }
        });

        // Spawn live RX/TX telemetry emitter (every 500ms while traffic changes)
        let rid_stats = rid.clone();
        let tx_stats = tx_bytes.clone();
        let rx_stats = rx_bytes.clone();
        let vault_stats = self.vault.clone();
        let app_handle_stats = self.app_handle.clone();
        tokio::spawn(async move {
            let mut last_tx = 0u64;
            let mut last_rx = 0u64;
            let mut interval = tokio::time::interval(std::time::Duration::from_millis(500));
            loop {
                tokio::select! {
                    _ = stats_cancel_rx.recv() => break,
                    _ = interval.tick() => {
                        let cur_tx = tx_stats.load(Ordering::Relaxed);
                        let cur_rx = rx_stats.load(Ordering::Relaxed);
                        if cur_tx != last_tx || cur_rx != last_rx {
                            last_tx = cur_tx;
                            last_rx = cur_rx;
                            let _ = vault_stats.update_port_forward_bytes(&rid_stats, cur_tx, cur_rx).await;
                            if let Some(ref handle) = app_handle_stats {
                                let _ = handle.emit("port-forward-stats", PortForwardStatsPayload {
                                    rule_id: rid_stats.clone(),
                                    bytes_sent: cur_tx,
                                    bytes_received: cur_rx,
                                    bytes_transferred: cur_tx.saturating_add(cur_rx),
                                });
                            }
                        }
                    }
                }
            }
        });

        let tx_final = tx_bytes.clone();
        let rx_final = rx_bytes.clone();

        let task_handle = tokio::spawn(async move {
            tokio::select! {
                _ = cancel_rx.recv() => {
                    let _ = child.kill().await;
                    let _ = child.wait().await;
                }
                _ = child.wait() => {
                    let _ = cancel_tx_for_wait.send(());
                }
            }
            if let Some(p) = temp_key_file {
                let _ = tokio::fs::remove_file(p).await;
            }
            let final_tx = tx_final.load(Ordering::Relaxed);
            let final_rx = rx_final.load(Ordering::Relaxed);
            let _ = vault_clone.update_port_forward_bytes(&rid, final_tx, final_rx).await;
            let _ = vault_clone.toggle_port_forward(&rid, false).await;
            {
                let mut lock = active_tunnels_clone.write().await;
                lock.remove(&rid);
            }
            if let Some(ref handle) = app_handle_clone {
                let _ = handle.emit("port-forward-stats", PortForwardStatsPayload {
                    rule_id: rid.clone(),
                    bytes_sent: final_tx,
                    bytes_received: final_rx,
                    bytes_transferred: final_tx.saturating_add(final_rx),
                });
                let _ = handle.emit("port-forward-stopped", rid);
            }
        });

        let active = ActiveForwardTunnel {
            rule_id: rule_id.to_string(),
            cancel_tx,
            tx_bytes,
            rx_bytes,
            task_handle,
        };

        {
            let mut lock = self.active_tunnels.write().await;
            lock.insert(rule_id.to_string(), active);
        }

        Ok(())
    }

    pub async fn stop_tunnel(&self, rule_id: &str) -> Result<()> {
        let handle = {
            let mut lock = self.active_tunnels.write().await;
            if let Some(active) = lock.remove(rule_id) {
                let _ = active.cancel_tx.send(());
                Some(active.task_handle)
            } else {
                None
            }
        };
        if let Some(h) = handle {
            let _ = tokio::time::timeout(std::time::Duration::from_millis(1500), h).await;
        }
        self.vault.toggle_port_forward(rule_id, false).await?;
        Ok(())
    }

    pub async fn stop_all_tunnels(&self) {
        let handles: Vec<tokio::task::JoinHandle<()>> = {
            let mut lock = self.active_tunnels.write().await;
            lock.drain()
                .map(|(_, active)| {
                    let _ = active.cancel_tx.send(());
                    active.task_handle
                })
                .collect()
        };
        for h in handles {
            let _ = tokio::time::timeout(std::time::Duration::from_millis(1000), h).await;
        }
        let _ = self.vault.reset_all_port_forwards().await;
    }
}
