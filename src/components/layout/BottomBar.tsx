import React from 'react';
import {
  Home,
  Terminal,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TauriIpcService } from '../../services/tauriIpc';

export const BottomBar: React.FC = () => {
  const {
    currentView,
    setCurrentView,
    activePaneId,
    tabs,
  } = useAppStore();

  const sendKey = (keySequence: string) => {
    if (activePaneId) {
      TauriIpcService.writePty(activePaneId, keySequence).catch(() => {});
    }
  };

  const hasActiveTerminals = tabs.length > 0;

  return (
    <div className="shrink-0 flex flex-col z-30 select-none">
      {/* Mobile Virtual Keys Bar (Visible on Mobile only when inside Terminal View) */}
      {currentView === 'terminals' && (
        <div className="flex md:hidden items-center overflow-x-auto bg-slate-900 border-t border-slate-800 px-2 py-1.5 space-x-1.5 scrollbar-none text-xs">
          <button
            type="button"
            onClick={() => sendKey('\x1b')}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 font-mono font-medium shrink-0 cursor-pointer text-xs"
          >
            ESC
          </button>
          <button
            type="button"
            onClick={() => sendKey('\t')}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 font-mono font-medium shrink-0 cursor-pointer text-xs"
          >
            TAB
          </button>
          <button
            type="button"
            onClick={() => sendKey('\x03')}
            className="px-2.5 py-1.5 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-lg font-mono font-medium shrink-0 cursor-pointer text-xs"
          >
            Ctrl+C
          </button>
          <button
            type="button"
            onClick={() => sendKey('\x1a')}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 font-mono font-medium shrink-0 cursor-pointer text-xs"
          >
            Ctrl+Z
          </button>
          <button
            type="button"
            onClick={() => sendKey('|')}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 font-mono font-medium shrink-0 cursor-pointer text-xs"
          >
            |
          </button>
          <button
            type="button"
            onClick={() => sendKey('/')}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 font-mono font-medium shrink-0 cursor-pointer text-xs"
          >
            /
          </button>
          <button
            type="button"
            onClick={() => sendKey('-')}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 font-mono font-medium shrink-0 cursor-pointer text-xs"
          >
            -
          </button>
          <button
            type="button"
            onClick={() => sendKey('~')}
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 font-mono font-medium shrink-0 cursor-pointer text-xs"
          >
            ~
          </button>
          <button
            type="button"
            onClick={() => sendKey('\r')}
            className="px-2.5 py-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-lg font-mono font-medium shrink-0 cursor-pointer text-xs flex items-center space-x-1"
          >
            <CornerDownLeft className="w-3.5 h-3.5" />
            <span>Enter</span>
          </button>
          <div className="h-4 w-[1px] bg-slate-800 mx-1 shrink-0" />
          <button
            type="button"
            onClick={() => sendKey('\x1b[A')}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 shrink-0 cursor-pointer"
            title="Arrow Up"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => sendKey('\x1b[B')}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 shrink-0 cursor-pointer"
            title="Arrow Down"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => sendKey('\x1b[D')}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 shrink-0 cursor-pointer"
            title="Arrow Left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => sendKey('\x1b[C')}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-lg text-slate-200 shrink-0 cursor-pointer"
            title="Arrow Right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar: ONLY appears when there are active terminals! */}
      {hasActiveTerminals && (
        <nav className="flex md:hidden items-center justify-around bg-slate-950 border-t border-slate-800/80 px-4 py-2 safe-bottom">
          {/* 1. Home / Main Menu */}
          <button
            type="button"
            onClick={() => setCurrentView('hosts')}
            className={`flex-1 flex items-center justify-center space-x-2 py-2 px-3 rounded-xl transition-all cursor-pointer ${
              currentView !== 'terminals'
                ? 'text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 font-semibold'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Home className="w-4 h-4" />
            <span className="text-xs font-medium">Home</span>
          </button>

          <div className="w-2" />

          {/* 2. Active Terminal */}
          <button
            type="button"
            onClick={() => setCurrentView('terminals')}
            className={`flex-1 flex items-center justify-center space-x-2 py-2 px-3 rounded-xl transition-all cursor-pointer ${
              currentView === 'terminals'
                ? 'text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 font-semibold'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <div className="relative">
              <Terminal className="w-4 h-4" />
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <span className="text-xs font-medium">Active Terminal ({tabs.length})</span>
          </button>
        </nav>
      )}
    </div>
  );
};
