# Product Requirements Document (PRD) & Master Prompt: "AegisTerm AI" (Tauri v2 + Rust Edition)

## 1. Ringkasan Produk (Product Overview)
**Nama Proyek:** AegisTerm AI  
**Arsitektur:** Ultra-Lightweight Cross-Platform Desktop App menggunakan **Tauri v2 (Rust Backend + React/TypeScript Frontend)**  
**Target Output Installer:** Windows (`.exe`, `.msi`), Linux (`.deb`, `.AppImage`), macOS (`.dmg`)  
**Konsep Utama:** Klien SSH berperforma tinggi setara **Termius + Warp Terminal** yang sangat hemat RAM, dilengkapi fitur Vault/Keychain terenkripsi, **Native Server-Side `tmux` Orchestration**, **Multi-Split Terminal (WebGL Accelerated)**, Port Forwarding, Snippets, dan **Agentic AI Workspace** (terhubung ke proxy OpenAI-compatible / 9router / Google Antigravity).

---

## 2. Tech Stack Super Optimal (Rust + Web)

### A. Backend Engine (`src-tauri/` - Rust)
* **Core Framework:** `tauri` (v2) + `tokio` (Async Runtime untuk menangani ribuan stream SSH & port forwarding secara paralel tanpa memblokir thread).
* **SSH & Multiplexing Engine:** `russh` + `russh-keys` (Pure Rust async SSH2 client—tanpa ketergantungan C/OpenSSL eksternal sehingga sangat mudah di-build lintas OS).
* **Vault, Keychain & Cryptography:**
  * `keyring`: Menyimpan Master Key langsung ke dalam OS Native Keychain (Windows Credential Manager, Linux Secret Service/libsecret, macOS Keychain).
  * `aes-gcm` + `argon2` + `zeroize`: Enkripsi database Vault lokal (`AES-256-GCM`) dan membersihkan sisa *private key* dari RAM secara otomatis.
  * `rusqlite` (dengan fitur `bundled`) atau Encrypted JSON Store untuk menyimpan daftar Host, Snippets, Known Hosts, dan Port Forwarding rules.
* **AI Streaming & OAuth Proxy Client:** `reqwest` (dengan fitur `stream` & `rustls-tls`) + `eventsource-stream` untuk membaca SSE (Server-Sent Events) dari endpoint 9router/Antigravity dengan latensi nol.

### B. Frontend UI (`src/` - React + TypeScript)
* **Build Tool & UI:** Vite + React 18 + TypeScript + Tailwind CSS + `lucide-react`.
* **State Management:** `zustand` (super ringan).
* **Terminal Emulator:** `@xterm/xterm` + `@xterm/addon-fit` + **`@xterm/addon-webgl`** (rendering berbasis GPU agar konsumsi CPU mendekati 0% saat menampilkan log cepat).
* **Split Pane Engine:** `allotment` (mendukung *nested vertical & horizontal split* dengan transisi mulus).
* **IPC Communication:** `@tauri-apps/api` (`invoke` untuk perintah dari UI ke Rust, serta **Tauri v2 `Channel` / Event Emitter** untuk streaming byte SSH secara *real-time*).

---

## 3. Spesifikasi Fitur Utama

1. **Zero-Knowledge Encrypted Vault & Keychain:**
   * CRUD Hosts (IP, Port, Username, Auth: Password / Private Key / Passphrase, Group, Startup Script, dan Toggle **`Use Server-Side tmux`**).
   * CRUD SSH Keys (Import/Generate Ed25519 & RSA keys di Rust menggunakan `russh-keys`).
   * Known Hosts Manager (Verifikasi *host key fingerprint* saat koneksi pertama kali).
2. **Server-Side `tmux` & Multiplexed Split Terminal:**
   * Satu koneksi server = satu sesi `russh::client::Handle` di memori Rust (**SSH Multiplexing**).
   * Saat user melakukan *Split Pane* di UI, Rust cukup membuka `Channel::new_session()` baru di atas koneksi TCP yang sama (instan, < 10ms).
   * Jika opsi **`Use tmux`** aktif pada Host, Rust otomatis mengeksekusi `tmux new-session -A -s <session_name>` dan menyediakan fitur pemilihan sesi `tmux list-sessions` dari UI.
