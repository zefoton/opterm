import React from 'react';
import {
  Download,
  BookOpen,
  Monitor,
  Server,
  Smartphone,
  Shield,
  ArrowRight,
  Archive,
  Gauge,
  FolderGit2,
} from 'lucide-react';

interface HomePageProps {
  navigate: (path: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ navigate }) => {
  const highlights = [
    {
      icon: Shield,
      title: 'Zero-Knowledge Local Vault',
      desc: 'All hosts, SSH keys, and fingerprints remain encrypted locally in SQLite with zero telemetry.',
    },
    {
      icon: Archive,
      title: 'Encrypted .tar.gz Backup',
      desc: 'Export and restore your complete workspace sealed with Argon2id + AES-256-GCM.',
    },
    {
      icon: Gauge,
      title: 'SSH Server Speedtest',
      desc: 'Measure live Download, Upload, Latency, Jitter, and Packet Loss directly to registered servers.',
    },
    {
      icon: FolderGit2,
      title: 'Dual-Pane SFTP & Port Tunnels',
      desc: 'Transfer files across local and remote hosts and manage -L, -R, and SOCKS5 tunnels.',
    },
  ];

  const platforms = [
    { icon: Monitor, name: 'Windows', detail: 'x64 NSIS Installer (.exe)' },
    { icon: Server, name: 'Linux', detail: 'Debian (.deb) & AppImage' },
    { icon: Smartphone, name: 'Android', detail: 'Signed ARM64 (.apk)' },
  ];

  return (
    <main className="flex-1 bg-[#06090e] bg-arch-grid">
      {/* Hero Section */}
      <section className="max-w-4xl mx-auto px-6 pt-28 pb-24 text-center space-y-8 animate-fade-up">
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

      {/* Platforms Strip */}
      <section className="border-y border-slate-800/80 bg-slate-950/60 py-10 px-6 animate-fade-up-delay">
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-6">
          {platforms.map((p) => {
            const Icon = p.icon;
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => navigate('/downloads')}
                className="p-5 rounded-xl border border-slate-800 bg-slate-900/50 hover:border-emerald-500/40 flex items-center space-x-4 text-left transition-colors cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">{p.name}</div>
                  <div className="text-xs text-slate-400 font-mono">{p.detail}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="max-w-5xl mx-auto px-6 py-20 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Built for Everyday Infrastructure
            </h2>
            <p className="text-sm text-slate-400">
              Native Rust performance with local-first cryptography across desktop and mobile.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/features')}
            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center space-x-1 cursor-pointer"
          >
            <span>Explore all features</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-6 rounded-xl border border-slate-800 bg-slate-900/50 space-y-2.5"
              >
                <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
};
