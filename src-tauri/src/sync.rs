use std::collections::HashMap;
use std::net::{Ipv4Addr, SocketAddr, UdpSocket};
use std::num::NonZeroU32;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use aes_gcm::{aead::Aead, Aes256Gcm, KeyInit, Nonce};
use anyhow::{bail, Context, Result};
use base64::{engine::general_purpose::STANDARD, Engine};
use rand::RngCore;
use ring::{agreement, rand::SystemRandom};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};
use tokio::sync::{broadcast, Mutex, RwLock};
use zeroize::Zeroize;

use crate::models::{
    LinkedDeviceCheckResult, LinkedDeviceItem, SyncQrPayload, SyncVaultPayload, WifiSyncStatus,
};
use crate::vault::VaultManager;

pub const DEFAULT_SYNC_PORT: u16 = 42890;
const PBKDF2_ITERATIONS: u32 = 100_000;
const MAX_FAILED_ATTEMPTS: usize = 5;

#[derive(Debug, Serialize, Deserialize)]
struct SyncStatusResponse {
    app: String,
    v: u8,
    salt: String,
    #[serde(rename = "deviceId", default)]
    device_id: String,
    #[serde(rename = "deviceName", default)]
    device_name: String,
    #[serde(default)]
    platform: String,
    #[serde(rename = "vaultHash", default)]
    vault_hash: String,
    #[serde(rename = "ecdhPub", default, skip_serializing_if = "Option::is_none")]
    ecdh_pub: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
struct SyncExchangeRequest {
    pin: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    mode: Option<String>,
    nonce: String,
    ciphertext: String,
    #[serde(rename = "deviceId", default, skip_serializing_if = "Option::is_none")]
    device_id: Option<String>,
    #[serde(rename = "deviceName", default, skip_serializing_if = "Option::is_none")]
    device_name: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    platform: Option<String>,
    #[serde(rename = "listenPort", default, skip_serializing_if = "Option::is_none")]
    listen_port: Option<u16>,
    #[serde(rename = "vaultHash", default, skip_serializing_if = "Option::is_none")]
    vault_hash: Option<String>,
    #[serde(rename = "ecdhPub", default, skip_serializing_if = "Option::is_none")]
    ecdh_pub: Option<String>,
    #[serde(rename = "serverEcdhPub", default, skip_serializing_if = "Option::is_none")]
    server_ecdh_pub: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
struct LinkedExchangeRequest {
    #[serde(rename = "deviceId")]
    device_id: String,
    #[serde(rename = "deviceName", default, skip_serializing_if = "Option::is_none")]
    device_name: Option<String>,
    #[serde(rename = "listenPort", default, skip_serializing_if = "Option::is_none")]
    listen_port: Option<u16>,
    nonce: String,
    ciphertext: String,
    #[serde(rename = "vaultHash", default, skip_serializing_if = "Option::is_none")]
    vault_hash: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
struct PresenceRequest {
    #[serde(rename = "deviceId")]
    device_id: String,
    nonce: String,
    ciphertext: String,
}

#[derive(Debug, Serialize, Deserialize)]
struct PresencePayload {
    #[serde(rename = "deviceName", default)]
    device_name: Option<String>,
    #[serde(rename = "listenPort", default)]
    listen_port: Option<u16>,
    #[serde(rename = "vaultHash", default)]
    vault_hash: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
struct SyncExchangeResponse {
    nonce: String,
    ciphertext: String,
    #[serde(rename = "mergedCount")]
    merged_count: usize,
    #[serde(rename = "deviceId", default)]
    device_id: String,
    #[serde(rename = "deviceName", default)]
    device_name: String,
    #[serde(default)]
    platform: String,
    #[serde(rename = "vaultHash", default)]
    vault_hash: String,
}

struct ActiveSyncServer {
    status: WifiSyncStatus,
    key: [u8; 32],
    totp_secret: [u8; 32],
    cancel_tx: broadcast::Sender<()>,
}

pub struct WifiSyncManager {
    vault: Arc<VaultManager>,
    app_handle: AppHandle,
    active: Arc<RwLock<Option<ActiveSyncServer>>>,
}

fn is_usable_lan_ipv4(ip: Ipv4Addr) -> bool {
    let o = ip.octets();
    if ip.is_loopback() || ip.is_unspecified() || ip.is_broadcast() || ip.is_multicast() {
        return false;
    }
    if o[0] == 169 && o[1] == 254 {
        return false;
    }
    if o == [192, 168, 56, 1] {
        return false;
    }
    true
}

fn ip_priority_score(ip: Ipv4Addr, preferred_route: Option<Ipv4Addr>) -> i32 {
    let o = ip.octets();
    let is_preferred = preferred_route == Some(ip);
    let base = if o[0] == 192 && o[1] == 168 {
        if o[3] == 1 {
            70
        } else {
            100
        }
    } else if o[0] == 10 {
        90
    } else if o[0] == 172 && (16..=31).contains(&o[1]) {
        if o[3] == 1 {
            20
        } else {
            50
        }
    } else {
        60
    };
    if is_preferred && base >= 50 {
        base + 50
    } else {
        base
    }
}

pub fn compute_totp_pin(secret: &[u8; 32], step: u64) -> String {
    let key = ring::hmac::Key::new(ring::hmac::HMAC_SHA256, secret);
    let tag = ring::hmac::sign(&key, &step.to_be_bytes());
    let bytes = tag.as_ref();
    let offset = (bytes[bytes.len() - 1] & 0x0f) as usize;
    let code = (((bytes[offset] as u32) & 0x7f) << 24)
        | (((bytes[offset + 1] as u32) & 0xff) << 16)
        | (((bytes[offset + 2] as u32) & 0xff) << 8)
        | ((bytes[offset + 3] as u32) & 0xff);
    format!("{:06}", code % 1_000_000)
}

pub fn current_totp_window() -> (u64, u64) {
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    let step = secs / 30;
    let remaining = 30 - (secs % 30);
    (step, remaining)
}

fn decode_chunked_body(data: &[u8]) -> Option<Vec<u8>> {
    let mut out = Vec::new();
    let mut pos = 0usize;
    loop {
        let rel_end = data[pos..].windows(2).position(|w| w == b"\r\n")?;
        let size_line = std::str::from_utf8(&data[pos..pos + rel_end]).ok()?;
        let size_hex = size_line.split(';').next()?.trim();
        let chunk_size = usize::from_str_radix(size_hex, 16).ok()?;
        pos += rel_end + 2;
        if chunk_size == 0 {
            return Some(out);
        }
        if pos + chunk_size + 2 > data.len() {
            return None;
        }
        out.extend_from_slice(&data[pos..pos + chunk_size]);
        pos += chunk_size + 2;
    }
}

pub fn derive_ecdh_pin_key(shared_secret: &[u8], pin: &str, salt: &[u8]) -> [u8; 32] {
    let mut ikm = Vec::with_capacity(shared_secret.len() + 1 + pin.trim().len());
    ikm.extend_from_slice(shared_secret);
    ikm.push(b':');
    ikm.extend_from_slice(pin.trim().as_bytes());
    let mut out = [0u8; 32];
    let iter = NonZeroU32::new(PBKDF2_ITERATIONS).expect("non-zero iterations");
    ring::pbkdf2::derive(
        ring::pbkdf2::PBKDF2_HMAC_SHA256,
        iter,
        salt,
        &ikm,
        &mut out,
    );
    ikm.zeroize();
    out
}

fn generate_x25519_keypair() -> Result<(agreement::EphemeralPrivateKey, String)> {
    let rng = SystemRandom::new();
    let priv_key = agreement::EphemeralPrivateKey::generate(&agreement::X25519, &rng)
        .map_err(|_| anyhow::anyhow!("X25519 keygen failed"))?;
    let pub_key = priv_key
        .compute_public_key()
        .map_err(|_| anyhow::anyhow!("X25519 pubkey failed"))?;
    Ok((priv_key, STANDARD.encode(pub_key.as_ref())))
}

fn agree_x25519(priv_key: agreement::EphemeralPrivateKey, peer_pub_b64: &str) -> Result<Vec<u8>> {
    let peer_bytes = STANDARD
        .decode(peer_pub_b64.trim())
        .context("Invalid ECDH public key")?;
    let peer_pub = agreement::UnparsedPublicKey::new(&agreement::X25519, &peer_bytes);
    agreement::agree_ephemeral(priv_key, &peer_pub, |secret| secret.to_vec())
        .map_err(|_| anyhow::anyhow!("X25519 key agreement failed"))
}

pub fn derive_pin_key(pin: &str, salt: &[u8]) -> [u8; 32] {
    let mut out = [0u8; 32];
    let iter = NonZeroU32::new(PBKDF2_ITERATIONS).expect("non-zero iterations");
    ring::pbkdf2::derive(
        ring::pbkdf2::PBKDF2_HMAC_SHA256,
        iter,
        salt,
        pin.trim().as_bytes(),
        &mut out,
    );
    out
}

pub fn parse_sync_endpoint(raw: &str) -> Result<(String, u16)> {
    let trimmed = raw
        .trim()
        .trim_start_matches("http://")
        .trim_start_matches("https://")
        .trim_end_matches('/');
    if trimmed.is_empty() {
        bail!("Sync endpoint IP:Port cannot be empty");
    }

    let (host, port) = if let Some((h, p)) = trimmed.rsplit_once(':') {
        let parsed_port: u16 = p
            .trim()
            .parse()
            .context("Invalid sync port number (expected 1-65535)")?;
        if parsed_port == 0 {
            bail!("Sync port must be between 1 and 65535");
        }
        (h.trim().to_string(), parsed_port)
    } else {
        (trimmed.to_string(), DEFAULT_SYNC_PORT)
    };

    if host.is_empty()
        || host.starts_with('-')
        || host.chars().any(|c| c.is_whitespace() || c.is_control())
    {
        bail!("Invalid sync host address: {}", host);
    }
    Ok((host, port))
}

impl WifiSyncManager {
    pub fn new(vault: Arc<VaultManager>, app_handle: AppHandle) -> Self {
        Self {
            vault,
            app_handle,
            active: Arc::new(RwLock::new(None)),
        }
    }

