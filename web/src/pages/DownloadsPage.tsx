import React, { useEffect, useState } from 'react';
import { Monitor, Server, Smartphone, Download, CheckCircle2, Shield, Copy, Check } from 'lucide-react';

interface VersionManifest {
  version: string;
  releaseDate: string;
  changelog: string;
  sha256?: Record<string, string>;
}

export const DownloadsPage: React.FC = () => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [manifest, setManifest] = useState<VersionManifest>({
    version: '1.2.2',
    releaseDate: '2026-11-16',
    changelog:
      'Encrypted .tar.gz vault backup & restore, SSH Server Speedtest, Ctrl+Shift+C/V shortcuts, Linux setup & window control fixes, and signed Android APK.',
  });

  useEffect(() => {
    fetch('/version.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.version) setManifest(data);
      })
      .catch(() => {});
  }, []);

  const packages = [
    {
      icon: Monitor,
      os: 'Windows (x64)',
      format: 'NSIS Setup Installer (.exe)',
      file: '/downloads/OpTerm_1.2.2_x64-setup.exe',
      size: '4.61 MiB',
      shaKey: 'windows',
      note: 'Windows 10 / 11 (64-bit) with WebView2.',
    },
    {
      icon: Server,
      os: 'Linux (Debian / Ubuntu)',
      format: 'Debian Package (.deb)',
      file: '/downloads/OpTerm_1.2.2_amd64.deb',
      size: '6.43 MiB',
      shaKey: 'linux_deb',
      note: 'Install with: sudo apt install ./OpTerm_1.2.2_amd64.deb',
    },
    {
      icon: Server,
      os: 'Linux (Universal)',
      format: 'AppImage (.AppImage)',
      file: '/downloads/OpTerm_1.2.2_amd64.AppImage',
      size: '82.74 MiB',
      shaKey: 'linux_appimage',
      note: 'chmod +x OpTerm_1.2.2_amd64.AppImage && ./OpTerm_1.2.2_amd64.AppImage',
    },
    {
      icon: Smartphone,
      os: 'Android (ARM64)',
      format: 'Signed Release APK (.apk)',
      file: '/downloads/OpTerm_1.2.2_arm64.apk',
      size: '3.71 MiB',
      shaKey: 'android',
      note: 'Package ID: com.beznproject.opterm.mobile (supports in-place updates).',
    },
  ];

  return (
    <main className="flex-1 bg-[#06090e] py-14 px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800 pb-6">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-bold text-white tracking-tight">
              Download OpTerm v{manifest.version}
            </h1>
            <p className="text-xs text-slate-400">
              Released {manifest.releaseDate} &bull; {manifest.changelog}
            </p>
          </div>
          <span className="inline-flex items-center space-x-1.5 text-xs font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>AEAD Verified Release</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {packages.map((pkg) => {
            const Icon = pkg.icon;
            const sha = manifest.sha256?.[pkg.shaKey];
            return (
              <div
                key={pkg.file}
                className="p-6 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2.5 text-white font-semibold">
                      <Icon className="w-5 h-5 text-emerald-400" />
                      <span>{pkg.os}</span>
                    </div>
                    <span className="text-xs font-mono text-slate-400">{pkg.size}</span>
                  </div>
                  <div className="text-xs text-emerald-400 font-medium">{pkg.format}</div>
                  <p className="text-xs text-slate-400 font-mono break-all">{pkg.note}</p>
                  {sha && (
                    <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80 text-[10px] font-mono text-slate-400 flex items-start justify-between gap-2">
                      <div className="break-all">
                        <span className="text-slate-500">SHA-256: </span>
                        {sha}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(sha);
                          setCopiedKey(pkg.shaKey);
                          setTimeout(() => setCopiedKey(null), 1500);
                        }}
                        className="p-1 text-slate-400 hover:text-emerald-400 shrink-0 cursor-pointer"
                        title="Copy SHA-256"
                      >
                        {copiedKey === pkg.shaKey ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  )}
                </div>

                <a
                  href={pkg.file}
                  download
                  className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg text-xs flex items-center justify-center space-x-2 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download {pkg.os}</span>
                </a>
              </div>
            );
          })}
        </div>

        <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 flex items-start space-x-3 text-xs text-slate-400">
          <Shield className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            All release metadata is served at <a href="/version.json" className="text-emerald-400 font-mono hover:underline">/version.json</a> with an AES-256-GCM encrypted payload verified automatically by OpTerm clients on Windows, Linux, and Android.
          </span>
        </div>
      </div>
    </main>
  );
};
