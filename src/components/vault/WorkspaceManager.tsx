import React, { useState } from 'react';
import {
  LayoutGrid,
  Play,
  Trash2,
  Server,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { SavedWorkspace } from '../../types';
import logoImg from '../../assets/logo.png';

export const WorkspaceManager: React.FC = () => {
  const {
    workspaces,
    hosts,
    launchWorkspace,
    deleteWorkspace,
    setCurrentView,
  } = useAppStore();

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const handleDeleteConfirmed = async (id: string) => {
    await deleteWorkspace(id);
    setDeleteConfirmId(null);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 p-6 select-none overflow-y-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <LayoutGrid className="w-5 h-5 text-emerald-400" />
            <span>Multi-Server Workspaces</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Preconfigured multi-pane server groups that launch simultaneously in auto-split terminal layouts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCurrentView('hosts')}
          className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-lg text-xs font-medium flex items-center space-x-1.5 transition-colors cursor-pointer"
        >
          <Server className="w-3.5 h-3.5 text-emerald-400" />
          <span>Select Hosts to Create Workspace</span>
        </button>
      </div>

      {/* Content */}
      {workspaces.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-12 border border-dashed border-slate-800/80 rounded-2xl bg-slate-900/20 text-center my-6">
          <img
            src={logoImg}
            alt="OpTerm"
            className="w-12 h-12 object-contain mb-3 drop-shadow-[0_0_15px_rgba(16,185,129,0.4)] opacity-85"
          />
          <h3 className="text-sm font-bold text-white tracking-wide">No saved workspaces yet</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            Select 2 or more servers on the Hosts & Groups page and click "Save as Workspace" or "Launch Workspace".
          </p>
          <button
            type="button"
            onClick={() => setCurrentView('hosts')}
            className="mt-4 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs flex items-center space-x-1.5 transition-all shadow-md active:scale-95 cursor-pointer"
          >
            <span>Go to Hosts & Groups</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
          {workspaces.map((ws: SavedWorkspace) => {
            const memberHosts = ws.hostIds
              .map((hid) => hosts.find((h) => h.id === hid))
              .filter(Boolean);

            return (
              <div
                key={ws.id}
                className="group p-4 bg-slate-900/80 hover:bg-slate-900 border border-slate-800/90 hover:border-slate-700/80 rounded-xl transition-all shadow-sm hover:shadow-md flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center space-x-1">
                      <Layers className="w-3 h-3" />
                      <span>{ws.hostIds.length} Nodes Auto-Split</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => setDeleteConfirmId(ws.id)}
                      className="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                      title="Delete Workspace"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <h3 className="text-sm font-semibold text-white tracking-wide truncate">
                    {ws.name}
                  </h3>

                  <div className="mt-2 space-y-1">
                    {memberHosts.slice(0, 4).map((h, idx) => (
                      <div key={idx} className="text-[11px] font-mono text-slate-400 flex items-center space-x-1.5 truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80" />
                        <span className="text-slate-200 font-sans truncate">{h?.name}</span>
                        <span className="text-slate-500">({h?.hostname})</span>
                      </div>
                    ))}
                    {memberHosts.length > 4 && (
                      <div className="text-[10px] text-slate-500 pl-3">
                        +{memberHosts.length - 4} more servers
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => launchWorkspace(ws)}
                    className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg text-xs flex items-center justify-center space-x-1.5 transition-all shadow-sm active:scale-[0.98] cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Launch All in Auto-Split</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-semibold text-white">Delete Workspace?</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Are you sure you want to delete this workspace preset? The servers themselves will not be affected.
            </p>
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteConfirmed(deleteConfirmId)}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-medium rounded text-xs transition-colors shadow-sm cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