    pub fn detect_lan_ips() -> Vec<String> {
        let mut preferred_route: Option<Ipv4Addr> = None;
        let mut candidates: Vec<Ipv4Addr> = Vec::new();

        if let Ok(sock) = UdpSocket::bind("0.0.0.0:0") {
            if sock.connect("8.8.8.8:80").is_ok() {
                if let Ok(SocketAddr::V4(v4)) = sock.local_addr() {
                    let ip = *v4.ip();
                    if is_usable_lan_ipv4(ip) {
                        preferred_route = Some(ip);
                        candidates.push(ip);
                    }
                }
            }
        }

        #[cfg(target_os = "windows")]
        {
            use std::os::windows::process::CommandExt;
            let mut cmd = std::process::Command::new("ipconfig");
            cmd.creation_flags(0x08000000);
            if let Ok(out) = cmd.output() {
                let text = String::from_utf8_lossy(&out.stdout);
                for line in text.lines() {
                    if line.contains("IPv4") {
                        if let Some((_, rhs)) = line.split_once(':') {
                            let token = rhs
                                .trim()
                                .trim_end_matches("(Preferred)")
                                .trim();
                            if let Ok(ip) = token.parse::<Ipv4Addr>() {
                                if is_usable_lan_ipv4(ip) && !candidates.contains(&ip) {
                                    candidates.push(ip);
                                }
                            }
                        }
                    }
                }
            }
        }

        #[cfg(target_os = "linux")]
        {
            if let Ok(out) = std::process::Command::new("hostname").arg("-I").output() {
                let text = String::from_utf8_lossy(&out.stdout);
                for token in text.split_whitespace() {
                    if let Ok(ip) = token.trim().parse::<Ipv4Addr>() {
                        if is_usable_lan_ipv4(ip) && !candidates.contains(&ip) {
                            candidates.push(ip);
                        }
                    }
                }
            }
        }

        candidates.sort_by(|a, b| {
            ip_priority_score(*b, preferred_route).cmp(&ip_priority_score(*a, preferred_route))
        });
        candidates.dedup();

        if candidates.is_empty() {
            vec!["127.0.0.1".to_string()]
        } else {
            candidates.into_iter().map(|ip| ip.to_string()).collect()
        }
    }

