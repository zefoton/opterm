# OpTerm Technical & Architectural Manual
### Version 1.2.2 &bull; Created & Engineered by Bezn Project

---

## 1. Executive Summary & Architecture Overview

**OpTerm** is an enterprise-grade, high-performance, zero-telemetry SSH desktop terminal client developed by **Bezn Project**. It is engineered using **Tauri v2** (Rust Tokio backend) and **React 18 / TypeScript / Vite / Tailwind CSS** (Frontend).

Unlike cloud-dependent terminal clients, OpTerm operates on a **strict local-first, zero-knowledge architecture**. All host profiles, credentials, SSH keys, certificates, snippets, tunnels, and known host fingerprints remain on the user's workstation, encrypted locally with authenticated AEAD ciphers.

```
+---------------------------------------------------------------------------------------+
|                                    OpTerm Desktop                                     |
+---------------------------------------------------------------------------------------+
|  Frontend (React 18 + TypeScript + Vite + Tailwind CSS)                               |
|  - Multi-Pane Terminal (xterm.js + WebGL GPU addon + FitAddon + Ctrl+/- Zoom)         |
|  - Unified Host Auth (Username, Password, SSH Key Priority, zero SSH Agent)          |
|  - In-Terminal Connection State & Inline Credential Retry                             |
|  - Known Hosts Anti-MITM Verification Dialog                                          |
|  - Port Forwarding UI (Local -L, Remote -R, Dynamic SOCKS5 -D)                       |
|  - Mobile Adaptive UI (Bottom Navigation & Virtual Extra Keys: ESC, TAB, Arrows)     |
+---------------------------------------------------------------------------------------+
                                           ↕ Tauri v2 IPC
+---------------------------------------------------------------------------------------+
|  Backend (Rust + Tokio Async Runtime + Portable-PTY / Native ConPTY)                  |
|  - Native OS PTY (`CreatePseudoConsole` / `openpty`) with live `SIGWINCH` resize      |
|  - Streaming UTF-8 decoder & untruncated MOTD / system login banner                   |
|  - Modern Cipher Hardening: curve25519-sha256, chacha20-poly1305, aes256-gcm         |
|  - Memory Zeroization (`zeroize`) post-handshake                                      |
|  - Background asynchronous OS Distro detection                                        |
|  - Local / Remote / SOCKS5 Dynamic SSH Forwarding Process Engine                     |
|  - SQLite Encrypted Vault (`opterm_vault.sqlite`)                                     |
+---------------------------------------------------------------------------------------+
```

---

## 2. Security & Zero-Knowledge Vault Specifications

### 2.1 Cryptographic Standards
- **Cipher**: AES-256-GCM / ChaCha20-Poly1305 (Authenticated Encryption with Associated Data - AEAD).
- **Key Derivation Function (KDF)**: Argon2id (memory-hard, resistant to GPU/ASIC brute-force attacks).
- **Entropy**: Unique random 96-bit nonce/salt generated cryptographically for every entry.
- **Zeroize Memory Protection**: Critical credential memory buffers (passwords, private key strings, passphrases) in Rust implement the `Zeroize` trait, which actively overwrites RAM bytes with zeros upon drop to eliminate credential exposure via core dumps or memory inspection.

### 2.2 Network Security & Modern Cipher Prioritization
OpTerm strictly enforces modern cryptographic protocols for all remote connections:
- **Key Exchange (KEX)**: `curve25519-sha256, curve25519-sha256@libssh.org, ecdh-sha2-nistp521, ecdh-sha2-nistp384, ecdh-sha2-nistp256, diffie-hellman-group-exchange-sha256`.
- **Ciphers**: `chacha20-poly1305@openssh.com, aes256-gcm@openssh.com, aes128-gcm@openssh.com, aes256-ctr, aes192-ctr, aes128-ctr`.
- **Message Authentication (MAC)**: `hmac-sha2-512-etm@openssh.com, hmac-sha2-256-etm@openssh.com, hmac-sha2-512, hmac-sha2-256`.

---

## 3. Host Authentication & Connection Management

