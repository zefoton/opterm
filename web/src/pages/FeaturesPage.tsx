import React from 'react';
import { ArrowRight } from 'lucide-react';
import {
  ArchitectureIllustration,
  SpeedtestIllustration,
  PortForwardIllustration,
  EncryptionIllustration,
} from '../components/Illustrations';
import {
  HostsWorkspacesIllustration,
  AsyncHandshakeIllustration,
  SftpIllustration,
  KeychainIllustration,
  SnippetsIllustration,
  KnownHostsIllustration,
  DeviceSyncIllustration,
  AiAssistantIllustration,
} from '../components/FeatureIllustrations';

interface FeaturesPageProps {
  navigate: (path: string) => void;
}

export const FeaturesPage: React.FC<FeaturesPageProps> = ({ navigate }) => {
  const allFeatures = [
    {
      eyebrow: 'WORKSPACE & MULTIPLEXING',
      title: 'WebGL Multi-Split Terminal & Hosts Management',
      desc: 'Organize servers in Grid or List view with full Connection Address visibility, right-click group management, auto OS distro detection, and multi-server Workspaces. Split panes vertically or horizontally with 60 FPS WebGL rendering, Broadcast Input, Local Shell, and Ctrl+Shift+C / Ctrl+Shift+V.',
      docSlug: 'terminal',
      visual: <ArchitectureIllustration />,
    },
    {
      eyebrow: 'SERVER INFRASTRUCTURE',
      title: 'Hosts, Groups & Workspaces',
      desc: 'Manage hundreds of server nodes with structured tag groups, detailed IP/port display, customizable colors, and multi-select workspace launches to open complex multi-node environments in a single click.',
      docSlug: 'hosts-groups',
      visual: <HostsWorkspacesIllustration />,
    },
    {
      eyebrow: 'ASYNC HANDSHAKE',
      title: 'In-Terminal Async Handshake & Inline Recovery',
      desc: 'Persistent non-blocking connection overlays keep you informed while SSH key exchange and ConPTY initialization proceed. If authentication fails, recover instantly with inline credential retries without losing terminal context.',
      docSlug: 'quick-start',
      visual: <AsyncHandshakeIllustration />,
    },
    {
      eyebrow: 'REMOTE FILE MANAGEMENT',
      title: 'Dual-Pane SFTP Manager',
      desc: 'Seamless dual-panel file management between local filesystem and remote SSH servers. Features 64KB high-throughput streaming, recursive directory transfers, octal chmod permission editing, and touch-optimized mobile tabs.',
      docSlug: 'sftp',
      visual: <SftpIllustration />,
    },
    {
      eyebrow: 'CREDENTIAL SECURITY',
      title: 'SSH Keychain with Zero-Knowledge Encryption',
      desc: 'Securely generate and store Ed25519 and RSA 4096-bit keys encrypted under XChaCha20-Poly1305. Private keys are never written in plaintext to disk and are strictly zeroized in memory upon process drop.',
      docSlug: 'ssh-keychain',
      visual: <KeychainIllustration />,
    },
    {
      eyebrow: 'PRODUCTIVITY',
      title: 'Command Snippets & 1-Click Execution',
      desc: 'Save frequently used maintenance scripts, Docker commands, and log queries with custom tags. Insert snippets directly into active terminal panes or execute immediately with a single keystroke.',
      docSlug: 'snippets',
      visual: <SnippetsIllustration />,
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
      desc: 'Route internal databases, admin dashboards, or proxy traffic securely through SSH-2.0 tunnels (-L, -R, -D) with live tunnel status monitoring and background daemon supervision.',
      docSlug: 'port-forwarding',
      visual: <PortForwardIllustration />,
    },
    {
      eyebrow: 'INTEGRITY & TRUST',
      title: 'Known Hosts Anti-MITM Verification',
      desc: 'Cryptographic fingerprint verification prevents Man-in-the-Middle attacks. Any unexpected change in a remote server host key triggers an immediate hard block and visual security audit alert.',
      docSlug: 'known-hosts',
      visual: <KnownHostsIllustration />,
    },
    {
      eyebrow: 'CROSS-PLATFORM SYNC',
      title: 'P2P Device Sync & Mobile Android Client',
      desc: 'Pair desktop and mobile devices via encrypted local-network P2P sync binding on 0.0.0.0:42880. Transfer host profiles and keys seamlessly via time-based OTP and QR code without central cloud relay.',
      docSlug: 'device-sync',
      visual: <DeviceSyncIllustration />,
    },
    {
      eyebrow: 'ZERO-KNOWLEDGE BACKUP',
      title: 'Encrypted .tar.gz Vault Backup & Restore',
      desc: 'Bundle all hosts, groups, SSH keys, snippets, workspaces, and known hosts into a portable .tar.gz archive sealed with Argon2id + AES-256-GCM authenticated encryption.',
      docSlug: 'backup-restore',
      visual: <EncryptionIllustration />,
    },
    {
      eyebrow: 'AGENTIC AI ASSISTANCE',
      title: 'OpTerm AI Assistant (BYOK)',
      desc: 'Connect Gemini, Claude, OpenAI, or local Ollama instances directly. AI reads sanitized terminal context and generates executable Action Cards that require explicit operator approval before running.',
      docSlug: 'ai-assistant',
      visual: <AiAssistantIllustration />,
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
            Every feature in OpTerm runs natively on Rust, Tokio, and WebGL — synchronized across Windows, Linux, and Android.
          </p>
        </div>
      </section>

      {/* Alternating Illustrated Feature Spotlights (Zig-Zag for ALL Features) */}
      <section className="max-w-6xl mx-auto px-6 py-16 space-y-20">
        {allFeatures.map((item, idx) => (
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
    </main>
  );
};
