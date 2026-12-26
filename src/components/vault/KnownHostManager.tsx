import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  CheckCircle,
  Fingerprint,
  Trash2,
  LayoutGrid,
  List,
  Copy,
  Check,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TauriIpcService } from '../../services/tauriIpc';

export const KnownHostManager: React.FC = () => {
  const { knownHosts, deleteKnownHost } = useAppStore();
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyText = (id: string, text: string) => {
    TauriIpcService.writeClipboardText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="h-full w-full flex flex-col p-6 bg-slate-950 overflow-y-auto select-none">
      <div className="mb-6 pb-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-2">
            <ShieldCheck className="text-emerald-400" size={22} />
            <span>Known Hosts & Fingerprint Verification</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Cryptographic public host key verification protecting against Man-in-the-Middle (MITM) attacks.
          </p>
        </div>

        {/* View Mode Toggle: Grid & List */}
        <div className="flex items-center space-x-1 bg-slate-900 border border-slate-800 p-1 rounded-xl self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`p-1.5 rounded-lg text-xs flex items-center space-x-1.5 transition-all cursor-pointer ${
              viewMode === 'list'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="List View"
          >
            <List size={14} />
            <span className="font-medium text-[11px]">List</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-lg text-xs flex items-center space-x-1.5 transition-all cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="Grid View"
          >
            <LayoutGrid size={14} />
            <span className="font-medium text-[11px]">Grid</span>
          </button>
        </div>
      </div>

      {knownHosts.length === 0 ? (
        <div className="p-8 text-center text-slate-500 text-xs border border-slate-800 rounded-lg bg-slate-900/20">
          No known host keys recorded yet. Keys are recorded automatically upon connecting to remote SSH servers.
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {knownHosts.map((host) => (
            <div
              key={host.id}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors shadow-sm"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="truncate">
                    <span className="font-semibold text-sm text-white font-mono block truncate">
                      {host.hostname}:{host.port}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {host.keyType}
                    </span>
                  </div>
                  {host.trusted ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center space-x-1 shrink-0">
                      <CheckCircle size={10} />
                      <span>Verified</span>
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/10 border border-amber-500/20 text-amber-300 flex items-center space-x-1 shrink-0">
                      <ShieldAlert size={10} />
                      <span>Untrusted</span>
                    </span>
                  )}
                </div>

                <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/80 text-[11px] text-slate-300 font-mono break-all flex items-start justify-between gap-2">
                  <div className="flex items-start space-x-1.5 min-w-0">
                    <Fingerprint size={13} className="text-slate-500 shrink-0 mt-0.5" />
                    <span className="select-text break-all">{host.fingerprint}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyText(`fp-${host.id}`, host.fingerprint)}
                    className="p-1 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded transition-colors cursor-pointer shrink-0"
                    title="Copy Fingerprint"
                  >
                    {copiedId === `fp-${host.id}` ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
                <span className="text-[10px] text-slate-500 font-mono">
                  Verified: {new Date(host.firstSeen).toLocaleDateString()}
                </span>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmId(host.id)}
                  className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                  title="Remove Known Host Key"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {knownHosts.map((host) => (
            <div
              key={host.id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0 flex-1">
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
                  <Fingerprint size={13} className="text-slate-500 shrink-0" />
                  <span className="truncate select-text">{host.fingerprint}</span>
                </div>
              </div>

              <div className="flex items-center space-x-2 self-end md:self-auto shrink-0">
                <div className="text-[11px] text-slate-500 font-mono mr-1">
                  First verified: {new Date(host.firstSeen).toLocaleDateString()}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyText(`host-${host.id}`, `${host.hostname}:${host.port}`)}
                  className="px-2 py-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg flex items-center space-x-1 transition-colors cursor-pointer"
                  title="Copy Host:Port"
                >
                  {copiedId === `host-${host.id}` ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                  <span>Host</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyText(`fp-${host.id}`, host.fingerprint)}
                  className="px-2 py-1 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg flex items-center space-x-1 transition-colors cursor-pointer"
                  title="Copy Fingerprint"
                >
                  {copiedId === `fp-${host.id}` ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                  <span>Fingerprint</span>
                </button>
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
          ))}
        </div>
      )}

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
