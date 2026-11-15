---
name: webgl-terminal-split-ui
description: High-performance xterm.js WebGL rendering, allotment split panes, and memory-leak prevention for long-running desktop sessions.
---

# WebGL Terminal & Multi-Split Desktop Workspace Rules

1. **`xterm.js` + WebGL Performance & Lifecycle:**
   - Initialize `@xterm/xterm` with `allowProposedApi: true`, `scrollback: 5000`, `cursorBlink: true`, and load `@xterm/addon-fit` plus `@xterm/addon-webgl` wrapped in a `try/catch`.
   - Always dispose of the `Terminal` instance, `WebglAddon`, `ResizeObserver`, and Tauri `Channel` listeners inside the React `useEffect` cleanup function when a pane or tab is closed to prevent RAM leaks during multi-hour desktop sessions.
   - Write incoming byte arrays from Rust `tauri::ipc::Channel<Vec<u8>>` directly to `term.write(new Uint8Array(bytes))`.

2. **Split Pane (`allotment`) & PTY Resize Synchronization:**
   - Wrap each terminal container in a `ResizeObserver` debounced at `50ms` (or via `requestAnimationFrame`).
   - When resized, call `fitAddon.fit()`, then invoke `invoke("resize_pty", { paneId, cols: term.cols, rows: term.rows })` so the remote SSH PTY and server-side `tmux` layout adjust immediately.

