use std::sync::Arc;
use anyhow::{bail, Context, Result};
use base64::prelude::*;
use tauri::{AppHandle, Emitter};
use tokio::io::AsyncWriteExt;

use crate::models::{HostConfig, SftpItem, SftpProgressPayload};
use crate::vault::VaultManager;

pub struct SftpManager {
    vault: Arc<VaultManager>,
    app_handle: Option<AppHandle>,
}

fn shell_escape(s: &str) -> String {
    format!("'{}'", s.replace('\'', "'\\''"))
}

impl SftpManager {
    pub fn new(vault: Arc<VaultManager>, app_handle: Option<AppHandle>) -> Self {
        Self { vault, app_handle }
    }

    pub fn emit_progress(&self, payload: SftpProgressPayload) {
        if let Some(ref handle) = self.app_handle {
            let _ = handle.emit("sftp-progress", payload);
        }
    }

    fn is_local_source(host_id: &str) -> bool {
        host_id.is_empty()
            || host_id == "local"
            || host_id == "host-local"
            || host_id.starts_with("local-")
    }

    async fn get_host_config(&self, host_id: &str) -> Result<HostConfig> {
        let hosts = self.vault.get_hosts().await;
        hosts
            .into_iter()
            .find(|h| h.id == host_id)
            .with_context(|| format!("Host '{}' not found in SQLite Vault", host_id))
    }