    pub async fn get_status(&self) -> WifiSyncStatus {
        let ident = self.vault.get_or_create_device_identity().await;
        let vault_hash = self.vault.compute_vault_hash().await;
        let (step, remaining) = current_totp_window();
        let lock = self.active.read().await;
        if let Some(ref srv) = *lock {
            let mut st = srv.status.clone();
            let live_pin = compute_totp_pin(&srv.totp_secret, step);
            st.pin = live_pin.clone();
            st.totp_remaining = remaining;
            st.device_id = ident.device_id.clone();
            st.device_name = ident.device_name.clone();
            st.platform = ident.platform.clone();
            st.vault_hash = vault_hash;
            let qr_struct = SyncQrPayload {
                v: 1,
                host: st.host.clone(),
                hosts: st.hosts.clone(),
                port: st.port,
                pin: live_pin,
                key: STANDARD.encode(srv.key),
                device_id: Some(ident.device_id),
                device_name: Some(ident.device_name),
                platform: Some(ident.platform),
            };
            if let Ok(qr_json) = serde_json::to_string(&qr_struct) {
                st.qr_payload = qr_json;
            }
            st
        } else {
            WifiSyncStatus {
                active: false,
                host: Self::detect_lan_ips().into_iter().next().unwrap_or_default(),
                hosts: Self::detect_lan_ips(),
                port: 0,
                pin: String::new(),
                qr_payload: String::new(),
                expires_at: String::new(),
                last_synced_at: None,
                last_merged_count: 0,
                device_id: ident.device_id,
                device_name: ident.device_name,
                platform: ident.platform,
                vault_hash,
                totp_remaining: 30,
            }
        }
    }

    pub async fn stop_server(&self) -> Result<()> {
        let mut lock = self.active.write().await;
        if let Some(mut srv) = lock.take() {
            let _ = srv.cancel_tx.send(());
            srv.key.zeroize();
            srv.totp_secret.zeroize();
        }
        Ok(())
    }

    pub async fn start_server(&self) -> Result<WifiSyncStatus> {
        self.stop_server().await?;

        let listener = match TcpListener::bind(("0.0.0.0", DEFAULT_SYNC_PORT)).await {
            Ok(l) => l,
            Err(_) => TcpListener::bind("0.0.0.0:0")
                .await
                .context("Failed to bind local Wi-Fi Sync listener")?,
        };
        let port = listener.local_addr()?.port();
        let hosts = Self::detect_lan_ips();
        let host = hosts
            .first()
            .cloned()
            .unwrap_or_else(|| "127.0.0.1".to_string());

        let ident = self.vault.get_or_create_device_identity().await;
        let vault_hash = self.vault.compute_vault_hash().await;

        let mut key = [0u8; 32];
        rand::thread_rng().fill_bytes(&mut key);
        let key_b64 = STANDARD.encode(key);

        let mut salt = [0u8; 16];
        rand::thread_rng().fill_bytes(&mut salt);
        let salt_b64 = STANDARD.encode(salt);

        let mut totp_secret = [0u8; 32];
        rand::thread_rng().fill_bytes(&mut totp_secret);
        let (step, remaining) = current_totp_window();
        let pin = compute_totp_pin(&totp_secret, step);

        let qr_struct = SyncQrPayload {
            v: 1,
            host: host.clone(),
            hosts: hosts.clone(),
            port,
            pin: pin.clone(),
            key: key_b64,
            device_id: Some(ident.device_id.clone()),
            device_name: Some(ident.device_name.clone()),
            platform: Some(ident.platform.clone()),
        };
        let qr_payload = serde_json::to_string(&qr_struct)?;
        let expires_at = (chrono::Utc::now() + chrono::Duration::days(365)).to_rfc3339();

        let status = WifiSyncStatus {
            active: true,
            host: host.clone(),
            hosts,
            port,
            pin: pin.clone(),
            qr_payload,
            expires_at,
            last_synced_at: None,
            last_merged_count: 0,
            device_id: ident.device_id,
            device_name: ident.device_name,
            platform: ident.platform,
            vault_hash,
            totp_remaining: remaining,
        };

        let (cancel_tx, mut cancel_rx) = broadcast::channel::<()>(1);
        let failed_attempts = Arc::new(AtomicUsize::new(0));
        let ecdh_keys: Arc<Mutex<HashMap<String, agreement::EphemeralPrivateKey>>> =
            Arc::new(Mutex::new(HashMap::new()));

        {
            let mut lock = self.active.write().await;
            *lock = Some(ActiveSyncServer {
                status: status.clone(),
                key,
                totp_secret,
                cancel_tx: cancel_tx.clone(),
            });
        }

        let vault_clone = self.vault.clone();
        let app_clone = self.app_handle.clone();
        let active_clone = self.active.clone();
        let cancel_for_loop = cancel_tx.clone();
        let ecdh_for_loop = ecdh_keys.clone();

        tokio::spawn(async move {
            loop {
                tokio::select! {
                    _ = cancel_rx.recv() => {
                        let mut lock = active_clone.write().await;
                        if let Some(mut srv) = lock.take() {
                            srv.key.zeroize();
                            srv.totp_secret.zeroize();
                        }
                        break;
                    }
                    accept_res = listener.accept() => {
                        if let Ok((stream, peer_addr)) = accept_res {
                            let v = vault_clone.clone();
                            let a = app_clone.clone();
                            let act = active_clone.clone();
                            let s_b64 = salt_b64.clone();
                            let fails = failed_attempts.clone();
                            let c_tx = cancel_for_loop.clone();
                            let ecdh = ecdh_for_loop.clone();
                            tokio::spawn(async move {
                                let _ = handle_sync_connection(
                                    stream, peer_addr, v, a, act, totp_secret, key, s_b64, fails, c_tx, ecdh,
                                )
                                .await;
                            });
                        } else {
                            break;
                        }
                    }
                }
            }
        });

        Ok(status)
    }

