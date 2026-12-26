import React, { useState, useRef, useEffect } from 'react';
import {
  Server,
  Plus,
  Play,
  Edit2,
  Trash2,
  Search,
  FolderPlus,
  X,
  LayoutGrid,
  List,
  ChevronDown,
  Layers,
  Check,
  Copy,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TauriIpcService } from '../../services/tauriIpc';
import { HostConfig, HostGroup, SavedWorkspace } from '../../types';
import { OsDistroIcon, getOsLabel } from '../common/OsDistroIcon';
import logoImg from '../../assets/logo.png';

export const HostManager: React.FC = () => {
  const {
    hosts,
    groups,
    activeGroupId,
    setActiveGroupId,
    openDrawer,
    openTerminalTab,
    deleteHost,
    saveGroup,
    renameGroup,
    deleteGroup,
    launchWorkspaceFromHosts,
    saveWorkspace,
    settings,
    saveSettings,
  } = useAppStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [showAddGroupModal, setShowAddGroupModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Layout View mode (grid vs list), stored in settings
  const viewMode = settings.hostsViewMode || 'grid';
  const toggleViewMode = (mode: 'grid' | 'list') => {
    saveSettings({ ...settings, hostsViewMode: mode });
  };

  // "+ Add" combined dropdown
  const [addDropdownOpen, setAddDropdownOpen] = useState(false);
  const addDropdownRef = useRef<HTMLDivElement>(null);

  // Group context menu state
  const [groupContextMenu, setGroupContextMenu] = useState<{
    groupId: string;
    groupName: string;
    x: number;
    y: number;
  } | null>(null);
  const groupContextMenuRef = useRef<HTMLDivElement>(null);

  // Rename group modal
  const [renameTarget, setRenameTarget] = useState<{ id: string; name: string } | null>(null);
  const [renamedName, setRenamedName] = useState('');
  const [copiedHostId, setCopiedHostId] = useState<string | null>(null);

  const handleCopyHostAddress = (host: HostConfig) => {
    TauriIpcService.writeClipboardText(`${host.username}@${host.hostname}:${host.port}`).catch(() => {});
    setCopiedHostId(host.id);
    setTimeout(() => setCopiedHostId(null), 1500);
  };

  // Multi-select hosts for Workspaces feature
  const [selectedHostIds, setSelectedHostIds] = useState<string[]>([]);
  const [saveWsModalOpen, setSaveWsModalOpen] = useState(false);
  const [wsNameInput, setWsNameInput] = useState('');

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (addDropdownRef.current && !addDropdownRef.current.contains(e.target as Node)) {
        setAddDropdownOpen(false);
      }
      if (groupContextMenuRef.current && !groupContextMenuRef.current.contains(e.target as Node)) {
        setGroupContextMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter hosts by search and active group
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

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    const group: HostGroup = {
      id: `grp-${Date.now()}`,
      name: newGroupName.trim(),
      color: '#10b981',
    };
    await saveGroup(group);
    setNewGroupName('');
    setShowAddGroupModal(false);
  };

  const handleRenameGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !renamedName.trim()) return;
    await renameGroup(renameTarget.id, renamedName.trim());
    setRenameTarget(null);
    setRenamedName('');
  };

  const handleDeleteHostConfirmed = async (id: string) => {
    await deleteHost(id);
    setDeleteConfirmId(null);
    setSelectedHostIds((prev) => prev.filter((hid) => hid !== id));
  };

  const toggleSelectHost = (id: string) => {
    setSelectedHostIds((prev) =>
      prev.includes(id) ? prev.filter((hid) => hid !== id) : [...prev, id]
    );
  };

  const selectAllFiltered = () => {
    if (selectedHostIds.length === filteredHosts.length) {
      setSelectedHostIds([]);
    } else {
      setSelectedHostIds(filteredHosts.map((h) => h.id));
    }
  };

  const handleLaunchSelectedWorkspace = () => {
    const targetHosts = selectedHostIds
      .map((id) => hosts.find((h) => h.id === id))
      .filter((h): h is HostConfig => !!h);
    if (targetHosts.length === 0) return;
    launchWorkspaceFromHosts(targetHosts);
  };

  const handleSaveSelectedWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsNameInput.trim()) return;
    const ws: SavedWorkspace = {
      id: `ws-${Date.now()}`,
      name: wsNameInput.trim(),
      hostIds: [...selectedHostIds],
      layout: selectedHostIds.length === 2 ? 'grid_2' : selectedHostIds.length === 3 ? 'grid_3' : 'grid_4',
      createdAt: new Date().toISOString(),
    };
    await saveWorkspace(ws);
    setSaveWsModalOpen(false);
    setWsNameInput('');
  };

  // Helper for OS Distro Badge rendering
  const renderOsBadge = (distro?: string) => {
    const d = (distro || 'linux').toLowerCase();
    let badgeColor = 'bg-slate-800 text-slate-300 border-slate-700';
    if (d.includes('ubuntu')) badgeColor = 'bg-orange-500/15 text-orange-400 border-orange-500/30';
    else if (d.includes('debian') || d.includes('freebsd') || d.includes('bsd')) badgeColor = 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    else if (d.includes('arch')) badgeColor = 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
    else if (d.includes('fedora') || d.includes('docker') || d.includes('digitalocean') || d.includes('windows')) badgeColor = 'bg-blue-500/15 text-blue-400 border-blue-500/30';
    else if (d.includes('alpine') || d.includes('google') || d.includes('gcp')) badgeColor = 'bg-sky-500/15 text-sky-400 border-sky-500/30';
    else if (d.includes('suse')) badgeColor = 'bg-emerald-600/15 text-emerald-400 border-emerald-600/30';
    else if (d.includes('oracle') || d.includes('rhel') || d.includes('redhat')) badgeColor = 'bg-red-500/15 text-red-400 border-red-500/30';
    else if (d.includes('raspberry')) badgeColor = 'bg-pink-500/15 text-pink-400 border-pink-500/30';
    else if (d.includes('proxmox') || d.includes('amazon') || d.includes('aws')) badgeColor = 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    else if (d.includes('kubernetes')) badgeColor = 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30';
    else if (d.includes('centos')) badgeColor = 'bg-purple-500/15 text-purple-400 border-purple-500/30';
    else if (d.includes('macos') || d.includes('darwin')) badgeColor = 'bg-slate-700/30 text-slate-200 border-slate-600';

    return (
      <span className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-medium px-2 py-0.5 rounded-md border ${badgeColor}`}>
        <OsDistroIcon distro={distro} size={12} />
        <span>{getOsLabel(distro)}</span>
      </span>
    );
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 p-6 select-none overflow-y-auto relative">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <Server className="w-5 h-5 text-emerald-400" />
            <span>Server Hosts & Infrastructure</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Organize remote nodes, multi-server workspaces, and one-click SSH multiplexing.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          {/* View Mode Switcher (Grid vs List) */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => toggleViewMode('grid')}
              className={`p-1.5 rounded text-xs transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-slate-800 text-emerald-400 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleViewMode('list')}
              className={`p-1.5 rounded text-xs transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-slate-800 text-emerald-400 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="List View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Unified "+ Add" Dropdown Menu */}
          <div className="relative" ref={addDropdownRef}>
            <button
              type="button"
              onClick={() => setAddDropdownOpen(!addDropdownOpen)}
              className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg text-xs flex items-center space-x-1.5 transition-all shadow-md active:scale-[0.99] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
              <ChevronDown className="w-3.5 h-3.5 ml-0.5 opacity-80" />
            </button>

            {addDropdownOpen && (
              <div className="absolute right-0 top-9 w-48 bg-slate-900 border border-slate-800 rounded-lg shadow-2xl py-1 z-50 animate-in fade-in zoom-in-95 duration-100">
                <button
                  type="button"
                  onClick={() => {
                    setAddDropdownOpen(false);
                    openDrawer('config', null);
                  }}
                  className="w-full text-left px-3 py-2 flex items-center space-x-2 text-xs text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Server className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Add Server Host</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddDropdownOpen(false);
                    setShowAddGroupModal(true);
                  }}
                  className="w-full text-left px-3 py-2 flex items-center space-x-2 text-xs text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-slate-400" />
                  <span>New Group</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Group Pills & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 py-4">
        {/* Group Filter Tabs (Right click for context menu) */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setActiveGroupId(null)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
              activeGroupId === null
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
            }`}
          >
            All Hosts ({hosts.length})
          </button>

          {groups.map((group) => {
            const count = hosts.filter((h) => h.groupId === group.id).length;
            const isSelected = activeGroupId === group.id;

            return (
              <div
                key={group.id}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setGroupContextMenu({
                    groupId: group.id,
                    groupName: group.name,
                    x: e.clientX,
                    y: e.clientY,
                  });
                }}
                className="relative flex items-center"
              >
                <button
                  type="button"
                  onClick={() => setActiveGroupId(group.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium flex items-center space-x-1.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                      : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                  }`}
                  title="Right-click for options"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: group.color || '#10b981' }}
                  />
                  <span>{group.name}</span>
                  <span className="text-[10px] opacity-70">({count})</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Search Input & Multi-select Counter */}
        <div className="flex items-center space-x-3">
          {filteredHosts.length > 0 && (
            <button
              type="button"
              onClick={selectAllFiltered}
              className="text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              {selectedHostIds.length === filteredHosts.length ? 'Deselect All' : 'Select All'}
            </button>
          )}

          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hosts..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Floating Action Bar for Multi-Server Workspace Launch */}
      {selectedHostIds.length >= 2 && (
        <div className="mb-4 p-3 bg-slate-900 border border-emerald-500/50 rounded-xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-semibold text-white">
              {selectedHostIds.length} Servers Selected
            </span>
            <span className="text-xs text-slate-400 hidden sm:inline">
              Launch together in an auto-split workspace layout
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setSelectedHostIds([])}
              className="px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setSaveWsModalOpen(true)}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-md text-xs font-medium transition-colors cursor-pointer"
            >
              Save as Workspace
            </button>
            <button
              type="button"
              onClick={handleLaunchSelectedWorkspace}
              className="px-3.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-md text-xs flex items-center space-x-1.5 transition-all shadow-md active:scale-95 cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Launch Workspace</span>
            </button>
          </div>
        </div>
      )}

      {/* Group Right-Click Context Menu */}
      {groupContextMenu && (
        <div
          ref={groupContextMenuRef}
          style={{ top: groupContextMenu.y, left: groupContextMenu.x }}
          className="fixed bg-slate-900 border border-slate-800 rounded-lg shadow-2xl py-1 z-50 text-xs w-44 animate-in fade-in zoom-in-95 duration-100"
        >
          <div className="px-3 py-1 text-[10px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-800">
            {groupContextMenu.groupName}
          </div>
          <button
            type="button"
            onClick={() => {
              setRenameTarget({ id: groupContextMenu.groupId, name: groupContextMenu.groupName });
              setRenamedName(groupContextMenu.groupName);
              setGroupContextMenu(null);
            }}
            className="w-full text-left px-3 py-2 hover:bg-slate-800 text-slate-200 flex items-center space-x-2 transition-colors cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Rename Group</span>
          </button>
          <button
            type="button"
            onClick={() => {
              deleteGroup(groupContextMenu.groupId);
              setGroupContextMenu(null);
            }}
            className="w-full text-left px-3 py-2 hover:bg-rose-500/20 text-rose-400 flex items-center space-x-2 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Group</span>
          </button>
        </div>
      )}

      {/* Host Cards / Rows */}
      {filteredHosts.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-12 border border-dashed border-slate-800/80 rounded-2xl bg-slate-900/20 text-center my-6">
          <img
            src={logoImg}
            alt="OpTerm"
            className="w-12 h-12 object-contain mb-3 drop-shadow-[0_0_15px_rgba(16,185,129,0.4)] opacity-85"
          />
          <h3 className="text-sm font-bold text-white tracking-wide">No server hosts configured yet</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            {searchQuery
              ? 'No servers match your current search query or group filter.'
              : 'Add your first server host to start real interactive SSH terminal sessions with zero-knowledge vault security.'}
          </p>
          <button
            type="button"
            onClick={() => openDrawer('config', null)}
            className="mt-4 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs flex items-center space-x-1.5 transition-all shadow-md active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add First Server Host</span>
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID VIEW: Minimalist, clean cards */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredHosts.map((host) => {
            const hostGroup = groups.find((g) => g.id === host.groupId);
            const isSelected = selectedHostIds.includes(host.id);

            return (
              <div
                key={host.id}
                className={`group p-4 bg-slate-900/80 hover:bg-slate-900 border rounded-xl transition-all shadow-sm hover:shadow-md flex flex-col justify-between space-y-3 ${
                  isSelected ? 'border-emerald-500/80 bg-slate-900' : 'border-slate-800/90 hover:border-slate-700/80'
                }`}
              >
                <div>
                  {/* Card Header: Checkbox, Group Pill & Actions */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isSelected}
                        onClick={() => toggleSelectHost(host.id)}
                        style={{
                          backgroundColor: isSelected ? 'var(--accent-color)' : 'transparent',
                          borderColor: isSelected ? 'var(--accent-color)' : 'var(--border-color)',
                        }}
                        className="w-4 h-4 rounded-[4px] border flex items-center justify-center transition-all hover:border-emerald-500/70 cursor-pointer shrink-0"
                      >
                        {isSelected && (
                          <Check
                            style={{ color: 'var(--accent-text)' }}
                            className="w-3 h-3 stroke-[3]"
                          />
                        )}
                      </button>
                      {hostGroup ? (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 flex items-center space-x-1 border border-slate-700/80">
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: hostGroup.color || '#10b981' }}
                          />
                          <span>{hostGroup.name}</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-mono">Ungrouped</span>
                      )}
                    </div>

                    <div className="flex items-center space-x-1">
                      {renderOsBadge(host.osDistro)}
                      <button
                        type="button"
                        onClick={() => handleCopyHostAddress(host)}
                        className="p-1 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                        title="Copy SSH Address (user@host:port)"
                      >
                        {copiedHostId === host.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => openDrawer('config', host)}
                        className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                        title="Edit Host"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(host.id)}
                        className="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors cursor-pointer"
                        title="Delete Host"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Host Name & Address with Colored OS/Distro Logo */}
                  <div className="flex items-center gap-3 mt-1">
                    <OsDistroIcon distro={host.osDistro} size={28} />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-white tracking-wide truncate">
                        {host.name}
                      </h3>
                      <p className="text-xs font-mono text-slate-400 mt-0.5 truncate">
                        <span className="text-emerald-400">{host.username}</span>@{host.hostname}:{host.port}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Minimalist Card Footer: Only Connect button */}
                <div className="pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => openTerminalTab(host)}
                    className="w-full py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg text-xs flex items-center justify-center space-x-1.5 transition-all shadow-sm active:scale-[0.98] cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Connect</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* LIST / COLUMN VIEW */
        <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-900/60 divide-y divide-slate-800">
          <div className="px-4 py-2.5 bg-slate-900/90 text-slate-400 text-[11px] font-semibold uppercase tracking-wider flex items-center">
            <div className="w-8 shrink-0 flex items-center">
              <button
                type="button"
                role="checkbox"
                aria-checked={selectedHostIds.length === filteredHosts.length && filteredHosts.length > 0}
                onClick={selectAllFiltered}
                style={{
                  backgroundColor:
                    selectedHostIds.length === filteredHosts.length && filteredHosts.length > 0
                      ? 'var(--accent-color)'
                      : 'transparent',
                  borderColor:
                    selectedHostIds.length === filteredHosts.length && filteredHosts.length > 0
                      ? 'var(--accent-color)'
                      : 'var(--border-color)',
                }}
                className="w-4 h-4 rounded-[4px] border flex items-center justify-center transition-all hover:border-emerald-500/70 cursor-pointer shrink-0"
              >
                {selectedHostIds.length === filteredHosts.length && filteredHosts.length > 0 && (
                  <Check
                    style={{ color: 'var(--accent-text)' }}
                    className="w-3 h-3 stroke-[3]"
                  />
                )}
              </button>
            </div>
            <div className="w-44 lg:w-56 shrink-0 pr-3">Host Name</div>
            <div className="flex-1 min-w-[220px] pr-3 hidden md:block">Connection Address</div>
            <div className="w-28 lg:w-32 shrink-0 pr-3 hidden sm:block">Group</div>
            <div className="w-28 lg:w-32 shrink-0 pr-3 hidden lg:block">OS Distro</div>
            <div className="w-36 shrink-0 text-right">Actions</div>
          </div>

          {filteredHosts.map((host) => {
            const hostGroup = groups.find((g) => g.id === host.groupId);
            const isSelected = selectedHostIds.includes(host.id);

            return (
              <div
                key={host.id}
                className={`px-4 py-3 flex items-center hover:bg-slate-800/60 transition-colors text-xs ${
                  isSelected ? 'bg-slate-900/90' : ''
                }`}
              >
                <div className="w-8 shrink-0 flex items-center">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isSelected}
                    onClick={() => toggleSelectHost(host.id)}
                    style={{
                      backgroundColor: isSelected ? 'var(--accent-color)' : 'transparent',
                      borderColor: isSelected ? 'var(--accent-color)' : 'var(--border-color)',
                    }}
                    className="w-4 h-4 rounded-[4px] border flex items-center justify-center transition-all hover:border-emerald-500/70 cursor-pointer shrink-0"
                  >
                    {isSelected && (
                      <Check
                        style={{ color: 'var(--accent-text)' }}
                        className="w-3 h-3 stroke-[3]"
                      />
                    )}
                  </button>
                </div>
                <div className="w-44 lg:w-56 shrink-0 flex items-center gap-2.5 font-semibold text-white truncate pr-3">
                  <OsDistroIcon distro={host.osDistro} size={18} />
                  <span className="truncate" title={`${host.name} (${getOsLabel(host.osDistro)})`}>
                    {host.name}
                  </span>
                </div>
                <div className="flex-1 min-w-[220px] pr-3 font-mono text-slate-400 break-all hidden md:block">
                  <span className="text-emerald-400">{host.username}</span>@{host.hostname}:{host.port}
                </div>
                <div className="w-28 lg:w-32 shrink-0 pr-3 truncate hidden sm:block">
                  {hostGroup ? (
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 inline-flex items-center space-x-1 border border-slate-700/80">
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: hostGroup.color || '#10b981' }}
                      />
                      <span>{hostGroup.name}</span>
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-500 font-mono">Ungrouped</span>
                  )}
                </div>
                <div className="w-28 lg:w-32 shrink-0 pr-3 hidden lg:block">
                  {renderOsBadge(host.osDistro)}
                </div>
                <div className="w-36 shrink-0 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => openTerminalTab(host)}
                    className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded text-xs transition-colors flex items-center space-x-1 cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Connect</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyHostAddress(host)}
                    className="p-1 text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                    title="Copy SSH Address (user@host:port)"
                  >
                    {copiedHostId === host.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openDrawer('config', host)}
                    className="p-1 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                    title="Edit"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmId(host.id)}
                    className="p-1 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Save Workspace Modal */}
      {saveWsModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSelectedWorkspace}
            className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center space-x-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                <span>Save Multi-Server Workspace</span>
              </h3>
              <button
                type="button"
                onClick={() => setSaveWsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1">Workspace Name</label>
              <input
                type="text"
                required
                value={wsNameInput}
                onChange={(e) => setWsNameInput(e.target.value)}
                placeholder="e.g. Cluster Ops, Production Stack"
                className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                autoFocus
              />
              <p className="text-[10px] text-slate-500 mt-1">
                Saves configuration of {selectedHostIds.length} servers to launch together in auto-split layout.
              </p>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setSaveWsModalOpen(false)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded text-xs transition-colors"
              >
                Save Workspace
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rename Group Modal */}
      {renameTarget && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRenameGroupSubmit}
            className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center space-x-2">
                <Edit2 className="w-4 h-4 text-emerald-400" />
                <span>Rename Group</span>
              </h3>
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1">New Name</label>
              <input
                type="text"
                required
                value={renamedName}
                onChange={(e) => setRenamedName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                autoFocus
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded text-xs transition-colors"
              >
                Update Name
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Host Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-semibold text-white">Delete Server Host?</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Are you sure you want to delete this host from your encrypted vault? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteHostConfirmed(deleteConfirmId)}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-medium rounded text-xs transition-colors shadow-sm"
              >
                Delete Host
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Group Modal */}
      {showAddGroupModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateGroup}
            className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center space-x-2">
                <FolderPlus className="w-4 h-4 text-emerald-400" />
                <span>Create Host Group</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAddGroupModal(false)}
                className="p-1 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1">Group Name</label>
              <input
                type="text"
                required
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="e.g. Production Web, US-East Database"
                className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                autoFocus
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddGroupModal(false)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded text-xs transition-colors"
              >
                Save Group
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};