3. **High-Performance Port Forwarding:**
   * Mendukung Local Forwarding (`-L` via `tokio::net::TcpListener` -> `channel_open_direct_tcpip`) dan Remote Forwarding (`-R` via `tcpip_forward`).
   * Dilengkapi metrik status aktif/nonaktif secara *real-time*.
4. **Snippets & Session Logging:**
   * Eksekusi cepat *script* bash ke satu pane atau *broadcast* ke seluruh pane aktif.
   * Perekaman otomatis output terminal langsung dari stream Rust ke file `.log` lokal menggunakan `tokio::fs` (tidak membebani memori browser/UI).
5. **Agentic AI Sidebar (9router / Antigravity Ready):**
   * Terhubung ke endpoint OpenAI-compatible (`http://localhost:20128/v1` sebagai default untuk 9router, bisa diubah di Settings).
   * Rust menyimpan *Ring Buffer* (100 baris terakhir tanpa kode warna ANSI) untuk setiap `pane_id`.
   * AI otomatis memiliki konteks isi terminal aktif dan dapat mengusulkan perintah perbaikan melalui kartu interaktif (**[Run in Pane]**, **[Auto-Run Read-Only]**, **[Reject]**).

---

## 4. Master Prompt untuk Google Antigravity IDE

> **Instruksi:** Salin blok teks di bawah ini dan berikan kepada Agent di Google Antigravity IDE untuk membangun aplikasi Tauri v2 ini dari awal.

```text
You are a Principal Systems Architect specializing in Rust, Tauri v2, and React. Build a blazingly fast, low-memory, cross-platform AI-Native SSH Client desktop application named "AegisTerm AI" using Tauri v2, Rust (`tokio`, `russh`), React 18, TypeScript, and Tailwind CSS.

### CORE OBJECTIVE
Build an ultra-lightweight desktop SSH workspace combining the features of Termius (Encrypted Vault, Keychain, Port Forwarding, Snippets, Known Hosts, Session Logs) with native server-side `tmux` session orchestration, WebGL-accelerated multi-split terminal panes (`xterm.js`), and an integrated AI Agent Sidebar (compatible with 9router / Google Antigravity OpenAI-compatible endpoints) that can read live terminal buffers and execute commands with human-in-the-loop approval.

### ARCHITECTURE & TECH STACK
1. **Framework:** Tauri v2 (`src-tauri` for Rust backend, `src` for React + Vite frontend).
2. **Rust Dependencies (`Cargo.toml`):**
   - `tauri` (v2), `serde`, `serde_json`, `tokio` (full features), `uuid`, `anyhow`, `thiserror`.
   - `russh` & `russh-keys` (pure Rust async SSH client & key management).
   - `aes-gcm`, `argon2`, `rand`, `zeroize` (for AES-256-GCM Vault encryption), and `keyring` (for OS Keychain integration).
   - `reqwest` (with `json`, `stream`, `rustls-tls`) for streaming AI completions from local/remote OpenAI-compatible proxies (e.g., `http://localhost:20128/v1`).
3. **Frontend Dependencies (`package.json`):**
   - `@tauri-apps/api`, React 18, TypeScript, Tailwind CSS, `lucide-react`, `zustand`.
   - `@xterm/xterm`, `@xterm/addon-fit`, `@xterm/addon-webgl` (for GPU-accelerated terminal rendering).
   - `allotment` (or resizable flex split panes) for multi-terminal splitting.

### STEP-BY-STEP IMPLEMENTATION PLAN

Please implement the project systematically across the following modules:

