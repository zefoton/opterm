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
import { useIsMobile } from '../../hooks/useIsMobile';
import { TauriIpcService } from '../../services/tauriIpc';

export const BottomBar: React.FC = () => {
  const isMobile = useIsMobile();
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

  if (!isMobile) {
    return null;
  }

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

      {/* Mobile Bottom Navigation Bar: Always visible on Mobile (Home, Active Terminal if open, Settings) */}
      {isMobile && (
        <nav className="flex md:hidden items-center justify-around bg-slate-950 border-t border-slate-800/80 px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          {/* 1. Home */}
          <button
            type="button"
            onClick={() => setCurrentView('hosts')}
            className={`flex-1 flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl transition-all cursor-pointer ${
              currentView === 'hosts'
                ? 'text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 font-semibold'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Home className="w-4 h-4" />
            <span className="text-xs font-medium">Home</span>
          </button>

          {/* 2. Active Terminal (Only if tabs exist) */}
          {hasActiveTerminals && (
            <>
              <div className="w-2" />
              <button
                type="button"
                onClick={() => setCurrentView('terminals')}
                className={`flex-1 flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl transition-all cursor-pointer ${
                  currentView === 'terminals'
                    ? 'text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 font-semibold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <div className="relative">
                  <Terminal className="w-4 h-4" />
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <span className="text-xs font-medium">Terminal ({tabs.length})</span>
              </button>
            </>
          )}

          <div className="w-2" />

          {/* 3. Settings */}
          <button
            type="button"
            onClick={() => setCurrentView('settings')}
            className={`flex-1 flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl transition-all cursor-pointer ${
              currentView === 'settings'
                ? 'text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 font-semibold'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <span className="text-xs font-medium">Settings</span>
          </button>
        </nav>
      )}
    </div>
  );
};
