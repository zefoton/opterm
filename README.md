<p align="center">
  <img src="src/assets/logo.png" alt="OpTerm Logo" width="96" />
</p>

<h1 align="center">OpTerm Desktop</h1>
<p align="center">
  <strong>Modern Offline-First SSH Client for Windows (x64)</strong><br />
  Engineered by <strong>Zefoton Technologies</strong> &bull; Version <code>1.1.8</code> &bull; Licensed under <code>GPL-3.0</code>
</p>

---

**OpTerm** is an ultra-fast, zero-telemetry, **100% offline local-first** desktop SSH client built with **Tauri v2 + Rust + React 18 / TypeScript + Tailwind CSS**. Designed for developers, DevOps engineers, and sysadmins who want GPU-accelerated terminals, encrypted local credential storage, SFTP, metered port forwarding, optional BYOK AI copilot, and encrypted LAN device sync without any cloud dependency.

---

## Core Features

1. **Zero-Knowledge Encrypted Local Vault**
   - Hosts, credentials, SSH private keys (Ed25519 & RSA), snippets, port-forward rules, known hosts, workspaces, and linked devices are encrypted at rest in local SQLite (`opterm_vault.sqlite`) using **AES-256-GCM**.
   - Master key protected on Windows via **DPAPI** (`CryptProtectData`) with restricted ACL permissions.
   - Sensitive buffers in Rust are actively cleared with `zeroize`.

2. **Offline-First Linked Devices Sync (X25519 + 30s TOTP)**
   - **Zero-Cloud LAN Sync**: Pair and synchronize vault data directly with **OpTerm Mobile** over local Wi-Fi or Mobile Hotspot (`TCP 42890`).
   - **ON/OFF Listener Toggle**: Port `42890` stays **OFF (closed)** by default for safety on public Wi-Fi, with a live **green indicator dot** on the Sidebar icon when active.
   - **Cryptographic Protection**: Ephemeral **ECDH X25519** key exchange + **PBKDF2-HMAC-SHA256** (100,000 iterations) + **30-second rotating 6-digit TOTP PIN** + **AES-256-GCM** encryption + 5-attempt lockout.
   - **Auto-IP Presence**: Mobile automatically updates its latest IP/port to Desktop via encrypted `/sync/presence` whenever connected on the same network.

3. **Pure-Rust Async SSH & Local PTY Engine**
   - Powered by `russh` for encrypted SSH sessions and `portable-pty` (ConPTY) for local Windows shells.
   - **TOFU Anti-MITM Known Hosts**: Verifies real SHA-256 host key fingerprints per `(hostname, port, key_type)` with a 3-step **Fingerprint Changed** recovery flow (**Renew Key & Connect**).
   - Automatic OS distro detection, inline credential recovery, and Multi-Server Workspaces.

4. **Multi-Split WebGL Terminal**
   - Powered by `@xterm/xterm` with `@xterm/addon-webgl`, `@xterm/addon-fit`, and `@xterm/addon-search`.
   - Vertical and horizontal pane splitting (`Alt+Shift+D` / `Alt+Shift+H`) via `allotment`.
   - Direct left-click or `Ctrl+Click` URL opening in OS default browser, right-click **Open Link / Copy Link**, native clipboard integration, font zoom (`Ctrl+=` / `Ctrl+-`), and input broadcasting.

5. **Port Forwarding with Real-Time RX/TX Metering**
   - Supports **Local (`-L`)**, **Remote (`-R`)**, and **Dynamic SOCKS5 (`-D`)** SSH tunnels.
   - Built-in loopback TCP metering proxy tracks live `Tx` / `Rx` bytes, with one-click **Open in Browser** / **Copy Address** and automatic cleanup on app exit.

6. **Dual-Pane SFTP, Snippets, Network Tools & AI Copilot (BYOK)**
   - **SFTP Manager**: Browse local (Home default) and remote filesystems, upload, download, rename, chmod, and delete.
   - **Command Snippets**: Right-hand sidebar editor with one-click Paste, Run, or Broadcast across all active panes.
   - **Network Tools**: Built-in Ping, Traceroute, DNS Lookup (DoH), and Speedtest diagnostics.
   - **AI Assistant (BYOK)**: Optional sidebar copilot (OpenAI, Gemini, Anthropic, OpenRouter, or custom endpoint) with clickable links and Copy Code headers.

