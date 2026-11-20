use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;
use tokio::sync::Mutex;
use serde::{Deserialize, Serialize};

use crate::models::DeviceIdentity;
use crate::vault::VaultManager;

pub static SYNC_SERVER_RUNNING: AtomicBool = AtomicBool::new(false);
static ACTIVE_OTP: Mutex<Option<String>> = Mutex::const_new(None);

#[derive(Debug, Serialize, Deserialize)]
pub struct SyncHandshakePacket {
    pub step: String, // "probe", "challenge", "commit"
    pub sender_id: String,
    pub sender_name: String,
    pub platform: String,
    pub otp: Option<String>,
    pub payload_base64: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SyncResponsePacket {
    pub success: bool,
    pub message: String,
    pub receiver_id: String,
    pub receiver_name: String,
    pub payload_base64: Option<String>,
}

pub struct SyncService {
    vault: Arc<VaultManager>,
}

impl SyncService {
    pub fn new(vault: Arc<VaultManager>) -> Self {
        Self { vault }
    }

    pub async fn start_server(&self, port: u16, otp: String) -> Result<String, String> {
        if SYNC_SERVER_RUNNING.load(Ordering::SeqCst) {
            return Ok(format!("Server already running on port {}", port));
        }

        let addr = format!("0.0.0.0:{}", port);
        let listener = TcpListener::bind(&addr).await.map_err(|e| e.to_string())?;
        
        SYNC_SERVER_RUNNING.store(true, Ordering::SeqCst);
        {
            let mut opt = ACTIVE_OTP.lock().await;
            *opt = Some(otp.clone());
        }

        let vault_clone = self.vault.clone();
        tokio::spawn(async move {
            let timeout_duration = std::time::Duration::from_secs(300); // 5 min auto-stop
            let start = std::time::Instant::now();

            while SYNC_SERVER_RUNNING.load(Ordering::SeqCst) {
                if start.elapsed() >= timeout_duration {
                    break;
                }

                tokio::select! {
                    Ok((mut socket, _peer)) = listener.accept() => {
                        let v = vault_clone.clone();
                        tokio::spawn(async move {
                            let mut buf = vec![0u8; 65536 * 16]; // 1MB buffer for sync package
                            if let Ok(n) = socket.read(&mut buf).await {
                                if n == 0 { return; }
                                let req_str = String::from_utf8_lossy(&buf[..n]);
                                if let Ok(packet) = serde_json::from_str::<SyncHandshakePacket>(&req_str) {
                                    let identity = v.get_or_create_device_identity().await;
                                    let expected_otp = {
                                        let guard = ACTIVE_OTP.lock().await;
                                        guard.clone().unwrap_or_default()
                                    };

                                    match packet.step.as_str() {
                                        "probe" => {
                                            let res = SyncResponsePacket {
                                                success: true,
                                                message: "OpTerm Sync Host Ready".to_string(),
                                                receiver_id: identity.device_id,
                                                receiver_name: identity.device_name,
                                                payload_base64: None,
                                            };
                                            if let Ok(json) = serde_json::to_string(&res) {
                                                let _ = socket.write_all(json.as_bytes()).await;
                                            }
                                        }
                                        "commit" => {
                                            if packet.otp.as_deref() == Some(&expected_otp) && !expected_otp.is_empty() {
                                                // 1. If client sent a payload, import it (Two-Way Merge)
                                                if let Some(client_payload) = packet.payload_base64 {
                                                    let _ = v.import_encrypted_backup(&client_payload, &expected_otp).await;
                                                }

                                                // 2. Export server vault encrypted with OTP to client
                                                let server_payload = v.export_encrypted_backup(&expected_otp).await.ok();

                                                // 3. Save client as paired device
                                                let paired = DeviceIdentity {
                                                    device_id: packet.sender_id,
                                                    device_name: packet.sender_name,
                                                    device_type: "desktop".to_string(),
                                                    platform: packet.platform,
                                                    ip_address: None,
                                                    paired_at: chrono::Utc::now().to_rfc3339(),
                                                    last_seen: chrono::Utc::now().to_rfc3339(),
                                                    status: "connected".to_string(),
                                                };
                                                let _ = v.save_paired_device(paired).await;

                                                let res = SyncResponsePacket {
                                                    success: true,
                                                    message: "Vault sync & pairing successful".to_string(),
                                                    receiver_id: identity.device_id,
                                                    receiver_name: identity.device_name,
                                                    payload_base64: server_payload,
                                                };
                                                if let Ok(json) = serde_json::to_string(&res) {
                                                    let _ = socket.write_all(json.as_bytes()).await;
                                                }
                                            } else {
                                                let res = SyncResponsePacket {
                                                    success: false,
                                                    message: "Invalid OTP verification code".to_string(),
                                                    receiver_id: identity.device_id,
                                                    receiver_name: identity.device_name,
                                                    payload_base64: None,
                                                };
                                                if let Ok(json) = serde_json::to_string(&res) {
                                                    let _ = socket.write_all(json.as_bytes()).await;
                                                }
                                            }
                                        }
                                        _ => {}
                                    }
                                }
                            }
                        });
                    }
                    _ = tokio::time::sleep(std::time::Duration::from_millis(500)) => {}
                }
            }

            SYNC_SERVER_RUNNING.store(false, Ordering::SeqCst);
            let mut opt = ACTIVE_OTP.lock().await;
            *opt = None;
        });

        Ok("Sync server started".to_string())
    }