#### MODULE 1: Tauri v2 Setup & Rust Encrypted Vault (`src-tauri/src/vault.rs`)
- Configure `tauri.conf.json` to bundle targets for Windows (`nsis`, `msi`) and Linux (`deb`, `appimage`).
- Implement an encrypted local Vault stored in the app's data directory. Use the `keyring` crate to store/retrieve the master encryption key from the OS keychain, falling back to a Master Password derived via `argon2`, and encrypt all sensitive fields (passwords, SSH private keys, AI API tokens) using `aes-256-gcm`.
- Expose Tauri commands (`#[tauri::command]`) for full CRUD on: `HostConfig` (including `use_tmux: bool` and `tmux_session_name: String`), `SshKeyItem`, `SnippetItem`, `PortForwardRule`, `KnownHostItem`, and `AppSettings`.

#### MODULE 2: Rust Async SSH, Multiplexing & Server-Side `tmux` Engine (`src-tauri/src/ssh.rs`)
- Create an `SshManager` managed via `tauri::State<Arc<SshManager>>`.
- **Connection Multiplexing:** Maintain active `russh::client::Handle` instances per host. When the user opens multiple split panes for the same server, reuse the existing SSH connection and open a new PTY shell channel (`channel_open_session` -> `request_pty` -> `request_shell`).
- **Server-Side `tmux` Mode:**
  - Provide a Tauri command `list_tmux_sessions(host_id)` that runs `tmux list-sessions -F "#{session_name}"` via an exec channel.
  - When opening a terminal pane with `use_tmux: true`, automatically inject or execute `tmux new-session -A -s <session_name>` so the pane attaches directly to the persistent server-side `tmux` session.
- **High-Speed Streaming & AI Ring Buffer:**
  - Stream PTY stdout/stderr bytes to the React frontend using Tauri v2 Events or `tauri::ipc::Channel`.
  - Maintain a thread-safe circular ring buffer (last 100 lines of ANSI-stripped text) per `pane_id` inside Rust so the AI agent can query terminal context instantly without IPC overhead.
  - If session logging is enabled for the host, asynchronously append output to a local log file using `tokio::fs`.

#### MODULE 3: Port Forwarding Engine (`src-tauri/src/forward.rs`)
- Implement Local Port Forwarding (`-L`) using `tokio::net::TcpListener` bound to local address/port and bridging streams via `russh` `channel_open_direct_tcpip`.
- Track active forwarding tasks with `tokio::sync::watch` or `CancellationToken` so the user can start/stop tunnels in real time from the UI.

#### MODULE 4: React Frontend - Termius UI, Split Panes & AI Workspace (`src/`)
- Build a modern, dark-themed desktop UI with 3 main zones:
  1. **Left Sidebar:** Navigation between *Hosts & Vault*, *Active Terminals*, *Keychain*, *Port Forwarding*, *Snippets*, *Known Hosts*, *Logs*, and *Settings*.
  2. **Center Workspace:**
     - Management views for adding/editing Hosts (with `Use Server-Side tmux` toggle), SSH Keys, Snippets, and Port Forwards.
     - Multi-tab & Multi-split Terminal view (`allotment` + `xterm.js` with WebGL addon enabled). Each split pane header displays the server name, active `tmux` badge, buttons to Split Horizontally/Vertically, run a Snippet, and a toggle to attach the- ...and a toggle to attach the pane to the AI Context.
  3. **Right Sidebar (Agentic AI Workspace):**
     - Chat interface connected to the configured OpenAI-compatible proxy (`http://localhost:20128/v1`).
     - Displays active context badges showing which `pane_id` buffers are currently attached.
     - Renders AI command suggestions as interactive Action Cards with three buttons: **[Run in Pane]** (injects command + `\n` into the target PTY), **[Auto-Run Read-Only]** (automatically executes safe commands like `ls`, `cat`, `df`, `docker ps` and feeds output back to the AI loop), and **[Reject]**.

#### MODULE 5: AI Agent & SSE Streaming Client (`src-tauri/src/ai.rs`)
- Implement an async streaming client using `reqwest` and `eventsource-stream`.
- Automatically inject the 100-line ANSI-stripped ring buffer of the active/attached `pane_id` into the system prompt before sending the request to the proxy.
- Stream delta tokens directly to the React frontend via Tauri `Channel` for zero-latency typing effects.