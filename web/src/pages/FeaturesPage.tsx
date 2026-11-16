import React from 'react';
import {
  Terminal,
  Server,
  FolderGit2,
  KeyRound,
  Code2,
  ArrowRightLeft,
  Activity,
  ShieldCheck,
  MonitorSmartphone,
  Sparkles,
  Archive,
  Gauge,
} from 'lucide-react';

interface FeaturesPageProps {
  navigate: (path: string) => void;
}

export const FeaturesPage: React.FC<FeaturesPageProps> = ({ navigate }) => {
  const features = [
    {
      icon: Server,
      title: 'Hosts, Groups & Workspaces',
      desc: 'Organize infrastructure with Grid & List views, full Connection Address visibility, right-click group management, auto OS distro detection, and multi-server workspace launches.',
      docSlug: 'hosts-groups',
    },
    {
      icon: Terminal,
      title: 'WebGL Multi-Split Terminal',
      desc: 'Hardware-accelerated 60 FPS xterm.js panes with vertical/horizontal splits, Broadcast Input, Local Shell support, and Ctrl+Shift+C / Ctrl+Shift+V copy-paste.',
      docSlug: 'terminal',
    },
    {
      icon: FolderGit2,
      title: 'Dual-Pane SFTP Manager',
      desc: 'Transfer files between local filesystems and remote servers with breadcrumb navigation, chmod permissions, and adaptive mobile swipeable tabs.',
      docSlug: 'sftp',
    },
    {
      icon: KeyRound,
      title: 'SSH Keychain',
      desc: 'Store Ed25519 and RSA keys in your local SQLite vault with automatic fingerprint computation and post-handshake memory zeroization.',
      docSlug: 'ssh-keychain',
    },
    {
      icon: Code2,
      title: 'Command Snippets',
      desc: 'Save reusable shell commands and one-liners with tags for rapid execution across active terminal sessions.',
      docSlug: 'snippets',
    },
    {
      icon: ArrowRightLeft,
      title: 'Port Forwarding (-L, -R, -D)',
      desc: 'Manage Local, Remote, and Dynamic SOCKS5 SSH tunnels with live status indicators directly from the workspace.',
      docSlug: 'port-forwarding',
    },
    {
      icon: Gauge,
      title: 'Server Speedtest & Network Tools',
      desc: 'Benchmark live Download/Upload Mbps, Latency, Jitter, and Packet Loss over SSH to registered servers, alongside Ping, Traceroute, and DNS Lookup.',
      docSlug: 'network-tools',
    },
    {
      icon: ShieldCheck,
      title: 'Known Hosts & Anti-MITM',
      desc: 'Inspect and verify server host key fingerprints in Grid or List view to block Man-in-the-Middle attacks automatically.',
      docSlug: 'known-hosts',
    },
    {
      icon: MonitorSmartphone,
      title: 'Device Sync (P2P Local)',
      desc: 'Unique per-device identity (OPT-XXXXXXXX) with QR code and 6-digit OTP pairing across desktop and Android nodes on your local network.',
      docSlug: 'device-sync',
    },
    {
      icon: Archive,
      title: 'Encrypted .tar.gz Vault Backup',
      desc: 'Export and restore your entire OpTerm vault inside a zero-knowledge Argon2id + AES-256-GCM encrypted .tar.gz archive.',
      docSlug: 'backup-restore',
    },
    {
      icon: Sparkles,
      title: 'OpTerm AI Assistant',
      desc: 'Context-aware command diagnostics supporting Gemini, Claude, OpenAI, Ollama, and custom endpoints with safe Action Cards.',
      docSlug: 'ai-assistant',
    },
    {
      icon: Activity,
      title: 'Cross-Platform & Mobile Ready',
      desc: 'Native desktop builds for Windows and Linux plus Android mobile app (com.beznproject.opterm.mobile) with Virtual Extra Keys.',
      docSlug: 'android-mobile',
    },
  ];

  return (
    <main className="flex-1 bg-[#06090e] py-14 px-6">
      <div className="max-w-6xl mx-auto space-y-10">
        <div className="space-y-2 border-b border-slate-800 pb-6">
          <h1 className="text-3xl font-bold text-white tracking-tight">Features</h1>
          <p className="text-sm text-slate-400">
            Every tool built into OpTerm v1.2.2 — engineered with Rust, Tokio, and WebGL.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                onClick={() => navigate(`/docs/${f.docSlug}`)}
                className="p-5 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-emerald-500/40 transition-all cursor-pointer space-y-3 group"
              >
                <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <Icon className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-semibold text-white group-hover:text-emerald-400 transition-colors">
                  {f.title}
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
};