    pub async fn join_sync(&self, qr_json: &str) -> Result<usize> {
        let trimmed = qr_json.trim();
        let qr: SyncQrPayload = serde_json::from_str(trimmed)
            .context("Invalid OpTerm Sync QR payload JSON")?;
        if qr.v != 1 {
            bail!("Unsupported OpTerm Sync protocol version: {}", qr.v);
        }
        let key_bytes = STANDARD
            .decode(qr.key.trim())
            .context("Invalid sync encryption key")?;
        if key_bytes.len() != 32 {
            bail!("Invalid sync encryption key length");
        }
        let mut key = [0u8; 32];
        key.copy_from_slice(&key_bytes);

        let mut candidate_hosts: Vec<String> = Vec::new();
        if !qr.host.trim().is_empty() {
            candidate_hosts.push(qr.host.trim().to_string());
        }
        for h in qr.hosts {
            let clean = h.trim().to_string();
            if !clean.is_empty() && !candidate_hosts.contains(&clean) {
                candidate_hosts.push(clean);
            }
        }
        if candidate_hosts.is_empty() {
            key.zeroize();
            bail!("No valid host IP in Sync payload");
        }

        let res = self
            .exchange_with_candidates(&candidate_hosts, qr.port, &qr.pin, &key, "qr", None, None)
            .await;
        key.zeroize();
        res
    }

    pub async fn join_sync_with_pin(&self, endpoint: &str, pin: &str) -> Result<usize> {
        let (host, port) = parse_sync_endpoint(endpoint)?;
        let clean_pin = pin.trim();
        if clean_pin.len() != 6 || !clean_pin.chars().all(|c| c.is_ascii_digit()) {
            bail!("PIN harus terdiri dari 6 digit angka.");
        }

        let client = reqwest::Client::builder()
            .connect_timeout(std::time::Duration::from_secs(5))
            .timeout(std::time::Duration::from_secs(12))
            .build()?;

        let status_url = format!("http://{}:{}/sync/status", host, port);
        let status_resp = client
            .get(&status_url)
            .send()
            .await
            .with_context(|| {
                format!(
                    "Gagal menghubungi perangkat di {}:{}. Pastikan kedua perangkat di jaringan Wi-Fi pribadi atau Hotspot HP yang sama (beberapa Wi-Fi publik memblokir koneksi antar-perangkat) dan Firewall mengizinkan port 42890.",
                    host, port
                )
            })?;

        if !status_resp.status().is_success() {
            bail!("Peer {}:{} merespons status {}", host, port, status_resp.status());
        }

        let status_json: SyncStatusResponse = status_resp
            .json()
            .await
            .context("Respons status sync tidak valid (pastikan aplikasi tujuan versi terbaru)")?;
        let salt = STANDARD
            .decode(status_json.salt.trim())
            .context("Salt enkripsi dari peer tidak valid")?;
        if salt.len() < 8 {
            bail!("Salt enkripsi dari peer terlalu pendek");
        }

        let (mut pin_key, cli_ecdh_pub, srv_ecdh_pub) =
            if let Some(srv_pub) = status_json.ecdh_pub.as_deref().filter(|s| !s.trim().is_empty()) {
                let (cli_priv, cli_pub) = generate_x25519_keypair()?;
                let mut shared = agree_x25519(cli_priv, srv_pub)?;
                let derived = derive_ecdh_pin_key(&shared, clean_pin, &salt);
                shared.zeroize();
                (derived, Some(cli_pub), Some(srv_pub.trim().to_string()))
            } else {
                (derive_pin_key(clean_pin, &salt), None, None)
            };

        let res = self
            .exchange_with_candidates(
                &[host],
                port,
                clean_pin,
                &pin_key,
                "pin",
                cli_ecdh_pub,
                srv_ecdh_pub,
            )
            .await;
        pin_key.zeroize();
        res
    }

    pub async fn check_linked_device(&self, device_id: &str) -> Result<LinkedDeviceCheckResult> {
        let devices = self.vault.get_linked_devices().await;
        let Some(dev) = devices.into_iter().find(|d| d.device_id == device_id) else {
            bail!("Linked device not found");
        };
        let local_hash = self.vault.compute_vault_hash().await;

        let client = reqwest::Client::builder()
            .connect_timeout(std::time::Duration::from_secs(3))
            .timeout(std::time::Duration::from_secs(5))
            .build()?;

        let url = format!("http://{}:{}/sync/status", dev.last_ip, dev.port);
        match client.get(&url).send().await {
            Ok(resp) if resp.status().is_success() => {
                let st: SyncStatusResponse = resp.json().await?;
                let remote_hash = st.vault_hash;
                let in_sync = !remote_hash.is_empty()
                    && dev.last_vault_hash.as_deref() == Some(remote_hash.as_str());

                if !st.device_name.is_empty() && st.device_name != dev.device_name {
                    let mut updated = dev.clone();
                    updated.device_name = st.device_name.clone();
                    let _ = self.vault.save_linked_device(updated).await;
                }

                Ok(LinkedDeviceCheckResult {
                    device_id: dev.device_id,
                    online: true,
                    in_sync,
                    local_vault_hash: local_hash,
                    remote_vault_hash: Some(remote_hash),
                    remote_device_name: if st.device_name.is_empty() {
                        None
                    } else {
                        Some(st.device_name)
                    },
                    error: None,
                })
            }
            Ok(resp) => Ok(LinkedDeviceCheckResult {
                device_id: dev.device_id,
                online: false,
                in_sync: false,
                local_vault_hash: local_hash,
                remote_vault_hash: None,
                remote_device_name: None,
                error: Some(format!("HTTP {}", resp.status())),
            }),
            Err(e) => {
                let err_str = e.to_string();
                let friendly = if err_str.contains("refused") || err_str.contains("10061") {
                    format!("Host di {} OFF (port {} tertutup)", dev.device_name, dev.port)
                } else if err_str.contains("timed out") || err_str.contains("timeout") {
                    "Timeout (IP berubah atau beda jaringan)".to_string()
                } else {
                    err_str
                };
                Ok(LinkedDeviceCheckResult {
                    device_id: dev.device_id,
                    online: false,
                    in_sync: false,
                    local_vault_hash: local_hash,
                    remote_vault_hash: None,
                    remote_device_name: None,
                    error: Some(friendly),
                })
            }
        }
    }

