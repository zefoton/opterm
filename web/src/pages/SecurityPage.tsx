import React from 'react';
import { Shield, Lock, KeyRound, Archive, EyeOff, CheckCircle2 } from 'lucide-react';

export const SecurityPage: React.FC = () => {
  const pillars = [
    {
      icon: Lock,
      title: 'Zero-Knowledge Local SQLite Vault',
      desc: 'All hosts, SSH private keys, snippets, port forwards, and known host fingerprints stay on your local device. No cloud synchronization servers, no third-party telemetry.',
    },
    {
      icon: Archive,
      title: 'Argon2id + AES-256-GCM .tar.gz Backups',
      desc: 'When exporting a vault backup, OpTerm derives a 256-bit key using Argon2id and encrypts the entire vault payload with AES-256-GCM before packaging into .tar.gz. Manual extraction outside OpTerm yields only unreadable ciphertext.',
    },
    {
      icon: KeyRound,
      title: 'Memory Zeroization (zeroize)',
      desc: 'Passwords, passphrases, and private key material in the Rust backend implement the Zeroize trait, overwriting RAM buffers with zeros immediately upon drop.',
    },
    {
      icon: Shield,
      title: 'Anti-MITM Known Hosts Verification',
      desc: 'Every remote server fingerprint is tracked and verified before shell access. Unexpected key changes trigger an immediate warning.',
    },
    {
      icon: EyeOff,
      title: 'Zero Telemetry Guarantee',
      desc: 'OpTerm never transmits usage analytics, crash dumps, or connection metadata. The only outbound request is the optional encrypted update check to opterm.beznproject.com/version.json.',
    },
    {
      icon: CheckCircle2,
      title: 'AEAD Verified Update Feed',
      desc: 'Release metadata includes an AES-256-GCM encrypted payload and SHA-256 binary checksums verified natively by OpTerm across Windows, Linux, and Android.',
    },
  ];

  return (
    <main className="flex-1 bg-[#06090e] py-14 px-6">
      <div className="max-w-5xl mx-auto space-y-10">
        <div className="space-y-2 border-b border-slate-800 pb-6">
          <h1 className="text-3xl font-bold text-white tracking-tight">Security &amp; Cryptography</h1>
          <p className="text-sm text-slate-400">
            Local-first security architecture engineered for DevOps and infrastructure teams.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.title}
                className="p-6 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3"
              >
                <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <Icon className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-semibold text-white">{p.title}</h2>
                <p className="text-xs text-slate-400 leading-relaxed">{p.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
};
