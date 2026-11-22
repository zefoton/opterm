pub mod models;
pub mod vault;
pub mod ssh;
pub mod forward;
pub mod sftp;
pub mod net_tools;
pub mod ai;
pub mod updater;
pub mod terminal;
pub mod sync_service;

use std::sync::Arc;
use tauri::{Manager, State};

use crate::models::{
    AppSettings, AttachedPaneBuffer, DeviceIdentity, DnsRecordResult, HostConfig, HostGroup, KnownHostItem,
    PortForwardRule, SavedWorkspace, SftpItem, SnippetItem, SshKeyItem, UpdateCheckResult,
};
use crate::vault::VaultManager;
use crate::ssh::SshManager;
use crate::forward::ForwardManager;
use crate::sftp::SftpManager;
use crate::net_tools::NetToolsManager;
use crate::ai::AiClient;
use crate::sync_service::SyncService;

pub struct AppServices {
    pub vault: Arc<VaultManager>,
    pub ssh: Arc<SshManager>,
    pub forward: Arc<ForwardManager>,
    pub sftp: Arc<SftpManager>,
    pub net_tools: Arc<NetToolsManager>,
    pub ai: Arc<AiClient>,
    pub terminal: terminal::TerminalManager,
    pub sync: Arc<SyncService>,
}

#[tauri::command]
fn terminal_get_snapshot(pane_id: String, state: State<'_, AppServices>) -> Result<terminal::TerminalSnapshot, String> {
    state.terminal.snapshot(&pane_id).ok_or_else(|| format!("Terminal pane not found: {}", pane_id))
}

#[tauri::command]
fn terminal_resize(pane_id: String, cols: usize, rows: usize, state: State<'_, AppServices>) -> Result<(), String> {
    state.terminal.resize(&pane_id, cols, rows);
    Ok(())
}

#[tauri::command]
fn terminal_close(pane_id: String, state: State<'_, AppServices>) -> Result<(), String> {
    state.terminal.close(&pane_id);
    Ok(())
}

// === Vault Commands ===
#[tauri::command]
async fn get_hosts(state: State<'_, AppServices>) -> Result<Vec<HostConfig>, String> {
    Ok(state.vault.get_hosts().await)
}

