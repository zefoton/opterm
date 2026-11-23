import React, { useEffect, useState, useRef } from 'react';
import {
  Sparkles,
  Settings,
  Minus,
  Square,
  Copy,
  X,
  ChevronDown,
  Maximize2,
  Terminal,
  Command,
  Power,
  Plus,
  Radio,
  Server,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TauriIpcService } from '../../services/tauriIpc';
import { OsDistroIcon } from '../common/OsDistroIcon';
import { DistroType, TerminalTab } from '../../types';
import { useIsMobile } from '../../hooks/useIsMobile';
import appLogo from '../../assets/logo.png';

export const TitleBar: React.FC = () => {
  const isMobile = useIsMobile();
  const {
    contextualDrawer,
    openDrawer,
    closeDrawer,
    setDrawerTab,
    openSettingsTab,
    setCommandPaletteOpen,
    tabs,
    hosts,
    activeTabId,
    setActiveTabId,
    closeTerminalTab,
    openTerminalTab,
    openLocalTerminal,
    currentView,
    broadcastInput,
    setBroadcastInput,
    updateInfo,
  } = useAppStore();

  const [isMaximized, setIsMaximized] = useState(false);
  const [logoMenuOpen, setLogoMenuOpen] = useState(false);
  const [newTabMenuOpen, setNewTabMenuOpen] = useState(false);

  const logoMenuRef = useRef<HTMLDivElement>(null);
  const newTabMenuRef = useRef<HTMLDivElement>(null);
  const tabsScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    const checkMax = async () => {
      try {
        const max = await TauriIpcService.isWindowMaximized();
        if (mounted) setIsMaximized(max);
      } catch {
        // Fallback in web mode
      }
    };
    checkMax();
    window.addEventListener('resize', checkMax);
    return () => {
      mounted = false;
      window.removeEventListener('resize', checkMax);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (logoMenuRef.current && !logoMenuRef.current.contains(e.target as Node)) {
        setLogoMenuOpen(false);
      }
      if (newTabMenuRef.current && !newTabMenuRef.current.contains(e.target as Node)) {
        setNewTabMenuOpen(false);
      }
    };
    if (logoMenuOpen || newTabMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [logoMenuOpen, newTabMenuOpen]);

  const handleToggleAi = () => {
    if (contextualDrawer.isOpen && contextualDrawer.activeTab === 'ai') {
      closeDrawer();
    } else if (contextualDrawer.isOpen) {
      setDrawerTab('ai');
    } else {
      openDrawer('ai');
    }
  };

  const handleMinimize = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await TauriIpcService.minimizeWindow();
  };

  const handleMaximize = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await TauriIpcService.maximizeWindow();
    const max = await TauriIpcService.isWindowMaximized();
    setIsMaximized(max);
  };

  const handleClose = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await TauriIpcService.closeWindow();
  };

  const handleToggleFullscreen = async () => {
    setLogoMenuOpen(false);
    try {
      await TauriIpcService.toggleFullscreen();
    } catch (err) {
      console.error('Toggle fullscreen error:', err);
    }
  };

  const handleStartDrag = async (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('input') || target.closest('[data-no-drag]')) {
      return;
    }
    if (e.detail === 2) {
      await handleMaximize(e);
      return;
    }
    try {
      if (typeof window !== 'undefined' && window.__TAURI_INTERNALS__) {
        const { getCurrentWindow } = await import('@tauri-apps/api/window');
        await getCurrentWindow().startDragging();
      }
    } catch {
      // Ignore in web mode
    }
  };

  const handleWheelScroll = (e: React.WheelEvent<HTMLDivElement>) => {
    if (tabsScrollRef.current && e.deltaY !== 0) {
      tabsScrollRef.current.scrollLeft += e.deltaY;
    }
  };

  const getTabDistro = (tab: TerminalTab): DistroType | 'local' | 'workspace' => {
    if (tab.rootNode.type !== 'leaf') {
      return 'workspace';
    }
    const hid = tab.rootNode.hostId || '';
    if (!hid || hid === 'host-local' || hid === 'local' || hid.startsWith('local-')) {
      return 'local';
    }
    const found = hosts.find((h) => h.id === hid);
    return found?.osDistro || 'linux';
  };

  const isAiOpen = contextualDrawer.isOpen && contextualDrawer.activeTab === 'ai';

  if (isMobile) {
    return (
      <header
        style={{
          backgroundColor: 'var(--bg-app)',
        }}
        className="pt-[env(safe-area-inset-top,28px)] h-auto pb-1 flex items-center justify-between px-3 select-none shrink-0 z-40 border-b border-slate-900"
      >
        <div className="flex items-center gap-2 py-1.5">
          <img
            src={appLogo}
            alt="OpTerm Logo"
            className="w-5 h-5 object-contain rounded shrink-0"
          />
          <span className="font-bold text-sm tracking-wide text-white">OpTerm</span>
        </div>
      </header>
    );
  }

  return (
    <header
      data-tauri-drag-region
      onMouseDown={handleStartDrag}
      style={{
        backgroundColor: 'var(--bg-app)',
      }}
      className="h-10 flex items-center justify-between px-2.5 select-none shrink-0 z-40"
    >
      {/* Left Section: Interactive Logo Menu + Thin Vertical Divider */}
      <div className="flex items-center shrink-0" data-tauri-drag-region>
        <div className="relative" ref={logoMenuRef} data-no-drag>
          <button
            type="button"
            onClick={() => setLogoMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-slate-800/80 transition-colors group cursor-pointer"
            title="OpTerm Application Menu"
          >
            <img
              src={appLogo}
              alt="OpTerm Logo"
              className="w-4 h-4 object-contain rounded shrink-0"
            />
            <span className="font-semibold text-xs tracking-wide text-white">OpTerm</span>
            <ChevronDown className="w-3 h-3 text-slate-400 group-hover:text-white transition-colors" />
          </button>

          {logoMenuOpen && (
            <div className="absolute left-0 top-full mt-1.5 w-48 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-1 z-50 text-xs">
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="w-full flex items-center justify-between px-3 py-1.5 text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span className="flex items-center space-x-2">
                  <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
                  <span>Toggle Fullscreen</span>
                </span>
                <span className="text-[10px] font-mono text-slate-400">F11</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogoMenuOpen(false);
                  openLocalTerminal();
                }}
                className="w-full flex items-center justify-between px-3 py-1.5 text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span className="flex items-center space-x-2">
                  <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                  <span>New Local Terminal</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogoMenuOpen(false);
                  setCommandPaletteOpen(true);
                }}
                className="w-full flex items-center justify-between px-3 py-1.5 text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span className="flex items-center space-x-2">
                  <Command className="w-3.5 h-3.5 text-slate-400" />
                  <span>Command Palette</span>
                </span>
                <span className="text-[10px] font-mono text-slate-400">Ctrl+K</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogoMenuOpen(false);
                  openSettingsTab();
                }}
                className="w-full flex items-center justify-between px-3 py-1.5 text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span className="flex items-center space-x-2">
                  <Settings className="w-3.5 h-3.5 text-slate-400" />
                  <span>Preferences</span>
                </span>
                <span className="text-[10px] font-mono text-slate-400">Ctrl+,</span>
              </button>
              <div className="my-1 border-t border-slate-800" />
              <button
                type="button"
                onClick={handleClose}
                className="w-full flex items-center justify-between px-3 py-1.5 text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
              >
                <span className="flex items-center space-x-2">
                  <Power className="w-3.5 h-3.5" />
                  <span>Exit OpTerm</span>
                </span>
                <span className="text-[10px] font-mono text-rose-400/70">Alt+F4</span>
              </button>
            </div>
          )}
        </div>

        {/* Thin Vertical Divider */}
        <div
          style={{ backgroundColor: 'var(--border-color)' }}
          className="h-4 w-[1px] mx-2 shrink-0"
        />
      </div>

      {/* Center Section: Full-Width Theme-Aware Scrollable Terminal Tabs */}
      <div
        className="flex-1 min-w-0 flex items-center h-full gap-1.5"
        data-tauri-drag-region
      >
        <div
          ref={tabsScrollRef}
          onWheel={handleWheelScroll}
          data-tauri-drag-region
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar whitespace-nowrap max-w-full py-1"
        >
          {tabs.map((tab) => {
            const isTabActiveInTerminalView =
              activeTabId === tab.id && currentView === 'terminals';
            const isTabSelectedInBackground =
              activeTabId === tab.id && currentView !== 'terminals';
            const distro = getTabDistro(tab);

            return (
              <div
                key={tab.id}
                data-no-drag
                onClick={() => setActiveTabId(tab.id)}
                style={{
                  backgroundColor: isTabActiveInTerminalView
                    ? 'var(--bg-card)'
                    : isTabSelectedInBackground
                    ? 'var(--bg-card)'
                    : 'transparent',
                  borderColor: isTabActiveInTerminalView
                    ? 'var(--border-color)'
                    : isTabSelectedInBackground
                    ? 'var(--border-color)'
                    : 'transparent',
                  color: isTabActiveInTerminalView
                    ? 'var(--text-main)'
                    : 'var(--text-muted)',
                  opacity: isTabSelectedInBackground ? 0.85 : 1,
                }}
                className={`group h-[30px] flex items-center gap-2 px-3 rounded-[8px] text-xs font-medium cursor-pointer transition-all flex-shrink-0 border ${
                  isTabActiveInTerminalView
                    ? 'shadow-sm'
                    : 'hover:bg-slate-900/70 hover:text-white'
                }`}
                title={tab.isSettings ? 'Preferences & Settings' : `${tab.title} — Click to switch to terminal session`}
              >
                {tab.isSettings ? (
                  <Settings className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <OsDistroIcon distro={distro} size={15} showOnlineDot={true} />
                )}
                <span className="truncate max-w-[150px] tracking-tight">{tab.title}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeTerminalTab(tab.id);
                  }}
                  className="w-4 h-4 flex items-center justify-center rounded opacity-60 group-hover:opacity-100 hover:bg-slate-800 hover:text-rose-400 transition-all ml-0.5 cursor-pointer"
                  title="Close Tab (Ctrl+W)"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Quick Open Server / Local Terminal Button (+) */}
        <div className="relative shrink-0" ref={newTabMenuRef} data-no-drag>
          <button
            type="button"
            onClick={() => setNewTabMenuOpen((prev) => !prev)}
            className="flex items-center justify-center w-[28px] h-[28px] rounded-[8px] text-slate-400 hover:text-emerald-400 hover:bg-slate-900 border border-transparent hover:border-slate-800 transition-colors cursor-pointer"
            title="Open New Terminal Tab"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          {newTabMenuOpen && (
            <div className="absolute left-0 top-full mt-1.5 w-64 max-h-80 overflow-y-auto bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-1.5 z-50 divide-y divide-slate-800">
              <div className="px-1.5 pb-1">
                <button
                  type="button"
                  onClick={() => {
                    setNewTabMenuOpen(false);
                    openLocalTerminal();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <OsDistroIcon distro="local" size={18} />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-white truncate">
                      Local Shell
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 truncate">
                      Workstation PowerShell / Bash
                    </div>
                  </div>
                </button>
              </div>

              <div className="px-1.5 py-1 space-y-0.5">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Saved Servers ({hosts.length})
                </div>
                {hosts.length === 0 ? (
                  <div className="px-2.5 py-3 text-center text-[11px] text-slate-400">
                    No saved server hosts yet
                  </div>
                ) : (
                  hosts.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        setNewTabMenuOpen(false);
                        openTerminalTab(h);
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-800 transition-colors group cursor-pointer"
                    >
                      <OsDistroIcon distro={h.osDistro} size={17} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-white group-hover:text-emerald-400 transition-colors truncate">
                          {h.name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          {h.username}@{h.hostname}:{h.port}
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>

              <div className="px-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setNewTabMenuOpen(false);
                    openDrawer('config', null);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-emerald-400 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                >
                  <Server className="w-3.5 h-3.5" />
                  <span>Add Server Host...</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Drag spacer filling remaining width */}
        <div className="flex-1 h-full min-w-[16px]" data-tauri-drag-region />
      </div>

      {/* Right Section: Broadcast Icon -> OpTerm Assistant Icon -> Settings Icon -> | -> Minimize, Maximize, Close */}
      <div className="flex items-center shrink-0 space-x-1" data-no-drag>
        {/* 1. Broadcast Input Icon-Only Button */}
        <button
          type="button"
          onClick={() => setBroadcastInput(!broadcastInput)}
          className={`relative p-1.5 rounded-lg border transition-all cursor-pointer ${
            broadcastInput
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 shadow-sm'
              : 'bg-transparent border-transparent text-slate-400 hover:text-white hover:bg-slate-800/80'
          }`}
          title="Broadcast Input"
          aria-label="Broadcast Input"
        >
          <Radio className={`w-3.5 h-3.5 ${broadcastInput ? 'animate-pulse text-amber-400' : ''}`} />
          {broadcastInput && (
            <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-400" />
          )}
        </button>

        {/* 2. OpTerm Assistant Icon-Only Button */}
        <button
          type="button"
          onClick={handleToggleAi}
          className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
            isAiOpen
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 shadow-sm'
              : 'bg-transparent border-transparent text-slate-400 hover:text-emerald-400 hover:bg-slate-800/80'
          }`}
          title="OpTerm Assistant (Ctrl+B)"
          aria-label="OpTerm Assistant"
        >
          <Sparkles className="w-3.5 h-3.5" />
        </button>

        {/* 3. Preferences / Settings Gear Icon */}
        <button
          type="button"
          onClick={() => openSettingsTab()}
          className="relative p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
          title={
            updateInfo?.hasUpdate
              ? `Update Available (v${updateInfo.latestVersion}) — Preferences (Ctrl+,)`
              : 'Preferences & Settings (Ctrl+,)'
          }
          aria-label="Preferences & Settings"
        >
          <Settings className="w-3.5 h-3.5" />
          {updateInfo?.hasUpdate && (
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-slate-950 animate-pulse" />
          )}
        </button>

        {/* 4. Thin Vertical Divider */}
        <div
          style={{ backgroundColor: 'var(--border-color)' }}
          className="hidden sm:block h-4 w-[1px] mx-1.5 shrink-0"
        />

        {/* 5. Native Window Controls (-, □, ×) */}
        <div className="hidden sm:flex items-center">
          <button
            type="button"
            onClick={handleMinimize}
            className="h-7 w-8 flex items-center justify-center rounded-md hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Minimize"
            aria-label="Minimize Window"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleMaximize}
            className="h-7 w-8 flex items-center justify-center rounded-md hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
            title={isMaximized ? 'Restore Down' : 'Maximize'}
            aria-label="Maximize Window"
          >
            {isMaximized ? (
              <Copy className="w-3 h-3 rotate-180" />
            ) : (
              <Square className="w-3 h-3" />
            )}
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="h-7 w-8 flex items-center justify-center rounded-md hover:bg-rose-600 text-slate-400 hover:text-white transition-colors cursor-pointer"
            title="Close OpTerm"
            aria-label="Close Window"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