7. **Encrypted Backup & Restore (`.tar.gz`)**
   - Export/import the entire vault into a portable `.tar.gz` archive encrypted with **Argon2id + AES-256-GCM** using atomic SQLite transactions.

---

## Project Architecture

```text
opterm/                              # Branch: opterm-desktop (GitLab) / main (GitHub)
├── docs/
│   ├── TECHNICAL_MANUAL.md          # Cryptography & architecture specifications
│   ├── TERMS_AND_PRIVACY.md         # Terms of Service & Privacy Policy
│   ├── USER_GUIDE.md                # End-user guide & keyboard shortcuts
│   └── VERSIONING.md                # Single-source versioning guide
├── src/                             # React 18 + TypeScript + Tailwind Frontend
│   ├── components/
│   │   ├── common/                  # OsDistroIcon, ServerSelectDropdown
│   │   ├── layout/                  # TitleBar, Sidebar, CommandPalette, ContextualDrawer
│   │   ├── net_tools/               # NetworkToolsView
│   │   ├── onboarding/              # OnboardingWizard
│   │   ├── settings/                # SettingsView (Preferences, AI, Backup/Restore, About)
│   │   ├── sftp/                    # SftpManager
│   │   ├── terminal/                # TerminalWorkspace, TerminalPaneComponent
│   │   └── vault/                   # HostManager, KeyManager, PortForwardManager,
│   │                                # SnippetManager, KnownHostManager, LinkedDevicesView
│   ├── services/tauriIpc.ts         # Tauri v2 IPC bridge
│   └── store/                       # Zustand stores (useAppStore, useAiStore)
├── src-tauri/                       # Rust Backend (Tauri v2 + Tokio)
│   ├── src/
│   │   ├── ai.rs                    # BYOK AI client
│   │   ├── forward.rs               # SSH port forwarding + RX/TX TCP metering proxy
│   │   ├── lib.rs                   # Tauri commands & lifecycle hooks
│   │   ├── main.rs                  # Windows entrypoint & WebView2 lock guard
│   │   ├── models.rs                # Serde data models
│   │   ├── net_tools.rs             # Ping, Traceroute, DNS, Speedtest
│   │   ├── sftp.rs                  # SFTP client
│   │   ├── ssh.rs                   # Async russh session manager & TOFU host verification
│   │   ├── sync.rs                  # Offline-first LAN sync (X25519 + TOTP + AES-256-GCM)
│   │   └── vault.rs                 # DPAPI + AES-256-GCM SQLite vault & .tar.gz backup/restore
│   ├── Cargo.toml
│   └── tauri.conf.json
├── version.json                     # Single source of truth for versions
└── tests/                           # Automated Node.js test suite
```

---

## Getting Started (Windows)

### Prerequisites
- **Windows 10 / 11 (x64)**
- **Node.js 18+** & **npm**
- **Rust 1.80+** (`x86_64-pc-windows-gnullvm` or MSVC toolchain)

### Development
```powershell
npm install
npm run dev         # Frontend only (Vite)
npm run tauri dev   # Full Desktop app (Tauri v2 + Rust)
```

### Testing & Production Build
```powershell
npm run build                        # TypeScript check + Vite bundle
node --test tests/*.test.mjs         # Node.js test suite
cd src-tauri; cargo test --quiet     # Rust backend tests
cd ..; npx tauri build --bundles nsis
```

Output installer: `src-tauri/target/release/bundle/nsis/OpTerm_1.1.8_x64-setup.exe`

---

## Code Signing Policy

Free code signing provided by [SignPath.io](https://signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).

### Team Roles
- **Committer**: `zefonafi` (`nafiurohman25@gmail.com`) — Authorized to push code and create release tags (`v*`).
- **Reviewer**: `zefonafi` — Reviews source changes and build workflow integrity before tagging a release.
- **Approver**: `zefonafi` — Approves signing requests in SignPath before final release publication.

### Privacy & Security Commitment
This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it. OpTerm operates 100% offline/local-first with zero telemetry; optional AI Assistant (BYOK) requests are sent only when explicitly triggered by the user using their own API key.

---

## License & Authorship
Licensed under the [GNU General Public License v3.0 (GPL-3.0)](LICENSE).  
Created & engineered by **Zefoton Technologies** (`support@zefoton.com`).
