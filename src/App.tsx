import React, { useEffect, Suspense, lazy } from 'react';
import { TitleBar } from './components/layout/TitleBar';
import { Sidebar } from './components/layout/Sidebar';
import { ContextualDrawer } from './components/layout/ContextualDrawer';
import { CommandPalette } from './components/layout/CommandPalette';
import { TerminalWorkspace } from './components/terminal/TerminalWorkspace';
import { HostManager } from './components/vault/HostManager';
import { useAppStore } from './store/useAppStore';
import { TauriIpcService } from './services/tauriIpc';

const SettingsView = lazy(() => import('./components/settings/SettingsView').then((m) => ({ default: m.SettingsView })));
const KeyManager = lazy(() => import('./components/vault/KeyManager').then((m) => ({ default: m.KeyManager })));
const PortForwardManager = lazy(() => import('./components/vault/PortForwardManager').then((m) => ({ default: m.PortForwardManager })));
const SnippetManager = lazy(() => import('./components/vault/SnippetManager').then((m) => ({ default: m.SnippetManager })));
const KnownHostManager = lazy(() => import('./components/vault/KnownHostManager').then((m) => ({ default: m.KnownHostManager })));
const SftpManager = lazy(() => import('./components/sftp/SftpManager').then((m) => ({ default: m.SftpManager })));
const WorkspaceManager = lazy(() => import('./components/vault/WorkspaceManager').then((m) => ({ default: m.WorkspaceManager })));
const NetworkToolsView = lazy(() => import('./components/net_tools/NetworkToolsView').then((m) => ({ default: m.NetworkToolsView })));
const LinkedDevicesView = lazy(() => import('./components/vault/LinkedDevicesView').then((m) => ({ default: m.LinkedDevicesView })));
const OnboardingWizard = lazy(() => import('./components/onboarding/OnboardingWizard').then((m) => ({ default: m.OnboardingWizard })));

export const App: React.FC = () => {
  const {
    currentView,
    loadInitialData,
    loading,
    setCommandPaletteOpen,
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

  // Listen for opterm://user@host:port deep-links
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    TauriIpcService.listenOptermDeepLink((url) => {
      try {
        const cleaned = url.replace(/^opterm:\/\//i, '');
        const [userPart, hostPortPart] = cleaned.includes('@')
          ? cleaned.split('@', 2)
          : ['root', cleaned];
        const [hostname, portStr] = hostPortPart.split(':', 2);
        const port = parseInt(portStr || '22', 10) || 22;
        if (!hostname) return;

        const state = useAppStore.getState();
        const existing = state.hosts.find(
          (h) => h.hostname === hostname && h.port === port && h.username === userPart
        );
        if (existing) {
          state.openTerminalTab(existing);
        } else {
          state.openDrawer('config', {
            id: `host-${Date.now()}`,
            name: hostname,
            hostname,
            port,
            username: userPart || 'root',
            authType: 'password',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.warn('[App] Failed parsing opterm:// deep-link:', err);
      }
    }).then((fn) => {
      unlisten = fn;
    });
    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  // Window-level hotkeys & desktop browser behavior prevention (Desktop Rules)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent browser accidental reload (F5 / Ctrl+R) dropping active SSH sessions
      if (e.key === 'F5' || (e.ctrlKey && e.key === 'r') || (e.metaKey && e.key === 'r')) {
        e.preventDefault();
      }

      // Terminal Font Zoom (Ctrl + Plus, Ctrl + Minus) — skip when inside xterm canvas (handled by TerminalPaneComponent)
      const inXterm = (e.target as HTMLElement | null)?.closest?.('.xterm');
      if ((e.ctrlKey || e.metaKey) && !inXterm) {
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

      // Ctrl+, : Dedicated Settings Tab (VS Code style)
      if (e.ctrlKey && e.key === ',') {
        e.preventDefault();
        useAppStore.getState().openSettingsTab();
      }

      // Ctrl+Shift+L: Launch Local Shell (preserve Ctrl+L for terminal clear-screen)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'L' || e.key === 'l')) {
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

      // Quick Tab Switch: Ctrl + 1..9
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key >= '1' && e.key <= '9') {
        const tabIdx = parseInt(e.key, 10) - 1;
        const currentTabs = useAppStore.getState().tabs;
        if (currentTabs[tabIdx]) {
          e.preventDefault();
          useAppStore.getState().setActiveTabId(currentTabs[tabIdx].id);
        }
      }

      // Split Vertically: Ctrl+Shift+D or Alt+Shift+D
      if (
        ((e.ctrlKey && e.shiftKey) || (e.altKey && e.shiftKey)) &&
        (e.key === 'D' || e.key === 'd')
      ) {
        e.preventDefault();
        if (activePaneId) {
          splitPane(activePaneId, 'vertical');
        }
      }

      // Split Horizontally: Alt+Shift+H
      if (e.altKey && e.shiftKey && (e.key === 'H' || e.key === 'h')) {
        e.preventDefault();
        if (activePaneId) {
          splitPane(activePaneId, 'horizontal');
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
        // Prevent default browser context menu globally
        e.preventDefault();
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

              <Suspense
                fallback={
                  <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
                    Loading module...
                  </div>
                }
              >
                {currentView === 'hosts' && <HostManager />}
                {currentView === 'workspaces' && <WorkspaceManager />}
                {currentView === 'sftp' && <SftpManager />}
                {currentView === 'keys' && <KeyManager />}
                {currentView === 'forwards' && <PortForwardManager />}
                {currentView === 'snippets' && <SnippetManager />}
                {currentView === 'net_tools' && <NetworkToolsView />}
                {currentView === 'known_hosts' && <KnownHostManager />}
                {currentView === 'linked_devices' && <LinkedDevicesView />}
                {currentView === 'settings' && (
                  <SettingsView
                    onBack={() => {
                      const tabs = useAppStore.getState().tabs;
                      useAppStore.getState().setCurrentView(tabs.length > 0 ? 'terminals' : 'hosts');
                    }}
                  />
                )}
              </Suspense>
            </>
          )}
        </main>

        {/* Mutually Exclusive Right Panel (Server Config OR AI Assistant) */}
        {contextualDrawer.isOpen && <ContextualDrawer />}
      </div>

      {/* Global Overlays */}
      <CommandPalette />
      {!isOnboarded && !loading && (
        <Suspense fallback={null}>
          <OnboardingWizard />
        </Suspense>
      )}
    </div>
  );
};
