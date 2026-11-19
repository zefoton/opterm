import React from 'react';
import {
  Server,
  Terminal,
  FolderGit2,
  KeyRound,
  Code2,
  ArrowRightLeft,
  Activity,
  ShieldCheck,
  MonitorSmartphone,
  ChevronRight,
  Settings,
  Sparkles,
  Plus,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { AppView } from '../../types';
import appLogo from '../../assets/logo.png';

interface MenuOption {
  id: AppView;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
  badge?: string | number;
  badgeColor?: string;
}

export const MobileHomeView: React.FC = () => {
  const {
    setCurrentView,
    hosts,
    tabs,
    keys,
    snippets,
    forwards,
    openLocalTerminal,
    openDrawer,
    setSettingsModalOpen,
  } = useAppStore();

  const options: MenuOption[] = [
    {
      id: 'hosts',
      title: 'Hosts & Servers',
      subtitle: `${hosts.length} saved host${hosts.length === 1 ? '' : 's'}`,
      icon: Server,
      badge: hosts.length,
      badgeColor: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
    },
    {
      id: 'terminals',
      title: 'Active Terminals',
      subtitle: tabs.length > 0 ? `${tabs.length} live session${tabs.length === 1 ? '' : 's'}` : 'No active terminal',
      icon: Terminal,
      badge: tabs.length > 0 ? tabs.length : undefined,
      badgeColor: 'bg-emerald-500 text-slate-950 font-bold',
    },
    {
      id: 'sftp',
      title: 'SFTP File Manager',
      subtitle: 'Upload, download & browse server files',
      icon: FolderGit2,
    },
    {
      id: 'keys',
      title: 'SSH Keychain',
      subtitle: `${keys.length} cryptographic key${keys.length === 1 ? '' : 's'}`,
      icon: KeyRound,
      badge: keys.length > 0 ? keys.length : undefined,
      badgeColor: 'bg-slate-800 text-slate-300 border border-slate-700',
    },
    {
      id: 'snippets',
      title: 'Command Snippets',
      subtitle: `${snippets.length} saved command snippet${snippets.length === 1 ? '' : 's'}`,
      icon: Code2,
      badge: snippets.length > 0 ? snippets.length : undefined,
      badgeColor: 'bg-slate-800 text-slate-300 border border-slate-700',
    },
    {
      id: 'forwards',
      title: 'Port Forwarding',
      subtitle: `${forwards.length} tunnel rule${forwards.length === 1 ? '' : 's'}`,
      icon: ArrowRightLeft,
      badge: forwards.filter((f) => f.active).length > 0
        ? `${forwards.filter((f) => f.active).length} active`
        : undefined,
      badgeColor: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
    },
    {
      id: 'net_tools',
      title: 'Network Diagnostics',
      subtitle: 'Ping, Traceroute, DNS & Speedtest',
      icon: Activity,
    },
    {
      id: 'known_hosts',
      title: 'Known Hosts & MITM',
      subtitle: 'Public key fingerprint protection',
      icon: ShieldCheck,
    },
    {
      id: 'devices',
      title: 'Device Sync',
      subtitle: 'Pair with desktop & peer devices',
      icon: MonitorSmartphone,
    },
  ];

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 text-slate-100 overflow-y-auto select-none p-4 pb-12">
      {/* OpTerm Brand Banner */}
      <div className="flex items-center justify-between p-4 mb-4 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-900/60 border border-slate-800/90 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center p-2 shadow-inner shrink-0">
            <img src={appLogo} alt="OpTerm" className="w-full h-full object-contain drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold text-white tracking-wide">OpTerm</h1>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono font-medium">Mobile</span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">by Bezn Technologies</p>
          </div>
        </div>

        <div className="flex items-center space-x-1.5">
          <button
            type="button"
            onClick={() => openDrawer('ai')}
            className="p-2.5 rounded-xl bg-slate-800/80 text-emerald-400 hover:bg-slate-800 active:scale-95 transition-all border border-slate-700/60"
            title="OpTerm AI"
          >
            <Sparkles className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSettingsModalOpen(true)}
            className="p-2.5 rounded-xl bg-slate-800/80 text-slate-300 hover:bg-slate-800 active:scale-95 transition-all border border-slate-700/60"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Actions Row */}
      <div className="grid grid-cols-2 gap-2.5 mb-5">
        <button
          type="button"
          onClick={() => openDrawer('config', null)}
          className="flex items-center space-x-2.5 p-3.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 active:scale-[0.98] transition-all shadow-md cursor-pointer"
        >
          <div className="w-6 h-6 rounded-lg bg-slate-950/20 flex items-center justify-center">
            <Plus className="w-4 h-4 text-slate-950 stroke-[3]" />
          </div>
          <span className="text-left font-semibold">New Host</span>
        </button>

        <button
          type="button"
          onClick={() => openLocalTerminal()}
          className="flex items-center space-x-2.5 p-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-100 border border-slate-800 font-semibold text-xs active:scale-[0.98] transition-all shadow-sm cursor-pointer"
        >
          <div className="w-6 h-6 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <span className="text-left">Local Shell</span>
        </button>
      </div>

      {/* Menu Header */}
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Main Navigation</span>
        <span className="text-[11px] text-slate-500 font-mono">Select a category</span>
      </div>

      {/* Primary Navigation List */}
      <div className="space-y-2">
        {options.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrentView(item.id)}
              className="w-full flex items-center justify-between p-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-900 active:bg-slate-850 border border-slate-800/90 hover:border-slate-700/80 transition-all shadow-sm active:scale-[0.99] cursor-pointer text-left group"
            >
              <div className="flex items-center space-x-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800/90 flex items-center justify-center group-hover:border-emerald-500/40 group-hover:text-emerald-400 transition-colors shrink-0">
                  <Icon className="w-5 h-5 text-slate-300 group-hover:text-emerald-400 transition-colors" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-white group-hover:text-emerald-300 transition-colors truncate">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">{item.subtitle}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2 shrink-0 ml-2">
                {item.badge !== undefined && (
                  <span className={`text-[11px] px-2 py-0.5 rounded-full font-mono ${item.badgeColor || 'bg-slate-800 text-slate-300'}`}>
                    {item.badge}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
