import React from 'react';

// 1. Hosts, Groups & Workspaces
export const HostsWorkspacesIllustration: React.FC = () => (
  <svg viewBox="0 0 560 170" className="w-full h-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3">
    {/* Group Header */}
    <rect x="20" y="20" width="160" height="130" rx="10" fill="#0f172a" stroke="#1e293b" />
    <rect x="30" y="32" width="70" height="18" rx="4" fill="#064e3b" stroke="#10b981" strokeWidth="0.8" />
    <text x="65" y="44" textAnchor="middle" fill="#34d399" fontSize="9" fontWeight="700" fontFamily="monospace">PROD-CLUSTER</text>
    <rect x="30" y="58" width="140" height="38" rx="6" fill="#06090e" stroke="#334155" />
    <circle cx="44" cy="77" r="4" fill="#10b981" />
    <text x="56" y="74" fill="#f8fafc" fontSize="10" fontWeight="700" fontFamily="monospace">edge-sg-01</text>
    <text x="56" y="87" fill="#64748b" fontSize="8" fontFamily="monospace">root@194.233.71.12:22</text>
    <rect x="30" y="102" width="140" height="38" rx="6" fill="#06090e" stroke="#334155" />
    <circle cx="44" cy="121" r="4" fill="#10b981" />
    <text x="56" y="118" fill="#f8fafc" fontSize="10" fontWeight="700" fontFamily="monospace">db-master-02</text>
    <text x="56" y="131" fill="#64748b" fontSize="8" fontFamily="monospace">postgres@10.0.4.8:5432</text>

    {/* Multiplex Arrows */}
    <path d="M 185 75 L 245 75" stroke="#10b981" strokeWidth="2" strokeDasharray="4 3" />
    <polygon points="245,71 253,75 245,79" fill="#10b981" />
    <path d="M 185 118 L 245 105" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 3" />
    <polygon points="245,101 253,105 245,109" fill="#38bdf8" />

    {/* Multi-Pane Workspace */}
    <rect x="255" y="20" width="285" height="130" rx="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
    <text x="270" y="38" fill="#38bdf8" fontSize="10" fontWeight="700" fontFamily="monospace">WORKSPACE: MULTI-PANE SPLIT (2 NODES)</text>
    {/* Pane Left */}
    <rect x="268" y="48" width="126" height="92" rx="6" fill="#06090e" stroke="#334155" />
    <text x="278" y="65" fill="#10b981" fontSize="9" fontFamily="monospace">root@edge-sg-01:~$</text>
    <text x="278" y="80" fill="#94a3b8" fontSize="8" fontFamily="monospace">htop -d 10</text>
    <text x="278" y="95" fill="#38bdf8" fontSize="8" fontFamily="monospace">CPU [|||||| 24%]</text>
    <text x="278" y="110" fill="#a7f3d0" fontSize="8" fontFamily="monospace">MEM [|||||| 1.8G]</text>
    {/* Pane Right */}
    <rect x="402" y="48" width="126" height="92" rx="6" fill="#06090e" stroke="#334155" />
    <text x="412" y="65" fill="#38bdf8" fontSize="9" fontFamily="monospace">postgres@db:~$</text>
    <text x="412" y="80" fill="#94a3b8" fontSize="8" fontFamily="monospace">pg_activity</text>
    <text x="412" y="95" fill="#fbbf24" fontSize="8" fontFamily="monospace">TPS: 1,842/s</text>
    <text x="412" y="110" fill="#34d399" fontSize="8" fontFamily="monospace">Repl: 0ms lag</text>
  </svg>
);

