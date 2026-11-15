---
name: tauri-v2-rust-backend
description: Best practices for Tauri v2 backend development in Rust, tokio async runtime, russh pure-Rust SSH engine, encrypted vault, and IPC channels.
---

# Tauri v2 Rust Backend Rules for OpTerm

1. **Async Runtime & Concurrency:**
   - Use `tokio` multi-threaded runtime with proper async channel primitives (`tokio::sync::mpsc`, `tokio::sync::broadcast`, `tokio::sync::Mutex`, `tokio::sync::RwLock`).
   - Never block async tasks with synchronous I/O or sleep; use `tokio::fs`, `tokio::net`, and `tokio::time`.
   - Manage application state cleanly with `tauri::State` containing Arc-wrapped managers (`Arc<SshManager>`, `Arc<VaultManager>`, etc.).

2. **Pure Rust SSH & Multiplexing:**
   - Use `russh` and `russh-keys` without external C/OpenSSL dependencies.
   - Reuse SSH connection handles (`russh::client::Handle`) per host and multiplex new sessions/PTYs on demand.
   - Cleanly handle PTY resizing and disconnect events without crashing the app.

3. **IPC Performance & Streaming:**
   - Use `tauri::ipc::Channel` for high-throughput binary/byte streaming (PTY stdout/stderr) to frontend.
   - Maintain in-memory circular ring buffers (100 lines, ANSI-stripped) per pane for instant AI context queries.
   - Handle errors with strongly typed structs/enums and serialize them cleanly to JSON for the frontend.

