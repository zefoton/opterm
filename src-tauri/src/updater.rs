use aes_gcm::{aead::Aead, Aes256Gcm, KeyInit, Nonce};
use anyhow::Result;
use base64::{engine::general_purpose::STANDARD, Engine};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::HashMap;

use crate::models::UpdateCheckResult;

/// Bezn Technologies release feed encryption key (AES-256-GCM, 32 bytes)
/// Used to encrypt/decrypt `update.enc` and `encrypted_payload` across all platforms.
const OPTERM_RELEASE_FEED_KEY: [u8; 32] = [
    0x4f, 0x70, 0x54, 0x65, 0x72, 0x6d, 0x42, 0x65,
    0x7a, 0x6e, 0x50, 0x72, 0x6f, 0x6a, 0x65, 0x63,
    0x74, 0x52, 0x65, 0x6c, 0x65, 0x61, 0x73, 0x65,
    0x32, 0x30, 0x32, 0x36, 0x4b, 0x65, 0x79, 0x21,
];

#[derive(Debug, Deserialize, Serialize, Clone)]
struct PlatformEntry {
    url: String,
    #[serde(default)]
    signature: String,
    #[serde(default)]
    sha256: String,
    version: String,
}

#[derive(Debug, Deserialize, Serialize)]
struct RemoteVersionManifest {
    #[serde(default)]
    version: String,
    #[serde(rename = "versionCode", default)]
    version_code: u32,
    #[serde(default)]
    changelog: String,
    #[serde(rename = "releaseDate", alias = "release_date", default)]
    release_date: String,
    #[serde(default)]
    platforms: HashMap<String, PlatformEntry>,
    #[serde(default)]
    downloads: HashMap<String, String>,
    #[serde(default)]
    sha256: HashMap<String, String>,
    #[serde(rename = "encryptedPayload")]
    encrypted_payload: Option<String>,
}

fn parse_semver(v: &str) -> (u32, u32, u32) {
    let cleaned = v.trim().trim_start_matches('v');
    let parts: Vec<u32> = cleaned
        .split('.')
        .filter_map(|p| p.split('-').next()?.parse::<u32>().ok())
        .collect();
    (
        parts.first().copied().unwrap_or(0),
        parts.get(1).copied().unwrap_or(0),
        parts.get(2).copied().unwrap_or(0),
    )
}

pub fn is_newer_version(latest: &str, current: &str) -> bool {
    parse_semver(latest) > parse_semver(current)
}

/// Decrypts a base64-encoded `nonce (12B) || ciphertext` AES-256-GCM update payload.
pub fn decrypt_update_payload(encrypted_b64: &str) -> Result<String> {
    let raw = STANDARD
        .decode(encrypted_b64.trim())
        .map_err(|e| anyhow::anyhow!("Invalid base64 update payload: {}", e))?;
    if raw.len() < 13 {
        anyhow::bail!("Encrypted update payload too short.");
    }
    let (nonce_bytes, ciphertext) = raw.split_at(12);
    let cipher = Aes256Gcm::new_from_slice(&OPTERM_RELEASE_FEED_KEY)
        .map_err(|e| anyhow::anyhow!("Failed to initialize update cipher: {}", e))?;
    let nonce = Nonce::from_slice(nonce_bytes);
    let plaintext = cipher
        .decrypt(nonce, ciphertext)
        .map_err(|_| anyhow::anyhow!("Failed to decrypt or authenticate update payload."))?;
    Ok(String::from_utf8(plaintext)?)
}

pub fn verify_sha256(data: &[u8], expected_hex: &str) -> bool {
    let mut hasher = Sha256::new();
    hasher.update(data);
    let digest = hasher.finalize();
    let hex_str: String = digest.iter().map(|b| format!("{:02x}", b)).collect();
    hex_str.eq_ignore_ascii_case(expected_hex.trim())
}

