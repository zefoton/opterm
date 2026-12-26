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
    #[serde(rename = "bytesSent", default)]
    pub bytes_sent: u64,
    #[serde(rename = "bytesReceived", default)]
    pub bytes_received: u64,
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
    pub platform: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LinkedDeviceItem {
    #[serde(rename = "deviceId")]
    pub device_id: String,
    #[serde(rename = "deviceName")]
    pub device_name: String,
    pub platform: String,
    #[serde(rename = "lastIp")]
    pub last_ip: String,
    pub port: u16,
    #[serde(rename = "sharedKey")]
    pub shared_key: String,
    #[serde(rename = "lastSyncedAt")]
    pub last_synced_at: Option<String>,
    #[serde(rename = "lastVaultHash")]
    pub last_vault_hash: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LinkedDeviceCheckResult {
    #[serde(rename = "deviceId")]
    pub device_id: String,
    pub online: bool,
    #[serde(rename = "inSync")]
    pub in_sync: bool,
    #[serde(rename = "localVaultHash")]
    pub local_vault_hash: String,
    #[serde(rename = "remoteVaultHash")]
    pub remote_vault_hash: Option<String>,
    #[serde(rename = "remoteDeviceName")]
    pub remote_device_name: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SyncQrPayload {
    pub v: u8,
    pub host: String,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub hosts: Vec<String>,
    pub port: u16,
    pub pin: String,
    pub key: String,
    #[serde(rename = "deviceId", default, skip_serializing_if = "Option::is_none")]
    pub device_id: Option<String>,
    #[serde(rename = "deviceName", default, skip_serializing_if = "Option::is_none")]
    pub device_name: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub platform: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WifiSyncStatus {
    pub active: bool,
    pub host: String,
    #[serde(default)]
    pub hosts: Vec<String>,
    pub port: u16,
    pub pin: String,
    #[serde(rename = "qrPayload")]
    pub qr_payload: String,
    #[serde(rename = "expiresAt")]
    pub expires_at: String,
    #[serde(rename = "lastSyncedAt")]
    pub last_synced_at: Option<String>,
    #[serde(rename = "lastMergedCount")]
    pub last_merged_count: usize,
    #[serde(rename = "deviceId", default)]
    pub device_id: String,
    #[serde(rename = "deviceName", default)]
    pub device_name: String,
    #[serde(default)]
    pub platform: String,
    #[serde(rename = "vaultHash", default)]
    pub vault_hash: String,
    #[serde(rename = "totpRemaining", default)]
    pub totp_remaining: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SyncVaultPayload {
    pub hosts: Vec<HostConfig>,
    pub groups: Vec<HostGroup>,
    pub keys: Vec<SshKeyItem>,
    pub snippets: Vec<SnippetItem>,
    #[serde(rename = "knownHosts")]
    pub known_hosts: Vec<KnownHostItem>,
    pub workspaces: Vec<SavedWorkspace>,
    pub forwards: Vec<PortForwardRule>,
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
pub struct DnsRecordResult {
    #[serde(rename = "recordType")]
    pub record_type: String,
    pub name: String,
    pub value: String,
    pub ttl: u32,
}
