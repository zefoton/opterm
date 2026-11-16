use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HostGroup {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub color: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HostConfig {
    pub id: String,
    pub name: String,
    pub hostname: String,
    pub port: u16,
    pub username: String,
    #[serde(rename = "authType")]
    pub auth_type: String, // "password" | "privateKey" | "agent"
    pub password: Option<String>,
    #[serde(rename = "privateKeyId")]
    pub private_key_id: Option<String>,
    pub passphrase: Option<String>,
    #[serde(rename = "groupId")]
    pub group_id: Option<String>,
    pub group: Option<String>, // backwards compatibility
    pub tags: Option<Vec<String>>,
    #[serde(rename = "osDistro")]
    pub os_distro: Option<String>,
    #[serde(rename = "startupScript")]
    pub startup_script: Option<String>,
    #[serde(rename = "useTmux", default)]
    pub use_tmux: bool,
    #[serde(rename = "tmuxSessionName")]
    pub tmux_session_name: Option<String>,
    #[serde(rename = "createdAt")]
    pub created_at: String,
    #[serde(rename = "updatedAt")]
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SshKeyItem {
    pub id: String,
    pub name: String,
    #[serde(rename = "keyType")]
    pub key_type: String, // "ed25519" | "rsa"
    #[serde(rename = "publicKey")]
    pub public_key: String,
    #[serde(rename = "privateKey")]
    pub private_key: String,
    pub fingerprint: String,
    #[serde(rename = "createdAt")]
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SnippetItem {
    pub id: String,
    pub title: String,
    pub command: String,
    pub tags: Vec<String>,
    pub description: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PortForwardRule {
    pub id: String,
    pub name: String,
    #[serde(rename = "hostId")]
    pub host_id: String,
    #[serde(rename = "forwardType")]
    pub forward_type: String, // "local" | "remote" | "dynamic"
    #[serde(rename = "localPort")]
    pub local_port: u16,
    #[serde(rename = "remoteHost")]
    pub remote_host: String,
    #[serde(rename = "remotePort")]
    pub remote_port: u16,
    pub active: bool,
    pub status: String, // "stopped" | "running" | "error"
    #[serde(rename = "bytesTransferred")]
    pub bytes_transferred: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KnownHostItem {
    pub id: String,
    pub hostname: String,
    pub port: u16,
    #[serde(rename = "keyType")]
    pub key_type: String,
    pub fingerprint: String,
    pub trusted: bool,
    #[serde(rename = "firstSeen")]
    pub first_seen: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SavedWorkspace {
    pub id: String,
    pub name: String,
    #[serde(rename = "hostIds")]
    pub host_ids: Vec<String>,
    pub layout: String,
    #[serde(rename = "createdAt")]
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeviceIdentity {
    #[serde(rename = "deviceId")]
    pub device_id: String,
    #[serde(rename = "deviceName")]
    pub device_name: String,
    #[serde(rename = "deviceType")]
    pub device_type: String, // "desktop" | "mobile" | "laptop"
    #[serde(rename = "platform")]
    pub platform: String,    // "windows" | "linux" | "macos" | "android" | "ios"
    #[serde(rename = "ipAddress")]
    pub ip_address: Option<String>,
    #[serde(rename = "pairedAt")]
    pub paired_at: String,
    #[serde(rename = "lastSeen")]
    pub last_seen: String,
    pub status: String,      // "connected" | "disconnected" | "syncing"
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SyncHandshakeRequest {
    #[serde(rename = "senderDeviceId")]
    pub sender_device_id: String,
    #[serde(rename = "senderDeviceName")]
    pub sender_device_name: String,
    #[serde(rename = "otpCode")]
    pub otp_code: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettings {
    #[serde(rename = "aiProvider")]
    pub ai_provider: String, // "openai" | "gemini" | "anthropic" | "openrouter" | "custom"
    #[serde(rename = "aiApiKey")]
    pub ai_api_key: String,
    #[serde(rename = "aiCustomBaseUrl")]
    pub ai_custom_base_url: Option<String>,
    #[serde(rename = "aiSelectedModel")]
    pub ai_selected_model: String,
    #[serde(rename = "aiReasoningEffort")]
    pub ai_reasoning_effort: String, // "low" | "medium" | "high"
    #[serde(rename = "aiLoadedModels")]
    pub ai_loaded_models: Vec<String>,
    #[serde(rename = "fontFamily")]
    pub font_family: String,
    #[serde(rename = "fontSize")]
    pub font_size: u8,
    #[serde(rename = "cursorStyle")]
    pub cursor_style: String, // "block" | "underline" | "bar"
    #[serde(rename = "cursorBlink")]
    pub cursor_blink: bool,
    #[serde(rename = "scrollbackLimit")]
    pub scrollback_limit: u32,
    #[serde(rename = "defaultTmuxSession")]
    pub default_tmux_session: String,
    pub theme: String, // Terminal Color Scheme
    #[serde(rename = "uiTheme")]
    pub ui_theme: Option<String>, // UI Theme
    #[serde(rename = "hostsViewMode")]
    pub hosts_view_mode: Option<String>, // "grid" | "list"
    #[serde(rename = "keepAliveInterval")]
    pub keep_alive_interval: u32,
    #[serde(rename = "vaultUnlocked")]
    pub vault_unlocked: bool,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            ai_provider: "openai".to_string(),
            ai_api_key: "".to_string(),
            ai_custom_base_url: None,
            ai_selected_model: "gpt-4o-mini".to_string(),
            ai_reasoning_effort: "medium".to_string(),
            ai_loaded_models: vec![
                "gpt-4o".to_string(),
                "gpt-4o-mini".to_string(),
                "o3-mini".to_string(),
                "o1".to_string(),
            ],
            font_family: "Consolas".to_string(),
            font_size: 14,
            cursor_style: "block".to_string(),
            cursor_blink: true,
            scrollback_limit: 5000,
            default_tmux_session: "opterm-session".to_string(),
            theme: "emerald".to_string(),
            ui_theme: Some("default_dark".to_string()),
            hosts_view_mode: Some("grid".to_string()),
            keep_alive_interval: 15,
            vault_unlocked: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AttachedPaneBuffer {
    #[serde(rename = "paneId")]
    pub pane_id: String,
    pub buffer: Vec<String>,
}

// === SFTP Models ===
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SftpItem {
    pub name: String,
    pub path: String,
    #[serde(rename = "isDir")]
    pub is_dir: bool,
    pub size: u64,
    pub permissions: String,
    pub modified: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SftpProgressPayload {
    #[serde(rename = "transferId")]
    pub transfer_id: String,
    #[serde(rename = "fileName")]
    pub file_name: String,
    #[serde(rename = "bytesTransferred")]
    pub bytes_transferred: u64,
    #[serde(rename = "totalBytes")]
    pub total_bytes: u64,
    pub percentage: f64,
    pub status: String, // "starting" | "transferring" | "completed" | "error"
    pub error: Option<String>,
}

// === Network Tools Models ===
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PingPacketResult {
    pub host: String,
    pub seq: usize,
    #[serde(rename = "rttMs")]
    pub rtt_ms: f64,
    pub ttl: u32,
    pub bytes: usize,
    pub status: String,
    pub timestamp: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TracerouteHopResult {
    pub hop: usize,
    pub ip: String,
    pub hostname: Option<String>,
    #[serde(rename = "rttMs")]
    pub rtt_ms: f64,
    pub status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SpeedtestProgressPayload {
    #[serde(rename = "sessionId")]
    pub session_id: String,
    #[serde(rename = "hostId")]
    pub host_id: String,
    pub phase: String, // "latency" | "download" | "upload" | "complete" | "error"
    #[serde(rename = "progressPct")]
    pub progress_pct: f64,
    #[serde(rename = "downloadMbps")]
    pub download_mbps: f64,
    #[serde(rename = "uploadMbps")]
    pub upload_mbps: f64,
    #[serde(rename = "latencyMs")]
    pub latency_ms: f64,
    #[serde(rename = "minLatencyMs")]
    pub min_latency_ms: f64,
    #[serde(rename = "maxLatencyMs")]
    pub max_latency_ms: f64,
    #[serde(rename = "jitterMs")]
    pub jitter_ms: f64,
    #[serde(rename = "packetLossPct")]
    pub packet_loss_pct: f64,
    #[serde(rename = "downloadSamples")]
    pub download_samples: Vec<f64>,
    #[serde(rename = "uploadSamples")]
    pub upload_samples: Vec<f64>,
    #[serde(rename = "error")]
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateCheckResult {
    #[serde(rename = "hasUpdate")]
    pub has_update: bool,
    #[serde(rename = "currentVersion")]
    pub current_version: String,
    #[serde(rename = "latestVersion")]
    pub latest_version: String,
    #[serde(rename = "versionCode")]
    pub version_code: u32,
    pub changelog: String,
    #[serde(rename = "releaseDate")]
    pub release_date: String,
    #[serde(rename = "downloadUrl")]
    pub download_url: String,
    pub sha256: Option<String>,
    #[serde(rename = "encryptedVerified")]
    pub encrypted_verified: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DnsRecordResult {
    #[serde(rename = "recordType")]
    pub record_type: String,
    pub name: String,
    pub value: String,
    pub ttl: u32,
}
