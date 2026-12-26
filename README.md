<p align="center">
  <img src="assets/logo.png" alt="OpTerm by Zefoton Logo" width="96" />
</p>

<h1 align="center">OpTerm by Zefoton (Mobile)</h1>
<p align="center">
  <strong>Modern Offline-First SSH Client for Android</strong><br />
  Engineered by <strong>Zefoton Technologies</strong> &bull; Package <code>com.zefoton.opterm.mobile</code> &bull; Version <code>1.0.2+12</code> &bull; Licensed under <code>GPL-3.0</code>
</p>

---

**OpTerm Mobile** is a lightweight, **100% offline local-first** Android SSH client built with **Flutter + `dartssh2` + `xterm`**. Designed to pair seamlessly with **OpTerm Desktop** over local Wi-Fi / Hotspot without any cloud account, while keeping active SSH sessions alive in the background when switching apps.

---

## Core Features

1. **Interactive SSH Terminal Built for Mobile**
   - Powered by `dartssh2` and `xterm` with IME-friendly input (`TextInputType.visiblePassword`, `deleteDetection: true`) to prevent Android autocorrect cursor lag.
   - **Termius-Style Text Selection & Copy/Paste**:
     - Long-press and drag to highlight text with translucent selection colors (`0x55` alpha) so terminal text stays readable.
     - Draggable **Start** and **End** selection pointers to fine-tune selection bounds.
     - Non-overlapping **Copy / Paste / Mode: Line|Block / Clear** bar below the terminal, plus 1-tap **Paste** in the AppBar.
   - **2-Row Fixed Quick Keys**: `CTRL`, `ALT`, `ESC`, `TAB`, `^C`, `^D`, `^L`, `^Z`, `|`, `/`, `-`, `~`, `Home`, `End`, and arrow keys without horizontal scrolling.
   - **Horizontally Scrollable Bottom Tabs** and hidden bottom navigation bar while inside an active terminal for maximum screen space.

2. **Background Session Retention & Auto-Restore**
   - **Android Foreground Service (`SshKeepAliveService`)**: Runs a low-priority silent notification (`OpTerm SSH Active`) with `PARTIAL_WAKE_LOCK` (`foregroundServiceType="dataSync"`) so Android does not freeze or drop SSH TCP sockets when switching apps.
   - **Session Persistence**: Open terminal tabs and active host selection are saved in `SharedPreferences` and automatically restored when reopening the app.

3. **Offline-First Linked Devices & Sync (X25519 + 30s TOTP)**
   - **Camera-Free & Lightweight**: Pair directly using **IP:Port + 6-digit 30-second TOTP PIN** (no camera permission required).
   - **End-to-End Encrypted**: Ephemeral **ECDH X25519** key exchange + **PBKDF2-HMAC-SHA256** (100,000 iterations) + **AES-256-GCM**.
   - **Host ON/OFF Toggle & Auto-IP Presence**: Keep port `42890` closed by default on public Wi-Fi, toggle ON when needed, and automatically notify linked Desktop peers of your current IP via encrypted `/sync/presence`.

4. **Full SSH Toolkit & Encrypted Local Vault**
   - Encrypted local storage via `flutter_secure_storage` + `SharedPreferences`.
   - **Hosts & Servers**: Full CRUD with 20 bundled OS distro icons, Keychain or Password auth, and clean credential separation.
   - **Keychain**: Ed25519 keypair generation & PEM private key import.
   - **Port Forwarding**: Local (`-L`), Remote (`-R`), and Dynamic SOCKS5 (`-D`) tunnels.
   - **SFTP File Manager, Command Snippets & TOFU Known Hosts** with 3-step **Fingerprint Changed** recovery (**Renew Key & Connect**).

---

## Project Architecture

```text
opterm-mobile/                       # Branch: opterm-mobile (GitLab)
├── android/
│   └── app/src/main/
│       ├── AndroidManifest.xml      # Permissions (INTERNET, WAKE_LOCK, FOREGROUND_SERVICE_DATA_SYNC)
│       └── kotlin/com/zefoton/opterm/mobile/
│           ├── MainActivity.kt      # Foreground session MethodChannel bridge
│           └── SshKeepAliveService.kt # Native Android Foreground Service
├── assets/
│   ├── logo.png                     # OpTerm brand icon
│   └── distro_icons/                # Bundled OS distro icons
├── lib/
│   ├── app/opterm_mobile_app.dart   # Root app, lifecycle observer & bottom navigation
│   ├── core/
│   │   ├── theme/                   # AppTheme & translucent TerminalThemes
│   │   └── widgets/                 # OsDistroIcon
│   ├── data/
│   │   ├── models/vault_models.dart # HostConfig, SshKeyItem, SyncVaultPayload, etc.
│   │   └── services/                # SshSessionService, TerminalManagerService,
│   │                                # PortForwardService, WifiSyncService, VaultStorageService
│   └── features/
│       ├── forwards/                # PortForwardScreen
│       ├── home/                    # HomeScreen
│       ├── hosts/                   # HostsScreen, HostEditorSheet
│       ├── keychain/                # KeychainScreen
│       ├── known_hosts/             # KnownHostsScreen
│       ├── more/                    # MoreScreen
│       ├── settings/                # SettingsScreen & About
│       ├── sftp/                    # SftpScreen
│       ├── snippets/                # SnippetsScreen
│       ├── sync/                    # WifiSyncScreen (Linked Devices & PIN Sync)
│       └── terminal/                # TerminalHubScreen (xterm, handles, quick keys, overlays)
├── test/widget_test.dart            # Unit tests (Sync merge & Ed25519 keygen)
└── pubspec.yaml
```

---

## Getting Started (Android)

### Prerequisites
- **Flutter SDK 3.24+** (Dart SDK `^3.5.0`)
- **Android SDK** (API 34+ / Java 17)

### Development, Verification & Build
```powershell
flutter pub get
flutter analyze
flutter test
flutter build apk --release
```

Output APK: `build/app/outputs/flutter-apk/OpTerm_1.0.2_android.apk`

---

## License & Authorship
Licensed under the [GNU General Public License v3.0 (GPL-3.0)](../opterm/LICENSE.txt).  
Created & engineered by **Zefoton Technologies** (`support@zefoton.com`).
