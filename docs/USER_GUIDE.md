# OpTerm User Guide (Windows 10/11)

Welcome to **OpTerm** by **Zefoton Technologies** — an offline, local-first SSH client engineered for speed and security on Windows.

---

## 1. Installation & First Launch

1. Download `OpTerm_<version>_x64-setup.exe` from [GitHub Releases](https://github.com/zefoton/opterm/releases).
2. Run the installer and follow the setup wizard.
3. On first launch, review and accept the **Terms of Service & Privacy Policy** in the onboarding wizard.
4. Your encrypted vault (`opterm_vault.sqlite`) and DPAPI-protected master key (`.vault_mk`) are automatically initialized in `%APPDATA%\com.zefoton.labs.opterm`.

---

## 2. Managing Hosts & SSH Keys

### Adding a Server (Host)
1. Click **New Host** or open the right-hand **Server Config** drawer.
2. Fill in **Name**, **Hostname / IP**, **Port** (default `22`), and **Username**.
3. Provide either a **Password** or select an **SSH Private Key** from your Keychain (if an SSH key is selected, public-key authentication is prioritized automatically).
4. Optionally assign a **Group**, **OS Distro**, or **Startup Script**.
5. Click **Save & Connect** to launch a terminal immediately.

### SSH Keychain
- Open **SSH Keys** from the left sidebar to import existing Ed25519 / RSA private keys or generate new key pairs directly inside OpTerm.
- Private keys are encrypted with AES-256-GCM before being stored in SQLite.

---

## 3. Multi-Split Terminal & Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + K` or `Ctrl + Shift + P` | Open Command Palette |
| `Alt + Shift + D` | Split active pane vertically (Side-by-Side) |
| `Alt + Shift + H` | Split active pane horizontally (Stacked) |
| `Ctrl + Shift + F` | Search inside active terminal |
| `Ctrl + +` / `Ctrl + -` | Zoom terminal font size in / out |
| `Ctrl + B` or `Ctrl + I` | Toggle right-hand AI / Config drawer |
| `Ctrl + Click` | Open detected URLs in your default browser |
| `F11` | Toggle fullscreen mode |

- **Local Shell**: Click the local shell button in the title bar to open a local Windows PowerShell / CMD PTY session alongside your SSH tabs.
- **Known Hosts**: When connecting to a new server, OpTerm displays its public key fingerprint for anti-MITM verification before trusting and saving it.

---

## 4. Port Forwarding (`-L`, `-R`, `-D`)

1. Open **Port Forwarding** from the sidebar and click **Add Forward Rule**.
2. Choose tunnel mode:
   - **Local (`-L`)**: Forward a local port (`127.0.0.1:localPort`) to a remote `host:port` through the SSH server.
   - **Remote (`-R`)**: Expose a local service on a remote SSH server port.
   - **Dynamic SOCKS5 (`-D`)**: Start a local SOCKS5 proxy tunnel.
3. Click **Start** to activate the tunnel. Live **↑ Tx** and **↓ Rx** byte counters update in real time.
4. All running tunnels are automatically terminated when you close or exit OpTerm.

---

## 5. Command Snippets & SFTP

- **Command Snippets**: Open **Snippets** to create reusable shell commands in the right-hand sidebar. You can **Copy**, **Paste** (without pressing Enter), **Run** in the active pane, or **Broadcast** simultaneously to all open terminal panes.
- **SFTP Manager**: Open **SFTP**, select a connected/saved host, and browse local & remote directories side by side to upload, download, rename, delete, or `chmod` files.

---

## 6. Network Tools & AI Copilot (BYOK)

- **Network Tools**: Run **Ping**, **Traceroute**, **DNS Lookup**, and **Speedtest** diagnostics from the Network Tools tab.
- **AI Copilot (Optional / BYOK)**: Go to **Settings → AI Assistant**, select your provider (OpenAI, Google Gemini, Anthropic, OpenRouter, or Custom), and enter your own API key. Prompts are sent directly from your machine to your chosen provider with no Zefoton intermediary server.

---

## 7. Encrypted Backup & Restore

OpTerm stores everything locally with **zero cloud sync**. To back up or migrate your vault to another PC:

1. Open **Settings (`Ctrl+,`) → Backup & Restore**.
2. **Export**: Enter a passphrase (minimum **8 characters**) and confirm it, then click **Export Encrypted Backup**. A `.tar.gz` file encrypted with **Argon2id + AES-256-GCM** will download to your `Downloads` folder.
3. **Restore**: Select your `.tar.gz` backup file, enter the decryption passphrase, and click **Restore Backup File**. All hosts, groups, SSH keys, snippets, workspaces, known hosts, port-forward rules, and settings will be atomically restored and re-encrypted with your device's local master key.