    pub async fn sync_with_linked_device(&self, device_id: &str) -> Result<usize> {
        let devices = self.vault.get_linked_devices().await;
        let Some(mut dev) = devices.into_iter().find(|d| d.device_id == device_id) else {
            bail!("Linked device not found");
        };

        let key_bytes = STANDARD
            .decode(dev.shared_key.trim())
            .context("Invalid stored shared key for linked device")?;
        if key_bytes.len() != 32 {
            bail!("Invalid stored shared key length");
        }
        let mut key = [0u8; 32];
        key.copy_from_slice(&key_bytes);

        let local_ident = self.vault.get_or_create_device_identity().await;
        let local_port = {
            let lock = self.active.read().await;
            lock.as_ref().map(|s| s.status.port).unwrap_or(DEFAULT_SYNC_PORT)
        };
        let local_payload = self.vault.export_sync_payload().await?;
        let local_json = serde_json::to_vec(&local_payload)?;
        let local_hash = self.vault.compute_vault_hash().await;
        let (nonce_b64, ct_b64) = encrypt_sync_bytes(&key, &local_json)?;

        let req_body = LinkedExchangeRequest {
            device_id: local_ident.device_id,
            device_name: Some(local_ident.device_name),
            listen_port: Some(local_port),
            nonce: nonce_b64,
            ciphertext: ct_b64,
            vault_hash: Some(local_hash),
        };

        let client = reqwest::Client::builder()
            .connect_timeout(std::time::Duration::from_secs(4))
            .timeout(std::time::Duration::from_secs(12))
            .build()?;

        let url = format!("http://{}:{}/sync/linked-exchange", dev.last_ip, dev.port);
        let resp = client.post(&url).json(&req_body).send().await.with_context(|| {
            format!(
                "Device {} ({}:{}) sedang offline atau terisolasi jaringan. Gunakan Hotspot HP atau Wi-Fi pribadi yang sama (tanpa Client Isolation).",
                dev.device_name, dev.last_ip, dev.port
            )
        })?;

        if !resp.status().is_success() {
            let status = resp.status();
            let err = resp.text().await.unwrap_or_default();
            key.zeroize();
            bail!("Peer rejected linked sync ({}): {}", status, err);
        }

        let exchange_resp: SyncExchangeResponse = resp.json().await?;
        let plain_bytes = decrypt_sync_bytes(&key, &exchange_resp.nonce, &exchange_resp.ciphertext)?;
        key.zeroize();

        let remote_payload: SyncVaultPayload = serde_json::from_slice(&plain_bytes)?;
        let merged = self.vault.merge_sync_payload(remote_payload).await?;

        dev.last_synced_at = Some(chrono::Utc::now().to_rfc3339());
        if !exchange_resp.device_name.is_empty() {
            dev.device_name = exchange_resp.device_name;
        }
        if !exchange_resp.vault_hash.is_empty() {
            dev.last_vault_hash = Some(exchange_resp.vault_hash);
        }
        let _ = self.vault.save_linked_device(dev).await;
        let _ = self.app_handle.emit("vault-synced", merged);
        Ok(merged)
    }

