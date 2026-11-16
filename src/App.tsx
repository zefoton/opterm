import React, { useEffect } from 'react';
import { TitleBar } from './components/layout/TitleBar';
import { Sidebar } from './components/layout/Sidebar';
import { ContextualDrawer } from './components/layout/ContextualDrawer';
import { SettingsModal } from './components/layout/SettingsModal';
import { CommandPalette } from './components/layout/CommandPalette';
import { TerminalWorkspace } from './components/terminal/TerminalWorkspace';
import { HostManager } from './components/vault/HostManager';
import { KeyManager } from './components/vault/KeyManager';
import { PortForwardManager } from './components/vault/PortForwardManager';
import { SnippetManager } from './components/vault/SnippetManager';
import { KnownHostManager } from './components/vault/KnownHostManager';
import { DeviceSyncManager } from './components/vault/DeviceSyncManager';
import { SftpManager } from './components/sftp/SftpManager';
import { WorkspaceManager } from './components/vault/WorkspaceManager';
import { NetworkToolsView } from './components/net_tools/NetworkToolsView';
import { OnboardingWizard } from './components/onboarding/OnboardingWizard';
import { BottomBar } from './components/layout/BottomBar';
import { useAppStore } from './store/useAppStore';
import { TauriIpcService } from './services/tauriIpc';