// 2. In-Terminal Async Handshake
export const AsyncHandshakeIllustration: React.FC = () => (
  <svg viewBox="0 0 560 170" className="w-full h-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3">
    {/* Step 1: Connecting */}
    <rect x="20" y="30" width="150" height="110" rx="8" fill="#0f172a" stroke="#334155" />
    <circle cx="95" cy="65" r="16" fill="#064e3b" stroke="#10b981" strokeWidth="1.5" />
    <path d="M 90 65 L 100 65 M 95 60 L 95 70" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
    <text x="95" y="100" textAnchor="middle" fill="#34d399" fontSize="10" fontWeight="700" fontFamily="monospace">SSH KEX INIT</text>
    <text x="95" y="115" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="monospace">curve25519-sha256</text>

    {/* Arrow 1 */}
    <path d="M 175 85 L 200 85" stroke="#10b981" strokeWidth="2" strokeDasharray="3 3" />

    {/* Step 2: Auth Verification */}
    <rect x="205" y="30" width="150" height="110" rx="8" fill="#0f172a" stroke="#10b981" strokeWidth="1.2" />
    <rect x="225" y="50" width="110" height="24" rx="4" fill="#06090e" stroke="#10b981" />
    <text x="280" y="66" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontFamily="monospace">Ed25519 Verified</text>
    <text x="280" y="95" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700" fontFamily="monospace">CONPTY STREAM</text>
    <text x="280" y="112" textAnchor="middle" fill="#38bdf8" fontSize="8" fontFamily="monospace">Allocating safe PTY (80x24)</text>

    {/* Arrow 2 */}
    <path d="M 360 85 L 385 85" stroke="#38bdf8" strokeWidth="2" strokeDasharray="3 3" />

    {/* Step 3: Shell Ready */}
    <rect x="390" y="30" width="150" height="110" rx="8" fill="#064e3b" stroke="#34d399" strokeWidth="1.5" />
    <rect x="405" y="50" width="120" height="40" rx="4" fill="#06090e" stroke="#1e293b" />
    <text x="415" y="68" fill="#34d399" fontSize="9" fontFamily="monospace">root@srv:~#</text>
    <text x="475" y="68" fill="#ffffff" fontSize="9" fontFamily="monospace">_</text>
    <text x="465" y="112" textAnchor="middle" fill="#ecfdf5" fontSize="11" fontWeight="700" fontFamily="monospace">PROMPT READY</text>
    <text x="465" y="126" textAnchor="middle" fill="#a7f3d0" fontSize="8" fontFamily="monospace">Persistent Overlay Lifted</text>
  </svg>
);

// 3. Dual-Pane SFTP Manager
export const SftpIllustration: React.FC = () => (
  <svg viewBox="0 0 560 170" className="w-full h-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3">
    {/* Local Pane */}
    <rect x="20" y="20" width="220" height="130" rx="8" fill="#0f172a" stroke="#334155" />
    <text x="32" y="40" fill="#38bdf8" fontSize="10" fontWeight="700" fontFamily="monospace">LOCAL: ~/Desktop/builds</text>
    <rect x="30" y="50" width="200" height="24" rx="4" fill="#06090e" stroke="#1e293b" />
    <text x="40" y="66" fill="#f8fafc" fontSize="9" fontFamily="monospace">app-v1.3.2.tar.gz</text>
    <text x="180" y="66" fill="#64748b" fontSize="8" fontFamily="monospace">14.2 MB</text>
    <rect x="30" y="78" width="200" height="24" rx="4" fill="#06090e" stroke="#1e293b" />
    <text x="40" y="94" fill="#f8fafc" fontSize="9" fontFamily="monospace">config.production.yml</text>
    <text x="180" y="94" fill="#64748b" fontSize="8" fontFamily="monospace">4.1 KB</text>
    <text x="32" y="132" fill="#10b981" fontSize="8" fontFamily="monospace">Selected: app-v1.3.2.tar.gz</text>

    {/* Transfer Stream */}
    <path d="M 245 75 L 310 75" stroke="#10b981" strokeWidth="2.5" strokeDasharray="5 3" />
    <polygon points="310,70 318,75 310,80" fill="#10b981" />
    <rect x="250" y="92" width="60" height="20" rx="10" fill="#064e3b" stroke="#10b981" />
    <text x="280" y="105" textAnchor="middle" fill="#a7f3d0" fontSize="8" fontWeight="700" fontFamily="monospace">SFTP UPLOAD</text>

    {/* Remote Pane */}
    <rect x="320" y="20" width="220" height="130" rx="8" fill="#0f172a" stroke="#10b981" strokeWidth="1.2" />
    <text x="332" y="40" fill="#10b981" fontSize="10" fontWeight="700" fontFamily="monospace">REMOTE: /var/www/release</text>
    <rect x="330" y="50" width="200" height="24" rx="4" fill="#064e3b" stroke="#10b981" />
    <text x="340" y="66" fill="#ecfdf5" fontSize="9" fontFamily="monospace">app-v1.3.2.tar.gz</text>
    <text x="475" y="66" fill="#6ee7b7" fontSize="8" fontFamily="monospace">rw-r--r-- (0644)</text>
    <rect x="330" y="78" width="200" height="24" rx="4" fill="#06090e" stroke="#1e293b" />
    <text x="340" y="94" fill="#cbd5e1" fontSize="9" fontFamily="monospace">bundle.js</text>
    <text x="475" y="94" fill="#64748b" fontSize="8" fontFamily="monospace">rwxr-xr-x (0755)</text>
    <text x="332" y="132" fill="#38bdf8" fontSize="8" fontFamily="monospace">Fast streaming chunk (64KB chunks)</text>
  </svg>
);

