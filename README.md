# OpTerm (by Bezn Technologies)
### The Modern SSH Client for Simple Operations

OpTerm is an ultra-fast, modern, zero-telemetry desktop SSH client crafted with **Tauri v2 + Rust + React 18 / TypeScript + Tailwind CSS**. Built for developers, DevOps, and system administrators who require frictionless server operations, automated session persistence via server-side `tmux`, encrypted zero-knowledge credentials storage, high-throughput WebGL terminal rendering, and an integrated agentic AI copilot.

---

## ⚡ Core Features

1. **Encrypted Zero-Knowledge Vault**
   - Hardware-backed master key encryption via OS Keychain (`Windows Credential Manager`, `macOS Keychain`, `Linux Secret Service / FreeDesktop Secret API`).
   - Authenticated AES-256-GCM storage with unique nonces for Hosts, Private Keys (Ed25519 & RSA), Snippets, Port Forwarding Rules, and Known Hosts.
   - Zero plaintext storage on disk.

2. **Native Server-Side Tmux Orchestration**
   - Automatically attaches or spawns server-side sessions: `tmux new-session -A -s <name>`.
   - Never lose long-running builds, scripts, or training runs upon network drop or window close.
   - Remote tmux session discovery and switcher.

3. **High-Performance Multi-Split WebGL Terminal**
   - Powered by `@xterm/xterm` with `@xterm/addon-webgl` hardware acceleration and `@xterm/addon-fit`.
   - Infinite horizontal and vertical pane splitting (`Ctrl+Shift+D` / `Alt+Shift+D`) using `allotment`.
   - Complete lifecycle cleanup (no memory leaks during 24/7 sessions).
   - Dynamic PTY dimension synchronization (`resize_pty`).

4. **Port Forwarding Engine & Tunnel Telemetry**
   - Local Port Forwarding (`-L local_port:remote_host:remote_port`).
   - Remote Reverse Port Forwarding (`-R remote_port:local_host:local_port`).
   - Instant toggle with background async cancellation tokens.

5. **Snippet Broadcast & Productivity Command Palette**
   - Reusable scripts with broadcast capability across all active split panes.
   - Instant search palette (`Ctrl+K` or `Ctrl+Shift+P`) for hosts, snippets, and views.

6. **Agentic AI Workspace & Action Cards**
   - Circular ANSI-stripped 100-line ring buffer context injection.
   - Action Card parser with safety classifications:
     - `[Run in Active Pane]`: One-click paste to live terminal PTY.
     - `[Auto-Run Read-Only]`: Immediate execution for safe diagnostics (`ps`, `htop`, `df -h`, `journalctl`).
     - `[Reject / Edit]`: User safety override.
   - Configurable AI proxy endpoints with custom model and API key options.

7. **Native Desktop Window Integration**
   - Borderless dark chrome with `data-tauri-drag-region` on header.
   - Browser default context menu and refresh shortcuts disabled (`onContextMenu` and `F5`/`Ctrl+R` blocked).
   - Custom desktop context menus for hosts, tabs, and terminal panes.

---

## 🛠️ Project Architecture

```
opterm/
├── .agent/skills/                   # Desktop application skills
│   ├── desktop-window-os-integration/
│   ├── desktop-packaging-capabilities/
│   ├── webgl-terminal-split-ui/
│   └── tauri-v2-rust-backend/
├── src/                             # React 18 + TypeScript + Tailwind Frontend
│   ├── components/
│   │   ├── ai/                      # AiSidebar, AiActionCard
│   │   ├── layout/                  # TitleBar, Sidebar, CommandPalette
│   │   ├── terminal/                # TerminalWorkspace, TerminalPaneComponent
│   │   └── vault/                   # HostManager, KeyManager, PortForwardManager, SnippetManager, etc.
│   ├── services/
│   │   └── tauriIpc.ts              # Resilient dual-mode Tauri v2 IPC & Web Simulator
│   ├── store/
│   │   ├── useAppStore.ts           # App state, tabs, active pane, vault cache
│   │   └── useAiStore.ts            # AI conversations, streaming, action card parsing
│   ├── types/                       # Shared TypeScript interfaces
│   ├── App.tsx
│   └── main.tsx
├── src-tauri/                       # Rust Backend (Tauri v2 + Tokio)
│   ├── capabilities/                # Tauri v2 OS Capabilities
│   ├── icons/                       # OpTerm desktop icons (ICO, PNG, ICNS)
│   ├── src/
│   │   ├── ai.rs                    # AI Proxy client & prompt builder
│   │   ├── forward.rs               # SSH port forwarding manager
│   │   ├── models.rs                # Rust data structs & Serde models
│   │   ├── ssh.rs                   # Async SSH multiplexer, PTY simulator & Ring Buffer
│   │   ├── vault.rs                 # AES-256-GCM zero-knowledge vault & OS Keychain
│   │   ├── lib.rs                   # Tauri commands & plugin registration
│   │   └── main.rs                  # Native Windows entrypoint
│   ├── Cargo.toml
│   └── tauri.conf.json
└── tests/                           # Automated Verification Suite
    ├── ai_agent.test.mjs            # AI parsing & ring buffer tests
    ├── terminal_split.test.mjs      # Terminal layout & PTY normalization tests
    └── vault.test.mjs               # Encryption & schema tests
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ & npm
- Rust 1.80+ (with `x86_64-pc-windows-gnullvm` or MSVC on Windows, or standard toolchain on macOS/Linux)

### Development
```bash
# Install frontend dependencies
npm install

# Run frontend in development mode
npm run dev

# Run full desktop app with Tauri v2
npm run tauri dev
```

### Testing
```bash
# Run Node.js integration & simulator test suite
node --test tests/*.test.mjs

# Run Rust backend unit test suite
cd src-tauri
cargo test
```

### Production Build
```bash
# Build frontend bundle
npm run build

# Build native desktop installer (NSIS Windows .exe installer)
npx tauri build --bundles nsis
```

---

## 📖 Comprehensive Documentation
Detailed architecture, security specifications, cryptographic models, and user workflow guides are available in the [OpTerm Technical & Architectural Manual](docs/TECHNICAL_MANUAL.md).

---

## ⚖️ Authorship & Legal Notice
**OpTerm** is created, designed, and engineered exclusively by **Bezn Technologies** (`<support@bezn.me>`). All rights reserved.


