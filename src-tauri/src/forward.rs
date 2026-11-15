use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::{broadcast, RwLock};
use tokio::io::AsyncReadExt;
use anyhow::{bail, Context, Result};

use crate::vault::VaultManager;

pub struct ActiveForwardTunnel {
    pub rule_id: String,
    pub cancel_tx: broadcast::Sender<()>,
}

pub struct ForwardManager {
    vault: Arc<VaultManager>,
    active_tunnels: Arc<RwLock<HashMap<String, ActiveForwardTunnel>>>,
}

impl ForwardManager {
    pub fn new(vault: Arc<VaultManager>) -> Self {
        Self {
            vault,
            active_tunnels: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    pub async fn start_tunnel(&self, rule_id: &str) -> Result<()> {
        // Stop existing tunnel if already running
        {
            let mut lock = self.active_tunnels.write().await;
            if let Some(existing) = lock.remove(rule_id) {
                let _ = existing.cancel_tx.send(());
            }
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

        #[cfg(target_os = "windows")]
        let mut cmd = {
            let ssh_path = if std::path::Path::new("C:\\Program Files\\Git\\usr\\bin\\ssh.exe").exists() {
                "C:\\Program Files\\Git\\usr\\bin\\ssh.exe"
            } else if std::path::Path::new("C:\\Windows\\System32\\OpenSSH\\ssh.exe").exists() {
                "C:\\Windows\\System32\\OpenSSH\\ssh.exe"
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
            .arg("ConnectTimeout=15")
            .arg("-o")
            .arg("ServerAliveInterval=15")
            .arg("-o")
            .arg("ServerAliveCountMax=20")
            .arg("-o")
            .arg("TCPKeepAlive=yes");

        match r.forward_type.as_str() {
            "remote" => {
                cmd.arg("-R").arg(format!(
                    "{}:{}:{}",
                    r.remote_port, r.remote_host, r.local_port
                ));
            }
            "dynamic" => {
                cmd.arg("-D").arg(format!("127.0.0.1:{}", r.local_port));
            }
            _ => {
                // Default: local (-L)
                cmd.arg("-L").arg(format!(
                    "127.0.0.1:{}:{}:{}",
                    r.local_port, r.remote_host, r.remote_port
                ));
            }
        }

        let mut temp_key_file: Option<std::path::PathBuf> = None;

        if let Some(ref key_id) = host.private_key_id {
            if !key_id.is_empty() {
                let keys = self.vault.get_ssh_keys().await;
                if let Some(key_item) = keys.into_iter().find(|k| &k.id == key_id) {
                    let tmp_path = std::env::temp_dir()
                        .join(format!("opterm_fwd_key_{}.pem", uuid::Uuid::new_v4()));
                    let mut key_content = key_item.private_key.clone();
                    if !key_content.ends_with('\n') {
                        key_content.push('\n');
                    }
                    if tokio::fs::write(&tmp_path, key_content.as_bytes()).await.is_ok() {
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

        cmd.arg(format!("{}@{}", host.username, host.hostname));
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
        let active = ActiveForwardTunnel {
            rule_id: rule_id.to_string(),
            cancel_tx,
        };

        {
            let mut lock = self.active_tunnels.write().await;
            lock.insert(rule_id.to_string(), active);
        }

        self.vault.toggle_port_forward(rule_id, true).await?;

        let rid = rule_id.to_string();
        let vault_clone = self.vault.clone();
        let active_tunnels_clone = self.active_tunnels.clone();

        tokio::spawn(async move {
            tokio::select! {
                _ = cancel_rx.recv() => {
                    let _ = child.kill().await;
                }
                _ = child.wait() => {}
            }
            if let Some(p) = temp_key_file {
                let _ = tokio::fs::remove_file(p).await;
            }
            {
                let mut lock = active_tunnels_clone.write().await;
                lock.remove(&rid);
            }
            let _ = vault_clone.toggle_port_forward(&rid, false).await;
        });

        Ok(())
    }

    pub async fn stop_tunnel(&self, rule_id: &str) -> Result<()> {
        let mut lock = self.active_tunnels.write().await;
        if let Some(active) = lock.remove(rule_id) {
            let _ = active.cancel_tx.send(());
        }
        self.vault.toggle_port_forward(rule_id, false).await?;
        Ok(())
    }
}