// 4. SSH Keychain
export const KeychainIllustration: React.FC = () => (
  <svg viewBox="0 0 560 170" className="w-full h-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3">
    <rect x="20" y="25" width="240" height="120" rx="10" fill="#0f172a" stroke="#10b981" strokeWidth="1.2" />
    <rect x="32" y="38" width="90" height="20" rx="4" fill="#064e3b" stroke="#10b981" />
    <text x="77" y="51" textAnchor="middle" fill="#34d399" fontSize="9" fontWeight="700" fontFamily="monospace">ED25519 KEY</text>
    <text x="32" y="78" fill="#f8fafc" fontSize="11" fontWeight="700" fontFamily="monospace">deploy-identity-eu</text>
    <text x="32" y="95" fill="#64748b" fontSize="8" fontFamily="monospace">SHA256: 4kL90Pq/21kMhZ5vC... (256-bit)</text>
    <rect x="32" y="108" width="130" height="22" rx="4" fill="#06090e" stroke="#334155" />
    <text x="40" y="123" fill="#a7f3d0" fontSize="8" fontFamily="monospace">Mem Zeroized on Drop</text>

    {/* Vault Lock */}
    <circle cx="300" cy="85" r="28" fill="#052e16" stroke="#10b981" strokeWidth="2" />
    <path d="M 293 85 L 307 85 M 300 78 L 300 92" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" />
    <text x="300" y="125" textAnchor="middle" fill="#34d399" fontSize="8" fontWeight="700" fontFamily="monospace">XCHACHA20-POLY1305</text>

    <rect x="340" y="25" width="200" height="120" rx="10" fill="#0f172a" stroke="#334155" />
    <rect x="352" y="38" width="90" height="20" rx="4" fill="#1e293b" stroke="#475569" />
    <text x="397" y="51" textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="700" fontFamily="monospace">RSA 4096-BIT</text>
    <text x="352" y="78" fill="#f8fafc" fontSize="11" fontWeight="700" fontFamily="monospace">legacy-bastion-key</text>
    <text x="352" y="95" fill="#64748b" fontSize="8" fontFamily="monospace">SHA256: 9vH81Qa/44zTyP1bN... (4096-bit)</text>
    <text x="352" y="123" fill="#38bdf8" fontSize="8" fontFamily="monospace">Passphrase Protected</text>
  </svg>
);

// 5. Command Snippets
export const SnippetsIllustration: React.FC = () => (
  <svg viewBox="0 0 560 170" className="w-full h-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3">
    {/* Snippet Catalog */}
    <rect x="20" y="25" width="230" height="120" rx="8" fill="#0f172a" stroke="#334155" />
    <text x="32" y="44" fill="#a78bfa" fontSize="10" fontWeight="700" fontFamily="monospace">SAVED TAGGED SNIPPETS</text>
    <rect x="30" y="54" width="210" height="32" rx="6" fill="#06090e" stroke="#10b981" />
    <text x="40" y="70" fill="#34d399" fontSize="9" fontFamily="monospace">docker compose down &amp;&amp; up -d</text>
    <rect x="30" y="92" width="210" height="32" rx="6" fill="#06090e" stroke="#1e293b" />
    <text x="40" y="108" fill="#cbd5e1" fontSize="9" fontFamily="monospace">journalctl -u nginx -f -n 100</text>
    <text x="32" y="137" fill="#64748b" fontSize="8" fontFamily="monospace">Tags: #docker #nginx #deploy</text>

    {/* Quick Insert Arrow */}
    <path d="M 255 70 L 315 70" stroke="#a78bfa" strokeWidth="2" strokeDasharray="4 3" />
    <polygon points="315,66 323,70 315,74" fill="#a78bfa" />
    <text x="285" y="60" textAnchor="middle" fill="#c4b5fd" fontSize="8" fontWeight="700" fontFamily="monospace">1-CLICK RUN</text>

    {/* Terminal Receiver */}
    <rect x="325" y="25" width="215" height="120" rx="8" fill="#06090e" stroke="#a78bfa" strokeWidth="1.2" />
    <text x="338" y="45" fill="#a78bfa" fontSize="9" fontFamily="monospace">active_pane_01 (PtyWriter)</text>
    <rect x="336" y="55" width="192" height="75" rx="4" fill="#0f172a" />
    <text x="345" y="74" fill="#64748b" fontSize="8" fontFamily="monospace">dev@srv:~$</text>
    <text x="395" y="74" fill="#34d399" fontSize="8" fontFamily="monospace">docker compose ...</text>
    <text x="345" y="92" fill="#f8fafc" fontSize="8" fontFamily="monospace">[+] Stopping 3/3</text>
    <text x="345" y="106" fill="#f8fafc" fontSize="8" fontFamily="monospace">[+] Running 3/3 [Container Up]</text>
  </svg>
);