    async fn build_ssh_command(
        &self,
        host: &HostConfig,
    ) -> Result<(tokio::process::Command, Option<std::path::PathBuf>)> {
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

        cmd.arg("-p")
            .arg(host.port.to_string())
            .arg("-o")
            .arg("StrictHostKeyChecking=accept-new")
            .arg("-o")
            .arg("ConnectTimeout=10")
            .arg("-o")
            .arg("GSSAPIAuthentication=no")
            .arg("-o")
            .arg("Compression=no")
            .arg("-o")
            .arg("IPQoS=lowdelay")
            .arg("-o")
            .arg("ServerAliveInterval=15")
            .arg("-o")
            .arg("ServerAliveCountMax=6");

        let mut temp_key_file: Option<std::path::PathBuf> = None;

        if let Some(ref key_id) = host.private_key_id {
            if !key_id.is_empty() {
                let keys = self.vault.get_ssh_keys().await;
                if let Some(key_item) = keys.into_iter().find(|k| &k.id == key_id) {
                    if let Some(tmp_path) = self.vault.write_secure_temp_key("opterm_sftp_key", &key_item.private_key).await {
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

        let target = format!("{}@{}", clean_user, clean_host);
        cmd.arg("--").arg(target);

        Ok((cmd, temp_key_file))
    }

    async fn exec_remote(&self, host_id: &str, remote_cmd: &str) -> Result<Vec<u8>> {
        let host = self.get_host_config(host_id).await?;
        let (mut cmd, temp_key) = self.build_ssh_command(&host).await?;
        cmd.arg(remote_cmd);
        cmd.stdin(std::process::Stdio::null());
        cmd.stdout(std::process::Stdio::piped());
        cmd.stderr(std::process::Stdio::piped());

        let output_res = cmd.output().await;
        if let Some(p) = temp_key {
            let _ = tokio::fs::remove_file(p).await;
        }

        let output = output_res.context("Failed to execute SSH SFTP command")?;
        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
            bail!(
                "Remote SFTP error on {} ({}): {}",
                host.name,
                host.hostname,
                if stderr.is_empty() {
                    format!("exit status {}", output.status)
                } else {
                    stderr
                }
            );
        }

        Ok(output.stdout)
    }

    async fn exec_remote_with_stdin(
        &self,
        host_id: &str,
        remote_cmd: &str,
        input_bytes: &[u8],
        progress_cb: Option<Box<dyn Fn(u64) + Send + Sync>>,
    ) -> Result<()> {
        let host = self.get_host_config(host_id).await?;
        let (mut cmd, temp_key) = self.build_ssh_command(&host).await?;
        cmd.arg(remote_cmd);
        cmd.stdin(std::process::Stdio::piped());
        cmd.stdout(std::process::Stdio::piped());
        cmd.stderr(std::process::Stdio::piped());

        let mut child = cmd.spawn().context("Failed to spawn SSH upload stream")?;
        if let Some(mut stdin) = child.stdin.take() {
            // Write in 64 KB chunks to track upload progress smoothly
            let chunk_size = 64 * 1024;
            let mut offset = 0;
            while offset < input_bytes.len() {
                let end = (offset + chunk_size).min(input_bytes.len());
                stdin.write_all(&input_bytes[offset..end]).await?;
                offset = end;
                if let Some(ref cb) = progress_cb {
                    cb(offset as u64);
                }
            }
            let _ = stdin.flush().await;
            drop(stdin);
        }

        let output_res = child.wait_with_output().await;
        if let Some(p) = temp_key {
            let _ = tokio::fs::remove_file(p).await;
        }

        let output = output_res.context("Failed waiting for SSH upload completion")?;
        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
            bail!(
                "Remote upload failed on {}: {}",
                host.name,
                if stderr.is_empty() {
                    format!("exit status {}", output.status)
                } else {
                    stderr
                }
            );
        }

        Ok(())
    }

    pub async fn list_dir(&self, host_id: &str, dir_path: &str) -> Result<Vec<SftpItem>> {
        if Self::is_local_source(host_id) {
            return local_list_dir(dir_path);
        }

        let requested = dir_path.trim();
        let cd_cmd = if requested.is_empty() || requested == "~" {
            "cd \"$HOME\" 2>/dev/null || cd /".to_string()
        } else {
            format!(
                "cd -- {} 2>/dev/null || cd \"$HOME\" 2>/dev/null || cd /",
                shell_escape(requested)
            )
        };

        let script = format!(
            "{}; pwd; ls -la --time-style=+%Y-%m-%d_%H:%M 2>/dev/null || ls -la",
            cd_cmd
        );

        let stdout_bytes = self.exec_remote(host_id, &script).await?;
        let stdout = String::from_utf8_lossy(&stdout_bytes);
        let mut lines = stdout.lines();

        let canonical_dir = lines
            .next()
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .unwrap_or(if requested.is_empty() { "/" } else { requested });

        let clean_dir = if canonical_dir == "/" {
            "/".to_string()
        } else {
            canonical_dir.trim_end_matches('/').to_string()
        };

        let mut items = Vec::new();

        for line in lines {
            let trimmed = line.trim();
            if trimmed.is_empty() || trimmed.starts_with("total ") {
                continue;
            }

            let parts: Vec<&str> = trimmed.split_whitespace().collect();
            if parts.len() < 6 {
                continue;
            }

            let perms = parts[0].to_string();
            let first_char = perms.chars().next().unwrap_or('-');
            if !matches!(first_char, '-' | 'd' | 'l' | 'b' | 'c' | 'p' | 's') {
                continue;
            }
            let is_dir = first_char == 'd' || (first_char == 'l' && trimmed.ends_with('/'));
            let size = parts.get(4).and_then(|s| s.parse::<u64>().ok()).unwrap_or(0);

            let (modified, raw_name) = if parts.len() >= 7 && parts[5].contains('-') && parts[5].contains('_') {
                let mod_str = parts[5].replace('_', " ");
                let name_slice = extract_field_tail(trimmed, 6);
                (mod_str, name_slice)
            } else if parts.len() >= 9 {
                let mod_str = format!("{} {} {}", parts[5], parts[6], parts[7]);
                let name_slice = extract_field_tail(trimmed, 8);
                (mod_str, name_slice)
            } else {
                continue;
            };

            let name = if first_char == 'l' {
                raw_name.split(" -> ").next().unwrap_or(&raw_name).trim().to_string()
            } else {
                raw_name.trim().to_string()
            };

            if name.is_empty() || name == "." || name == ".." {
                continue;
            }

            let full_path = if clean_dir == "/" {
                format!("/{}", name)
            } else {
                format!("{}/{}", clean_dir, name)
            };

            items.push(SftpItem {
                name,
                path: full_path,
                is_dir,
                size,
                permissions: perms,
                modified,
            });
        }

        items.sort_by(|a, b| match (a.is_dir, b.is_dir) {
            (true, false) => std::cmp::Ordering::Less,
            (false, true) => std::cmp::Ordering::Greater,
            _ => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
        });

        Ok(items)
    }

    pub async fn create_dir(&self, host_id: &str, full_path: &str) -> Result<()> {
        if Self::is_local_source(host_id) {
            return local_create_dir(full_path);
        }
        let cmd = format!("mkdir -p -- {}", shell_escape(full_path));
        self.exec_remote(host_id, &cmd).await?;
        Ok(())
    }

    pub async fn delete_entry(&self, host_id: &str, path: &str, is_dir: bool) -> Result<()> {
        if Self::is_local_source(host_id) {
            return local_delete_entry(path, is_dir);
        }
        if path.trim() == "/" || path.trim().is_empty() {
            bail!("Refusing to delete root directory");
        }
        let cmd = if is_dir {
            format!("rm -rf -- {}", shell_escape(path))
        } else {
            format!("rm -f -- {}", shell_escape(path))
        };
        self.exec_remote(host_id, &cmd).await?;
        Ok(())
    }

    pub async fn rename_entry(&self, host_id: &str, old_path: &str, new_path: &str) -> Result<()> {
        if Self::is_local_source(host_id) {
            return local_rename_entry(old_path, new_path);
        }
        let cmd = format!("mv -f -- {} {}", shell_escape(old_path), shell_escape(new_path));
        self.exec_remote(host_id, &cmd).await?;
        Ok(())
    }

    pub async fn upload_file(&self, host_id: &str, remote_path: &str, content_base64: &str) -> Result<u64> {
        let bytes = BASE64_STANDARD
            .decode(content_base64)
            .context("Invalid base64 payload for upload")?;
        let size = bytes.len() as u64;
        let file_name = std::path::Path::new(remote_path)
            .file_name()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_else(|| "uploaded_file".to_string());

        let transfer_id = format!("tx-{}", uuid::Uuid::new_v4());

        self.emit_progress(SftpProgressPayload {
            transfer_id: transfer_id.clone(),
            file_name: file_name.clone(),
            bytes_transferred: 0,
            total_bytes: size,
            percentage: 0.0,
            status: "starting".to_string(),
            error: None,
        });

        if Self::is_local_source(host_id) {
            tokio::fs::write(remote_path, &bytes)
                .await
                .with_context(|| format!("Failed writing local file: {}", remote_path))?;
            self.emit_progress(SftpProgressPayload {
                transfer_id,
                file_name,
                bytes_transferred: size,
                total_bytes: size,
                percentage: 100.0,
                status: "completed".to_string(),
                error: None,
            });
            return Ok(size);
        }

        let cmd = format!("cat > {}", shell_escape(remote_path));
        let tid_clone = transfer_id.clone();
        let fname_clone = file_name.clone();
        let app_handle_clone = self.app_handle.clone();

        let progress_cb = Box::new(move |transferred: u64| {
            if let Some(ref handle) = app_handle_clone {
                let pct = if size > 0 { (transferred as f64 / size as f64) * 100.0 } else { 100.0 };
                let _ = handle.emit("sftp-progress", SftpProgressPayload {
                    transfer_id: tid_clone.clone(),
                    file_name: fname_clone.clone(),
                    bytes_transferred: transferred,
                    total_bytes: size,
                    percentage: (pct * 10.0).round() / 10.0,
                    status: if transferred >= size { "completed".to_string() } else { "transferring".to_string() },
                    error: None,
                });
            }
        });

        self.exec_remote_with_stdin(host_id, &cmd, &bytes, Some(progress_cb)).await?;

        self.emit_progress(SftpProgressPayload {
            transfer_id,
            file_name,
            bytes_transferred: size,
            total_bytes: size,
            percentage: 100.0,
            status: "completed".to_string(),
            error: None,
        });

        Ok(size)
    }

    pub async fn download_file(&self, host_id: &str, remote_path: &str) -> Result<String> {
        let file_name = std::path::Path::new(remote_path)
            .file_name()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_else(|| "downloaded_file".to_string());
        let transfer_id = format!("tx-{}", uuid::Uuid::new_v4());

        self.emit_progress(SftpProgressPayload {
            transfer_id: transfer_id.clone(),
            file_name: file_name.clone(),
            bytes_transferred: 0,
            total_bytes: 0,
            percentage: 0.0,
            status: "starting".to_string(),
            error: None,
        });

        let bytes = self.read_raw_bytes(host_id, remote_path).await?;
        let size = bytes.len() as u64;

        self.emit_progress(SftpProgressPayload {
            transfer_id,
            file_name,
            bytes_transferred: size,
            total_bytes: size,
            percentage: 100.0,
            status: "completed".to_string(),
            error: None,
        });

        Ok(BASE64_STANDARD.encode(&bytes))
    }

    pub async fn read_raw_bytes(&self, host_id: &str, path: &str) -> Result<Vec<u8>> {
        if Self::is_local_source(host_id) {
            let bytes = tokio::fs::read(path)
                .await
                .with_context(|| format!("Failed reading local file: {}", path))?;
            return Ok(bytes);
        }
        let cmd = format!("cat -- {}", shell_escape(path));
        self.exec_remote(host_id, &cmd).await
    }

    pub async fn write_raw_bytes(
        &self,
        host_id: &str,
        path: &str,
        bytes: &[u8],
        progress_cb: Option<Box<dyn Fn(u64) + Send + Sync>>,
    ) -> Result<u64> {
        if Self::is_local_source(host_id) {
            tokio::fs::write(path, bytes)
                .await
                .with_context(|| format!("Failed writing local file: {}", path))?;
            return Ok(bytes.len() as u64);
        }
        let cmd = format!("cat > {}", shell_escape(path));
        self.exec_remote_with_stdin(host_id, &cmd, bytes, progress_cb).await?;
        Ok(bytes.len() as u64)
    }

    /// Direct transfer between any two sources: Local <-> Remote or Remote Server A <-> Remote Server B
    pub async fn transfer_file(
        &self,
        src_host_id: &str,
        src_path: &str,
        dst_host_id: &str,
        dst_path: &str,
    ) -> Result<u64> {
        let file_name = std::path::Path::new(src_path)
            .file_name()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_else(|| "transferred_file".to_string());
        let transfer_id = format!("tx-{}", uuid::Uuid::new_v4());

        self.emit_progress(SftpProgressPayload {
            transfer_id: transfer_id.clone(),
            file_name: file_name.clone(),
            bytes_transferred: 0,
            total_bytes: 0,
            percentage: 0.0,
            status: "starting".to_string(),
            error: None,
        });

        let bytes = self.read_raw_bytes(src_host_id, src_path).await?;
        let total = bytes.len() as u64;

        let tid = transfer_id.clone();
        let fname = file_name.clone();
        let app_handle_clone = self.app_handle.clone();

        let progress_cb = Box::new(move |transferred: u64| {
            if let Some(ref handle) = app_handle_clone {
                let pct = if total > 0 { (transferred as f64 / total as f64) * 100.0 } else { 100.0 };
                let _ = handle.emit("sftp-progress", SftpProgressPayload {
                    transfer_id: tid.clone(),
                    file_name: fname.clone(),
                    bytes_transferred: transferred,
                    total_bytes: total,
                    percentage: (pct * 10.0).round() / 10.0,
                    status: if transferred >= total { "completed".to_string() } else { "transferring".to_string() },
                    error: None,
                });
            }
        });

        let written = self.write_raw_bytes(dst_host_id, dst_path, &bytes, Some(progress_cb)).await?;

        self.emit_progress(SftpProgressPayload {
            transfer_id,
            file_name,
            bytes_transferred: written,
            total_bytes: total,
            percentage: 100.0,
            status: "completed".to_string(),
            error: None,
        });

        Ok(written)
    }

    pub async fn chmod_entry(&self, host_id: &str, path: &str, mode: &str) -> Result<()> {
        if Self::is_local_source(host_id) {
            return Ok(());
        }
        let clean_mode: String = mode.chars().filter(|c| c.is_ascii_alphanumeric() || *c == '+' || *c == '-').collect();
        if clean_mode.is_empty() {
            bail!("Invalid chmod mode");
        }
        let cmd = format!("chmod {} -- {}", clean_mode, shell_escape(path));
        self.exec_remote(host_id, &cmd).await?;
        Ok(())
    }
}

fn extract_field_tail(line: &str, skip_fields: usize) -> String {
    let mut in_ws = true;
    let mut field_count = 0;
    for (idx, ch) in line.char_indices() {
        if ch.is_whitespace() {
            in_ws = true;
        } else if in_ws {
            if field_count == skip_fields {
                return line[idx..].to_string();
            }
            field_count += 1;
            in_ws = false;
        }
    }
    String::new()
}

// === Real Local File System Utilities for Dual-Pane Manager ===
pub fn local_list_dir(dir_path: &str) -> Result<Vec<SftpItem>> {
    let target_path = if dir_path.is_empty() {
        std::env::current_dir().unwrap_or_else(|_| std::path::PathBuf::from("."))
    } else {
        std::path::PathBuf::from(dir_path)
    };

    let entries = std::fs::read_dir(&target_path)
        .with_context(|| format!("Failed to read directory: {:?}", target_path))?;

    let mut items = Vec::new();
    for entry in entries.flatten() {
        let meta = entry.metadata().ok();
        let is_dir = meta.as_ref().map(|m| m.is_dir()).unwrap_or(false);
        let size = meta.as_ref().map(|m| m.len()).unwrap_or(0);
        let name = entry.file_name().to_string_lossy().to_string();
        let path = entry.path().to_string_lossy().to_string();
        let modified = meta
            .and_then(|m| m.modified().ok())
            .map(|t| {
                let dt: chrono::DateTime<chrono::Utc> = t.into();
                dt.format("%Y-%m-%d %H:%M").to_string()
            })
            .unwrap_or_else(|| "Unknown".to_string());

        let perms = if is_dir { "drwxr-xr-x" } else { "-rw-r--r--" }.to_string();

        items.push(SftpItem {
            name,
            path,
            is_dir,
            size,
            permissions: perms,
            modified,
        });
    }

    items.sort_by(|a, b| match (a.is_dir, b.is_dir) {
        (true, false) => std::cmp::Ordering::Less,
        (false, true) => std::cmp::Ordering::Greater,
        _ => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
    });

    Ok(items)
}

pub fn local_create_dir(full_path: &str) -> Result<()> {
    std::fs::create_dir_all(full_path)
        .with_context(|| format!("Failed to create local directory: {}", full_path))
}

pub fn local_delete_entry(path: &str, is_dir: bool) -> Result<()> {
    if is_dir {
        std::fs::remove_dir_all(path)
            .with_context(|| format!("Failed to delete local directory: {}", path))
    } else {
        std::fs::remove_file(path)
            .with_context(|| format!("Failed to delete local file: {}", path))
    }
}

pub fn local_rename_entry(old_path: &str, new_path: &str) -> Result<()> {
    std::fs::rename(old_path, new_path)
        .with_context(|| format!("Failed to rename {} to {}", old_path, new_path))
}