export const App: React.FC = () => {
  const {
    currentView,
    loadInitialData,
    loading,
    setCommandPaletteOpen,
    setSettingsModalOpen,
    openDrawer,
    contextualDrawer,
    splitPane,
    closePane,
    closeTerminalTab,
    activeTabId,
    activePaneId,
    hosts,
    openTerminalTab,
    isOnboarded,
  } = useAppStore();

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Window-level hotkeys & desktop browser behavior prevention (Desktop Rules)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent browser accidental reload (F5 / Ctrl+R) dropping active SSH sessions
      if (e.key === 'F5' || (e.ctrlKey && e.key === 'r') || (e.metaKey && e.key === 'r')) {
        e.preventDefault();
      }

      // Terminal Font Zoom (Ctrl + Plus, Ctrl + Minus, Ctrl + 0)
      if (e.ctrlKey || e.metaKey) {
        if (e.key === '=' || e.key === '+' || e.code === 'NumpadAdd' || e.code === 'Equal') {
          e.preventDefault();
          const s = useAppStore.getState().settings;
          const next = Math.min((s.fontSize || 14) + 1, 32);
          useAppStore.getState().saveSettings({ ...s, fontSize: next });
        } else if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract' || e.code === 'Minus') {
          e.preventDefault();
          const s = useAppStore.getState().settings;
          const next = Math.max((s.fontSize || 14) - 1, 8);
          useAppStore.getState().saveSettings({ ...s, fontSize: next });
        } else if (e.key === '0' || e.code === 'Numpad0' || e.code === 'Digit0') {
          e.preventDefault();
          const s = useAppStore.getState().settings;
          useAppStore.getState().saveSettings({ ...s, fontSize: 14 });
        }
      }

      // F11: Toggle Fullscreen
      if (e.key === 'F11') {
        e.preventDefault();
        TauriIpcService.toggleFullscreen().catch(() => {});
      }

      // Ctrl+K / Ctrl+Shift+P: Command Palette
      if ((e.ctrlKey && e.key === 'k') || (e.ctrlKey && e.shiftKey && e.key === 'P')) {
        e.preventDefault();
        setCommandPaletteOpen(true);
      }

      // Ctrl+B / Ctrl+I: Toggle Contextual Drawer (AI / Config)
      if ((e.ctrlKey && e.key === 'b') || (e.ctrlKey && e.key === 'i')) {
        e.preventDefault();
        if (contextualDrawer.isOpen) {
          useAppStore.getState().closeDrawer();
        } else {
          openDrawer('ai');
        }
      }

      // Ctrl+, : Settings Modal
      if (e.ctrlKey && e.key === ',') {
        e.preventDefault();
        setSettingsModalOpen(true);
      }

      // Ctrl+L: Launch Local Shell
      if ((e.ctrlKey || e.metaKey) && (e.key === 'l' || e.key === 'L') && !e.shiftKey) {
        e.preventDefault();
        useAppStore.getState().openLocalTerminal();
      }

      // Ctrl+Shift+T: New Tab
      if (e.ctrlKey && e.shiftKey && (e.key === 'T' || e.key === 't')) {
        e.preventDefault();
        if (hosts.length > 0) {
          openTerminalTab(hosts[0]);
        }
      }

      // Ctrl+Shift+D: Split Vertically (Side-by-Side columns)
      if (e.ctrlKey && e.shiftKey && (e.key === 'D' || e.key === 'd')) {
        e.preventDefault();
        if (activePaneId) {
          splitPane(activePaneId, 'vertical');
        }
      }

      // Alt+Shift+D: Split Horizontally (Stacked rows)
      if (e.altKey && e.shiftKey && (e.key === 'D' || e.key === 'd')) {
        e.preventDefault();
        if (activePaneId) {
          splitPane(activePaneId, 'horizontal');
        }
      }

      // Ctrl+W: Close active pane or active tab
      if (e.ctrlKey && (e.key === 'w' || e.key === 'W')) {
        e.preventDefault();
        if (activePaneId) {
          closePane(activePaneId);
        } else if (activeTabId) {
          closeTerminalTab(activeTabId);
        }
      }
    };

    const handleGlobalWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('wheel', handleGlobalWheel, { passive: false });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('wheel', handleGlobalWheel);
    };
  }, [
    setCommandPaletteOpen,
    setSettingsModalOpen,
    openDrawer,
    contextualDrawer.isOpen,
    splitPane,
    closePane,
    closeTerminalTab,
    activePaneId,
    activeTabId,
    hosts,
    openTerminalTab,
  ]);

  return (
    <div
      onContextMenu={(e) => {
        // Prevent default browser context menu on UI chrome
        const target = e.target as HTMLElement;
        if (!target.closest('.xterm') && !target.closest('.select-text')) {
          e.preventDefault();
        }
      }}
      className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden font-sans select-none"
    >
      {/* Frameless Desktop TitleBar */}
      <TitleBar />

      {/* Main Workspace Body */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Navigation Rail */}
        <Sidebar />

        {/* Center Dynamic Content Area */}
        <main className="flex-1 flex flex-col overflow-hidden relative bg-slate-950">
          {loading ? (
            <div className="h-full w-full flex items-center justify-center bg-slate-950">
              <div className="flex items-center space-x-3 text-slate-400 font-mono text-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span>Unlocking OpTerm Hardware-Backed Encrypted Vault...</span>
              </div>
            </div>
          ) : (
            <>
              {/* Keep TerminalWorkspace mounted in background at all times so active SSH & xterm.js sessions never disconnect when switching pages */}
              <div
                className={
                  currentView === 'terminals'
                    ? 'flex-1 flex flex-col overflow-hidden h-full w-full'
                    : 'hidden'
                }
              >
                <TerminalWorkspace />
              </div>

              {currentView === 'hosts' && <HostManager />}
              {currentView === 'workspaces' && <WorkspaceManager />}
              {currentView === 'sftp' && <SftpManager />}
              {currentView === 'keys' && <KeyManager />}
              {currentView === 'forwards' && <PortForwardManager />}
              {currentView === 'snippets' && <SnippetManager />}
              {currentView === 'net_tools' && <NetworkToolsView />}
              {currentView === 'known_hosts' && <KnownHostManager />}
              {currentView === 'devices' && <DeviceSyncManager />}
            </>
          )}
        </main>

        {/* Mutually Exclusive Right Panel (Server Config OR AI Assistant) */}
        <ContextualDrawer />
      </div>

      {/* Responsive Micro-Status Footer Bar & Mobile Bottom Navigation */}
      <BottomBar />

      {/* Global Overlays */}
      <CommandPalette />
      <SettingsModal />
      {!isOnboarded && !loading && <OnboardingWizard />}
    </div>
  );
};
