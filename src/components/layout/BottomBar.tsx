import React from 'react';
import {
  Server,
  Terminal,
  FolderGit2,
  KeyRound,
  ArrowRightLeft,
  Activity,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TauriIpcService } from '../../services/tauriIpc';
import type { AppView } from '../../types';

export const BottomBar: React.FC = () => {
  const {
    currentView,
    setCurrentView,
    activePaneId,
  } = useAppStore();

  const sendKey = (keySequence: string) => {
    if (activePaneId) {
      TauriIpcService.writePty(activePaneId, keySequence).catch(() => {});
    }
  };

  const mobileNavItems: {
    id: AppView;
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'hosts', label: 'Hosts', icon: Server },
    { id: 'terminals', label: 'Terminal', icon: Terminal },
    { id: 'sftp', label: 'SFTP', icon: FolderGit2 },
    { id: 'keys', label: 'Keychain', icon: KeyRound },
    { id: 'forwards', label: 'Tunnels', icon: ArrowRightLeft },
    { id: 'net_tools', label: 'Tools', icon: Activity },
  ];

  return (
    <div className="shrink-0 flex flex-col z-30 select-none">
      {/* Mobile Virtual Keys Bar (Visible only on Mobile < 768px when in Terminal View) */}
      {currentView === 'terminals' && (
        <div className="flex md:hidden items-center overflow-x-auto bg-slate-900 border-t border-slate-800 px-2 py-1.5 space-x-1.5 scrollbar-none text-xs">
          <button
            type="button"
            onClick={() => sendKey('\x1b')}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 font-mono font-medium shrink-0 cursor-pointer"
          >
            ESC
          </button>
          <button
            type="button"
            onClick={() => sendKey('\t')}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 font-mono font-medium shrink-0 cursor-pointer"
          >
            TAB
          </button>
          <button
            type="button"
            onClick={() => sendKey('\x03')}
            className="px-2.5 py-1 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-lg font-mono font-medium shrink-0 cursor-pointer"
          >
            Ctrl+C
          </button>
          <button
            type="button"
            onClick={() => sendKey('\x1a')}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 font-mono font-medium shrink-0 cursor-pointer"
          >
            Ctrl+Z
          </button>
          <button
            type="button"
            onClick={() => sendKey('|')}
            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 font-mono font-medium shrink-0 cursor-pointer"
          >
            |
          </button>
          <button
            type="button"
            onClick={() => sendKey('/')}
            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 font-mono font-medium shrink-0 cursor-pointer"
          >
            /
          </button>
          <button
            type="button"
            onClick={() => sendKey('-')}
            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 font-mono font-medium shrink-0 cursor-pointer"
          >
            -
          </button>
          <button
            type="button"
            onClick={() => sendKey('~')}
            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 font-mono font-medium shrink-0 cursor-pointer"
          >
            ~
          </button>
          <div className="h-4 w-[1px] bg-slate-800 mx-1 shrink-0" />
          <button
            type="button"
            onClick={() => sendKey('\x1b[A')}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 shrink-0 cursor-pointer"
            title="Arrow Up"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => sendKey('\x1b[B')}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 shrink-0 cursor-pointer"
            title="Arrow Down"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => sendKey('\x1b[D')}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 shrink-0 cursor-pointer"
            title="Arrow Left"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => sendKey('\x1b[C')}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 shrink-0 cursor-pointer"
            title="Arrow Right"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (Visible only on Mobile < 768px) */}
      <nav className="flex md:hidden items-center justify-around bg-slate-950 border-t border-slate-800/80 px-2 py-2">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrentView(item.id)}
              className={`flex flex-col items-center justify-center space-y-1 py-1 px-2 rounded-xl transition-colors cursor-pointer ${
                isActive
                  ? 'text-emerald-400 bg-emerald-500/10'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
