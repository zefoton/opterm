import React, { useState } from 'react';
import {
  Server,
  Plus,
  Play,
  Edit2,
  Trash2,
  Search,
  ChevronLeft,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { OsDistroIcon } from '../common/OsDistroIcon';

export const MobileHostManager: React.FC = () => {
  const {
    hosts,
    groups,
    activeGroupId,
    setActiveGroupId,
    openDrawer,
    openTerminalTab,
    deleteHost,
    setCurrentView,
  } = useAppStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const filteredHosts = hosts.filter((h) => {
    const matchesSearch =
      h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.hostname.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.username.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesGroup =
      activeGroupId === null ||
      h.groupId === activeGroupId ||
      (activeGroupId === 'ungrouped' && !h.groupId);

    return matchesSearch && matchesGroup;
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 text-slate-100 overflow-y-auto select-none">
      {/* Mobile Sticky Header */}
      <div className="sticky top-0 z-20 bg-slate-900/95 border-b border-slate-800/90 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2.5">
            <button
              type="button"
              onClick={() => setCurrentView('hosts')}
              className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 hover:text-white active:bg-slate-700 transition-colors"
              title="Back"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-base font-bold text-white leading-tight">Hosts & Servers</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">{hosts.length} saved servers</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openDrawer('config', null)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Host</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative mb-2">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search host by name, IP, or user..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Group Badges Filter */}
        <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar py-1">
          <button
            type="button"
            onClick={() => setActiveGroupId(null)}
            className={`px-3 py-1 rounded-full text-[11px] font-medium shrink-0 transition-all ${
              activeGroupId === null
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            All ({hosts.length})
          </button>
          {groups.map((group) => {
            const isSel = activeGroupId === group.id;
            const cnt = hosts.filter((h) => h.groupId === group.id).length;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setActiveGroupId(group.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-medium shrink-0 transition-all ${
                  isSel
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                {group.name} ({cnt})
              </button>
            );
          })}
        </div>
      </div>

      {/* Host Cards List */}
      <div className="p-4 space-y-3 pb-16">
        {filteredHosts.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-2xl bg-slate-900/40 border border-slate-800/80">
            <Server className="w-10 h-10 text-slate-600 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-white">No hosts found</h3>
            <p className="text-xs text-slate-400 mt-1">Add your first remote host to get started.</p>
            <button
              type="button"
              onClick={() => openDrawer('config', null)}
              className="mt-4 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs shadow-md"
            >
              Add Server
            </button>
          </div>
        ) : (
          filteredHosts.map((host) => {
            const groupName = groups.find((g) => g.id === host.groupId)?.name;
            return (
              <div
                key={host.id}
                className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-4 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                      <OsDistroIcon distro={host.osDistro} size={22} />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-white truncate">{host.name}</h4>
                      <p className="text-[11px] font-mono text-slate-400 truncate">
                        {host.username}@{host.hostname}:{host.port}
                      </p>
                    </div>
                  </div>

                  {groupName && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-emerald-400 border border-slate-700/80 font-medium shrink-0">
                      {groupName}
                    </span>
                  )}
                </div>

                {/* Action buttons */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
                  <div className="flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => openDrawer('config', host)}
                      className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                      title="Edit Host"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {deleteConfirmId === host.id ? (
                      <div className="flex items-center space-x-1 bg-rose-500/10 border border-rose-500/20 rounded-lg p-1">
                        <button
                          type="button"
                          onClick={() => {
                            deleteHost(host.id);
                            setDeleteConfirmId(null);
                          }}
                          className="px-2 py-0.5 bg-rose-500 text-white font-bold rounded text-[10px]"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(null)}
                          className="px-1.5 py-0.5 text-slate-400 hover:text-white text-[10px]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(host.id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                        title="Delete Host"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => openTerminalTab(host)}
                    className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-bold text-xs shadow-md transition-all cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Connect</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