### 3.1 Unified Authentication Fields
In compliance with simplified user experience standards:
- The previous auth method selector and "SSH Agent" options have been completely removed.
- The host configuration form simultaneously displays **Username**, **Password**, and **SSH Key**.
- **Priority Logic**: If an SSH Key is selected or uploaded, OpTerm automatically prioritizes public-key authentication. If no key is provided, OpTerm falls back to Password / Keyboard-Interactive authentication.

### 3.2 In-Terminal Connection State & Inline Retry
When opening an SSH connection:
1. **Connecting State**: A clean, non-obtrusive `Connecting to [host]...` overlay appears centered in the terminal pane while the PTY handshake proceeds.
2. **Untruncated Output**: OpTerm streams the complete, authentic Message of the Day (MOTD), system banners, last login timestamps, and user prompt directly from the server without any filtering, truncation, or synthetic wrapping.
3. **Inline Credential Retry**: If authentication fails (wrong password, passphrase required, key mismatch, or connection refused), OpTerm displays an inline card directly over the terminal canvas:
   - Displays exact error diagnostics.
   - Provides fields to immediately retype/update the password or pick an alternate SSH key from Keychain.
   - A single click on **Retry & Save** persists the updated credentials to the SQLite Vault and instantly re-initiates the SSH handshake without forcing the user to close the tab or leave the active workspace.

### 3.3 Known Hosts Anti-MITM Verification & System Sync
- Every remote server's cryptographic public key fingerprint is stored in the SQLite `known_hosts` table.
- **Automatic System Sync**: To prevent empty lists when connecting to hosts already trusted by the system OpenSSH client, OpTerm scans and parses `%USERPROFILE%\.ssh\known_hosts` (Windows) and `~/.ssh/known_hosts` (Linux/macOS) into OpTerm's encrypted SQLite table upon initialization and inspection.
- When an unknown server is encountered, OpTerm displays an in-terminal fingerprint verification prompt requiring explicit user authorization (**Trust & Save Host Key**).
- A dedicated **Known Hosts Manager** allows inspection and one-click deletion of saved fingerprints.

---

## 4. P2P Local LAN Synchronization Architecture

OpTerm provides a decentralized, local-first synchronization mechanism for seamless data transfer between devices on the same local network without cloud dependency:

### 4.1 Device Identity & Cryptographic ID
- Every device generates and maintains a unique local identity stored in the SQLite table `local_identity`:
  - **Device ID**: Cryptographically random unique identifier prefixed with `OPT-` (e.g. `OPT-A8E2B1F4`).
  - **Device Name**: Automatically seeded from the workstation OS hostname and customizable by the user.
  - **Platform & OS Type**: Categorized as `desktop` or `mobile` with OS detection (`windows`, `linux`, `macos`, `android`, `ios`).

### 4.2 Local Pairing & OTP Handshake Flow
1. **Device Discovery & Connection Request**:
   - Desktop instances expose a lightweight local synchronization endpoint.
   - Mobile devices can scan a connection QR code containing the local server address and handshake token.
2. **One-Time Password (OTP) Verification**:
   - The initiating device displays an ephemeral 6-digit numeric OTP generated securely via `rand::thread_rng()`.
   - The recipient confirms or enters the OTP.
3. **User Authorization & Acceptance**:
   - The host device receives a connection request notification showing the requester's Device Name, IP, and OTP.
   - Explicit user action (**Accept** or **Decline**) is required before any payload is transferred.
4. **Git-Like Conflict Resolution**:
   - When synchronizing host entries and keychains between paired devices, timestamped conflict detection is enforced with explicit overwrite/merge options.

---

## 5. SSH Port Forwarding Engine

OpTerm provides three bidirectional tunnel architectures:
1. **Local Port Forwarding (`-L`)**: Binds a local workstation port (`127.0.0.1:<local_port>`) and securely routes traffic to `<remote_host>:<remote_port>` through the intermediary SSH server.
2. **Remote Reverse Port Forwarding (`-R`)**: Binds a port on the remote SSH server and tunnels inbound remote connections back to a service running on the local workstation.
3. **Dynamic Port Forwarding / SOCKS5 (`-D`)**: Turns the remote SSH host into an encrypted SOCKS5 proxy server on `127.0.0.1:<local_port>`, enabling dynamic multi-destination application routing.

