import React from 'react';
import {
  Download,
  BookOpen,
  Monitor,
  Server,
  Smartphone,
  ArrowRight,
  Shield,
  Zap,
  Terminal,
  Activity,
  Cpu,
  Layers,
  Sparkles,
} from 'lucide-react';
import { TerminalHero3D } from '../components/TerminalHero3D';
import {
  ArchitectureIllustration,
  EncryptionIllustration,
  SpeedtestIllustration,
} from '../components/Illustrations';

interface HomePageProps {
  navigate: (path: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ navigate }) => {
  const platforms = [
    {
      icon: Monitor,
      name: 'Windows',
      arch: 'x86_64 (v1.4.3)',
      badge: 'NSIS Installer',
      detail: 'Pure Rust in-process russh engine & Windows PTY integration',
      downloadFile: 'OpTerm_1.4.3_x64-setup.exe',
    },
    {
      icon: Server,
      name: 'Linux',
      arch: 'x86_64 (v1.4.3)',
      badge: '.deb & AppImage',
      detail: 'Pure Tokio russh backend without external OpenSSL bloat',
      downloadFile: 'OpTerm_1.4.3_amd64.AppImage',
    },
    {
      icon: Smartphone,
      name: 'Android',
      arch: 'ARM64-v8a (v1.3.4)',
      badge: 'Signed APK',
      detail: 'Pure Rust russh engine, adaptive keyboard & zero force-close',
      downloadFile: 'OpTerm_1.3.4_arm64.apk',
    },
  ];

  const highlights = [
    {
      icon: Terminal,
      title: 'Configurable Scrollback Buffer',
      desc: 'High-performance GPU-accelerated terminal buffer up to 100,000 lines with WebGL rendering.',
    },
    {
      icon: Activity,
      title: 'Real Dual-View Diagnostics',
      desc: 'Split-view Ping, Traceroute, and 4MB chunk SSH Speedtest running concurrently side-by-side.',
    },
    {
      icon: Shield,
      title: 'Zero-Knowledge Offline Vault',
      desc: 'Local SQLite encrypted with Argon2id + AES-256-GCM. No cloud telemetry, ever.',
    },
    {
      icon: Cpu,
      title: 'Multiplatform PTY Engine',
      desc: 'TrueColor 24-bit ANSI, xterm-256color, Alternate Screen Buffer, and real-time SIGWINCH.',
    },
  ];

  return (
    <main className="flex-1 bg-[#06090e] bg-arch-grid relative overflow-hidden">
      {/* Top 3D Interactive Hero Canvas */}
      <section className="relative min-h-[580px] sm:min-h-[640px] flex items-center justify-center pt-24 pb-16 px-6 overflow-hidden">
        {/* Interactive Three.js 3D Viewport in Background */}
        <TerminalHero3D />

        {/* Hero Copy & Call To Action */}
        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-7 animate-fade-up pointer-events-auto">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full text-xs font-mono font-medium bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>v1.4.3 (WINDOWS & LINUX) • v1.3.4 (ANDROID) • OPTERM BY BEZN</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-white tracking-tight leading-[1.08] select-none">
            The Modern SSH Client <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-sky-400">
              for Simple Operations
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-300 leading-relaxed font-normal">
            Pure-Rust performance, zero telemetry, local encrypted vault, and uncompromising terminal fidelity on Windows, Linux, and Android.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
            <button
              type="button"
              onClick={() => navigate('/downloads')}
              className="px-7 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm flex items-center space-x-2.5 transition-all shadow-[0_0_24px_rgba(16,185,129,0.35)] hover:shadow-[0_0_32px_rgba(16,185,129,0.55)] cursor-pointer active:scale-[0.98]"
            >
              <Download className="w-4 h-4" />
              <span>Download OpTerm by Bezn</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/docs/overview')}
              className="px-6 py-3.5 bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700/80 hover:border-emerald-500/40 font-semibold rounded-xl text-sm flex items-center space-x-2 transition-all cursor-pointer backdrop-blur-md active:scale-[0.98]"
            >
              <BookOpen className="w-4 h-4 text-emerald-400" />
              <span>Documentation</span>
            </button>
          </div>

          {/* Quick Metrics Bar */}
          <div className="pt-8 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs font-mono text-slate-400">
            <div className="flex items-center space-x-2">
              <span className="text-emerald-400 font-bold">1M+</span>
              <span>Lines Scrollback</span>
            </div>
            <div className="w-1 h-1 rounded-full bg-slate-700 hidden sm:block" />
            <div className="flex items-center space-x-2">
              <span className="text-emerald-400 font-bold">0 KB</span>
              <span>Telemetry Transmitted</span>
            </div>
            <div className="w-1 h-1 rounded-full bg-slate-700 hidden sm:block" />
            <div className="flex items-center space-x-2">
              <span className="text-emerald-400 font-bold">AES-256</span>
              <span>Vault Encryption</span>
            </div>
          </div>
        </div>
      </section>

      {/* Cross-Platform Architecture Cards */}
      <section className="border-y border-slate-800/80 bg-slate-950/80 py-12 px-6 relative z-10 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
                Single Unified Codebase
              </h2>
              <p className="text-2xl font-bold text-white tracking-tight">
                Engineered for Workstations & Mobile Handhelds
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/downloads')}
              className="text-xs font-mono text-emerald-400 hover:text-emerald-300 flex items-center space-x-1 cursor-pointer"
            >
              <span>View all builds & SHA256 checksums</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
            {platforms.map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.name}
                  className="p-6 rounded-2xl border border-slate-800/90 bg-slate-900/60 hover:border-emerald-500/40 transition-all flex flex-col justify-between space-y-4 group shadow-sm hover:shadow-[0_0_24px_rgba(16,185,129,0.12)]"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                        {p.arch}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                        <span>{p.name}</span>
                        <span className="text-xs font-normal text-emerald-400 font-mono">({p.badge})</span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {p.detail}
                      </p>
                    </div>
                  </div>

                  <a
                    href={`/downloads/${p.downloadFile}`}
                    download
                    className="w-full py-2.5 px-3 bg-slate-800/80 hover:bg-emerald-500 hover:text-slate-950 text-slate-200 font-semibold rounded-lg text-xs flex items-center justify-center space-x-2 transition-all cursor-pointer font-mono"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Get {p.name} Build</span>
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="max-w-6xl mx-auto px-6 py-20 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center space-x-2 text-xs font-mono text-emerald-400">
            <Zap className="w-4 h-4" />
            <span>UNCOMPROMISING STABILITY</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Crafted for Mission-Critical Infrastructure
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Eliminating browser latency and cloud dependency. Direct socket channels, authentic terminal emulations, and cryptographic integrity.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {highlights.map((h, i) => {
            const Icon = h.icon;
            return (
              <div
                key={i}
                className="p-5 rounded-2xl border border-slate-800 bg-slate-900/40 hover:bg-slate-900/70 hover:border-slate-700 transition-all flex flex-col space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-emerald-400">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-white tracking-tight">{h.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{h.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Showcase 1: Local-First Architecture */}
      <section className="max-w-6xl mx-auto px-6 py-12 space-y-24 border-t border-slate-800/80">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center space-x-2 text-xs font-mono text-emerald-400">
              <Layers className="w-4 h-4" />
              <span>LOCAL-FIRST INFRASTRUCTURE</span>
            </div>
            <h2 className="text-3xl font-bold text-white tracking-tight leading-snug">
              Direct SSH &amp; SFTP control without cloud middlemen.
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Every session connects straight from your workstation or Android device to your Linux and BSD infrastructure. Host profiles, keys, and known-host fingerprints stay inside your local encrypted SQLite vault.
            </p>
            <button
              type="button"
              onClick={() => navigate('/features')}
              className="inline-flex items-center space-x-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 pt-1 cursor-pointer"
            >
              <span>Explore all capabilities</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="relative rounded-2xl overflow-hidden border border-slate-800 h-56">
              <img
                src="/datacenter-equinix-am3-am4-amsterdam.jpg"
                alt="Infrastructure Datacenter"
                className="w-full h-full object-cover opacity-60"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#06090e] via-[#06090e]/50 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs font-mono text-slate-300">
                <span>Zero-Telemetry SSH-2.0 Workspace</span>
                <span className="text-emerald-400">Windows • Linux • Android</span>
              </div>
            </div>
            <ArchitectureIllustration />
          </div>
        </div>

        {/* Showcase 2: Encrypted Vault & .tar.gz Portable Backups */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 order-2 lg:order-1">
            <EncryptionIllustration />
          </div>

          <div className="lg:col-span-5 order-1 lg:order-2 space-y-4">
            <div className="inline-flex items-center space-x-2 text-xs font-mono text-emerald-400">
              <Shield className="w-4 h-4" />
              <span>ARGON2ID + AES-256-GCM</span>
            </div>
            <h2 className="text-3xl font-bold text-white tracking-tight leading-snug">
              Portable .tar.gz backups that stay unreadable outside OpTerm.
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Export your entire vault into a single encrypted archive. Even if extracted manually, the inner payload remains authenticated ciphertext until unlocked inside OpTerm with your passphrase.
            </p>
            <button
              type="button"
              onClick={() => navigate('/security')}
              className="inline-flex items-center space-x-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 pt-1 cursor-pointer"
            >
              <span>Read security architecture</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Showcase 3: Real Server Speedtest & Dual-View Split Diagnostics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center space-x-2 text-xs font-mono text-amber-400">
              <Activity className="w-4 h-4" />
              <span>REAL-TIME DIAGNOSTICS &amp; SPEEDTEST</span>
            </div>
            <h2 className="text-3xl font-bold text-white tracking-tight leading-snug">
              Dual-Panel Split View &amp; Live Server Throughput.
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Benchmark real TCP connect latency, jitter, packet loss, and raw SSH channel throughput with 4MB chunks. Run concurrent Ping, Traceroute, and DNS lookups side-by-side with zero UI blocking.
            </p>
            <button
              type="button"
              onClick={() => navigate('/docs/network-tools')}
              className="inline-flex items-center space-x-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 pt-1 cursor-pointer"
            >
              <span>View Network Tools docs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="lg:col-span-7">
            <SpeedtestIllustration />
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="border-t border-slate-800/80 bg-gradient-to-b from-slate-950 to-[#040609] py-16 px-6 text-center">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center space-x-2 text-xs font-mono text-emerald-400">
            <Sparkles className="w-4 h-4" />
            <span>READY FOR PRODUCTION</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Take Full Control of Your Remote Fleets Today
          </h2>
          <p className="text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
            Download OpTerm by Bezn for your primary operating system. Free, high-performance, zero-telemetry, and fully verified.
          </p>
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => navigate('/downloads')}
              className="px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-sm flex items-center space-x-2 transition-all shadow-[0_0_24px_rgba(16,185,129,0.35)] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Go to Downloads Page</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};
