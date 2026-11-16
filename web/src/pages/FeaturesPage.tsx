import React from 'react';
import {
  Terminal,
  Server,
  FolderGit2,
  KeyRound,
  Code2,
  ArrowRightLeft,
  ShieldCheck,
  MonitorSmartphone,
  Sparkles,
  Archive,
  Gauge,
  ArrowRight,
} from 'lucide-react';
import {
  ArchitectureIllustration,
  EncryptionIllustration,
  SpeedtestIllustration,
  PortForwardIllustration,
} from '../components/Illustrations';

interface FeaturesPageProps {
  navigate: (path: string) => void;
}

export const FeaturesPage: React.FC<FeaturesPageProps> = ({ navigate }) => {
  const spotlights = [
    {
      eyebrow: 'WORKSPACE & MULTIPLEXING',
      title: 'WebGL Multi-Split Terminal & Hosts Management',
      desc: 'Organize servers in Grid or List view with full Connection Address visibility, right-click group management, auto OS distro detection, and multi-server Workspaces. Split panes vertically or horizontally with 60 FPS WebGL rendering, Broadcast Input, Local Shell, and Ctrl+Shift+C / Ctrl+Shift+V.',
      docSlug: 'terminal',
      visual: <ArchitectureIllustration />,
    },
    {
      eyebrow: 'NETWORK DIAGNOSTICS',
      title: 'Real-Time SSH Server Speedtest',
      desc: 'Test real Download Mbps, Upload Mbps, Latency, Jitter, and Packet Loss directly against any registered server in your SQLite vault over SSH streams — alongside live OS Ping, Traceroute, and DNS Lookup.',
      docSlug: 'network-tools',
      visual: <SpeedtestIllustration />,
    },
    {
      eyebrow: 'ENCRYPTED TUNNELING',
      title: 'Local, Remote & Dynamic SOCKS5 Port Forwarding',
      desc: 'Route internal databases, admin dashboards, or proxy traffic securely through SSH-2.0 tunnels (-L, -R, -D) with live tunnel status monitoring.',
      docSlug: 'port-forwarding',
      visual: <PortForwardIllustration />,
    },
    {
      eyebrow: 'ZERO-KNOWLEDGE BACKUP',
      title: 'Encrypted .tar.gz Vault Backup & Restore',
      desc: 'Bundle all hosts, groups, SSH keys, snippets, workspaces, and known hosts into a portable .tar.gz archive sealed with Argon2id + AES-256-GCM.',
      docSlug: 'backup-restore',
      visual: <EncryptionIllustration />,
    },
  ];

  const compactCapabilities = [
    {
      icon: Server,
      title: 'Hosts, Groups & Workspaces',
      desc: 'Grid & List views, full username@ip:port display, and multi-select workspace launches.',
      docSlug: 'hosts-groups',
    },
    {
      icon: Terminal,
      title: 'In-Terminal Async Handshake',
      desc: 'Persistent connecting overlay until shell prompt is ready, with inline credential retry.',
      docSlug: 'quick-start',
    },
    {
      icon: FolderGit2,
      title: 'Dual-Pane SFTP Manager',
      desc: 'Local & remote file transfers, chmod permissions, and swipeable mobile tabs.',
      docSlug: 'sftp',
    },
    {
      icon: KeyRound,
      title: 'SSH Keychain',
      desc: 'Ed25519 & RSA key storage with SHA-256 fingerprints and memory zeroization.',
      docSlug: 'ssh-keychain',
    },
    {
      icon: Code2,
      title: 'Command Snippets',
      desc: 'Reusable tagged commands ready to copy or execute inside active terminal panes.',
      docSlug: 'snippets',
    },
    {
      icon: ArrowRightLeft,
      title: 'Port Forwarding',
      desc: 'Local (-L), Remote (-R), and Dynamic SOCKS5 (-D) tunnels with instant toggle.',
      docSlug: 'port-forwarding',
    },
    {
      icon: Gauge,
      title: 'Server Speedtest',
      desc: 'Live Download, Upload, Latency, Jitter, and Packet Loss over SSH.',
      docSlug: 'network-tools',
    },
    {
      icon: ShieldCheck,
      title: 'Known Hosts Anti-MITM',
      desc: 'Grid & List fingerprint verification that blocks unexpected host key changes.',
      docSlug: 'known-hosts',
    },
    {
      icon: MonitorSmartphone,
      title: 'Device Sync & Mobile',
      desc: 'OPT-XXXXXXXX device identity, QR/OTP pairing, and signed Android APK.',
      docSlug: 'device-sync',
    },
    {
      icon: Archive,
      title: 'AEAD .tar.gz Backup',
      desc: 'Argon2id + AES-256-GCM encrypted vault export and one-step restore.',
      docSlug: 'backup-restore',
    },
    {
      icon: Sparkles,
      title: 'OpTerm AI Assistant',
      desc: 'Gemini, Claude, OpenAI, and Ollama integration with safe Action Cards.',
      docSlug: 'ai-assistant',
    },
  ];

  return (
    <main className="flex-1 bg-[#06090e] bg-arch-grid">
      {/* Header Banner with Real Datacenter Photography */}
      <section className="relative border-b border-slate-800 overflow-hidden">
        <img
          src="/cern-datacenter.jpg"
          alt="Datacenter Infrastructure"
          className="absolute inset-0 w-full h-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#06090e]/70 via-[#06090e]/85 to-[#06090e]" />
        <div className="relative max-w-6xl mx-auto px-6 py-16 space-y-3">
          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Capabilities Built for Real Operations
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
            Every feature in OpTerm v1.2.3 runs natively on Rust, Tokio, and WebGL — synchronized across Windows, Linux, and Android.
          </p>
        </div>
      </section>

      {/* Alternating Illustrated Feature Spotlights */}
      <section className="max-w-6xl mx-auto px-6 py-16 space-y-20">
        {spotlights.map((item, idx) => (
          <div
            key={item.title}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
          >
            <div
              className={`lg:col-span-5 space-y-3.5 ${
                idx % 2 === 1 ? 'lg:order-2' : ''
              }`}
            >
              <div className="text-[11px] font-mono font-semibold text-emerald-400 tracking-wider">
                {item.eyebrow}
              </div>
              <h2 className="text-2xl font-bold text-white tracking-tight">
                {item.title}
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
              <button
                type="button"
                onClick={() => navigate(`/docs/${item.docSlug}`)}
                className="inline-flex items-center space-x-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 pt-1 cursor-pointer"
              >
                <span>Read documentation</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className={`lg:col-span-7 ${idx % 2 === 1 ? 'lg:order-1' : ''}`}>
              {item.visual}
            </div>
          </div>
        ))}
      </section>

      {/* Complete Feature Index */}
      <section className="border-t border-slate-800/80 bg-slate-950/60 py-16 px-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-white">Complete Feature Index</h2>
            <p className="text-xs text-slate-400">
              Click any module to open its step-by-step documentation guide.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {compactCapabilities.map((c) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.title}
                  type="button"
                  onClick={() => navigate(`/docs/${c.docSlug}`)}
                  className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-emerald-500/40 text-left flex items-start space-x-3.5 transition-colors cursor-pointer group"
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-white group-hover:text-emerald-400 transition-colors">
                      {c.title}
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{c.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
};
