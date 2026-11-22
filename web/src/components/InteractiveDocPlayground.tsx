import React, { useState } from 'react';
import {
  Terminal,
  Columns,
  Rows,
  Radio,
  ZoomIn,
  ZoomOut,
  Shield,
  Wifi,
  Activity,
  QrCode,
  KeyRound,
  ArrowRight,
  Check,
  Copy,
  Lock,
  Smartphone,
  Laptop,
  CheckCircle2,
  RefreshCw,
  Search,
} from 'lucide-react';

// ==========================================
// 1. INTERACTIVE KEYBOARD SHORTCUTS EXPLORER
// ==========================================
export const InteractiveShortcutsFinder: React.FC = () => {
  const [filter, setFilter] = useState<'all' | 'terminal' | 'global'>('all');
  const [query, setQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const shortcuts = [
    { key: 'Ctrl + L', scope: 'global', action: 'Launch Local Terminal Shell', desc: 'Opens default Windows PowerShell or Linux Bash instantly without SSH.' },
    { key: 'Ctrl + K', scope: 'global', action: 'Quick Command Palette', desc: 'Jump to any host, snippet, settings, or terminal tab with fuzzy search.' },
    { key: 'Ctrl + B', scope: 'global', action: 'Toggle OpTerm Assistant', desc: 'Opens or collapses the contextual right-side drawer.' },
    { key: 'Ctrl + ,', scope: 'global', action: 'Open Preferences & Settings', desc: 'Quickly configure themes, font sizes, backup, or credentials.' },
    { key: 'F11', scope: 'global', action: 'Toggle Fullscreen Mode', desc: 'Maximizes the workspace into borderless distraction-free fullscreen.' },
    { key: 'Ctrl + Shift + T', scope: 'terminal', action: 'New Terminal Tab', desc: 'Launches a new tab for your primary default server host.' },
    { key: 'Ctrl + Shift + D', scope: 'terminal', action: 'Split Vertically (Side-by-Side)', desc: 'Divides the active pane into two columns side-by-side.' },
    { key: 'Alt + Shift + D', scope: 'terminal', action: 'Split Horizontally (Stacked)', desc: 'Divides the active pane into two rows stacked vertically.' },
    { key: 'Ctrl + Shift + C', scope: 'terminal', action: 'Copy Selected Text', desc: 'Copies highlighted terminal text directly to the OS clipboard.' },
    { key: 'Ctrl + Shift + V', scope: 'terminal', action: 'Paste Clipboard Text', desc: 'Transfers system clipboard contents into the active shell.' },
    { key: 'Ctrl + =', scope: 'terminal', action: 'Zoom In Font (+1px)', desc: 'Increases terminal text size dynamically on the fly.' },
    { key: 'Ctrl + -', scope: 'terminal', action: 'Zoom Out Font (-1px)', desc: 'Decreases terminal text size dynamically down to minimum 8px.' },
  ];

  const filtered = shortcuts.filter((s) => {
    const matchFilter = filter === 'all' || s.scope === filter;
    const matchQuery =
      s.key.toLowerCase().includes(query.toLowerCase()) ||
      s.action.toLowerCase().includes(query.toLowerCase()) ||
      s.desc.toLowerCase().includes(query.toLowerCase());
    return matchFilter && matchQuery;
  });

  const handleCopy = (k: string) => {
    navigator.clipboard.writeText(k);
    setCopiedKey(k);
    setTimeout(() => setCopiedKey(null), 1400);
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-5 space-y-4 my-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Interactive Shortcuts Explorer</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Filter, search, and click to copy verified desktop shortcuts.</p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center space-x-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
          {(['all', 'terminal', 'global'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={`px-3 py-1 rounded-lg font-medium transition-all cursor-pointer capitalize ${
                filter === t ? 'bg-emerald-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by key (e.g. Ctrl+Shift+C) or action (e.g. zoom, split)..."
          className="w-full bg-slate-900/90 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
        />
      </div>

      {/* Grid of Shortcut Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {filtered.map((item) => (
          <div
            key={item.key}
            onClick={() => handleCopy(item.key)}
            className="p-3 rounded-xl border border-slate-800/80 bg-slate-900/50 hover:bg-slate-900 hover:border-slate-700 transition-all flex flex-col justify-between cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-slate-800 text-slate-400">
                {item.scope}
              </span>
              <button
                type="button"
                className="text-slate-500 group-hover:text-emerald-400 text-[11px] flex items-center space-x-1 transition-colors"
              >
                {copiedKey === item.key ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-400 font-semibold">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div className="my-2 flex flex-wrap gap-1 items-center">
              {item.key.split(' ').map((part, pIdx) =>
                part === '+' ? (
                  <span key={pIdx} className="text-slate-500 text-xs font-mono font-bold">
                    +
                  </span>
                ) : (
                  <kbd
                    key={pIdx}
                    className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-emerald-400 text-xs font-mono font-semibold shadow-inner"
                  >
                    {part}
                  </kbd>
                )
              )}
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-200">{item.action}</div>
              <p className="text-[11px] text-slate-400 leading-snug mt-0.5">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ==========================================
// 2. INTERACTIVE TERMINAL LAYOUT SIMULATOR
// ==========================================
export const TerminalInteractiveDemo: React.FC = () => {
  const [layout, setLayout] = useState<'single' | 'split-v' | 'split-h' | 'quad'>('split-v');
  const [broadcast, setBroadcast] = useState(false);
  const [fontSize, setFontSize] = useState(14);
  const [activePane, setActivePane] = useState(1);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-5 space-y-4 my-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span>Interactive Terminal Workspace Playground</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Test pane splitting, font zoom, and broadcast input live.</p>
        </div>

        {/* Live Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Layout Buttons */}
          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setLayout('single')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                layout === 'single' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              1 Pane
            </button>
            <button
              type="button"
              onClick={() => setLayout('split-v')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                layout === 'split-v' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Columns
            </button>
            <button
              type="button"
              onClick={() => setLayout('split-h')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                layout === 'split-h' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Rows
            </button>
            <button
              type="button"
              onClick={() => setLayout('quad')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                layout === 'quad' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              2x2 Quad
            </button>
          </div>

          {/* Broadcast Toggle */}
          <button
            type="button"
            onClick={() => setBroadcast(!broadcast)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 border transition-all cursor-pointer ${
              broadcast
                ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.3)] animate-pulse'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Broadcast: {broadcast ? 'ON' : 'OFF'}</span>
          </button>

          {/* Font Zoom Controls */}
          <div className="flex items-center space-x-1 bg-slate-900 px-2 py-1 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setFontSize((f) => Math.max(11, f - 1))}
              className="p-1 hover:text-white text-slate-400 cursor-pointer"
              title="Ctrl + Minus (Zoom Out)"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-emerald-400 font-semibold px-1">{fontSize}px</span>
            <button
              type="button"
              onClick={() => setFontSize((f) => Math.min(20, f + 1))}
              className="p-1 hover:text-white text-slate-400 cursor-pointer"
              title="Ctrl + Plus (Zoom In)"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Simulated Terminal Canvas */}
      <div className="h-64 sm:h-72 w-full bg-[#030712] border border-slate-800 rounded-xl overflow-hidden p-2 flex flex-col relative font-mono select-none">
        {/* Top Simulated Tab Bar */}
        <div className="flex items-center space-x-2 pb-2 mb-2 border-b border-slate-800/80 text-[11px] text-slate-400 shrink-0">
          <div className="flex items-center space-x-1.5 px-3 py-1 bg-slate-900 border border-slate-700/80 rounded-lg text-emerald-400 font-semibold shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>prod-cluster-us</span>
          </div>
          <div className="px-2 py-1 text-slate-500 hover:text-slate-300 transition-colors">staging-db</div>
          {broadcast && (
            <div className="ml-auto px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-bold tracking-wide">
              BROADCAST ACTIVE
            </div>
          )}
        </div>

        {/* Panes Layout Grid */}
        <div
          className={`flex-1 grid gap-2 overflow-hidden ${
            layout === 'single'
              ? 'grid-cols-1'
              : layout === 'split-v'
              ? 'grid-cols-2'
              : layout === 'split-h'
              ? 'grid-rows-2'
              : 'grid-cols-2 grid-rows-2'
          }`}
        >
          {[1, 2, 3, 4]
            .slice(0, layout === 'single' ? 1 : layout === 'quad' ? 4 : 2)
            .map((paneId) => (
              <div
                key={paneId}
                onClick={() => setActivePane(paneId)}
                className={`p-3 rounded-lg border flex flex-col justify-between transition-all cursor-pointer relative ${
                  activePane === paneId
                    ? 'border-emerald-500/80 bg-slate-950 shadow-[inset_0_0_15px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/40'
                    : 'border-slate-800/70 bg-slate-950/60 hover:border-slate-700'
                }`}
                style={{ fontSize: `${fontSize}px` }}
              >
                {/* Pane Header */}
                <div className="flex items-center justify-between text-[10px] text-slate-500 border-b border-slate-900 pb-1 mb-1">
                  <span className="text-slate-300 font-semibold">
                    node-0{paneId}.bezn.internal (leaf {paneId})
                  </span>
                  <span className={activePane === paneId ? 'text-emerald-400 font-bold' : ''}>
                    {activePane === paneId ? 'FOCUS' : ''}
                  </span>
                </div>

                {/* Simulated Content */}
                <div className="text-slate-300 leading-tight space-y-1 overflow-hidden">
                  <p className="text-slate-500 text-[10px]">Linux 6.8.0-48-generic x86_64</p>
                  <p>
                    <span className="text-emerald-400">admin@node-0{paneId}</span>:
                    <span className="text-sky-400">~</span>$ {broadcast ? 'systemctl restart nginx' : 'htop'}
                  </p>
                  <p className="text-slate-400 text-[11px]">
                    Tasks: 182 total, 1 running, 181 sleeping | Mem: 1.4G / 8.0G
                  </p>
                </div>

                {/* Prompt Cursor */}
                <div className="flex items-center space-x-1 text-slate-400 pt-1">
                  <span>$</span>
                  <span className="w-2 h-4 bg-emerald-400 animate-pulse" />
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 3. INTERACTIVE P2P DEVICE SYNC SIMULATOR
// ==========================================
export const DeviceSyncSimulator: React.FC = () => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [otp] = useState('849 201');

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-5 space-y-4 my-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <QrCode className="w-4 h-4 text-emerald-400" />
            <span>Interactive P2P Device Sync Walkthrough</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Explore the zero-cloud 3-step handshake between desktop & mobile.</p>
        </div>

        {/* Step Tabs */}
        <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
          {[1, 2, 3].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStep(s as 1 | 2 | 3)}
              className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                step === s ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Step {s}
            </button>
          ))}
        </div>
      </div>

      {/* Step Visual Stages */}
      {step === 1 && (
        <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800/80 flex flex-col sm:flex-row items-center gap-6 animate-fade-up">
          <div className="w-36 h-36 bg-white p-2.5 rounded-xl flex items-center justify-center shrink-0 shadow-lg border border-slate-700">
            <QrCode className="w-full h-full text-slate-950" />
          </div>
          <div className="space-y-2 text-xs">
            <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
              <span>Step 1: Ephemeral TCP Server Initiated</span>
            </div>
            <h4 className="text-sm font-bold text-white">Local Server &amp; 6-Digit OTP</h4>
            <p className="text-slate-300 leading-relaxed">
              Desktop initiates an in-process Tokio TCP socket on port <code className="text-emerald-400 font-mono">42880</code>.
              A time-limited 6-character OTP is generated and embedded in the QR code alongside local physical LAN IP.
            </p>
            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-slate-300 flex items-center justify-between">
              <span>One-Time Password:</span>
              <span className="text-emerald-400 font-bold text-base tracking-widest">{otp}</span>
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800/80 space-y-4 animate-fade-up">
          <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20 font-mono text-xs">
            <span>Step 2: 3-Way Handshake &amp; Authentication</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-500 font-bold uppercase">1. PROBE (SYN)</span>
              <p className="text-slate-200 font-semibold">Client Discovers Host</p>
              <p className="text-slate-400 text-[11px]">Mobile client connects to IP:42880 and verifies OpTerm protocol magic bytes.</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-500 font-bold uppercase">2. CHALLENGE (SYN-ACK)</span>
              <p className="text-slate-200 font-semibold">Host Requests OTP</p>
              <p className="text-slate-400 text-[11px]">Server sends salt and challenges the client with OTP verification.</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-500 font-bold uppercase">3. COMMIT (ACK)</span>
              <p className="text-slate-200 font-semibold">Mutual Key Derived</p>
              <p className="text-slate-400 text-[11px]">Both parties derive an ephemeral Argon2id key using OTP as secret.</p>
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800/80 space-y-3 animate-fade-up text-xs">
          <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
            <span>Step 3: Two-Way Vault Merge Completed</span>
          </div>
          <div className="p-3 bg-slate-950 rounded-xl border border-emerald-500/30 flex items-center space-x-3 text-emerald-400">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
            <div>
              <p className="font-bold text-white text-xs">Vault Synchronization Successful</p>
              <p className="text-[11px] text-slate-400">
                Encrypted payload transferred over AES-256-GCM. Server hosts and SSH keys merged seamlessly.
              </p>
            </div>
          </div>
          <p className="text-slate-400 text-[11px]">
            Server socket automatically terminates immediately after commit or after 5-minute timeout. Zero open ports left behind.
          </p>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 4. INTERACTIVE NETWORK TOOLS SANDBOX
// ==========================================
export const SpeedtestInteractiveSandbox: React.FC = () => {
  const [tool, setTool] = useState<'speedtest' | 'ping' | 'traceroute' | 'dns'>('speedtest');

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-5 space-y-4 my-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <span>Interactive Network Diagnostics Sandbox</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Preview live diagnostic outputs generated by native Rust network tools.</p>
        </div>

        {/* Diagnostic Tool Tabs */}
        <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
          {[
            { id: 'speedtest', label: 'SSH Speedtest' },
            { id: 'ping', label: 'Ping (ICMP)' },
            { id: 'traceroute', label: 'Traceroute' },
            { id: 'dns', label: 'DNS Lookup' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTool(t.id as any)}
              className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                tool === t.id ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Terminal Output Display */}
      <div className="rounded-xl bg-[#030712] border border-slate-800 p-4 font-mono text-xs text-slate-300 space-y-2 leading-relaxed">
        {tool === 'speedtest' && (
          <div className="space-y-2 animate-fade-up">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-emerald-400 font-bold">Target: prod-db-01.bezn.internal:22</span>
              <span className="text-slate-400 text-[10px]">4MB In-Memory Chunk Transfer</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-1">
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Download</span>
                <span className="text-emerald-400 text-base font-bold">94.8 Mbps</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Upload</span>
                <span className="text-emerald-400 text-base font-bold">86.2 Mbps</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Round-Trip Latency</span>
                <span className="text-sky-400 text-base font-bold">14.2 ms</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Jitter / Loss</span>
                <span className="text-slate-200 text-base font-bold">0.4ms / 0%</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400">
              Benchmark completed over encrypted pure-Rust SSH session without third-party speedtest servers.
            </p>
          </div>
        )}

        {tool === 'ping' && (
          <div className="space-y-1 text-slate-300 animate-fade-up text-[11px]">
            <p className="text-emerald-400">PING 192.168.10.1 (192.168.10.1): 56 data bytes</p>
            <p>64 bytes from 192.168.10.1: icmp_seq=0 ttl=64 time=1.821 ms</p>
            <p>64 bytes from 192.168.10.1: icmp_seq=1 ttl=64 time=1.452 ms</p>
            <p>64 bytes from 192.168.10.1: icmp_seq=2 ttl=64 time=1.603 ms</p>
            <p className="text-emerald-400 pt-1 border-t border-slate-800">
              3 packets transmitted, 3 packets received, 0.0% packet loss, min/avg/max = 1.452/1.625/1.821 ms
            </p>
          </div>
        )}

        {tool === 'traceroute' && (
          <div className="space-y-1 text-slate-300 animate-fade-up text-[11px]">
            <p className="text-emerald-400">traceroute to gateway.internal (10.0.0.1), 30 hops max, 60 byte packets</p>
            <p> 1  gateway.local (192.168.10.1)  1.214 ms  1.102 ms  1.054 ms</p>
            <p> 2  edge-router.internal (10.12.0.1)  3.481 ms  3.290 ms  3.189 ms</p>
            <p> 3  gateway.internal (10.0.0.1)  6.812 ms  6.740 ms  6.698 ms</p>
          </div>
        )}

        {tool === 'dns' && (
          <div className="space-y-1 text-slate-300 animate-fade-up text-[11px]">
            <p className="text-emerald-400">Non-authoritative answer:</p>
            <p>Name:   api.bezn.me</p>
            <p>Address: 104.21.48.129</p>
            <p>Address: 172.67.182.204</p>
          </div>
        )}
      </div>
    </div>
  );
};
