# OpTerm (by Zefoton Technologies)
### Modern Offline-First SSH Client for Windows

**OpTerm** is an ultra-fast, zero-telemetry, **100% offline local-first** desktop SSH client for **Windows 10/11 (x64)** built with **Tauri v2 + Rust + React 18 / TypeScript + Tailwind CSS**. Designed for developers, DevOps engineers, and sysadmins who want fast GPU-accelerated terminals, encrypted local credential storage, SFTP, metered port forwarding, and an optional BYOK AI copilot without any cloud dependency.

---

## Core Features

1. **Zero-Knowledge Encrypted Local Vault**
   - Credentials, host configs, SSH private keys (Ed25519 & RSA), snippets, port-forward rules, and known hosts are encrypted at rest in local SQLite (`opterm_vault.sqlite`) using **AES-256-GCM**.
   - Master key protected on Windows via **DPAPI** (`CryptProtectData`) with restricted ACL permissions.
   - Sensitive buffers in Rust are actively cleared with `zeroize`.

2. **Encrypted Backup & Restore (`.tar.gz`)**
   - Export your entire vault into a portable `.tar.gz` archive encrypted with **Argon2id + AES-256-GCM** (minimum 8-character passphrase, unique salt & nonce per export).
   - Atomic SQLite transaction restore (`BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK`) with 64 MB payload guard and automatic tunnel status reset.

3. **Pure-Rust Async SSH & Local PTY Engine**
   - Powered by `russh` for encrypted SSH sessions and `portable-pty` (ConPTY) for local Windows shells.
   - Adaptive PTY IPC micro-batching (0 ms latency for interactive typing, 6 ms / 32 KB coalescing under heavy output flood).
   - Automatic OS distro detection, Known Hosts anti-MITM verification, and inline credential retry on auth failure.

4. **Multi-Split WebGL Terminal**
   - Powered by `@xterm/xterm` with `@xterm/addon-webgl`, `@xterm/addon-fit`, and `@xterm/addon-search`.
   - Vertical and horizontal pane splitting (`Alt+Shift+D` / `Alt+Shift+H`) via `allotment`.
   - In-terminal search (`Ctrl+Shift+F`), clickable URL detection (`Ctrl+Click`), font zoom (`Ctrl++` / `Ctrl+-`), and input broadcasting.

5. **Port Forwarding with Real-Time RX/TX Metering**
   - Supports **Local (`-L`)**, **Remote (`-R`)**, and **Dynamic SOCKS5 (`-D`)** SSH tunnels.
   - Built-in loopback TCP metering proxy tracks live `Tx` (sent) and `Rx` (received) bytes.
   - Automatically stops all active tunnel processes on window close, exit, or startup recovery.

6. **Dual-Pane SFTP, Snippets, Network Tools & AI Copilot (BYOK)**
   - **SFTP Manager**: Browse local and remote filesystems, upload, download, rename, chmod, and delete.
   - **Command Snippets**: Right-hand sidebar editor with one-click Paste, Run, or Broadcast across all active panes.
   - **Network Tools**: Built-in Ping, Traceroute, DNS Lookup, and Speedtest diagnostics.
   - **AI Assistant (BYOK)**: Optional sidebar copilot (OpenAI, Gemini, Anthropic, OpenRouter, or custom endpoint) with ANSI-stripped terminal ring buffer context and Action Cards.

---

## Project Architecture

```text
opterm/
├── docs/
│   ├── TECHNICAL_MANUAL.md          # Cryptography & architecture specifications
│   ├── TERMS_AND_PRIVACY.md         # Terms of Service & Privacy Policy
│   ├── USER_GUIDE.md                # End-user guide & keyboard shortcuts
│   └── VERSIONING.md                # Single-source versioning guide
├── src/                             # React 18 + TypeScript + Tailwind Frontend
│   ├── components/
│   │   ├── ai/                      # AiActionCard
│   │   ├── common/                  # OsDistroIcon, ServerSelectDropdown
│   │   ├── layout/                  # TitleBar, Sidebar, CommandPalette, ContextualDrawer
│   │   ├── net_tools/               # NetworkToolsView
│   │   ├── onboarding/              # OnboardingWizard
│   │   ├── settings/                # SettingsView (Preferences, AI, Backup/Restore, About)
│   │   ├── sftp/                    # SftpManager
│   │   ├── terminal/                # TerminalWorkspace, TerminalPaneComponent
│   │   └── vault/                   # HostManager, KeyManager, PortForwardManager, SnippetManager, etc.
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
│   │   ├── ssh.rs                   # Async russh session manager & PTY ring buffer
│   │   ├── terminal.rs              # Terminal parser & snapshot state
│   │   └── vault.rs                 # DPAPI + AES-256-GCM SQLite vault & .tar.gz backup/restore
│   ├── Cargo.toml
│   └── tauri.conf.json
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
# Install frontend dependencies
npm install

# Run frontend only (Vite dev server)
npm run dev

# Run full desktop app (Tauri v2 + Rust)
npm run tauri dev
```

### Testing
```powershell
# Frontend TypeScript check & production bundle
npm run build

# Node.js verification suite
node --test tests/*.test.mjs

# Rust backend test suite
cd src-tauri
cargo test
```

### Production Build (Windows NSIS Installer)
```powershell
npm run tauri build -- --bundles nsis
```

---

## Documentation
- [User Guide](docs/USER_GUIDE.md)
- [Technical & Architectural Manual](docs/TECHNICAL_MANUAL.md)
- [Terms of Service & Privacy Policy](docs/TERMS_AND_PRIVACY.md)

---

## Code Signing Policy

Free code signing provided by [SignPath.io](https://signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).

### Team Roles
- **Committer**: `nafiurohman` (`nafiurohman25@gmail.com`) — Authorized to push code and create release tags (`v*`).
- **Reviewer**: `nafiurohman` — Reviews source changes and build workflow integrity before tagging a release.
- **Approver**: `nafiurohman` — Approves signing requests in SignPath before final release publication.

### Privacy & Security Commitment
This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it. OpTerm operates 100% offline/local-first with zero telemetry; optional AI Assistant (BYOK) requests are sent only when explicitly triggered by the user using their own API key.

---

## License & Authorship
Licensed under the [GNU General Public License v3.0 (GPL-3.0)](LICENSE).  
Created & engineered by **Zefoton Technologies** (`support@zefoton.com`).