---

## 5. UI/UX Design System & Adaptive Multiplatform

### 5.1 Rounded Visual Standardization
All user interface elements adhere to modern rounded geometry:
- **Form Inputs, Buttons, & Dropdowns**: `border-radius: 10px - 12px`.
- **Modals, Dialogs, & Cards**: `border-radius: 14px - 16px`.

### 5.2 Distro & Platform Brand Assets
- High-resolution SVG and PNG icons represent major server platforms: Ubuntu, Debian, Arch Linux, Fedora, CentOS, RHEL, openSUSE, FreeBSD, Oracle Linux, Raspberry Pi, Proxmox, AWS, Google Cloud, DigitalOcean, Docker, Kubernetes, macOS, and Windows.
- **External App Identity**: The `bg-rounded` logo variant is compiled into native OS icons (`icon.ico`, `icon.icns`, `128x128.png`, `Square150x150Logo.png`) for desktop shortcuts, installers, and taskbars.
- **In-App Identity**: The clean in-app brand logo (`logo.png`) is preserved for the top-left navigation chrome and About dialogues.

### 5.3 Responsive Mobile & Desktop Layouts
- **Desktop Mode (>= 768px)**: Left Navigation Rail (`Sidebar`), Frameless TitleBar with native window controls, and full-height edge-to-edge terminal workspace.
- **Mobile Mode (< 768px)**: Hidden desktop window controls, Bottom Navigation Bar, and an interactive **Virtual Extra Keys Bar** (`ESC`, `TAB`, `Ctrl+C`, `Ctrl+Z`, `|`, `/`, `-`, `~`, `↑`, `↓`, `←`, `→`) for touch screens.

---

## 6. Build & Packaging Instructions

### 6.1 Prerequisites
- Node.js 18+ and npm
- Rust 1.80+ (with MSVC or MinGW toolchains on Windows)

### 6.2 Development Mode
```powershell
npm.cmd run tauri dev
```

### 6.3 Automated Verification Tests
```powershell
node --test tests/*.test.mjs
npm.cmd run build
```

### 6.4 Multi-Platform Packaging

#### Windows (NSIS Installer & Portable Executable)
```powershell
npx.cmd tauri build --bundles nsis
```
- **Installer**: `src-tauri/target/release/bundle/nsis/OpTerm_1.2.2_x64-setup.exe` (4.61 MiB)
- **Portable**: `src-tauri/target/release/opterm.exe`

#### Linux (Debian Package & AppImage via WSL2 / Ubuntu)
Dependencies: `libwebkit2gtk-4.1-dev libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev build-essential`
```bash
cargo tauri build --bundles deb,appimage
```
- **Debian Package**: `src-tauri/target/release/bundle/deb/OpTerm_1.2.2_amd64.deb` (6.43 MiB)
- **AppImage**: `src-tauri/target/release/bundle/appimage/OpTerm_1.2.2_amd64.AppImage` (82.74 MiB)

#### Android (Signed Release APK — `com.beznproject.opterm.mobile`)
Prerequisites: Android SDK Command-line Tools, Build-Tools 34-36, Platform 34-37, NDK r26b, Java JDK 17+, and `opterm-release.keystore`.
```powershell
# 1. Compile native Rust cdylib:
npx @tauri-apps/cli android build --apk --target aarch64

# 2. Package & sign release APK via Gradle:
cd src-tauri/gen/android
./gradlew.bat assembleArm64Release
```
- **Signed Arm64 Release APK**: `src-tauri/gen/android/app/build/outputs/apk/arm64/release/app-arm64-release.apk` (3.71 MiB)
- **Exported Distribution Target**: `target/binaries/OpTerm_1.2.2_arm64.apk`

---

## 7. Ownership & Intellectual Property

**OpTerm** is created, engineered, and maintained exclusively by **Bezn Project**. All rights reserved.