// 6. Known Hosts Anti-MITM
export const KnownHostsIllustration: React.FC = () => (
  <svg viewBox="0 0 560 170" className="w-full h-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3">
    {/* Expected Fingerprint */}
    <rect x="20" y="30" width="220" height="110" rx="8" fill="#0f172a" stroke="#10b981" strokeWidth="1.2" />
    <text x="32" y="52" fill="#10b981" fontSize="10" fontWeight="700" fontFamily="monospace">VAULT RECORD (KNOWN HOST)</text>
    <text x="32" y="72" fill="#f8fafc" fontSize="10" fontFamily="monospace">api.production.internal:22</text>
    <rect x="32" y="82" width="195" height="24" rx="4" fill="#06090e" stroke="#065f46" />
    <text x="40" y="98" fill="#34d399" fontSize="8" fontFamily="monospace">SHA256: 7R1wV5+... (Accepted)</text>
    <text x="32" y="125" fill="#6ee7b7" fontSize="8" fontFamily="monospace">First connected: 2026-10-12</text>

    {/* Verification Shield */}
    <circle cx="280" cy="85" r="26" fill="#052e16" stroke="#10b981" strokeWidth="2" />
    <path d="M 273 85 L 278 90 L 288 80" fill="none" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <text x="280" y="125" textAnchor="middle" fill="#34d399" fontSize="8" fontWeight="700" fontFamily="monospace">MITM SHIELD</text>

    {/* Rogue Key Intercept */}
    <rect x="320" y="30" width="220" height="110" rx="8" fill="#1e1b2e" stroke="#ef4444" strokeWidth="1.2" />
    <text x="332" y="52" fill="#ef4444" fontSize="10" fontWeight="700" fontFamily="monospace">ROGUE UNTRUSTED KEY DETECTED</text>
    <text x="332" y="72" fill="#f8fafc" fontSize="10" fontFamily="monospace">Different host key offered!</text>
    <rect x="332" y="82" width="195" height="24" rx="4" fill="#450a0a" stroke="#ef4444" />
    <text x="340" y="98" fill="#fca5a5" fontSize="8" fontFamily="monospace">CONNECTION TERMINATED (SAFE)</text>
    <text x="332" y="125" fill="#f87171" fontSize="8" fontFamily="monospace">Audit alert shown to operator</text>
  </svg>
);