#[tauri::command]
async fn save_host(host: HostConfig, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.save_host(host).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn update_host_os_distro(
    id: String,
    os_distro: String,
    state: State<'_, AppServices>,
) -> Result<(), String> {
    state.vault.update_host_os_distro(&id, &os_distro).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn delete_host(id: String, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.delete_host(&id).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_groups(state: State<'_, AppServices>) -> Result<Vec<HostGroup>, String> {
    Ok(state.vault.get_groups().await)
}

#[tauri::command]
async fn save_group(group: HostGroup, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.save_group(group).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn delete_group(id: String, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.delete_group(&id).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_workspaces(state: State<'_, AppServices>) -> Result<Vec<SavedWorkspace>, String> {
    Ok(state.vault.get_workspaces().await)
}

#[tauri::command]
async fn save_workspace(
    workspace: SavedWorkspace,
    state: State<'_, AppServices>,
) -> Result<(), String> {
    state.vault.save_workspace(workspace).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn delete_workspace(id: String, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.delete_workspace(&id).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_ssh_keys(state: State<'_, AppServices>) -> Result<Vec<SshKeyItem>, String> {
    Ok(state.vault.get_ssh_keys().await)
}

fn resolve_ssh_keygen_binary() -> &'static str {
    #[cfg(target_os = "windows")]
    {
        if std::path::Path::new("C:\\Program Files\\Git\\usr\\bin\\ssh-keygen.exe").exists() {
            "C:\\Program Files\\Git\\usr\\bin\\ssh-keygen.exe"
        } else if std::path::Path::new("C:\\Windows\\System32\\OpenSSH\\ssh-keygen.exe").exists() {
            "C:\\Windows\\System32\\OpenSSH\\ssh-keygen.exe"
        } else {
            "ssh-keygen"
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        "ssh-keygen"
    }
}

#[tauri::command]
async fn save_ssh_key(mut key_item: SshKeyItem, state: State<'_, AppServices>) -> Result<(), String> {
    if !key_item.private_key.trim().is_empty() {
        let tmp_path = std::env::temp_dir().join(format!("opterm_import_{}.key", uuid::Uuid::new_v4()));
        let mut content = key_item.private_key.replace("\r\n", "\n");
        if !content.ends_with('\n') {
            content.push('\n');
        }
        if tokio::fs::write(&tmp_path, content.as_bytes()).await.is_ok() {
            let keygen_bin = resolve_ssh_keygen_binary();
            let tmp_str = tmp_path.to_string_lossy().replace('\\', "/");

            // Derive public key via `ssh-keygen -y -f <tmp>` if missing or placeholder
            if key_item.public_key.trim().is_empty() || !key_item.public_key.contains("AAAA") {
                let mut pub_cmd = tokio::process::Command::new(keygen_bin);
                #[cfg(target_os = "windows")]
                pub_cmd.creation_flags(0x08000000);
                if let Ok(out) = pub_cmd.args(["-y", "-P", "", "-f", &tmp_str]).output().await {
                    if out.status.success() {
                        let derived_pub = String::from_utf8_lossy(&out.stdout).trim().to_string();
                        if !derived_pub.is_empty() {
                            key_item.public_key = format!("{} {}", derived_pub, key_item.name);
                        }
                    }
                }
            }

            // Derive real SHA256 fingerprint via `ssh-keygen -l -f <tmp>`
            let mut fp_cmd = tokio::process::Command::new(keygen_bin);
            #[cfg(target_os = "windows")]
            fp_cmd.creation_flags(0x08000000);
            if let Ok(out) = fp_cmd.args(["-l", "-f", &tmp_str]).output().await {
                if out.status.success() {
                    let stdout = String::from_utf8_lossy(&out.stdout);
                    if let Some(fp_token) = stdout.split_whitespace().nth(1) {
                        if fp_token.starts_with("SHA256:") || fp_token.starts_with("MD5:") {
                            key_item.fingerprint = fp_token.to_string();
                        }
                    }
                }
            }

            let _ = tokio::fs::remove_file(&tmp_path).await;
        }
        key_item.private_key = content;
    }

    state.vault.save_ssh_key(key_item).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn delete_ssh_key(id: String, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.delete_ssh_key(&id).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn generate_ssh_key(
    name: String,
    key_type: String,
    state: State<'_, AppServices>,
) -> Result<SshKeyItem, String> {
    let id = format!("key-{}", uuid::Uuid::new_v4());
    let tmp_base = std::env::temp_dir().join(format!("opterm_gen_{}", uuid::Uuid::new_v4()));
    let tmp_pub = std::path::PathBuf::from(format!("{}.pub", tmp_base.to_string_lossy()));
    let tmp_base_str = tmp_base.to_string_lossy().replace('\\', "/");

    let keygen_bin = resolve_ssh_keygen_binary();
    let mut cmd = tokio::process::Command::new(keygen_bin);
    #[cfg(target_os = "windows")]
    cmd.creation_flags(0x08000000);

    let comment = format!("{}@opterm", name.trim());
    if key_type == "ed25519" {
        cmd.args(["-t", "ed25519", "-f", &tmp_base_str, "-N", "", "-C", &comment, "-q"]);
    } else {
        cmd.args(["-t", "rsa", "-b", "4096", "-f", &tmp_base_str, "-N", "", "-C", &comment, "-q"]);
    }

    let output = cmd.output().await.map_err(|e| format!("Failed to execute ssh-keygen: {}", e))?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!("ssh-keygen error: {}", stderr.trim()));
    }

    let priv_key = tokio::fs::read_to_string(&tmp_base)
        .await
        .map_err(|e| format!("Failed reading generated private key: {}", e))?;
    let pub_key = tokio::fs::read_to_string(&tmp_pub)
        .await
        .unwrap_or_default()
        .trim()
        .to_string();

    let mut fingerprint = String::new();
    let mut fp_cmd = tokio::process::Command::new(keygen_bin);
    #[cfg(target_os = "windows")]
    fp_cmd.creation_flags(0x08000000);
    if let Ok(fp_out) = fp_cmd.args(["-l", "-f", &tmp_base_str]).output().await {
        if fp_out.status.success() {
            let s = String::from_utf8_lossy(&fp_out.stdout);
            if let Some(tok) = s.split_whitespace().nth(1) {
                fingerprint = tok.to_string();
            }
        }
    }
    if fingerprint.is_empty() {
        fingerprint = format!("SHA256:{}", uuid::Uuid::new_v4().to_string().replace("-", ""));
    }

    let _ = tokio::fs::remove_file(&tmp_base).await;
    let _ = tokio::fs::remove_file(&tmp_pub).await;

    let key_item = SshKeyItem {
        id,
        name,
        key_type,
        public_key: pub_key,
        private_key: priv_key,
        fingerprint,
        created_at: chrono::Utc::now().to_rfc3339(),
    };

    state.vault.save_ssh_key(key_item.clone()).await.map_err(|e| e.to_string())?;
    Ok(key_item)
}

#[tauri::command]
async fn get_snippets(state: State<'_, AppServices>) -> Result<Vec<SnippetItem>, String> {
    Ok(state.vault.get_snippets().await)
}

#[tauri::command]
async fn save_snippet(snippet: SnippetItem, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.save_snippet(snippet).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn delete_snippet(id: String, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.delete_snippet(&id).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_port_forwards(state: State<'_, AppServices>) -> Result<Vec<PortForwardRule>, String> {
    Ok(state.vault.get_port_forwards().await)
}

#[tauri::command]
async fn save_port_forward(rule: PortForwardRule, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.save_port_forward(rule).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn toggle_port_forward(
    id: String,
    active: bool,
    state: State<'_, AppServices>,
) -> Result<(), String> {
    if active {
        state.forward.start_tunnel(&id).await.map_err(|e| e.to_string())?;
    } else {
        state.forward.stop_tunnel(&id).await.map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
async fn delete_port_forward(id: String, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.delete_port_forward(&id).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_known_hosts(state: State<'_, AppServices>) -> Result<Vec<KnownHostItem>, String> {
    Ok(state.vault.get_known_hosts().await)
}

#[tauri::command]
async fn delete_known_host(id: String, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.delete_known_host(&id).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn save_known_host(host: KnownHostItem, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.save_known_host(host).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_settings(state: State<'_, AppServices>) -> Result<AppSettings, String> {
    Ok(state.vault.get_settings().await)
}

#[tauri::command]
async fn save_settings(settings: AppSettings, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.save_settings(settings).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn is_onboarded(state: State<'_, AppServices>) -> Result<bool, String> {
    Ok(state.vault.is_onboarded().await)
}

#[tauri::command]
async fn set_onboarded(onboarded: bool, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.set_onboarded(onboarded).await.map_err(|e| e.to_string())
}

// === P2P Device Identity & Sync Commands ===
#[tauri::command]
async fn get_device_identity(state: State<'_, AppServices>) -> Result<DeviceIdentity, String> {
    Ok(state.vault.get_or_create_device_identity().await)
}

#[tauri::command]
async fn update_device_name(new_name: String, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.update_device_name(&new_name).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_paired_devices(state: State<'_, AppServices>) -> Result<Vec<DeviceIdentity>, String> {
    Ok(state.vault.get_paired_devices().await)
}

#[tauri::command]
async fn save_paired_device(device: DeviceIdentity, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.save_paired_device(device).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn delete_paired_device(device_id: String, state: State<'_, AppServices>) -> Result<(), String> {
    state.vault.delete_paired_device(&device_id).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn generate_sync_otp() -> Result<String, String> {
    use rand::Rng;
    let mut rng = rand::thread_rng();
    let code: u32 = rng.gen_range(100_000..999_999);
    Ok(code.to_string())
}

#[derive(serde::Serialize)]
struct LocalNetworkInfo {
    ip: String,
    port: u16,
    bind_address: String,
}

static CACHED_LAN_IP: std::sync::OnceLock<String> = std::sync::OnceLock::new();

fn get_preferred_lan_ip() -> String {
    if let Some(cached) = CACHED_LAN_IP.get() {
        return cached.clone();
    }

    let detected = {
        #[cfg(windows)]
        {
            use std::process::Command;
            use std::os::windows::process::CommandExt;
            // Query IPv4 address of the physical adapter with the default gateway (WiFi / Ethernet) without spawning a window
            let ps_cmd = r#"Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway } | Select-Object -ExpandProperty IPv4Address | Where-Object { $_.IPAddress -like '192.168.*' -or $_.IPAddress -like '10.*' -or ($_.IPAddress -ge '172.16.0.0' -and $_.IPAddress -le '172.31.255.255' -and $_.InterfaceAlias -notmatch 'WARP|WSL|vEthernet|VMware|Virtual|Tailscale|wt') } | Select-Object -First 1 -ExpandProperty IPAddress"#;
            let mut cmd = Command::new("powershell");
            cmd.creation_flags(0x08000000); // CREATE_NO_WINDOW
            cmd.args(["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", ps_cmd]);
            if let Ok(output) = cmd.output() {
                let res = String::from_utf8_lossy(&output.stdout).trim().to_string();
                if !res.is_empty() && res.contains('.') {
                    res
                } else {
                    probe_socket_ip()
                }
            } else {
                probe_socket_ip()
            }
        }
        #[cfg(not(windows))]
        {
            probe_socket_ip()
        }
    };

    let _ = CACHED_LAN_IP.set(detected.clone());
    detected
}

fn probe_socket_ip() -> String {
    match std::net::UdpSocket::bind("0.0.0.0:0") {
        Ok(socket) => {
            if socket.connect("192.168.1.1:80").is_ok() {
                if let Ok(local_addr) = socket.local_addr() {
                    let ip = local_addr.ip().to_string();
                    if ip != "127.0.0.1" && !ip.starts_with("172.16.") {
                        return ip;
                    }
                }
            }
            if socket.connect("8.8.8.8:80").is_ok() {
                if let Ok(local_addr) = socket.local_addr() {
                    let ip = local_addr.ip().to_string();
                    if !ip.starts_with("172.16.") {
                        return ip;
                    }
                }
            }
            "127.0.0.1".to_string()
        }
        Err(_) => "127.0.0.1".to_string(),
    }
}

#[tauri::command]
async fn get_local_sync_network_info() -> Result<LocalNetworkInfo, String> {
    let port = 42880;
    let local_ip = get_preferred_lan_ip();

    Ok(LocalNetworkInfo {
        ip: local_ip,
        port,
        bind_address: format!("0.0.0.0:{}", port),
    })
}

#[tauri::command]
fn get_app_version() -> Result<String, String> {
    if let Ok(v) = serde_json::from_str::<serde_json::Value>(include_str!("../../version.json")) {
        if std::env::consts::OS == "android" {
            if let Some(s) = v.get("mobile").and_then(|x| x.as_str()) {
                return Ok(s.to_string());
            }
        } else if std::env::consts::OS == "linux" {
            if let Some(s) = v.get("linux").and_then(|x| x.as_str()) {
                return Ok(s.to_string());
            }
        } else {
            if let Some(s) = v.get("desktop").and_then(|x| x.as_str()) {
                return Ok(s.to_string());
            }
        }
    }
    Ok(env!("CARGO_PKG_VERSION").to_string())
}

#[tauri::command]
async fn start_sync_server(
    port: u16,
    otp: String,
    state: State<'_, AppServices>,
) -> Result<String, String> {
    state.sync.start_server(port, otp).await
}

#[tauri::command]
async fn stop_sync_server(state: State<'_, AppServices>) -> Result<(), String> {
    state.sync.stop_server().await;
    Ok(())
}

#[tauri::command]
async fn sync_client_probe(
    target_address: String,
    state: State<'_, AppServices>,
) -> Result<sync_service::SyncResponsePacket, String> {
    state.sync.client_probe(&target_address).await
}

#[tauri::command]
async fn sync_client_commit(
    target_address: String,
    otp: String,
    state: State<'_, AppServices>,
) -> Result<sync_service::SyncResponsePacket, String> {
    state.sync.client_commit(&target_address, &otp).await
}

// === SSH & PTY Commands ===
#[tauri::command]
async fn open_ssh_session(
    pane_id: String,
    host_id: String,
    cols: u16,
    rows: u16,
    use_tmux: bool,
    tmux_session_name: Option<String>,
    state: State<'_, AppServices>,
) -> Result<bool, String> {
    state
        .ssh
        .open_session(pane_id, host_id, cols, rows, use_tmux, tmux_session_name)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn write_pty(
    pane_id: String,
    data: String,
    state: State<'_, AppServices>,
) -> Result<(), String> {
    state
        .ssh
        .write_data(&pane_id, data.into_bytes())
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn resize_pty(
    pane_id: String,
    cols: u16,
    rows: u16,
    state: State<'_, AppServices>,
) -> Result<(), String> {
    state
        .ssh
        .resize(&pane_id, cols, rows)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn close_pty(pane_id: String, state: State<'_, AppServices>) -> Result<(), String> {
    state
        .ssh
        .close_session(&pane_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn list_tmux_sessions(
    host_id: String,
    state: State<'_, AppServices>,
) -> Result<Vec<String>, String> {
    Ok(state.ssh.list_tmux_sessions(&host_id).await)
}

#[tauri::command]
async fn get_pane_buffer(
    pane_id: String,
    state: State<'_, AppServices>,
) -> Result<Vec<String>, String> {
    Ok(state.ssh.get_ring_buffer(&pane_id).await)
}

// === SFTP Commands ===
#[tauri::command]
async fn sftp_list(
    host_id: String,
    path: String,
    state: State<'_, AppServices>,
) -> Result<Vec<SftpItem>, String> {
    state.sftp.list_dir(&host_id, &path).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn sftp_create_dir(
    host_id: String,
    path: String,
    state: State<'_, AppServices>,
) -> Result<(), String> {
    state.sftp.create_dir(&host_id, &path).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn sftp_delete_entry(
    host_id: String,
    path: String,
    is_dir: bool,
    state: State<'_, AppServices>,
) -> Result<(), String> {
    state.sftp.delete_entry(&host_id, &path, is_dir).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn sftp_rename_entry(
    host_id: String,
    old_path: String,
    new_path: String,
    state: State<'_, AppServices>,
) -> Result<(), String> {
    state.sftp.rename_entry(&host_id, &old_path, &new_path).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn sftp_upload_file(
    host_id: String,
    remote_path: String,
    content_base64: String,
    state: State<'_, AppServices>,
) -> Result<u64, String> {
    state.sftp.upload_file(&host_id, &remote_path, &content_base64).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn sftp_download_file(
    host_id: String,
    remote_path: String,
    state: State<'_, AppServices>,
) -> Result<String, String> {
    state.sftp.download_file(&host_id, &remote_path).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn sftp_chmod(
    host_id: String,
    path: String,
    mode: String,
    state: State<'_, AppServices>,
) -> Result<(), String> {
    state.sftp.chmod_entry(&host_id, &path, &mode).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn sftp_transfer_file(
    src_host_id: String,
    src_path: String,
    dst_host_id: String,
    dst_path: String,
    state: State<'_, AppServices>,
) -> Result<u64, String> {
    state
        .sftp
        .transfer_file(&src_host_id, &src_path, &dst_host_id, &dst_path)
        .await
        .map_err(|e| e.to_string())
}

// === Local File System Commands for Dual-Pane SFTP Manager ===
#[tauri::command]
async fn local_fs_list(dir_path: String) -> Result<Vec<SftpItem>, String> {
    crate::sftp::local_list_dir(&dir_path).map_err(|e| e.to_string())
}

#[tauri::command]
async fn local_fs_create_dir(path: String) -> Result<(), String> {
    std::fs::create_dir_all(&path).map_err(|e| e.to_string())
}

#[tauri::command]
async fn local_fs_delete(path: String, is_dir: bool) -> Result<(), String> {
    if is_dir {
        std::fs::remove_dir_all(&path).map_err(|e| e.to_string())
    } else {
        std::fs::remove_file(&path).map_err(|e| e.to_string())
    }
}

#[tauri::command]
async fn local_fs_rename(old_path: String, new_path: String) -> Result<(), String> {
    std::fs::rename(&old_path, &new_path).map_err(|e| e.to_string())
}

#[tauri::command]
async fn local_fs_get_default_path() -> Result<String, String> {
    let p = std::env::current_dir()
        .unwrap_or_else(|_| std::path::PathBuf::from("."));
    Ok(p.to_string_lossy().to_string())
}

// === Native Window Management Commands ===
#[tauri::command]
async fn minimize_window(window: tauri::Window) -> Result<(), String> {
    #[cfg(desktop)]
    {
        window.minimize().map_err(|e| e.to_string())
    }
    #[cfg(not(desktop))]
    {
        let _ = window;
        Ok(())
    }
}

#[tauri::command]
async fn maximize_window(window: tauri::Window) -> Result<(), String> {
    #[cfg(desktop)]
    {
        if window.is_maximized().map_err(|e| e.to_string())? {
            window.unmaximize().map_err(|e| e.to_string())
        } else {
            window.maximize().map_err(|e| e.to_string())
        }
    }
    #[cfg(not(desktop))]
    {
        let _ = window;
        Ok(())
    }
}

#[tauri::command]
async fn toggle_fullscreen(window: tauri::Window) -> Result<bool, String> {
    #[cfg(desktop)]
    {
        let is_full = window.is_fullscreen().unwrap_or(false);
        window.set_fullscreen(!is_full).map_err(|e| e.to_string())?;
        Ok(!is_full)
    }
    #[cfg(not(desktop))]
    {
        let _ = window;
        Ok(false)
    }
}

#[tauri::command]
async fn close_window(window: tauri::Window) -> Result<(), String> {
    #[cfg(desktop)]
    {
        window.close().map_err(|e| e.to_string())
    }
    #[cfg(not(desktop))]
    {
        let _ = window;
        Ok(())
    }
}

#[tauri::command]
async fn is_window_maximized(window: tauri::Window) -> Result<bool, String> {
    #[cfg(desktop)]
    {
        window.is_maximized().map_err(|e| e.to_string())
    }
    #[cfg(not(desktop))]
    {
        let _ = window;
        Ok(false)
    }
}

// === Network Tools Commands ===
#[tauri::command]
async fn start_ping(
    session_id: String,
    host: String,
    continuous: bool,
    state: State<'_, AppServices>,
) -> Result<(), String> {
    state.net_tools.start_ping(session_id, host, continuous).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn stop_ping(
    session_id: String,
    state: State<'_, AppServices>,
) -> Result<(), String> {
    state.net_tools.stop_ping(&session_id).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn start_traceroute(
    session_id: String,
    host: String,
    state: State<'_, AppServices>,
) -> Result<(), String> {
    state.net_tools.start_traceroute(session_id, host).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn stop_traceroute(
    session_id: String,
    state: State<'_, AppServices>,
) -> Result<(), String> {
    state.net_tools.stop_traceroute(&session_id).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn start_speedtest(
    session_id: String,
    host_id: String,
    state: State<'_, AppServices>,
) -> Result<(), String> {
    state
        .net_tools
        .start_speedtest(session_id, host_id, state.vault.clone())
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn stop_speedtest(
    session_id: String,
    state: State<'_, AppServices>,
) -> Result<(), String> {
    state.net_tools.stop_speedtest(&session_id).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn export_encrypted_backup(
    passphrase: String,
    state: State<'_, AppServices>,
) -> Result<String, String> {
    state.vault.export_encrypted_backup(&passphrase).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn import_encrypted_backup(
    archive_base64: String,
    passphrase: String,
    state: State<'_, AppServices>,
) -> Result<usize, String> {
    state
        .vault
        .import_encrypted_backup(&archive_base64, &passphrase)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn check_for_updates(feed_url: Option<String>) -> Result<UpdateCheckResult, String> {
    crate::updater::check_for_updates(feed_url).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn decrypt_update_payload(encrypted_b64: String) -> Result<String, String> {
    crate::updater::decrypt_update_payload(&encrypted_b64).map_err(|e| e.to_string())
}

#[tauri::command]
async fn lookup_dns(
    host: String,
    record_types: Vec<String>,
    state: State<'_, AppServices>,
) -> Result<Vec<DnsRecordResult>, String> {
    Ok(state.net_tools.lookup_dns(host, record_types).await)
}

// === AI Commands ===
#[tauri::command]
async fn fetch_ai_models(
    provider: String,
    api_key: String,
    custom_base_url: Option<String>,
    state: State<'_, AppServices>,
) -> Result<Vec<String>, String> {
    state
        .ai
        .fetch_models(&provider, &api_key, custom_base_url)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn query_ai_agent(
    prompt: String,
    attached_pane_buffers: Vec<AttachedPaneBuffer>,
    effort: Option<String>,
    state: State<'_, AppServices>,
) -> Result<String, String> {
    state
        .ai
        .query_ai(&prompt, attached_pane_buffers, effort)
        .await
        .map_err(|e| e.to_string())
}

#[cfg(target_os = "windows")]
fn register_opterm_protocol() {
    use std::os::windows::process::CommandExt;
    if let Ok(exe_path) = std::env::current_exe() {
        let exe_str = exe_path.to_string_lossy().to_string();
        let _ = std::process::Command::new("reg")
            .args(&["add", "HKCU\\Software\\Classes\\opterm", "/ve", "/d", "URL:OpTerm Protocol", "/f"])
            .creation_flags(0x08000000)
            .status();
        let _ = std::process::Command::new("reg")
            .args(&["add", "HKCU\\Software\\Classes\\opterm", "/v", "URL Protocol", "/d", "", "/f"])
            .creation_flags(0x08000000)
            .status();
        let cmd = format!("\"{}\" \"%1\"", exe_str);
        let _ = std::process::Command::new("reg")
            .args(&["add", "HKCU\\Software\\Classes\\opterm\\shell\\open\\command", "/ve", "/d", &cmd, "/f"])
            .creation_flags(0x08000000)
            .status();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();

    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {
        if let Some(main_window) = app.get_webview_window("main") {
            let _ = main_window.show();
            let _ = main_window.unminimize();
            let _ = main_window.set_focus();

            use tauri::Emitter;
            for arg in &args {
                if arg.starts_with("opterm://") {
                    let _ = main_window.emit("opterm-deep-link", arg);
                }
            }
        }
    }));

    builder
        .plugin(tauri_plugin_shell::init())
        .setup(|app| {
            let app_handle = app.handle().clone();
            let vault = match VaultManager::new(&app_handle) {
                Ok(v) => Arc::new(v),
                Err(err) => {
                    eprintln!("[OpTerm Panic Guard] Vault initialization error: {:?}", err);
                    panic!("Vault initialization error: {:?}", err);
                }
            };
            let terminal = terminal::TerminalManager::new();
            let ssh = Arc::new(SshManager::new(app_handle.clone(), vault.clone(), terminal.clone()));
            let forward = Arc::new(ForwardManager::new(vault.clone()));
            let sftp = Arc::new(SftpManager::new(vault.clone(), Some(app_handle.clone())));
            let net_tools = Arc::new(NetToolsManager::new(app_handle.clone()));
            let ai = Arc::new(AiClient::new(vault.clone()));
            let sync = Arc::new(SyncService::new(vault.clone()));

            app.manage(AppServices {
                vault,
                ssh,
                forward,
                sftp,
                net_tools,
                ai,
                terminal,
                sync,
            });

            #[cfg(desktop)]
            if let Some(main_window) = app.get_webview_window("main") {
                let _ = main_window.show();
                let _ = main_window.unminimize();
                let _ = main_window.set_focus();
            }

            #[cfg(target_os = "windows")]
            register_opterm_protocol();

            // Emit deep link if initial process launched with opterm:// argument
            use tauri::Emitter;
            for arg in std::env::args() {
                if arg.starts_with("opterm://") {
                    if let Some(main_window) = app.get_webview_window("main") {
                        let _ = main_window.emit("opterm-deep-link", &arg);
                    }
                }
            }

            println!("[OpTerm] Core services initialized successfully.");
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_hosts,
            save_host,
            update_host_os_distro,
            delete_host,
            get_groups,
            save_group,
            delete_group,
            get_workspaces,
            save_workspace,
            delete_workspace,
            get_ssh_keys,
            save_ssh_key,
            delete_ssh_key,
            generate_ssh_key,
            get_snippets,
            save_snippet,
            delete_snippet,
            get_port_forwards,
            save_port_forward,
            toggle_port_forward,
            delete_port_forward,
            get_known_hosts,
            delete_known_host,
            save_known_host,
            get_settings,
            save_settings,
            is_onboarded,
            set_onboarded,
            get_device_identity,
            update_device_name,
            get_paired_devices,
            save_paired_device,
            delete_paired_device,
            generate_sync_otp,
            get_local_sync_network_info,
            get_app_version,
            start_sync_server,
            stop_sync_server,
            sync_client_probe,
            sync_client_commit,
            open_ssh_session,
            write_pty,
            resize_pty,
            close_pty,
            list_tmux_sessions,
            get_pane_buffer,
            sftp_list,
            sftp_create_dir,
            sftp_delete_entry,
            sftp_rename_entry,
            sftp_upload_file,
            sftp_download_file,
            sftp_chmod,
            sftp_transfer_file,
            local_fs_list,
            local_fs_create_dir,
            local_fs_delete,
            local_fs_rename,
            local_fs_get_default_path,
            minimize_window,
            maximize_window,
            toggle_fullscreen,
            close_window,
            is_window_maximized,
            start_ping,
            stop_ping,
            start_traceroute,
            stop_traceroute,
            start_speedtest,
            stop_speedtest,
            export_encrypted_backup,
            import_encrypted_backup,
            check_for_updates,
            decrypt_update_payload,
            lookup_dns,
            fetch_ai_models,
            query_ai_agent
            ,terminal_get_snapshot,
            terminal_resize,
            terminal_close
        ])
        .run(tauri::generate_context!())
        .expect("error while running OpTerm desktop application");
}
