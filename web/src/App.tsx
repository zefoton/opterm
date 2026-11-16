import React, { useEffect, useState } from 'react';
import {
  Terminal,
  Shield,
  FolderSync,
  Gauge,
  Archive,
  Sparkles,
  Download,
  Monitor,
  Smartphone,
  Server,
  CheckCircle2,
  Lock,
} from 'lucide-react';

interface VersionInfo {
  version: string;
  versionCode: number;
  releaseDate: string;
  changelog: string;
  downloads: {
    windows: string;
    linux_deb: string;
    linux_appimage: string;
    android: string;
  };
}

const DEFAULT_VERSION: VersionInfo = {
  version: '1.2.2',
  versionCode: 122,
  releaseDate: '2026-11-16',
  changelog:
    'Added encrypted .tar.gz vault backup & restore, SSH Server Speedtest, Ctrl+Shift+C/V terminal shortcuts, Linux setup & window control fixes, and cross-platform encrypted update notifications.',
  downloads: {
    windows: '/downloads/OpTerm_1.2.2_x64-setup.exe',
    linux_deb: '/downloads/OpTerm_1.2.2_amd64.deb',
    linux_appimage: '/downloads/OpTerm_1.2.2_amd64.AppImage',
    android: '/downloads/OpTerm_1.2.2_arm64.apk',
  },
};

export default function App() {
  const [release, setRelease] = useState<VersionInfo>(DEFAULT_VERSION);

  useEffect(() => {
    fetch('/version.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.version) {
          setRelease({
            version: data.version,
            versionCode: data.versionCode || 122,
            releaseDate: data.releaseDate || '2026-11-16',
            changelog: data.changelog || DEFAULT_VERSION.changelog,
            downloads: { ...DEFAULT_VERSION.downloads, ...(data.downloads || {}) },
          });
        }
      })
      .catch(() => {});
  }, []);

  const features = [
    {
      icon: Terminal,
      title: 'WebGL Multi-Split Terminal',
      desc: '60 FPS hardware-accelerated xterm.js panes with nested splits, Ctrl+Shift+C/V copy-paste, and native tmux session recovery.',
    },
    {
      icon: Archive,
      title: 'Encrypted .tar.gz Vault Backup',
      desc: 'Full Argon2id + AES-256-GCM encrypted archives. Unreadable ciphertext even if manually extracted outside OpTerm.',
    },
    {
      icon: Gauge,
      title: 'SSH Server Speedtest',
      desc: 'Real-time Download, Upload, Latency, Jitter, and Packet Loss benchmarking directly over SSH channels to registered servers.',
    },
    {
      icon: FolderSync,
      title: 'Dual-Pane SFTP & Local Sync',
      desc: 'Drag-free two-pane file transfers, permission editing, and mobile-adaptive swipeable tabs.',
    },
    {
      icon: Shield,
      title: 'Zero-Knowledge SQLite Vault',
      desc: 'All hosts, SSH keys, and known-host fingerprints stay encrypted locally with zero telemetry.',
    },
    {
      icon: Sparkles,
      title: 'Agentic AI Copilot',
      desc: 'Context-aware command assistance supporting Gemini, Claude, OpenAI, and local Ollama models.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#06090e] text-slate-200 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#06090e]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <img src="/logo.png" alt="OpTerm" className="w-8 h-8 object-contain" />
            <span className="font-bold text-lg text-white tracking-tight">OpTerm</span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              v{release.version}
            </span>
          </div>

          <nav className="hidden md:flex items-center space-x-6 text-sm text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#download" className="hover:text-white transition-colors">Download</a>
            <a href="/version.json" className="hover:text-emerald-400 font-mono text-xs transition-colors">
              /version.json
            </a>
          </nav>

          <a
            href="#download"
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg text-xs flex items-center space-x-1.5 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download v{release.version}</span>
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden py-20 px-6 border-b border-slate-800/60">
        <div className="max-w-5xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-300">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Zero-Telemetry SSH Client &bull; AEAD Encrypted Update Feed</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight leading-tight">
            The Modern SSH Client for{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
              Simple Operations
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Built with Rust (Tauri v2) and WebGL terminal emulation. Manage servers, benchmark SSH throughput, transfer SFTP files, and back up your vault with Argon2id + AES-256-GCM across Windows, Linux, and Android.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <a
              href={release.downloads.windows}
              className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm flex items-center space-x-2 shadow-lg shadow-emerald-500/20 transition-all"
            >
              <Monitor className="w-4 h-4" />
              <span>Windows x64 (.exe)</span>
            </a>
            <a
              href={release.downloads.linux_appimage}
              className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 font-semibold rounded-xl text-sm flex items-center space-x-2 transition-all"
            >
              <Server className="w-4 h-4 text-emerald-400" />
              <span>Linux (.AppImage / .deb)</span>
            </a>
            <a
              href={release.downloads.android}
              className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 font-semibold rounded-xl text-sm flex items-center space-x-2 transition-all"
            >
              <Smartphone className="w-4 h-4 text-emerald-400" />
              <span>Android (.apk)</span>
            </a>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-6 max-w-6xl mx-auto w-full">
        <div className="text-center mb-12 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">Engineered for Infrastructure Reliability</h2>
          <p className="text-sm text-slate-400">Native performance with strict local-first cryptography.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800/80 hover:border-emerald-500/40 transition-colors space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-white">{f.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Multi-Platform Downloads */}
      <section id="download" className="py-16 px-6 border-t border-slate-800/80 bg-slate-950/60">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-white">Download OpTerm v{release.version}</h2>
              <p className="text-xs text-slate-400 mt-1">
                Released {release.releaseDate} &bull; {release.changelog}
              </p>
            </div>
            <span className="inline-flex items-center space-x-1.5 text-xs font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Signed &amp; AEAD Verified</span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="flex items-center space-x-2 text-white font-semibold">
                <Monitor className="w-4 h-4 text-emerald-400" />
                <span>Windows 10 / 11 (x64)</span>
              </div>
              <p className="text-xs text-slate-400">NSIS Setup Installer with WebView2 runtime support.</p>
              <a
                href={release.downloads.windows}
                className="block w-full text-center py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg text-xs transition-colors"
              >
                Download .exe Installer
              </a>
            </div>

            <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="flex items-center space-x-2 text-white font-semibold">
                <Server className="w-4 h-4 text-emerald-400" />
                <span>Linux (amd64)</span>
              </div>
              <p className="text-xs text-slate-400">Available as Debian/Ubuntu .deb and universal .AppImage.</p>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={release.downloads.linux_deb}
                  className="text-center py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-lg text-xs transition-colors"
                >
                  .deb
                </a>
                <a
                  href={release.downloads.linux_appimage}
                  className="text-center py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-lg text-xs transition-colors"
                >
                  .AppImage
                </a>
              </div>
            </div>

            <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="flex items-center space-x-2 text-white font-semibold">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <span>Android (ARM64)</span>
              </div>
              <p className="text-xs text-slate-400">
                Package ID: <span className="font-mono text-emerald-400">com.beznproject.opterm.mobile</span>
              </p>
              <a
                href={release.downloads.android}
                className="block w-full text-center py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-lg text-xs transition-colors"
              >
                Download Signed .apk
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-800/80 py-8 px-6 text-center text-xs text-slate-500 space-y-1">
        <p className="text-slate-300 font-semibold">Created &amp; Engineered by Bezn Project</p>
        <p className="font-mono">support@beznproject.com &bull; Copyright &copy; 2026 Bezn Project. All rights reserved.</p>
      </footer>
    </div>
  );
}