    async fn exchange_with_candidates(
        &self,
        candidate_hosts: &[String],
        port: u16,
        pin: &str,
        key: &[u8; 32],
        mode: &str,
        ecdh_pub: Option<String>,
        server_ecdh_pub: Option<String>,
    ) -> Result<usize> {
        let local_ident = self.vault.get_or_create_device_identity().await;
        let local_port = {
            let lock = self.active.read().await;
            lock.as_ref().map(|s| s.status.port).unwrap_or(DEFAULT_SYNC_PORT)
        };
        let local_payload = self.vault.export_sync_payload().await?;
        let local_json = serde_json::to_vec(&local_payload)?;
        let local_hash = self.vault.compute_vault_hash().await;
        let (nonce_b64, ct_b64) = encrypt_sync_bytes(key, &local_json)?;

        let req_body = SyncExchangeRequest {
            pin: pin.trim().to_string(),
            mode: Some(mode.to_string()),
            nonce: nonce_b64,
            ciphertext: ct_b64,
            device_id: Some(local_ident.device_id),
            device_name: Some(local_ident.device_name),
            platform: Some(local_ident.platform),
            listen_port: Some(local_port),
            vault_hash: Some(local_hash),
            ecdh_pub,
            server_ecdh_pub,
        };

        let client = reqwest::Client::builder()
            .connect_timeout(std::time::Duration::from_secs(4))
            .timeout(std::time::Duration::from_secs(12))
            .build()?;

        let mut last_err = String::new();
        for host in candidate_hosts {
            let url = format!("http://{}:{}/sync/exchange", host, port);
            match client.post(&url).json(&req_body).send().await {
                Ok(resp) => {
                    if !resp.status().is_success() {
                        let status = resp.status();
                        let err = resp.text().await.unwrap_or_default();
                        bail!("Sync ditolak oleh {}:{} ({}): {}", host, port, status, err);
                    }
                    let exchange_resp: SyncExchangeResponse = resp.json().await?;
                    let plain_bytes =
                        decrypt_sync_bytes(key, &exchange_resp.nonce, &exchange_resp.ciphertext)?;
                    let remote_payload: SyncVaultPayload = serde_json::from_slice(&plain_bytes)?;
                    let merged = self.vault.merge_sync_payload(remote_payload).await?;

                    if !exchange_resp.device_id.is_empty() {
                        let linked = LinkedDeviceItem {
                            device_id: exchange_resp.device_id,
                            device_name: if exchange_resp.device_name.is_empty() {
                                format!("OpTerm ({})", host)
                            } else {
                                exchange_resp.device_name
                            },
                            platform: if exchange_resp.platform.is_empty() {
                                "mobile".to_string()
                            } else {
                                exchange_resp.platform
                            },
                            last_ip: host.clone(),
                            port,
                            shared_key: STANDARD.encode(key),
                            last_synced_at: Some(chrono::Utc::now().to_rfc3339()),
                            last_vault_hash: if exchange_resp.vault_hash.is_empty() {
                                None
                            } else {
                                Some(exchange_resp.vault_hash)
                            },
                        };
                        let _ = self.vault.save_linked_device(linked).await;
                    }

                    let _ = self.app_handle.emit("vault-synced", merged);
                    return Ok(merged);
                }
                Err(e) => {
                    last_err = format!("{}:{} -> {}", host, port, e);
                }
            }
        }

        bail!(
            "Tidak dapat terhubung ke peer sync ({}). Pastikan satu jaringan Wi-Fi dan izin Firewall port {} sudah dibuka.",
            last_err,
            port
        )
    }
}

fn encrypt_sync_bytes(key: &[u8; 32], plaintext: &[u8]) -> Result<(String, String)> {
    let mut nonce_bytes = [0u8; 12];
    rand::thread_rng().fill_bytes(&mut nonce_bytes);
    let cipher = Aes256Gcm::new_from_slice(key).map_err(|e| anyhow::anyhow!("{:?}", e))?;
    let nonce = Nonce::from_slice(&nonce_bytes);
    let ct = cipher
        .encrypt(nonce, plaintext)
        .map_err(|e| anyhow::anyhow!("Sync encryption failed: {:?}", e))?;
    Ok((STANDARD.encode(nonce_bytes), STANDARD.encode(ct)))
}

fn decrypt_sync_bytes(key: &[u8; 32], nonce_b64: &str, ct_b64: &str) -> Result<Vec<u8>> {
    let nonce_bytes = STANDARD.decode(nonce_b64.trim()).context("Invalid sync nonce")?;
    if nonce_bytes.len() != 12 {
        bail!("Invalid sync nonce length");
    }
    let ct = STANDARD.decode(ct_b64.trim()).context("Invalid sync ciphertext")?;
    let cipher = Aes256Gcm::new_from_slice(key).map_err(|e| anyhow::anyhow!("{:?}", e))?;
    let nonce = Nonce::from_slice(&nonce_bytes);
    let pt = cipher
        .decrypt(nonce, ct.as_ref())
        .map_err(|_| anyhow::anyhow!("Sync decryption failed (invalid PIN or key)"))?;
    Ok(pt)
}

async fn write_http_response(
    stream: &mut TcpStream,
    status_line: &str,
    content_type: &str,
    body: &[u8],
) -> Result<()> {
    let header = format!(
        "HTTP/1.1 {}\r\nContent-Type: {}\r\nContent-Length: {}\r\nConnection: close\r\nAccess-Control-Allow-Origin: *\r\n\r\n",
        status_line,
        content_type,
        body.len()
    );
    stream.write_all(header.as_bytes()).await?;
    stream.write_all(body).await?;
    stream.flush().await?;
    Ok(())
}

#[allow(clippy::too_many_arguments)]
async fn handle_sync_connection(
    mut stream: TcpStream,
    peer_addr: SocketAddr,
    vault: Arc<VaultManager>,
    app_handle: AppHandle,
    active: Arc<RwLock<Option<ActiveSyncServer>>>,
    totp_secret: [u8; 32],
    qr_key: [u8; 32],
    salt_b64: String,
    failed_attempts: Arc<AtomicUsize>,
    cancel_tx: broadcast::Sender<()>,
    ecdh_keys: Arc<Mutex<HashMap<String, agreement::EphemeralPrivateKey>>>,
) -> Result<()> {
    let mut buf = vec![0u8; 65536];
    let mut raw = Vec::new();

    loop {
        let n = tokio::time::timeout(
            std::time::Duration::from_secs(5),
            stream.read(&mut buf),
        )
        .await??;
        if n == 0 {
            break;
        }
        raw.extend_from_slice(&buf[..n]);
        if raw.windows(4).any(|w| w == b"\r\n\r\n") || raw.len() > 16 * 1024 * 1024 {
            break;
        }
    }

    let Some(header_end) = raw.windows(4).position(|w| w == b"\r\n\r\n") else {
        return write_http_response(&mut stream, "400 Bad Request", "application/json", b"{\"error\":\"Malformed HTTP\"}").await;
    };

    let header_str = String::from_utf8_lossy(&raw[..header_end]).into_owned();
    let mut lines = header_str.lines();
    let request_line = lines.next().unwrap_or("").to_string();
    let mut parts = request_line.split_whitespace();
    let method = parts.next().unwrap_or("").to_string();
    let path = parts.next().unwrap_or("").to_string();

    let mut content_length = 0usize;
    let mut is_chunked = false;
    for line in lines {
        if let Some((k, v)) = line.split_once(':') {
            if k.trim().eq_ignore_ascii_case("content-length") {
                content_length = v.trim().parse::<usize>().unwrap_or(0);
            } else if k.trim().eq_ignore_ascii_case("transfer-encoding")
                && v.to_ascii_lowercase().contains("chunked")
            {
                is_chunked = true;
            }
        }
    }

    if content_length > 16 * 1024 * 1024 {
        return write_http_response(&mut stream, "413 Payload Too Large", "application/json", b"{\"error\":\"Payload too large\"}").await;
    }

    let body_start = header_end + 4;
    let decoded_body: Vec<u8> = if is_chunked {
        loop {
            if let Some(decoded) = decode_chunked_body(&raw[body_start..]) {
                break decoded;
            }
            if raw.len() > 16 * 1024 * 1024 {
                return write_http_response(&mut stream, "413 Payload Too Large", "application/json", b"{\"error\":\"Payload too large\"}").await;
            }
            let n = tokio::time::timeout(
                std::time::Duration::from_secs(5),
                stream.read(&mut buf),
            )
            .await??;
            if n == 0 {
                return write_http_response(&mut stream, "400 Bad Request", "application/json", b"{\"error\":\"Incomplete chunked body\"}").await;
            }
            raw.extend_from_slice(&buf[..n]);
        }
    } else {
        while raw.len() - body_start < content_length {
            let n = tokio::time::timeout(
                std::time::Duration::from_secs(5),
                stream.read(&mut buf),
            )
            .await??;
            if n == 0 {
                break;
            }
            raw.extend_from_slice(&buf[..n]);
        }
        raw[body_start..raw.len().min(body_start + content_length)].to_vec()
    };

    if method == "GET" && path.starts_with("/sync/status") {
        let ident = vault.get_or_create_device_identity().await;
        let vault_hash = vault.compute_vault_hash().await;
        let ecdh_pub = if let Ok((priv_key, pub_b64)) = generate_x25519_keypair() {
            let mut guard = ecdh_keys.lock().await;
            if guard.len() >= 16 {
                guard.clear();
            }
            guard.insert(pub_b64.clone(), priv_key);
            Some(pub_b64)
        } else {
            None
        };
        let st = SyncStatusResponse {
            app: "opterm".to_string(),
            v: 1,
            salt: salt_b64,
            device_id: ident.device_id,
            device_name: ident.device_name,
            platform: ident.platform,
            vault_hash,
            ecdh_pub,
        };
        let body = serde_json::to_vec(&st)?;
        return write_http_response(&mut stream, "200 OK", "application/json", &body).await;
    }

    if method == "POST" && path == "/sync/exchange" {
        let req: SyncExchangeRequest = match serde_json::from_slice(&decoded_body) {
            Ok(r) => r,
            Err(_) => {
                return write_http_response(&mut stream, "400 Bad Request", "application/json", b"{\"error\":\"Invalid JSON\"}").await;
            }
        };

        let (step, _) = current_totp_window();
        let pin_curr = compute_totp_pin(&totp_secret, step);
        let pin_prev = compute_totp_pin(&totp_secret, step.saturating_sub(1));
        let submitted_pin = req.pin.trim();

        if submitted_pin != pin_curr && submitted_pin != pin_prev {
            let fails = failed_attempts.fetch_add(1, Ordering::SeqCst) + 1;
            if fails >= MAX_FAILED_ATTEMPTS {
                let _ = cancel_tx.send(());
                let _ = app_handle.emit("wifi-sync-stopped", ());
            }
            return write_http_response(&mut stream, "403 Forbidden", "application/json", b"{\"error\":\"Invalid or expired TOTP PIN\"}").await;
        }

        let mut derived_pin_key = [0u8; 32];
        let active_key: &[u8; 32] = if req.mode.as_deref() == Some("pin") {
            let salt_bytes = STANDARD.decode(salt_b64.trim()).unwrap_or_default();
            if let (Some(cli_pub), Some(srv_pub)) =
                (req.ecdh_pub.as_deref(), req.server_ecdh_pub.as_deref())
            {
                let srv_priv = {
                    let mut guard = ecdh_keys.lock().await;
                    guard.remove(srv_pub.trim())
                };
                if let Some(priv_key) = srv_priv {
                    if let Ok(mut shared) = agree_x25519(priv_key, cli_pub) {
                        derived_pin_key = derive_ecdh_pin_key(&shared, submitted_pin, &salt_bytes);
                        shared.zeroize();
                    } else {
                        return write_http_response(&mut stream, "403 Forbidden", "application/json", b"{\"error\":\"ECDH agreement failed\"}").await;
                    }
                } else {
                    return write_http_response(&mut stream, "403 Forbidden", "application/json", b"{\"error\":\"ECDH session expired, please retry\"}").await;
                }
            } else {
                derived_pin_key = derive_pin_key(submitted_pin, &salt_bytes);
            }
            &derived_pin_key
        } else {
            &qr_key
        };

        let plain = match decrypt_sync_bytes(active_key, &req.nonce, &req.ciphertext) {
            Ok(p) => p,
            Err(e) => {
                derived_pin_key.zeroize();
                let fails = failed_attempts.fetch_add(1, Ordering::SeqCst) + 1;
                if fails >= MAX_FAILED_ATTEMPTS {
                    let _ = cancel_tx.send(());
                    let _ = app_handle.emit("wifi-sync-stopped", ());
                }
                let msg = format!("{{\"error\":\"{}\"}}", e);
                return write_http_response(&mut stream, "403 Forbidden", "application/json", msg.as_bytes()).await;
            }
        };

        let remote_payload: SyncVaultPayload = match serde_json::from_slice(&plain) {
            Ok(p) => p,
            Err(_) => {
                return write_http_response(&mut stream, "400 Bad Request", "application/json", b"{\"error\":\"Invalid vault payload\"}").await;
            }
        };

        let merged_count = vault.merge_sync_payload(remote_payload).await?;
        let merged_payload = vault.export_sync_payload().await?;
        let merged_json = serde_json::to_vec(&merged_payload)?;
        let (resp_nonce, resp_ct) = encrypt_sync_bytes(active_key, &merged_json)?;

        let local_ident = vault.get_or_create_device_identity().await;
        let local_hash = vault.compute_vault_hash().await;

        if let Some(remote_id) = req.device_id.filter(|s| !s.trim().is_empty()) {
            let linked = LinkedDeviceItem {
                device_id: remote_id,
                device_name: req
                    .device_name
                    .filter(|s| !s.trim().is_empty())
                    .unwrap_or_else(|| format!("OpTerm ({})", peer_addr.ip())),
                platform: req.platform.unwrap_or_else(|| "mobile".to_string()),
                last_ip: peer_addr.ip().to_string(),
                port: req.listen_port.unwrap_or(DEFAULT_SYNC_PORT),
                shared_key: STANDARD.encode(active_key),
                last_synced_at: Some(chrono::Utc::now().to_rfc3339()),
                last_vault_hash: req.vault_hash,
            };
            let _ = vault.save_linked_device(linked).await;
        }

        {
            let mut lock = active.write().await;
            if let Some(ref mut srv) = *lock {
                srv.status.last_synced_at = Some(chrono::Utc::now().to_rfc3339());
                srv.status.last_merged_count = merged_count;
            }
        }
        let _ = app_handle.emit("vault-synced", merged_count);

        let resp_obj = SyncExchangeResponse {
            nonce: resp_nonce,
            ciphertext: resp_ct,
            merged_count,
            device_id: local_ident.device_id,
            device_name: local_ident.device_name,
            platform: local_ident.platform,
            vault_hash: local_hash,
        };
        let resp_bytes = serde_json::to_vec(&resp_obj)?;
        derived_pin_key.zeroize();
        return write_http_response(&mut stream, "200 OK", "application/json", &resp_bytes).await;
    }

    if method == "POST" && path == "/sync/linked-exchange" {
        let req: LinkedExchangeRequest = match serde_json::from_slice(&decoded_body) {
            Ok(r) => r,
            Err(_) => {
                return write_http_response(&mut stream, "400 Bad Request", "application/json", b"{\"error\":\"Invalid JSON\"}").await;
            }
        };

        let devices = vault.get_linked_devices().await;
        let Some(mut dev) = devices.into_iter().find(|d| d.device_id == req.device_id) else {
            return write_http_response(&mut stream, "403 Forbidden", "application/json", b"{\"error\":\"Device is not linked\"}").await;
        };

        let Ok(key_bytes) = STANDARD.decode(dev.shared_key.trim()) else {
            return write_http_response(&mut stream, "403 Forbidden", "application/json", b"{\"error\":\"Invalid device key\"}").await;
        };
        if key_bytes.len() != 32 {
            return write_http_response(&mut stream, "403 Forbidden", "application/json", b"{\"error\":\"Invalid key length\"}").await;
        }
        let mut key = [0u8; 32];
        key.copy_from_slice(&key_bytes);

        let plain = match decrypt_sync_bytes(&key, &req.nonce, &req.ciphertext) {
            Ok(p) => p,
            Err(e) => {
                key.zeroize();
                let msg = format!("{{\"error\":\"{}\"}}", e);
                return write_http_response(&mut stream, "403 Forbidden", "application/json", msg.as_bytes()).await;
            }
        };

        let remote_payload: SyncVaultPayload = match serde_json::from_slice(&plain) {
            Ok(p) => p,
            Err(_) => {
                key.zeroize();
                return write_http_response(&mut stream, "400 Bad Request", "application/json", b"{\"error\":\"Invalid vault payload\"}").await;
            }
        };

        let merged_count = vault.merge_sync_payload(remote_payload).await?;
        let merged_payload = vault.export_sync_payload().await?;
        let merged_json = serde_json::to_vec(&merged_payload)?;
        let (resp_nonce, resp_ct) = encrypt_sync_bytes(&key, &merged_json)?;
        key.zeroize();

        dev.last_ip = peer_addr.ip().to_string();
        if let Some(p) = req.listen_port {
            dev.port = p;
        }
        if let Some(name) = req.device_name.filter(|s| !s.trim().is_empty()) {
            dev.device_name = name;
        }
        dev.last_synced_at = Some(chrono::Utc::now().to_rfc3339());
        if req.vault_hash.is_some() {
            dev.last_vault_hash = req.vault_hash;
        }
        let _ = vault.save_linked_device(dev).await;

        let local_ident = vault.get_or_create_device_identity().await;
        let local_hash = vault.compute_vault_hash().await;

        let _ = app_handle.emit("vault-synced", merged_count);

        let resp_obj = SyncExchangeResponse {
            nonce: resp_nonce,
            ciphertext: resp_ct,
            merged_count,
            device_id: local_ident.device_id,
            device_name: local_ident.device_name,
            platform: local_ident.platform,
            vault_hash: local_hash,
        };
        let resp_bytes = serde_json::to_vec(&resp_obj)?;
        return write_http_response(&mut stream, "200 OK", "application/json", &resp_bytes).await;
    }

    if method == "POST" && path == "/sync/presence" {
        let req: PresenceRequest = match serde_json::from_slice(&decoded_body) {
            Ok(r) => r,
            Err(_) => {
                return write_http_response(&mut stream, "400 Bad Request", "application/json", b"{\"error\":\"Invalid JSON\"}").await;
            }
        };

        let devices = vault.get_linked_devices().await;
        let Some(mut dev) = devices.into_iter().find(|d| d.device_id == req.device_id) else {
            return write_http_response(&mut stream, "403 Forbidden", "application/json", b"{\"error\":\"Device is not linked\"}").await;
        };

        let Ok(key_bytes) = STANDARD.decode(dev.shared_key.trim()) else {
            return write_http_response(&mut stream, "403 Forbidden", "application/json", b"{\"error\":\"Invalid device key\"}").await;
        };
        if key_bytes.len() != 32 {
            return write_http_response(&mut stream, "403 Forbidden", "application/json", b"{\"error\":\"Invalid key length\"}").await;
        }
        let mut key = [0u8; 32];
        key.copy_from_slice(&key_bytes);

        let plain = match decrypt_sync_bytes(&key, &req.nonce, &req.ciphertext) {
            Ok(p) => {
                key.zeroize();
                p
            }
            Err(_) => {
                key.zeroize();
                return write_http_response(&mut stream, "403 Forbidden", "application/json", b"{\"error\":\"Invalid presence signature\"}").await;
            }
        };

        if let Ok(payload) = serde_json::from_slice::<PresencePayload>(&plain) {
            dev.last_ip = peer_addr.ip().to_string();
            if let Some(p) = payload.listen_port {
                dev.port = p;
            }
            if let Some(name) = payload.device_name.filter(|s| !s.trim().is_empty()) {
                dev.device_name = name;
            }
            let _ = vault.save_linked_device(dev).await;
            let _ = app_handle.emit("vault-synced", 0usize);
        }

        return write_http_response(&mut stream, "200 OK", "application/json", b"{\"ok\":true}").await;
    }

    write_http_response(&mut stream, "404 Not Found", "application/json", b"{\"error\":\"Not found\"}").await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_pin_key_and_aes_roundtrip() {
        let salt = b"0123456789abcdef";
        let k1 = derive_pin_key("482915", salt);
        let k2 = derive_pin_key("482915", salt);
        assert_eq!(k1, k2);
        let (nonce, ct) = encrypt_sync_bytes(&k1, b"hello-opterm-sync").unwrap();
        let pt = decrypt_sync_bytes(&k2, &nonce, &ct).unwrap();
        assert_eq!(pt, b"hello-opterm-sync");
    }

    #[test]
    fn test_parse_sync_endpoint() {
        assert_eq!(
            parse_sync_endpoint("192.168.1.25:42890").unwrap(),
            ("192.168.1.25".to_string(), 42890)
        );
        assert_eq!(
            parse_sync_endpoint("192.168.1.25").unwrap(),
            ("192.168.1.25".to_string(), DEFAULT_SYNC_PORT)
        );
        assert!(parse_sync_endpoint("-badhost:42890").is_err());
    }
}
