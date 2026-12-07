# OpTerm Technical & Architectural Manual
### Version 1.0.2-no-sync &bull; Created & Engineered by Zefoton Technologies

---

## 1. Executive Summary & Architecture Overview

**OpTerm** is an offline, local-first, zero-telemetry SSH desktop client for **Windows 10/11 (x64)** developed by **Zefoton Technologies**. It is engineered using **Tauri v2** (Rust + Tokio backend) and **React 18 / TypeScript / Vite / Tailwind CSS** (Frontend).

All host profiles, credentials, SSH private keys, snippets, tunnels, and known host fingerprints remain strictly on the user's workstation, encrypted locally with authenticated AEAD ciphers.

```text
+---------------------------------------------------------------------------------------+
|                               OpTerm Desktop (Windows)                                |
+---------------------------------------------------------------------------------------+
|  Frontend (React 18 + TypeScript + Vite + Tailwind CSS)                               |
|  - Multi-Pane Terminal (xterm.js + WebGL GPU addon + FitAddon + SearchAddon)          |
|  - Adaptive rAF Write Coalescing & Clean Pane Lifecycle Disposal                       |
|  - Unified Host Auth (Username, Password, SSH Key Priority)                           |
|  - Known Hosts Anti-MITM Verification Dialog                                          |
|  - Port Forwarding UI (Local -L, Remote -R, Dynamic SOCKS5 -D) with Live Tx/Rx        |
|  - Dual-Pane SFTP, Command Snippets Right Sidebar, Network Tools, BYOK AI Copilot     |
+---------------------------------------------------------------------------------------+
                                           | Tauri v2 IPC
+---------------------------------------------------------------------------------------+
|  Backend (Rust + Tokio Async Runtime + russh + portable-pty)                          |
|  - Native Windows ConPTY (`portable-pty`) & Pure-Rust Async SSH (`russh`)             |
|  - Adaptive PTY IPC Micro-Batching (0ms interactive / 6ms-32KB flood coalescing)      |
|  - Memory Zeroization (`zeroize`) for Secrets & Backup Plaintext                      |
|  - Metered TCP Loopback Proxy for Port Forwarding (`Tx` / `Rx`) + Clean Exit Kill     |
|  - SQLite Encrypted Vault (`opterm_vault.sqlite`) + Windows DPAPI Master Key          |
|  - Portable Encrypted Backup/Restore (`.tar.gz` with Argon2id + AES-256-GCM)          |
+---------------------------------------------------------------------------------------+
```

---

## 2. Security & Zero-Knowledge Vault Specifications

### 2.1 Local Vault Encryption
- **Master Key Protection**: On Windows, the 256-bit vault master key (`.vault_mk`) is sealed using **Windows DPAPI** (`CryptProtectData`) and protected with user-only NTFS ACLs (`icacls`).
- **Field Encryption**: Sensitive fields (hostnames, usernames, passwords, passphrases, SSH private keys, startup scripts, AI API keys) are encrypted individually using **AES-256-GCM** with a unique random 96-bit nonce per write (`OPENC1:` prefix).
- **Memory Zeroization**: Sensitive buffers (`private_key`, backup `key_bytes`, and decrypted JSON `plaintext`) implement `zeroize` to overwrite RAM bytes immediately after use.

### 2.2 Portable Backup & Restore Format (`.tar.gz`)
- **Archive Structure**: A standard `.tar.gz` containing `opterm_vault.enc` and `manifest.json` (format metadata only, zero plaintext user data).
- **Payload Format**: `"OPTBK1"` (6B) || `salt` (16B) || `nonce` (12B) || `AES-256-GCM ciphertext`.
- **Key Derivation**: **Argon2id** (`argon2::Argon2::default()`) with a minimum 8-character passphrase.
- **Restore Safety**:
  - Decompressed payload size is capped at **64 MB** to prevent decompression bomb OOM.
  - Database writes execute inside a single atomic SQLite transaction (`BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK`).
  - Restored port-forward rules are forced to `active = false` (`stopped`).

---

## 3. Port Forwarding & Lifecycle Guarantees

- `ForwardManager` spawns `ssh -N` tunnels (`-L`, `-R`, `-D`) routed through a local loopback TCP metering proxy (`pipe_with_meter`), counting exact `bytesSent` (`Tx`) and `bytesReceived` (`Rx`) bytes and emitting `port-forward-stats` events every 500 ms while traffic flows.
- On window close (`WindowEvent::CloseRequested`) and application exit (`RunEvent::ExitRequested` / `RunEvent::Exit`), `ForwardManager::stop_all_tunnels()` terminates all child `ssh` processes and resets all rules to `stopped`.
- On startup, `VaultManager::init_schema` resets any stale `active = 1` rows left by an ungraceful kill or crash.

---

## 4. Official Contact & License
- **License**: GNU General Public License v3.0 (GPL-3.0)
- **Maintainer**: Zefoton Technologies (`support@zefoton.com`)
- **Repository**: https://github.com/zefoton/opterm
