import React from 'react';
import { ShieldCheck, ShieldAlert, CheckCircle, Fingerprint } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export const KnownHostManager: React.FC = () => {
  const { knownHosts } = useAppStore();

  return (
    <div className="h-full w-full flex flex-col p-6 bg-slate-950 overflow-y-auto select-none">
      <div className="mb-6 pb-4 border-b border-slate-800">
        <h1 className="text-xl font-bold text-white flex items-center space-x-2">
          <ShieldCheck className="text-emerald-400" size={22} />
          <span>Known Hosts & Fingerprint Verification</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Cryptographic public host key verification protecting against Man-in-the-Middle (MITM) attacks.
        </p>
      </div>

      <div className="space-y-3">
        {knownHosts.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs border border-slate-800 rounded-lg bg-slate-900/20">
            No known host keys recorded yet. Keys are recorded automatically upon connecting to remote SSH servers.
          </div>
        ) : (
          knownHosts.map((host) => (
            <div
              key={host.id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="font-semibold text-sm text-white font-mono">
                    {host.hostname}:{host.port}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 border border-slate-700 text-slate-300">
                    {host.keyType}
                  </span>
                  {host.trusted ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center space-x-1">
                      <CheckCircle size={10} />
                      <span>Verified</span>
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/10 border border-amber-500/20 text-amber-300 flex items-center space-x-1">
                      <ShieldAlert size={10} />
                      <span>Untrusted</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-2 text-xs text-slate-400 font-mono">
                  <Fingerprint size={13} className="text-slate-500" />
                  <span>{host.fingerprint}</span>
                </div>
              </div>

              <div className="text-[11px] text-slate-500 font-mono">
                First verified: {new Date(host.firstSeen).toLocaleDateString()}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
