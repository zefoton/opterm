import React from 'react';

export const ArchitectureIllustration: React.FC = () => (
  <svg viewBox="0 0 560 220" className="w-full h-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3">
    <defs>
      <linearGradient id="archLine" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
        <stop offset="50%" stopColor="#10b981" stopOpacity="1" />
        <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.6" />
      </linearGradient>
    </defs>
    {/* Client Node */}
    <rect x="20" y="40" width="145" height="140" rx="12" fill="#0f172a" stroke="#1e293b" strokeWidth="1.5" />
    <text x="36" y="68" fill="#10b981" fontSize="11" fontWeight="700" fontFamily="monospace">OPTERM CLIENT</text>
    <rect x="36" y="82" width="113" height="24" rx="6" fill="#06090e" stroke="#334155" />
    <text x="46" y="98" fill="#cbd5e1" fontSize="10" fontFamily="monospace">React + WebGL UI</text>
    <rect x="36" y="114" width="113" height="24" rx="6" fill="#06090e" stroke="#334155" />
    <text x="46" y="130" fill="#cbd5e1" fontSize="10" fontFamily="monospace">Rust Tokio Core</text>
    <rect x="36" y="146" width="113" height="24" rx="6" fill="#06090e" stroke="#10b981" strokeOpacity="0.5" />
    <text x="46" y="162" fill="#34d399" fontSize="10" fontFamily="monospace">SQLite Vault</text>

    {/* Encrypted Channel */}
    <path d="M 165 110 L 395 110" stroke="url(#archLine)" strokeWidth="2.5" strokeDasharray="6 4" />
    <rect x="215" y="92" width="130" height="36" rx="18" fill="#064e3b" stroke="#10b981" strokeWidth="1.2" />
    <text x="280" y="108" textAnchor="middle" fill="#ecfdf5" fontSize="10" fontWeight="700" fontFamily="monospace">SSH-2.0 / SFTP</text>
    <text x="280" y="121" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontFamily="monospace">Zero-Telemetry</text>

    {/* Remote Infrastructure */}
    <rect x="395" y="40" width="145" height="140" rx="12" fill="#0f172a" stroke="#1e293b" strokeWidth="1.5" />
    <text x="411" y="68" fill="#38bdf8" fontSize="11" fontWeight="700" fontFamily="monospace">INFRASTRUCTURE</text>
    <rect x="411" y="82" width="113" height="24" rx="6" fill="#06090e" stroke="#334155" />
    <text x="421" y="98" fill="#cbd5e1" fontSize="10" fontFamily="monospace">Linux / BSD Nodes</text>
    <rect x="411" y="114" width="113" height="24" rx="6" fill="#06090e" stroke="#334155" />
    <text x="421" y="130" fill="#cbd5e1" fontSize="10" fontFamily="monospace">SFTP Filesystem</text>
    <rect x="411" y="146" width="113" height="24" rx="6" fill="#06090e" stroke="#38bdf8" strokeOpacity="0.5" />
    <text x="421" y="162" fill="#7dd3fc" fontSize="10" fontFamily="monospace">Forwarded Ports</text>
  </svg>
);

export const EncryptionIllustration: React.FC = () => (
  <svg viewBox="0 0 560 170" className="w-full h-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3">
    {/* Plaintext Vault */}
    <rect x="16" y="35" width="120" height="100" rx="10" fill="#0f172a" stroke="#334155" />
    <text x="76" y="62" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="700">SQLite Vault</text>
    <text x="76" y="82" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="monospace">Hosts &amp; Keys</text>
    <text x="76" y="98" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="monospace">Snippets</text>
    <text x="76" y="114" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="monospace">Known Hosts</text>

    <path d="M 136 85 L 180 85" stroke="#10b981" strokeWidth="2" />
    <polygon points="180,80 190,85 180,90" fill="#10b981" />

    {/* Argon2id + AES-256-GCM */}
    <rect x="190" y="25" width="165" height="120" rx="12" fill="#052e16" stroke="#10b981" strokeWidth="1.5" />
    <text x="272" y="52" textAnchor="middle" fill="#34d399" fontSize="11" fontWeight="700" fontFamily="monospace">AEAD SEALING</text>
    <rect x="208" y="64" width="130" height="24" rx="6" fill="#06090e" stroke="#065f46" />
    <text x="273" y="80" textAnchor="middle" fill="#a7f3d0" fontSize="10" fontFamily="monospace">Argon2id KDF</text>
    <rect x="208" y="96" width="130" height="24" rx="6" fill="#06090e" stroke="#065f46" />
    <text x="273" y="112" textAnchor="middle" fill="#a7f3d0" fontSize="10" fontFamily="monospace">AES-256-GCM</text>
    <text x="273" y="135" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontFamily="monospace">16B Salt + 12B Nonce</text>

    <path d="M 355 85 L 398 85" stroke="#38bdf8" strokeWidth="2" />
    <polygon points="398,80 408,85 398,90" fill="#38bdf8" />

    {/* .tar.gz Output */}
    <rect x="408" y="35" width="136" height="100" rx="10" fill="#0f172a" stroke="#38bdf8" strokeOpacity="0.6" />
    <text x="476" y="62" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="700" fontFamily="monospace">.tar.gz ARCHIVE</text>
    <rect x="422" y="75" width="108" height="22" rx="5" fill="#06090e" stroke="#1e293b" />
    <text x="476" y="90" textAnchor="middle" fill="#f8fafc" fontSize="10" fontFamily="monospace">opterm_vault.enc</text>
    <text x="476" y="118" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">Zero Plaintext</text>
  </svg>
);

