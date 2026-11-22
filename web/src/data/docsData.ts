export interface DocSection {
  heading?: string;
  paragraphs?: string[];
  bullets?: string[];
  code?: { lang: string; content: string; caption?: string };
  table?: { headers: string[]; rows: string[][] };
  callout?: { type: 'info' | 'tip' | 'warning'; title: string; text: string };
  diagram?: 'architecture' | 'encryption' | 'speedtest' | 'port-forwarding';
}

export interface DocPage {
  slug: string;
  title: string;
  category: string;
  summary: string;
  sections: DocSection[];
}

export const DOC_CATEGORIES = [
  'Getting Started',
  'Core Workspace',
  'Networking & Security',
  'Sync, Backup & AI',
  'Mobile & Updates',
  'Reference',
] as const;

export const DOC_PAGES: DocPage[] = [
  {
    slug: 'overview',
    title: 'Overview & Architecture',
    category: 'Getting Started',
    summary: 'Introduction to OpTerm, local-first cryptography, and native Rust-powered core architecture.',
    sections: [
      {
        paragraphs: [
          'OpTerm is an enterprise-grade, zero-telemetry SSH client and infrastructure workspace engineered by Bezn Technologies. Built with a high-performance native core (Rust + Tokio async runtime) and React 18 + WebGL terminal emulation, OpTerm delivers native OS performance across Windows, Linux, and Android.',
          'Unlike cloud-dependent terminal tools, OpTerm operates on a strict local-first, zero-knowledge model. All host profiles, SSH keys, snippets, port forwards, and known host fingerprints remain stored locally in an encrypted SQLite vault.'
        ],
      },
      {
        heading: 'Core Architecture',
        diagram: 'architecture',
        bullets: [
          'Frontend: React 18, TypeScript, Tailwind CSS, Allotment split panes, and xterm.js with WebGL GPU rendering.',
          'Backend: Rust + Tokio asynchronous runtime, portable-pty / native ConPTY, rusqlite local vault, and pure-Rust cryptography.',
          'Cryptography: Argon2id key derivation, AES-256-GCM authenticated encryption, and memory zeroization.',
          'Zero Telemetry: No analytics, no tracking beacons, and no mandatory cloud account.'
        ],
      },
    ],
  },
  {
    slug: 'installation',
    title: 'Installation & First-Time Setup',
    category: 'Getting Started',
    summary: 'How to install OpTerm on Windows, Linux (.deb / .AppImage), and Android.',
    sections: [
      {
        heading: 'Windows (x64)',
        bullets: [
          'Download OpTerm_1.4.3_x64-setup.exe from the Downloads page.',
          'Run the NSIS installer and follow the setup prompts.',
          'Launch OpTerm from the Start Menu or Desktop shortcut.'
        ],
      },
      {
        heading: 'Linux (.deb & .AppImage)',
        code: {
          lang: 'bash',
          caption: 'Install via .deb (Ubuntu/Debian) or run AppImage directly',
          content: `# Option 1: Debian / Ubuntu package\nsudo apt install ./OpTerm_1.4.3_amd64.deb\nopterm\n\n# Option 2: Universal AppImage\nchmod +x OpTerm_1.4.3_amd64.AppImage\n./OpTerm_1.4.3_amd64.AppImage`,
        },
      },
      {
        heading: 'Android (ARM64)',
        bullets: [
          'Download OpTerm_1.3.4_arm64.apk (Package ID: com.bezn.opterm.mobile).',
          'Open the APK file on your Android device and allow installation from your browser or file manager if prompted.',
          'Future signed updates can be installed directly in-place without uninstalling or losing vault data.'
        ],
      },
      {
        heading: 'First-Time Setup Wizard',
        paragraphs: [
          'On initial launch, OpTerm displays a 3-step Initialization Wizard where you review the license agreement, select your preferred terminal & UI theme, and configure default font preferences.'
        ],
      },
    ],
  },
  {
    slug: 'quick-start',
    title: 'Quick Start: First SSH Connection',
    category: 'Getting Started',
    summary: 'Create your first server host and launch an encrypted SSH terminal session.',
    sections: [
      {
        heading: 'Step 1: Add a Server Host',
        bullets: [
          'Open Hosts & Groups from the left sidebar (or bottom bar on mobile).',
          'Click + Add > New Host to open the Host Configuration drawer.',
          'Enter Host Label, Hostname/IP, SSH Port (default 22), and Username.',
          'Choose Password or SSH Private Key authentication and click Save Host.'
        ],
      },
      {
        heading: 'Step 2: Connect & Verify Fingerprint',
        paragraphs: [
          'Click Connect on the host card or row. During the first connection to a server, OpTerm runs an in-terminal async handshake and prompts you to verify the server fingerprint (TOFU — Trust On First Use) before opening the interactive shell.'
        ],
        callout: {
          type: 'tip',
          title: 'Inline Credential Retry',
          text: 'If authentication fails due to an expired password or wrong passphrase, OpTerm keeps the async overlay inside the terminal pane and lets you update credentials inline without losing your tab.',
        },
      },
    ],
  },
  {
    slug: 'hosts-groups',
    title: 'Hosts, Groups & Workspaces',
    category: 'Core Workspace',
    summary: 'Organize infrastructure with groups, Grid/List views, OS auto-detection, and multi-server workspaces.',
    sections: [
      {
        heading: 'Grid View & List View',
        paragraphs: [
          'Toggle between Grid View (cards) and List View (tabular rows) in the Hosts & Groups toolbar. List View displays Host Name, full Connection Address (username@hostname:port), Group pill, detected OS Distro badge, and quick actions.'
        ],
      },
      {
        heading: 'Managing Groups',
        bullets: [
          'Create a group via + Add > New Group.',
          'Right-click any group pill in the filter bar to Rename Group or Delete Group.',
          'Deleting a group safely moves all hosts inside it to Ungrouped without data loss.'
        ],
      },
      {
        heading: 'Multi-Server Workspaces',
        paragraphs: [
          'Select 2 or more hosts using their checkboxes to reveal the floating Workspace bar. You can either Launch Workspace immediately in an auto-split terminal layout or Save as Workspace for one-click cluster access later.'
        ],
      },
    ],
  },
  {
    slug: 'terminal',
    title: 'Multi-Split Terminal & Shortcuts',
    category: 'Core Workspace',
    summary: 'Hardware-accelerated WebGL panes, vertical/horizontal splits, Broadcast Input, and Linux copy/paste shortcuts.',
    sections: [
      {
        heading: 'Splitting & Pane Controls',
        paragraphs: [
          'Every terminal pane header contains 4 clean actions: Reconnect/Reload, Split Vertical (side-by-side), Split Horizontal (stacked), and Close Pane. You can also launch a Local Shell directly from the New Tab (+) dropdown.'
        ],
      },
      {
        heading: 'Copy, Paste & Zoom',
        table: {
          headers: ['Shortcut', 'Action'],
          rows: [
            ['Ctrl + Shift + C', 'Copy selected terminal text to system clipboard'],
            ['Ctrl + Shift + V', 'Paste system clipboard text into active terminal'],
            ['Ctrl + = / Ctrl + -', 'Zoom in and zoom out terminal font size'],
          ],
        },
      },
      {
        heading: 'Broadcast Input',
        paragraphs: [
          'Enable Broadcast Input from the top bar (radio icon) to mirror every keystroke across all open leaf panes in the active tab simultaneously — ideal for applying updates across multiple servers at once.'
        ],
      },
    ],
  },
  {
    slug: 'sftp',
    title: 'SFTP Dual-Pane File Manager',
    category: 'Core Workspace',
    summary: 'Transfer files between local storage and remote SSH servers with dual-pane navigation.',
    sections: [
      {
        heading: 'Dual-Pane Workflow',
        bullets: [
          'Select Local Filesystem or any registered SSH Host for Pane A and Pane B.',
          'Navigate directories using clickable breadcrumb paths or double-clicking folders.',
          'Upload, download, transfer between servers, rename, create directories, delete entries, and inspect/edit file permissions (chmod).'
        ],
      },
      {
        heading: 'Mobile Swipeable Tabs',
        paragraphs: [
          'On screens narrower than 768px (Android/mobile), the Dual-Pane SFTP layout automatically switches to a 2-tab Pane A / Pane B switcher with bottom transfer controls.'
        ],
      },
    ],
  },
  {
    slug: 'snippets',
    title: 'Command Snippets',
    category: 'Core Workspace',
    summary: 'Store reusable shell commands and one-liners in your encrypted local vault.',
    sections: [
      {
        heading: 'Creating & Executing Snippets',
        bullets: [
          'Open Command Snippets from the sidebar to create labeled commands with optional tags and descriptions.',
          'Copy snippets to clipboard or inject them directly into an active terminal session.'
        ],
      },
    ],
  },
  {
    slug: 'ssh-keychain',
    title: 'SSH Keychain & Authentication',
    category: 'Networking & Security',
    summary: 'Manage Ed25519 and RSA private keys locally with zeroized memory buffers.',
    sections: [
      {
        heading: 'Importing & Assigning Keys',
        bullets: [
          'Open SSH Keychain and import private keys via file drag-and-drop or direct paste.',
          'OpTerm automatically computes the key fingerprint and stores the key encrypted in SQLite.',
          'Assign any stored key to a Host profile; passphrases are wiped from RAM immediately after handshake using Rust zeroize.'
        ],
      },
    ],
  },
  {
    slug: 'known-hosts',
    title: 'Known Hosts & Anti-MITM',
    category: 'Networking & Security',
    summary: 'Inspect, verify, and manage trusted SSH host fingerprints in Grid or List view.',
    sections: [
      {
        heading: 'Anti-MITM Protection',
        paragraphs: [
          'OpTerm records each remote server public key fingerprint in the Known Hosts vault. If a server fingerprint unexpectedly changes, OpTerm blocks the connection and alerts you to a potential Man-in-the-Middle (MITM) attack.'
        ],
      },
      {
        heading: 'Grid & List Views',
        paragraphs: [
          'Switch between List View and Grid View in the Known Hosts page to inspect hostnames, ports, key types (ed25519/rsa), trust status, and copyable SHA-256 fingerprints.'
        ],
      },
    ],
  },
  {
    slug: 'port-forwarding',
    title: 'Port Forwarding (-L, -R, -D)',
    category: 'Networking & Security',
    summary: 'Create Local, Remote, and Dynamic SOCKS5 SSH tunnels.',
    sections: [
      {
        heading: 'Supported Tunnel Modes',
        diagram: 'port-forwarding',
        table: {
          headers: ['Mode', 'Flag', 'Use Case'],
          rows: [
            ['Local Forward', '-L', 'Access a remote database or internal web panel on localhost'],
            ['Remote Forward', '-R', 'Expose a local development port to a remote server'],
            ['Dynamic SOCKS5', '-D', 'Route browser or CLI traffic securely through an encrypted SSH proxy'],
          ],
        },
      },
    ],
  },
  {
    slug: 'network-tools',
    title: 'Network Tools & Server Speedtest',
    category: 'Networking & Security',
    summary: 'OS-backed Ping, Traceroute, DNS Lookup, and real-time SSH Server Speedtest.',
    sections: [
      {
        heading: 'Available Utilities',
        diagram: 'speedtest',
        bullets: [
          'Ping Utility: Real-time ICMP echo with continuous mode, min/avg/max RTT, and packet loss percentage.',
          'Traceroute: Live hop-by-hop route path mapping with latency per hop.',
          'Server Speedtest: Benchmarks real-time Download (Mbps), Upload (Mbps), Latency (ms), Jitter (ms), and Packet Loss directly over the SSH channel to any registered server in your SQLite vault.',
          'DNS Lookup: Query A, AAAA, CNAME, MX, and TXT records.'
        ],
      },
    ],
  },
  {
    slug: 'device-sync',
    title: 'Device Sync (P2P Local Network)',
    category: 'Sync, Backup & AI',
    summary: 'Manage device identity (OPT-XXXXXXXX) and pair local network nodes via QR or 6-digit OTP.',
    sections: [
      {
        heading: 'Device Identity & Pairing',
        bullets: [
          'Open Device from the sidebar to view your workstation unique Device ID (e.g. OPT-XXXXXXXX) and customizable device name.',
          'Pair additional desktop or mobile nodes on your local network using QR code scanning or a 6-digit one-time pairing code.'
        ],
      },
    ],
  },
  {
    slug: 'backup-restore',
    title: 'Encrypted Backup & Restore (.tar.gz)',
    category: 'Sync, Backup & AI',
    summary: 'Export and restore your entire OpTerm vault in a zero-knowledge Argon2id + AES-256-GCM .tar.gz archive.',
    sections: [
      {
        heading: 'How Encryption Works',
        diagram: 'encryption',
        paragraphs: [
          'Open Preferences > Backup to export your complete vault (hosts, groups, SSH keys, snippets, workspaces, known hosts, port forwards, and settings) into a single .tar.gz file.',
          'All vault data is serialized and encrypted using Argon2id key derivation + AES-256-GCM before being packaged as opterm_vault.enc inside the .tar.gz archive. Even if extracted manually outside OpTerm, the payload remains unreadable ciphertext.'
        ],
        callout: {
          type: 'warning',
          title: 'Keep Your Passphrase Safe',
          text: 'OpTerm uses zero-knowledge encryption. If you lose your backup passphrase, the encrypted .tar.gz archive cannot be recovered.',
        },
      },
    ],
  },
  {
    slug: 'ai-assistant',
    title: 'OpTerm AI Assistant',
    category: 'Sync, Backup & AI',
    summary: 'Context-aware terminal assistant supporting Gemini, Claude, OpenAI, and local Ollama.',
    sections: [
      {
        heading: 'Providers & Action Cards',
        bullets: [
          'Configure your provider in Preferences > AI Provider (OpenAI, Anthropic Claude, Google Gemini, Ollama, or Custom OpenAI-compatible URL).',
          'Toggle with Ctrl+B to analyze active terminal output and receive interactive Action Cards that distinguish read-only diagnostics from state-changing commands.'
        ],
      },
    ],
  },
  {
    slug: 'android-mobile',
    title: 'Android Mobile App',
    category: 'Mobile & Updates',
    summary: 'Adaptive mobile layout, Virtual Extra Keys bar, and signed in-place updates.',
    sections: [
      {
        heading: 'Mobile-First Ergonomics',
        bullets: [
          'Bottom Navigation Bar for thumb-friendly switching between Hosts, Active Terminal, SFTP, Snippets, and Settings.',
          'Virtual Extra Keys Bar above the soft keyboard with ESC, TAB, CTRL, ALT, /, -, |, and arrow keys.',
          'Signed under package ID com.bezn.opterm.mobile so future releases update in-place without uninstalling.'
        ],
      },
    ],
  },
  {
    slug: 'updates',
    title: 'Encrypted App Updates',
    category: 'Mobile & Updates',
    summary: 'Automatic cross-platform update checks with AES-256-GCM verified release payloads.',
    sections: [
      {
        heading: 'How Update Verification Works',
        paragraphs: [
          'On startup (or manually via Preferences > About > Check for Updates), OpTerm checks https://opterm.beznproject.com/version.json and decrypts/verifies the AEAD encrypted release payload using its embedded release key.',
          'When a newer version is available, a notification dot appears on the Preferences gear icon and About tab, with a direct download link for your OS.'
        ],
      },
    ],
  },
  {
    slug: 'shortcuts',
    title: 'Keyboard Shortcuts Reference',
    category: 'Reference',
    summary: 'Complete list of global and terminal keyboard shortcuts in OpTerm.',
    sections: [
      {
        table: {
          headers: ['Shortcut', 'Scope', 'Action'],
          rows: [
            ['Ctrl + K', 'Global', 'Open Quick Command Palette'],
            ['Ctrl + B', 'Global', 'Toggle OpTerm AI Assistant Drawer'],
            ['Ctrl + ,', 'Global', 'Open Preferences & Settings'],
            ['Ctrl + L', 'Global', 'Launch Local Terminal Shell'],
            ['Ctrl + Shift + T', 'Terminal', 'New Terminal Tab'],
            ['Ctrl + Shift + D', 'Terminal', 'Split Vertically (Side-by-Side)'],
            ['Alt + Shift + D', 'Terminal', 'Split Horizontally (Stacked)'],
            ['Ctrl + Shift + C', 'Terminal', 'Copy selected text to clipboard'],
            ['Ctrl + Shift + V', 'Terminal', 'Paste clipboard text into terminal'],
            ['Ctrl + = / Ctrl + -', 'Terminal', 'Zoom In / Zoom Out Terminal Font Size'],
            ['F11', 'Global', 'Toggle Fullscreen Window'],
          ],
        },
      },
    ],
  },
  {
    slug: 'changelog',
    title: 'Changelog',
    category: 'Reference',
    summary: 'Release notes, platform-specific history, and version milestones for OpTerm by Bezn.',
    sections: [
      {
        heading: 'Platform Release Summary',
        paragraphs: [
          'OpTerm maintains platform-specific build pipelines optimized for native operating systems. Below are the verified latest builds currently released for production:',
        ],
        table: {
          headers: ['Platform', 'Latest Version', 'Format / Artifact', 'Checksum Status'],
          rows: [
            ['Windows (x64)', 'v1.4.3', 'OpTerm_1.4.3_x64-setup.exe', 'Verified SHA-256 (cc966aa0...)'],
            ['Linux (Debian/Ubuntu)', 'v1.4.3', 'OpTerm_1.4.3_amd64.deb', 'Verified SHA-256 (ebccbd83...)'],
            ['Linux (Universal)', 'v1.4.3', 'OpTerm_1.4.3_amd64.AppImage', 'Verified SHA-256 (3b99472d...)'],
            ['Android (ARM64)', 'v1.3.4', 'OpTerm_1.3.4_arm64.apk', 'Verified SHA-256 (a47828c3...)'],
          ],
        },
      },
      {
        heading: 'OpTerm v1.4.3 (Windows & Linux) & v1.3.3 (Android) (2026-11-20)',
        bullets: [
          'P2P Local Device Synchronization: Real in-process TCP server on port 42880 with 3-way OTP handshake and encrypted two-way vault synchronization (Argon2id + AES-256-GCM).',
          'Native QR Camera Scanner on Mobile (html5-qrcode): Interactive camera QR pairing between desktop and mobile devices.',
          'Physical LAN IP Detection Fix: Directly queries the primary physical Wi-Fi/Ethernet adapter bound to default gateway, filtering out virtual VPN and WSL subnets (172.16.x.x) with Win32 CREATE_NO_WINDOW silent execution.',
          'Unified Single-Source-of-Truth Versioning: Managed from root version.json across backend Rust, frontend React, Terms of Service, and update manifest.',
          'Mobile UI Refinement: Added safe-area insets for camera notch and status bar, clean minimal header, and context-aware bottom navigation bar (Home, Active Terminal, Settings).',
        ],
      },
      {
        heading: 'Windows (x64) - v1.4.2 (2026-11-19)',
        bullets: [
          'Pure-Rust In-Process SSH Engine (russh v0.65): Eliminated external ssh.exe and OpenConsole.exe processes for remote SSH sessions. All SSH connections run directly inside OpTerm memory with zero temporary .pem key files on disk.',
          'SQLite WAL Mode & Animation-Frame Coalescing: Enabled Write-Ahead Logging in Vault and RAF burst batching in WebGL terminal for instant response and zero UI stutter.',
          'Code-Splitting Bundle: Separated xterm, icon, and vendor bundles for faster cold-start times.',
          'Visual & Taskbar Branding: Rounded background logo (OpTerm by Bezn) across taskbar, launcher, and NSIS setup.',
        ],
      },
      {
        heading: 'Android (ARM64) - v1.3.2 (2026-11-19)',
        bullets: [
          'Native In-Process SSH Engine (russh v0.65): Embedded pure-Rust SSH engine directly inside libopterm_lib.so so Android devices connect to any SSH server natively without requiring external system ssh binaries.',
          'SQLite WAL Mode & RAF Terminal Coalescing: High-speed non-blocking database writes and smooth 60–120 FPS mobile WebGL terminal rendering.',
          'Mobile Ergonomics Hub: Clean vertical touch list of all primary modules with full-screen subviews and sticky top back navigation (< Kembali ke Menu).',
          'Contextual Bottom Bar: Bottom navigation hidden by default, appearing only when active background terminal sessions exist (Home & Active Terminal N).',
        ],
      },
      {
        heading: 'Linux (amd64) - v1.3.2 (2026-11-19)',
        bullets: [
          'Pure-Rust In-Process SSH Engine (russh v0.65) & SQLite WAL Mode: Zero external SSH process spawning, zero temporary .pem files on disk, and instantaneous terminal throughput.',
          'Theme Consistency: Fixed dark mode contrast across all dialogs and setup wizards.',
          'Zero-Knowledge Backup: Full support for encrypted .tar.gz vault import/export with Argon2id + AES-256-GCM.',
          'Debian & AppImage Bundles: Distributed via .deb package and portable AppImage.',
        ],
      },
      {
        heading: 'v1.2.2 Release Milestones (2026-11-16)',
        bullets: [
          'Added Encrypted Backup & Restore (.tar.gz) using Argon2id + AES-256-GCM in Preferences > Backup.',
          'Replaced TCP Port Scanner with real-time SSH Server Speedtest (Download, Upload, Latency, Jitter, Packet Loss).',
          'Added Ctrl+Shift+C and Ctrl+Shift+V clipboard shortcuts in terminal.',
          'Filtered xterm.js DA1/DA2/CPR escape responses (R1;2c artifact) during split terminal initialization.',
          'Fixed Connection Address column width in Hosts List View and fixed Group right-click Rename/Delete handlers.',
          'Fixed Linux Setup wizard viewport clipping and ensured window controls remain accessible.',
          'Signed Android ARM64 APK under com.bezn.opterm.mobile for seamless in-place updates.',
        ],
      },
    ],
  },
];