    pub async fn stop_server(&self) {
        SYNC_SERVER_RUNNING.store(false, Ordering::SeqCst);
        let mut opt = ACTIVE_OTP.lock().await;
        *opt = None;
    }

    pub async fn client_probe(&self, target_address: &str) -> Result<SyncResponsePacket, String> {
        let addr = if target_address.contains(':') {
            target_address.to_string()
        } else {
            format!("{}:42880", target_address)
        };

        let mut stream = tokio::time::timeout(
            std::time::Duration::from_secs(4),
            tokio::net::TcpStream::connect(&addr),
        )
        .await
        .map_err(|_| "Connection timed out. Ensure target device is on the same local network.".to_string())?
        .map_err(|e| format!("Could not connect to {}: {}", addr, e))?;

        let identity = self.vault.get_or_create_device_identity().await;
        let req = SyncHandshakePacket {
            step: "probe".to_string(),
            sender_id: identity.device_id,
            sender_name: identity.device_name,
            platform: std::env::consts::OS.to_string(),
            otp: None,
            payload_base64: None,
        };

        let req_json = serde_json::to_string(&req).map_err(|e| e.to_string())?;
        stream.write_all(req_json.as_bytes()).await.map_err(|e| e.to_string())?;

        let mut buf = vec![0u8; 8192];
        let n = stream.read(&mut buf).await.map_err(|e| e.to_string())?;
        let res_json = String::from_utf8_lossy(&buf[..n]);
        serde_json::from_str::<SyncResponsePacket>(&res_json).map_err(|e| e.to_string())
    }

    pub async fn client_commit(
        &self,
        target_address: &str,
        otp: &str,
    ) -> Result<SyncResponsePacket, String> {
        let addr = if target_address.contains(':') {
            target_address.to_string()
        } else {
            format!("{}:42880", target_address)
        };

        let mut stream = tokio::time::timeout(
            std::time::Duration::from_secs(6),
            tokio::net::TcpStream::connect(&addr),
        )
        .await
        .map_err(|_| "Connection timed out.".to_string())?
        .map_err(|e| format!("Failed to connect: {}", e))?;

        // 1. Export local vault with OTP
        let local_payload = self.vault.export_encrypted_backup(otp).await.ok();
        let identity = self.vault.get_or_create_device_identity().await;

        let req = SyncHandshakePacket {
            step: "commit".to_string(),
            sender_id: identity.device_id.clone(),
            sender_name: identity.device_name.clone(),
            platform: std::env::consts::OS.to_string(),
            otp: Some(otp.to_string()),
            payload_base64: local_payload,
        };

        let req_json = serde_json::to_string(&req).map_err(|e| e.to_string())?;
        stream.write_all(req_json.as_bytes()).await.map_err(|e| e.to_string())?;

        let mut buf = vec![0u8; 65536 * 16]; // 1MB buffer
        let n = stream.read(&mut buf).await.map_err(|e| e.to_string())?;
        let res_json = String::from_utf8_lossy(&buf[..n]);
        let res = serde_json::from_str::<SyncResponsePacket>(&res_json)
            .map_err(|e| format!("Failed to parse response: {}", e))?;

        if res.success {
            // Import server's vault data
            if let Some(server_payload) = res.payload_base64.as_ref() {
                let _ = self.vault.import_encrypted_backup(server_payload, otp).await;
            }

            // Save server as paired device
            let server_device = DeviceIdentity {
                device_id: res.receiver_id.clone(),
                device_name: res.receiver_name.clone(),
                device_type: "desktop".to_string(),
                platform: "remote".to_string(),
                ip_address: Some(addr),
                paired_at: chrono::Utc::now().to_rfc3339(),
                last_seen: chrono::Utc::now().to_rfc3339(),
                status: "connected".to_string(),
            };
            let _ = self.vault.save_paired_device(server_device).await;
        }

        Ok(res)
    }
}
