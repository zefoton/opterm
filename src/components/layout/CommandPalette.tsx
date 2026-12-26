import React, { useState, useEffect, useRef } from 'react';
import {
  Server,
  Code2,
  Terminal,
  FolderSync,
  KeyRound,
  Network,
  Activity,
  Settings,
  Sparkles,
  X,
  LucideIcon,
  Monitor,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TauriIpcService } from '../../services/tauriIpc';
import logoImg from '../../assets/logo.png';

interface PaletteItem {
  id: string;
  type: 'host' | 'snippet' | 'view';
  title: string;
  subtitle: string;
  icon: LucideIcon;
  action: () => void;
}

export const CommandPalette: React.FC = () => {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    hosts,
    snippets,
    openTerminalTab,
    setCurrentView,
    openDrawer,
    activePaneId,
  } = useAppStore();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [commandPaletteOpen]);

  if (!commandPaletteOpen) return null;

  // Build searchable items
  const items: PaletteItem[] = [
    // Local Shell Action
    {
      id: 'action-local-shell',
      type: 'view' as const,
      title: 'Launch Local Shell (PowerShell / OS)',
      subtitle: 'Open instant local workstation terminal session',
      icon: Monitor,
      action: () => {
        useAppStore.getState().openLocalTerminal();
        setCommandPaletteOpen(false);
      },
    },

    // Hosts
    ...hosts.map((h) => ({
      id: `host-${h.id}`,
      type: 'host' as const,
      title: `Connect to ${h.name}`,
      subtitle: `${h.username}@${h.hostname}:${h.port}`,
      icon: Server,
      action: () => {
        openTerminalTab(h);
        setCommandPaletteOpen(false);
      },
    })),

    // Snippets
    ...snippets.map((s) => ({
      id: `snippet-${s.id}`,
      type: 'snippet' as const,
      title: `Run Snippet: ${s.title}`,
      subtitle: s.command,
      icon: Code2,
      action: async () => {
        if (activePaneId) {
          setCurrentView('terminals');
          await TauriIpcService.writePty(activePaneId, `${s.command}\r`);
        }
        setCommandPaletteOpen(false);
      },
    })),

    // Views & Navigations
    {
      id: 'view-terminals',
      type: 'view',
      title: 'Navigate: Active Terminals',
      subtitle: 'Switch to split panes workspace',
      icon: Terminal,
      action: () => {
        setCurrentView('terminals');
        setCommandPaletteOpen(false);
      },
    },
    {
      id: 'view-sftp',
      type: 'view',
      title: 'Navigate: SFTP File Manager',
      subtitle: 'Browse and transfer remote files',
      icon: FolderSync,
      action: () => {
        setCurrentView('sftp');
        setCommandPaletteOpen(false);
      },
    },
    {
      id: 'view-net_tools',
      type: 'view',
      title: 'Navigate: Network Diagnostic Tools',
      subtitle: 'Ping, Traceroute, Port Scanner, DNS lookup',
      icon: Activity,
      action: () => {
        setCurrentView('net_tools');
        setCommandPaletteOpen(false);
      },
    },
    {
      id: 'view-keys',
      type: 'view',
      title: 'Navigate: Keychain & SSH Keys',
      subtitle: 'Manage Ed25519 and RSA keys',
      icon: KeyRound,
      action: () => {
        setCurrentView('keys');
        setCommandPaletteOpen(false);
      },
    },
    {
      id: 'view-forwards',
      type: 'view',
      title: 'Navigate: Port Forwarding Rules',
      subtitle: 'Local and remote SSH tunnels',
      icon: Network,
      action: () => {
        setCurrentView('forwards');
        setCommandPaletteOpen(false);
      },
    },
    {
      id: 'view-workspaces',
      type: 'view',
      title: 'Navigate: Multi-Server Workspaces',
      subtitle: 'Launch saved split-pane server groups',
      icon: Layers,
      action: () => {
        setCurrentView('workspaces');
        setCommandPaletteOpen(false);
      },
    },
    {
      id: 'view-linked_devices',
      type: 'view',
      title: 'Navigate: Linked Devices & Sync',
      subtitle: 'Check connected devices, status & sync vault',
      icon: FolderSync,
      action: () => {
        setCurrentView('linked_devices');
        setCommandPaletteOpen(false);
      },
    },
    {
      id: 'view-snippets',
      type: 'view',
      title: 'Navigate: Command Snippets',
      subtitle: 'Manage reusable shell commands & scripts',
      icon: Code2,
      action: () => {
        setCurrentView('snippets');
        setCommandPaletteOpen(false);
      },
    },
    {
      id: 'view-known-hosts',
      type: 'view',
      title: 'Navigate: Known Hosts',
      subtitle: 'Inspect verified SSH host fingerprints',
      icon: ShieldCheck,
      action: () => {
        setCurrentView('known_hosts');
        setCommandPaletteOpen(false);
      },
    },
    {
      id: 'action-ai',
      type: 'view',
      title: 'Open OpTerm Assistant',
      subtitle: 'Diagnose servers and generate commands',
      icon: Sparkles,
      action: () => {
        openDrawer('ai');
        setCommandPaletteOpen(false);
      },
    },
    {
      id: 'action-settings',
      type: 'view',
      title: 'Open Preferences & Settings',
      subtitle: 'Configure AI models, terminal fonts, and shortcuts',
      icon: Settings,
      action: () => {
        setCurrentView('settings');
        setCommandPaletteOpen(false);
      },
    },
  ];

  const filteredItems = items.filter(
    (item) =>
      item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.subtitle.toLowerCase().includes(query.toLowerCase())
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredItems.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev <= 0 ? filteredItems.length - 1 : prev - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        filteredItems[selectedIndex].action();
      }
    } else if (e.key === 'Escape') {
      setCommandPaletteOpen(false);
    }
  };

  return (
    <div
      onClick={() => setCommandPaletteOpen(false)}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-start justify-center pt-24 p-4 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-100"
      >
        {/* Search Input Box */}
        <div className="p-3 border-b border-slate-800 flex items-center space-x-3 bg-slate-950/80">
          <img src={logoImg} alt="OpTerm" className="w-4 h-4 object-contain drop-shadow-[0_0_6px_rgba(16,185,129,0.5)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a host, snippet, view, or command..."
            className="w-full bg-transparent border-none text-xs text-white placeholder-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            className="p-1 text-slate-500 hover:text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-1.5 space-y-1">
          {filteredItems.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No matching hosts, snippets, or actions found.
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIndex;

              return (
                <div
                  key={item.id}
                  onClick={item.action}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`px-3 py-2 rounded-lg cursor-pointer flex items-center justify-between text-xs transition-colors ${
                    isSelected
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-300 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 truncate">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-emerald-400' : 'text-slate-500'
                      }`}
                    />
                    <div className="flex flex-col truncate">
                      <span className="font-medium text-white truncate">{item.title}</span>
                      <span className="text-[10px] text-slate-400 font-mono truncate">
                        {item.subtitle}
                      </span>
                    </div>
                  </div>

                  <span className="text-[9px] uppercase font-bold text-slate-500 px-1.5 py-0.5 rounded bg-slate-950/60 border border-slate-800">
                    {item.type}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-3 py-2 border-t border-slate-800/80 bg-slate-950/60 text-[10px] text-slate-500 flex items-center justify-between">
          <span>Navigate with ↑ ↓ · Press Enter to execute</span>
          <kbd className="font-mono text-slate-400">Esc to close</kbd>
        </div>
      </div>
    </div>
  );
};