export const SpeedtestIllustration: React.FC = () => (
  <svg viewBox="0 0 560 180" className="w-full h-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3">
    <rect x="16" y="20" width="250" height="140" rx="10" fill="#0f172a" stroke="#1e293b" />
    <text x="32" y="45" fill="#fbbf24" fontSize="10" fontWeight="700" fontFamily="monospace">DOWNLOAD (SSH STREAM)</text>
    <text x="32" y="72" fill="#ffffff" fontSize="22" fontWeight="700" fontFamily="monospace">412.8 <tspan fontSize="11" fill="#94a3b8">Mbps</tspan></text>
    <path d="M 32 135 Q 70 100 110 118 T 185 92 T 248 104 L 248 145 L 32 145 Z" fill="#f59e0b" fillOpacity="0.18" />
    <path d="M 32 135 Q 70 100 110 118 T 185 92 T 248 104" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />

    <rect x="282" y="20" width="262" height="140" rx="10" fill="#0f172a" stroke="#1e293b" />
    <text x="298" y="45" fill="#a78bfa" fontSize="10" fontWeight="700" fontFamily="monospace">UPLOAD &amp; LATENCY</text>
    <text x="298" y="72" fill="#ffffff" fontSize="22" fontWeight="700" fontFamily="monospace">286.4 <tspan fontSize="11" fill="#94a3b8">Mbps</tspan></text>
    <path d="M 298 138 Q 345 112 390 120 T 465 98 T 526 108 L 526 145 L 298 145 Z" fill="#a78bfa" fillOpacity="0.18" />
    <path d="M 298 138 Q 345 112 390 120 T 465 98 T 526 108" fill="none" stroke="#a78bfa" strokeWidth="2.5" strokeLinecap="round" />
    <text x="445" y="45" fill="#34d399" fontSize="10" fontFamily="monospace">14.2ms • 0% loss</text>
  </svg>
);

export const PortForwardIllustration: React.FC = () => (
  <svg viewBox="0 0 560 150" className="w-full h-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3">
    <rect x="20" y="35" width="130" height="80" rx="10" fill="#0f172a" stroke="#334155" />
    <text x="85" y="65" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="700" fontFamily="monospace">127.0.0.1:5432</text>
    <text x="85" y="88" textAnchor="middle" fill="#94a3b8" fontSize="10">Local App / DB</text>

    <path d="M 150 75 L 410 75" stroke="#10b981" strokeWidth="2.5" strokeDasharray="5 4" />
    <rect x="215" y="54" width="130" height="42" rx="8" fill="#064e3b" stroke="#10b981" />
    <text x="280" y="73" textAnchor="middle" fill="#ecfdf5" fontSize="10" fontWeight="700" fontFamily="monospace">SSH TUNNEL (-L/-R/-D)</text>
    <text x="280" y="87" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontFamily="monospace">Encrypted Multiplex</text>

    <rect x="410" y="35" width="130" height="80" rx="10" fill="#0f172a" stroke="#38bdf8" strokeOpacity="0.6" />
    <text x="475" y="65" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="700" fontFamily="monospace">10.0.1.24:5432</text>
    <text x="475" y="88" textAnchor="middle" fill="#94a3b8" fontSize="10">Private VPC Target</text>
  </svg>
);
