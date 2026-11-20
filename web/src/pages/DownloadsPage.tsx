import React, { useEffect, useState } from 'react';
import { Monitor, Server, Smartphone, Download, CheckCircle2, Shield, Copy, Check } from 'lucide-react';

interface PlatformManifest {
  url: string;
  signature: string;
  sha256: string;
  version: string;
}

interface VersionManifest {
  version: string;
  release_date?: string;
  releaseDate?: string;
  changelog: string;
  platforms?: Record<string, PlatformManifest>;
}

export const DownloadsPage: React.FC = () => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [manifest, setManifest] = useState<VersionManifest | null>(null);

  useEffect(() => {
    fetch('/version.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setManifest(data);
      })
      .catch(() => { });
  }, []);

  const packages = [
    {
      id: 'windows-x86_64',
      icon: Monitor,
      os: 'Windows (x64)',
      version: manifest?.platforms?.['windows-x86_64']?.version || '1.4.3',
      format: 'NSIS Setup Installer (.exe)',
      file: manifest?.platforms?.['windows-x86_64']?.url || '/downloads/OpTerm_1.4.3_x64-setup.exe',
      size: '5.40 MiB',
      sha: manifest?.platforms?.['windows-x86_64']?.sha256 || 'cc966aa00adc0af80c23c5f01b2066b50e4d3616fa2b1a7815e6c3d9ea3eb905',
      note: 'Windows 10 / 11 (64-bit) with WebView2 runtime.',
    },
    {
      id: 'linux-x86_64-deb',
      icon: Server,
      os: 'Linux (Debian / Ubuntu)',
      version: manifest?.platforms?.['linux-x86_64-deb']?.version || '1.4.3',
      format: 'Debian Package (.deb)',
      file: manifest?.platforms?.['linux-x86_64-deb']?.url || '/downloads/OpTerm_1.4.3_amd64.deb',
      size: '7.69 MiB',
      sha: manifest?.platforms?.['linux-x86_64-deb']?.sha256 || 'ebccbd83dbdfa09b560988f5ad297c577f190b2af904e0629c855491cd674a4d',
      note: 'Install with: sudo apt install ./OpTerm_1.4.3_amd64.deb',
    },
    {
      id: 'linux-x86_64-appimage',
      icon: Server,
      os: 'Linux (Universal)',
      version: manifest?.platforms?.['linux-x86_64-appimage']?.version || '1.4.3',
      format: 'AppImage (.AppImage)',
      file: manifest?.platforms?.['linux-x86_64-appimage']?.url || '/downloads/OpTerm_1.4.3_amd64.AppImage',
      size: '83.92 MiB',
      sha: manifest?.platforms?.['linux-x86_64-appimage']?.sha256 || '3b99472d857818669c6224a76abbc0f70c1a353bf58a9860b010872ed1e63416',
      note: 'chmod +x OpTerm_1.4.3_amd64.AppImage && ./OpTerm_1.4.3_amd64.AppImage',
    },
    {
      id: 'android-arm64',
      icon: Smartphone,
      os: 'Android (ARM64)',
      version: manifest?.platforms?.['android-arm64']?.version || '1.3.3',
      format: 'Signed Release APK (.apk)',
      file: manifest?.platforms?.['android-arm64']?.url || '/downloads/OpTerm_1.3.3_arm64.apk',
      size: '16.67 MiB',
      sha: manifest?.platforms?.['android-arm64']?.sha256 || '453fc37245085e07263556bb9f7a162709ec5f4813856f18a52757486d7bb4ef',
      note: 'Package ID: com.bezn.opterm.mobile (pure-Rust russh engine, supports direct in-place updates).',
    },
  ];

  return (
    <main className="flex-1 bg-[#06090e] py-14 px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800 pb-6">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-bold text-white tracking-tight">
              Download OpTerm by Bezn
            </h1>
            <p className="text-xs text-slate-400">
              Native executables engineered for Windows, Linux, and Android with verified SHA-256 integrity checksums.
            </p>
          </div>
          <span className="inline-flex items-center space-x-1.5 text-xs font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Cryptographically Verified</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {packages.map((pkg) => {
            const Icon = pkg.icon;
            return (
              <div
                key={pkg.id}
                className="p-6 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2.5 text-white font-semibold">
                      <Icon className="w-5 h-5 text-emerald-400" />
                      <span>{pkg.os}</span>
                    </div>
                    <span className="text-xs font-mono text-emerald-400 font-semibold bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded">
                      v{pkg.version}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-emerald-400 font-medium">{pkg.format}</span>
                    <span className="font-mono text-slate-400">{pkg.size}</span>
                  </div>
                  <p className="text-xs text-slate-400 font-mono break-all">{pkg.note}</p>
                  {pkg.sha && (
                    <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80 text-[10px] font-mono text-slate-400 flex items-start justify-between gap-2">
                      <div className="break-all">
                        <span className="text-slate-500">SHA-256: </span>
                        {pkg.sha}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(pkg.sha);
                          setCopiedKey(pkg.id);
                          setTimeout(() => setCopiedKey(null), 1500);
                        }}
                        className="p-1 text-slate-400 hover:text-emerald-400 shrink-0 cursor-pointer"
                        title="Copy SHA-256"
                      >
                        {copiedKey === pkg.id ? (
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
                  className="w-full inline-flex items-center justify-center space-x-2 py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs tracking-wide transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download v{pkg.version}</span>
                </a>
              </div>
            );
          })}
        </div>

        {/* Verification Callout */}
        <div className="p-5 rounded-xl border border-slate-800 bg-slate-950/60 flex items-start space-x-4">
          <Shield className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-xs font-semibold text-white">Binary Integrity &amp; Authenticity</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Verify your downloaded binary by computing its SHA-256 hash:{' '}
              <code className="text-emerald-400 font-mono text-[11px]">certutil -hashfile &lt;filename&gt; SHA256</code> on Windows or{' '}
              <code className="text-emerald-400 font-mono text-[11px]">sha256sum &lt;filename&gt;</code> on Linux. Match against the checksums above before executing.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
};