fn select_platform_key() -> &'static str {
    match std::env::consts::OS {
        "windows" => "windows-x86_64",
        "linux" => "linux-x86_64-appimage",
        "android" => "android-arm64",
        _ => "windows-x86_64",
    }
}

fn select_os_key() -> &'static str {
    match std::env::consts::OS {
        "windows" => "windows",
        "linux" => "linux_appimage",
        "macos" => "macos",
        "android" => "android",
        "ios" => "ios",
        _ => "windows",
    }
}

pub async fn check_for_updates(feed_url: Option<String>) -> Result<UpdateCheckResult> {
    let url = feed_url.unwrap_or_else(|| "https://opterm.beznproject.com/version.json".to_string());
    let current_version = if let Ok(v) = serde_json::from_str::<serde_json::Value>(include_str!("../../version.json")) {
        if std::env::consts::OS == "android" {
            v.get("mobile").and_then(|x| x.as_str()).unwrap_or("1.3.3").to_string()
        } else if std::env::consts::OS == "linux" {
            v.get("linux").and_then(|x| x.as_str()).unwrap_or("1.3.3").to_string()
        } else {
            v.get("desktop").and_then(|x| x.as_str()).unwrap_or(env!("CARGO_PKG_VERSION")).to_string()
        }
    } else {
        env!("CARGO_PKG_VERSION").to_string()
    };

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(10))
        .user_agent(format!("OpTerm/{}", current_version))
        .build()?;

    let resp = client.get(&url).send().await?;
    if !resp.status().is_success() {
        anyhow::bail!("Update server returned HTTP {}", resp.status());
    }

    let body_text = resp.text().await?;
    let mut manifest: RemoteVersionManifest = serde_json::from_str(&body_text)?;
    let mut encrypted_verified = false;

    if let Some(ref enc_b64) = manifest.encrypted_payload {
        let decrypted_json = decrypt_update_payload(enc_b64)?;
        let verified_manifest: RemoteVersionManifest = serde_json::from_str(&decrypted_json)?;
        manifest.version = verified_manifest.version;
        if verified_manifest.version_code > 0 {
            manifest.version_code = verified_manifest.version_code;
        }
        if !verified_manifest.changelog.is_empty() {
            manifest.changelog = verified_manifest.changelog;
        }
        if !verified_manifest.platforms.is_empty() {
            manifest.platforms = verified_manifest.platforms;
        }
        if !verified_manifest.downloads.is_empty() {
            manifest.downloads = verified_manifest.downloads;
        }
        if !verified_manifest.sha256.is_empty() {
            manifest.sha256 = verified_manifest.sha256;
        }
        encrypted_verified = true;
    }

    let platform_key = select_platform_key();
    if let Some(entry) = manifest.platforms.get(platform_key) {
        let has_update = is_newer_version(&entry.version, &current_version);
        return Ok(UpdateCheckResult {
            has_update,
            current_version,
            latest_version: entry.version.clone(),
            version_code: manifest.version_code,
            changelog: manifest.changelog,
            release_date: manifest.release_date,
            download_url: entry.url.clone(),
            sha256: if entry.sha256.is_empty() { None } else { Some(entry.sha256.clone()) },
            encrypted_verified,
        });
    }

    let os_key = select_os_key();
    let download_url = manifest
        .downloads
        .get(os_key)
        .or_else(|| manifest.downloads.get("windows"))
        .cloned()
        .unwrap_or_else(|| "https://opterm.beznproject.com/#/downloads".to_string());

    let sha256 = manifest.sha256.get(os_key).cloned();
    let has_update = is_newer_version(&manifest.version, &current_version);

    Ok(UpdateCheckResult {
        has_update,
        current_version,
        latest_version: manifest.version,
        version_code: manifest.version_code,
        changelog: manifest.changelog,
        release_date: manifest.release_date,
        download_url,
        sha256,
        encrypted_verified,
    })
}
