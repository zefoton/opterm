import React, { useState } from 'react';
import {
  Download,
  BookOpen,
  Terminal,
  Gauge,
  Archive,
  Server,
  FolderGit2,
  KeyRound,
  ShieldCheck,
  MonitorSmartphone,
  Minus,
  Square,
  X,
  Lock,
} from 'lucide-react';

interface HomePageProps {
  navigate: (path: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ navigate }) => {
  const [previewTab, setPreviewTab] = useState<'terminal' | 'speedtest' | 'backup'>('terminal');

  return (
    <main className="flex-1 bg-[#06090e] bg-arch-grid">
      {/* Hero Section: Strictly Title + Download & Documentation */}
      <section className="max-w-4xl mx-auto px-6 pt-24 pb-16 text-center space-y-8 animate-fade-up">
        <h1 className="text-4xl sm:text-6xl font-bold text-white tracking-tight leading-[1.12]">
          The Modern SSH Client for Simple Operations
        </h1>

        <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
          <button
            type="button"
            onClick={() => navigate('/downloads')}
            className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-xl text-sm flex items-center space-x-2 transition-all cursor-pointer active:scale-[0.98]"
          >
            <Download className="w-4 h-4" />
            <span>Download</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/docs/overview')}
            className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-slate-100 border border-slate-800 hover:border-slate-700 font-semibold rounded-xl text-sm flex items-center space-x-2 transition-all cursor-pointer active:scale-[0.98]"
          >
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span>Documentation</span>
          </button>
        </div>
      </section>

      {/* Authentic Interactive OpTerm Workspace Stage */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-24 animate-fade-up-delay">
        <div
          data-ui="opterm-workspace"
          className="rounded-2xl border border-slate-800 bg-[#0b0f17] overflow-hidden shadow-2xl shadow-black/70"
        >
          {/* Authentic OpTerm TitleBar */}
          <div className="h-10 bg-slate-950 border-b border-slate-800/90 px-3 flex items-center justify-between select-none">
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <img src="/logo.png" alt="OpTerm" className="w-4 h-4 object-contain" />
                <span className="text-xs font-bold text-white tracking-wide">OpTerm</span>
              </div>

              <div className="h-3.5 w-[1px] bg-slate-800" />

              {/* Interactive Workspace Preview Tabs */}
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  onClick={() => setPreviewTab('terminal')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center space-x-1.5 transition-colors cursor-pointer ${
                    previewTab === 'terminal'
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Terminal className="w-3 h-3 text-emerald-400" />
                  <span>prod-eu-01</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('speedtest')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center space-x-1.5 transition-colors cursor-pointer ${
                    previewTab === 'speedtest'
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Gauge className="w-3 h-3 text-amber-400" />
                  <span>Speedtest</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('backup')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center space-x-1.5 transition-colors cursor-pointer ${
                    previewTab === 'backup'
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Archive className="w-3 h-3 text-sky-400" />
                  <span>Encrypted Backup</span>
                </button>
              </div>
            </div>

            {/* Window Controls */}
            <div className="hidden sm:flex items-center space-x-1 text-slate-500">
              <span className="p-1"><Minus className="w-3 h-3" /></span>
              <span className="p-1"><Square className="w-2.5 h-2.5" /></span>
              <span className="p-1"><X className="w-3 h-3" /></span>
            </div>
          </div>

          {/* Authentic App Shell: Left Icon Sidebar + Main Viewport */}
          <div className="flex min-h-[340px]">
            {/* Left Icon Sidebar */}
            <div className="w-11 bg-slate-950 border-r border-slate-800/80 py-3 flex flex-col items-center space-y-3 text-slate-500 shrink-0">
              <Server className="w-4 h-4 hover:text-slate-300" />
              <Terminal className={`w-4 h-4 ${previewTab === 'terminal' ? 'text-emerald-400' : ''}`} />
              <FolderGit2 className="w-4 h-4" />
              <KeyRound className="w-4 h-4" />
              <Gauge className={`w-4 h-4 ${previewTab === 'speedtest' ? 'text-emerald-400' : ''}`} />
              <ShieldCheck className="w-4 h-4" />
              <MonitorSmartphone className="w-4 h-4" />
            </div>

            {/* Preview Content */}
            <div className="flex-1 p-5 bg-[#06090e]">
              {previewTab === 'terminal' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
                  {/* Left Split Pane */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/90 flex flex-col overflow-hidden">
                    <div className="px-3 py-1.5 border-b border-slate-800/80 flex items-center justify-between text-[11px]">
                      <span className="font-mono text-emerald-400">deploy@10.24.0.12:22</span>
                      <span className="text-slate-500 font-mono">Ubuntu 24.04</span>
                    </div>
                    <div className="p-4 font-mono text-xs space-y-1.5 text-slate-300 leading-relaxed">
                      <div>
                        <span className="text-emerald-400">deploy@prod-eu-01</span>
                        <span className="text-slate-500">:</span>
                        <span className="text-sky-400">~</span>
                        <span className="text-slate-400">$ systemctl status nginx</span>
                      </div>
                      <div className="text-emerald-400">● nginx.service - A high performance web server</div>
                      <div className="text-slate-400 pl-3">Loaded: loaded (/lib/systemd/system/nginx.service)</div>
                      <div className="text-slate-400 pl-3">Active: <span className="text-emerald-400">active (running)</span> since Mon 2026-11-16</div>
                      <div className="pt-2">
                        <span className="text-emerald-400">deploy@prod-eu-01</span>
                        <span className="text-slate-500">:</span>
                        <span className="text-sky-400">~</span>
                        <span className="text-slate-400">$ </span>
                        <span className="inline-block w-2 h-3.5 bg-emerald-400 align-middle animate-pulse" />
                      </div>
                    </div>
                  </div>

                  {/* Right Split Pane */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/90 flex flex-col overflow-hidden">
                    <div className="px-3 py-1.5 border-b border-slate-800/80 flex items-center justify-between text-[11px]">
                      <span className="font-mono text-emerald-400">db@10.24.0.18:22</span>
                      <span className="text-slate-500 font-mono">Debian 12</span>
                    </div>
                    <div className="p-4 font-mono text-xs space-y-1.5 text-slate-300 leading-relaxed">
                      <div>
                        <span className="text-emerald-400">db@postgres-01</span>
                        <span className="text-slate-500">:</span>
                        <span className="text-sky-400">~</span>
                        <span className="text-slate-400">$ df -h /var/lib/postgresql</span>
                      </div>
                      <div className="text-slate-400">Filesystem      Size  Used Avail Use% Mounted on</div>
                      <div className="text-slate-200">/dev/nvme0n1p1  240G   68G  172G  29% /var/lib/postgresql</div>
                      <div className="pt-2 text-slate-500 text-[11px]">
                        WebGL 60 FPS • Ctrl+Shift+C / Ctrl+Shift+V • Broadcast Ready
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {previewTab === 'speedtest' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-full items-center">
                  <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1">
                    <div className="text-xs text-slate-400">Download (SSH Stream)</div>
                    <div className="text-3xl font-bold font-mono text-white">
                      412.8 <span className="text-xs text-slate-400 font-normal">Mbps</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden mt-2">
                      <div className="h-full w-4/5 bg-amber-400 rounded-full" />
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1">
                    <div className="text-xs text-slate-400">Upload (SSH Stream)</div>
                    <div className="text-3xl font-bold font-mono text-white">
                      286.4 <span className="text-xs text-slate-400 font-normal">Mbps</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden mt-2">
                      <div className="h-full w-3/5 bg-violet-400 rounded-full" />
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2 font-mono text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Latency</span>
                      <span className="text-emerald-400 font-bold">14.2 ms</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Jitter</span>
                      <span className="text-white">1.8 ms</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Packet Loss</span>
                      <span className="text-emerald-400">0%</span>
                    </div>
                  </div>
                </div>
              )}

              {previewTab === 'backup' && (
                <div className="h-full flex flex-col justify-center max-w-xl mx-auto space-y-4">
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-start space-x-3">
                    <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-slate-300 space-y-1">
                      <div className="font-semibold text-emerald-300">opterm-vault-backup.tar.gz</div>
                      <p className="text-slate-400 leading-relaxed">
                        All hosts, SSH keys, snippets, workspaces, and known hosts are sealed inside <span className="font-mono text-slate-200">opterm_vault.enc</span> using Argon2id + AES-256-GCM.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center font-mono text-[11px]">
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-emerald-400">OPTBK1</div>
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">16B Salt</div>
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">12B Nonce</div>
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-sky-400">AES-GCM</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
