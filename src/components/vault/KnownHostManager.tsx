import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, CheckCircle, Fingerprint, Trash2 } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export const KnownHostManager: React.FC = () => {
  const { knownHosts, deleteKnownHost } = useAppStore();
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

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

              <div className="flex items-center space-x-3 self-end md:self-auto">
                <div className="text-[11px] text-slate-500 font-mono">
                  First verified: {new Date(host.firstSeen).toLocaleDateString()}
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmId(host.id)}
                  className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                  title="Remove Known Host Key (if server was rebuilt)"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-semibold text-white flex items-center space-x-2">
              <ShieldAlert className="text-rose-400" size={18} />
              <span>Remove Host Fingerprint?</span>
            </h3>
            <p className="text-xs text-slate-400">
              Removing this host key will reset fingerprint verification for this server. You will be prompted to trust the new key the next time you connect.
            </p>
            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (deleteConfirmId) {
                    await deleteKnownHost(deleteConfirmId);
                    setDeleteConfirmId(null);
                  }
                }}
                className="px-3.5 py-1.5 bg-rose-500 hover:bg-rose-400 text-white font-semibold rounded-lg text-xs transition-colors cursor-pointer shadow-sm"
              >
                Remove Fingerprint
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
