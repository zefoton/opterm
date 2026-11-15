---
name: desktop-window-os-integration
description: Rules for building native-feeling cross-platform desktop UI, custom titlebars, keyboard shortcuts, and OS integration in Tauri v2.
---

# Desktop Application UX & OS Integration Rules (OpTerm)

1. **Native Desktop Feel (Non-Web Behavior):**
   - Disable browser-like behaviors in CSS/JS: apply `user-select: none` on all UI chrome (sidebars, headers, tabs, buttons) EXCEPT inside the `xterm.js` canvas and AI chat text areas.
   - Disable the default browser right-click context menu (`onContextMenu={(e) => e.preventDefault()}`) on UI chrome and implement custom desktop context menus for Hosts, Tabs, and Terminal Panes (Copy, Paste, Split Horizontally, Split Vertically, Clear Buffer).
   - Prevent accidental browser refresh shortcuts (`F5`, `Ctrl+R`) from reloading the WebView and dropping active SSH sessions.

2. **Custom Frameless / Dark Titlebar & Window Controls:**
   - Configure `tauri.conf.json` window with `minWidth: 1024`, `minHeight: 680`, and dark theme support.
   - Use `data-tauri-drag-region` on the top header bar so the user can drag the desktop window smoothly, while keeping interactive buttons inside the header excluded from dragging.

3. **Desktop Keyboard Shortcuts (Hotkeys):**
   - Bind standard desktop terminal shortcuts at the window level:
     - `Ctrl+Shift+T` (or `Cmd+T` on macOS): New Host Terminal Tab.
     - `Ctrl+Shift+D` / `Alt+Shift+D`: Split Active Terminal Pane (Vertical / Horizontal).
     - `Ctrl+Shift+C` / `Ctrl+Shift+V`: Copy / Paste inside the active `xterm.js` pane.
     - `Ctrl+K` or `Ctrl+Shift+P`: Open Quick Host / Snippet Command Palette.
     - `Ctrl+B` or `Ctrl+I`: Toggle Right AI Agent Sidebar.

