import React from 'react';
import {
  Download,
  BookOpen,
  Monitor,
  Server,
  Smartphone,
  ArrowRight,
  Lock,
  Gauge,
  Network,
} from 'lucide-react';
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
    { icon: Monitor, name: 'Windows', detail: 'x64 NSIS Setup (.exe)' },
    { icon: Server, name: 'Linux', detail: 'Debian (.deb) & AppImage' },
    { icon: Smartphone, name: 'Android', detail: 'Signed ARM64 (.apk)' },
  ];

  return (
    <main className="flex-1 bg-[#06090e] bg-arch-grid">
      {/* Hero Section */}
      <section className="max-w-4xl mx-auto px-6 pt-28 pb-20 text-center space-y-8 animate-fade-up">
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
      <section className="border-y border-slate-800/80 bg-slate-950/70 py-8 px-6 animate-fade-up-delay">
        <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-5">
          {platforms.map((p) => {
            const Icon = p.icon;
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => navigate('/downloads')}
                className="p-4 rounded-xl border border-slate-800/90 bg-slate-900/50 hover:border-emerald-500/40 flex items-center space-x-4 text-left transition-colors cursor-pointer"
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

      {/* Editorial Showcase 1: Architecture + Real Infrastructure Photography */}
      <section className="max-w-6xl mx-auto px-6 py-20 space-y-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center space-x-2 text-xs font-mono text-emerald-400">
              <Network className="w-4 h-4" />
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
            <div className="relative rounded-2xl overflow-hidden border border-slate-800 h-52">
              <img
                src="/datacenter-equinix-am3-am4-amsterdam.jpg"
                alt="Infrastructure Datacenter"
                className="w-full h-full object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#06090e] via-[#06090e]/40 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs font-mono text-slate-300">
                <span>Zero-Telemetry SSH-2.0 Workspace</span>
                <span className="text-emerald-400">Windows • Linux • Android</span>
              </div>
            </div>
            <ArchitectureIllustration />
          </div>
        </div>

        {/* Editorial Showcase 2: Encrypted .tar.gz Vault */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 order-2 lg:order-1">
            <EncryptionIllustration />
          </div>

          <div className="lg:col-span-5 order-1 lg:order-2 space-y-4">
            <div className="inline-flex items-center space-x-2 text-xs font-mono text-emerald-400">
              <Lock className="w-4 h-4" />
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

        {/* Editorial Showcase 3: Server Speedtest */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center space-x-2 text-xs font-mono text-amber-400">
              <Gauge className="w-4 h-4" />
              <span>REAL-TIME DIAGNOSTICS</span>
            </div>
            <h2 className="text-3xl font-bold text-white tracking-tight leading-snug">
              Benchmark throughput directly to your registered servers.
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Measure live Download Mbps, Upload Mbps, TCP Latency, Jitter, and Packet Loss over real SSH channels alongside OS-backed Ping, Traceroute, and DNS Lookup.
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
    </main>
  );
};