// 7. Device Sync & Mobile
export const DeviceSyncIllustration: React.FC = () => (
  <svg viewBox="0 0 560 170" className="w-full h-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3">
    {/* Desktop Host */}
    <rect x="20" y="25" width="200" height="120" rx="10" fill="#0f172a" stroke="#1e293b" />
    <text x="32" y="45" fill="#38bdf8" fontSize="10" fontWeight="700" fontFamily="monospace">DESKTOP WORKSTATION</text>
    <text x="32" y="65" fill="#f8fafc" fontSize="11" fontWeight="700" fontFamily="monospace">ID: OPT-8829-X</text>
    <rect x="32" y="75" width="175" height="26" rx="4" fill="#06090e" stroke="#334155" />
    <text x="42" y="92" fill="#a7f3d0" fontSize="9" fontFamily="monospace">Bind: 0.0.0.0:42880</text>
    <text x="32" y="122" fill="#10b981" fontSize="8" fontFamily="monospace">LAN IP: 192.168.1.104:42880</text>

    {/* P2P Sync Stream */}
    <path d="M 225 85 L 335 85" stroke="#10b981" strokeWidth="2.5" strokeDasharray="5 3" />
    <circle cx="280" cy="85" r="18" fill="#064e3b" stroke="#10b981" />
    <text x="280" y="89" textAnchor="middle" fill="#ecfdf5" fontSize="8" fontWeight="700" fontFamily="monospace">E2EE</text>
    <text x="280" y="118" textAnchor="middle" fill="#34d399" fontSize="8" fontFamily="monospace">Diffie-Hellman + OTP</text>

    {/* Mobile Client */}
    <rect x="340" y="25" width="200" height="120" rx="10" fill="#0f172a" stroke="#10b981" strokeWidth="1.2" />
    <text x="352" y="45" fill="#10b981" fontSize="10" fontWeight="700" fontFamily="monospace">MOBILE ANDROID CLIENT</text>
    <text x="352" y="65" fill="#f8fafc" fontSize="11" fontWeight="700" fontFamily="monospace">ID: OPT-5192-M</text>
    <rect x="352" y="75" width="175" height="26" rx="4" fill="#064e3b" stroke="#10b981" />
    <text x="362" y="92" fill="#ecfdf5" fontSize="9" fontFamily="monospace">Sync Confirmed (18 hosts)</text>
    <text x="352" y="122" fill="#38bdf8" fontSize="8" fontFamily="monospace">Native Mobile Hub UI</text>
  </svg>
);

// 8. OpTerm AI Assistant
export const AiAssistantIllustration: React.FC = () => (
  <svg viewBox="0 0 560 170" className="w-full h-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3">
    {/* Context Collector */}
    <rect x="20" y="25" width="200" height="120" rx="8" fill="#0f172a" stroke="#334155" />
    <text x="32" y="45" fill="#38bdf8" fontSize="10" fontWeight="700" fontFamily="monospace">LOCAL PTY CONTEXT (SANITIZED)</text>
    <rect x="30" y="55" width="180" height="42" rx="4" fill="#06090e" stroke="#1e293b" />
    <text x="40" y="72" fill="#f87171" fontSize="8" fontFamily="monospace">nginx: [emerg] bind() failed</text>
    <text x="40" y="86" fill="#94a3b8" fontSize="8" fontFamily="monospace">Address already in use :80</text>
    <text x="32" y="125" fill="#64748b" fontSize="8" fontFamily="monospace">Passwords &amp; Keys Masked</text>

    {/* LLM Query (BYOK) */}
    <path d="M 225 85 L 305 85" stroke="#a78bfa" strokeWidth="2" strokeDasharray="4 3" />
    <circle cx="265" cy="85" r="16" fill="#2e1065" stroke="#a78bfa" />
    <text x="265" y="88" textAnchor="middle" fill="#ddd6fe" fontSize="8" fontWeight="700" fontFamily="monospace">AI</text>

    {/* Action Card Output */}
    <rect x="310" y="25" width="230" height="120" rx="8" fill="#0f172a" stroke="#a78bfa" strokeWidth="1.2" />
    <text x="322" y="45" fill="#c4b5fd" fontSize="10" fontWeight="700" fontFamily="monospace">AGENTIC ACTION CARD</text>
    <rect x="320" y="55" width="210" height="52" rx="6" fill="#06090e" stroke="#a78bfa" />
    <text x="330" y="72" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="monospace">sudo fuser -k 80/tcp</text>
    <text x="330" y="86" fill="#94a3b8" fontSize="8" fontFamily="monospace">Release port 80 &amp; restart service</text>
    <rect x="445" y="92" width="80" height="20" rx="4" fill="#064e3b" stroke="#10b981" />
    <text x="485" y="105" textAnchor="middle" fill="#a7f3d0" fontSize="8" fontWeight="700" fontFamily="monospace">RUN COMMAND</text>
    <text x="322" y="132" fill="#34d399" fontSize="8" fontFamily="monospace">User must explicitly authorize</text>
  </svg>
);
