---
name: desktop-packaging-capabilities
description: Tauri v2 permissions, capabilities configuration, filesystem paths, and cross-platform desktop installer bundling.
---

# Tauri v2 Capabilities, OS Paths & Installer Bundling Rules

1. **App Data & Log Directory Resolution:**
   - NEVER hardcode relative file paths (like `./vault.db` or `./logs/`), because installed desktop apps run from read-only system directories (`C:\Program Files` or `/usr/bin`).
   - ALWAYS resolve paths using `app_handle.path().app_data_dir()` for storing the encrypted Vault database and `app_handle.path().app_log_dir()` for SSH session `.log` files, ensuring directories are created via `std::fs::create_dir_all` on startup.

2. **Tauri v2 Capabilities (`src-tauri/capabilities/default.json`):**
   - Explicitly declare required core permissions in `default.json` (`core:default`, `core:window:default`, `core:window:allow-start-dragging`, `core:event:default`, `core:path:default`).

3. **Cross-Platform Bundling (`tauri.conf.json`):**
   - Set `"productName": "OpTerm"` and `"identifier": "com.beznproject.opterm"`.
   - Under `"bundle"`, set `"active": true` and `"targets": ["nsis", "msi", "deb", "appimage", "dmg"]`.
   - Ensure zero external C/OpenSSL dynamic library dependencies in `Cargo.toml` (use `rustls-tls` and `russh` pure-Rust crates) so Linux `.AppImage` and Windows `.exe` builds run portably across machines.

