import React from 'react';
import {
  Server,
  Terminal,
  FolderGit2,
  KeyRound,
  Code2,
  ArrowRightLeft,
  ShieldCheck,
  Activity,
  Settings,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { AppView } from '../../types';

export const Sidebar: React.FC = () => {
  const { currentView, setCurrentView } = useAppStore();

  const navItems: {
    id: AppView;
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
      { id: 'hosts', label: 'Hosts & Groups', icon: Server },
      { id: 'terminals', label: 'Active Terminal', icon: Terminal },
      { id: 'sftp', label: 'SFTP Manager', icon: FolderGit2 },
      { id: 'keys', label: 'SSH Keychain', icon: KeyRound },
      { id: 'snippets', label: 'Command Snippets', icon: Code2 },
      { id: 'forwards', label: 'Port Forwarding', icon: ArrowRightLeft },
      { id: 'net_tools', label: 'Network Tools', icon: Activity },
      { id: 'known_hosts', label: 'Known Hosts', icon: ShieldCheck },
    ];

  return (
    <aside
      style={{
        backgroundColor: 'var(--bg-app)',
      }}
      className="w-11 min-w-[44px] hidden md:flex flex-col items-center py-2.5 select-none shrink-0 z-20"
    >
      <nav className="flex flex-col items-center space-y-1.5 w-full px-1.5 flex-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrentView(item.id)}
              title={item.label}
              aria-label={item.label}
              className={`relative group w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-150 cursor-pointer ${isActive
                ? 'bg-slate-800 text-emerald-400 shadow-sm border border-slate-700/80'
                : 'text-slate-400 hover:bg-slate-900/80 hover:text-white border border-transparent'
                }`}
            >
              {/* Left active indicator pill */}
              {isActive && (
                <span className="absolute -left-1.5 w-1 h-4 rounded-r-full bg-emerald-400" />
              )}

              <Icon
                className={`w-4 h-4 transition-transform duration-150 group-hover:scale-105 ${isActive ? 'text-emerald-400' : ''
                  }`}
              />

              {/* Hover Tooltip */}
              <span className="pointer-events-none fixed left-12 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 text-white text-xs font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-xl z-50">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Dedicated Settings Button at bottom */}
      <div className="w-full px-1.5 pt-2 border-t border-slate-800/80 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setCurrentView('settings')}
          title="Preferences & Settings (Ctrl+,)"
          aria-label="Preferences & Settings"
          className={`relative group w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-150 cursor-pointer ${currentView === 'settings'
            ? 'bg-slate-800 text-emerald-400 shadow-sm border border-slate-700/80'
            : 'text-slate-400 hover:bg-slate-900/80 hover:text-white border border-transparent'
            }`}
        >
          {currentView === 'settings' && (
            <span className="absolute -left-1.5 w-1 h-4 rounded-r-full bg-emerald-400" />
          )}
          <Settings className={`w-4 h-4 transition-transform duration-150 group-hover:rotate-45 ${currentView === 'settings' ? 'text-emerald-400' : ''}`} />
          <span className="pointer-events-none fixed left-12 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 text-white text-xs font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-xl z-50">
            Settings (Ctrl+,)
          </span>
        </button>
      </div>
    </aside>
  );
};
