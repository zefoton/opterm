import React, { useEffect, Suspense, lazy } from 'react';
import { TitleBar } from './components/layout/TitleBar';
import { Sidebar } from './components/layout/Sidebar';
import { ContextualDrawer } from './components/layout/ContextualDrawer';
import { CommandPalette } from './components/layout/CommandPalette';
import { TerminalWorkspace } from './components/terminal/TerminalWorkspace';
import { HostManager } from './components/vault/HostManager';
import { BottomBar } from './components/layout/BottomBar';
import { MobileMainView } from './components/mobile/MobileMainView';
import { MobileSubViewWrapper } from './components/mobile/MobileSubViewWrapper';
import { useIsMobile } from './hooks/useIsMobile';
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

  const isMobile = useIsMobile();
  const [mobileActiveView, setMobileActiveView] = React.useState<string | null>(null);

  // Sync mobile active view when currentView changes
  useEffect(() => {
    if (isMobile) {
      if (currentView === 'terminals') {
        setMobileActiveView('terminals');
      } else if (currentView === 'hosts') {
        setMobileActiveView(null);
      } else {
        setMobileActiveView(currentView);
      }
    }
  }, [currentView, isMobile]);

  // Window-level hotkeys & desktop browser behavior prevention (Desktop Rules)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent browser accidental reload (F5 / Ctrl+R) dropping active SSH sessions
      if (e.key === 'F5' || (e.ctrlKey && e.key === 'r') || (e.metaKey && e.key === 'r')) {
        e.preventDefault();
      }

      // Terminal Font Zoom (Ctrl + Plus, Ctrl + Minus)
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

              {/* Mobile Main Menu / Dashboard when isMobile and currentView === 'hosts' */}
              {isMobile && currentView === 'hosts' && !mobileActiveView && (
                <MobileMainView onSelectOption={(opt) => setMobileActiveView(opt)} />
              )}

              {/* When on Mobile and a subview is selected, render inside MobileSubViewWrapper */}
              <Suspense
                fallback={
                  <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
                    Loading module...
                  </div>
                }
              >
              {isMobile ? (
                <>
                  {mobileActiveView === 'hosts_list' && (
                    <MobileSubViewWrapper
                      title="Hosts & Servers"
                      subtitle="Kelola server & grup SSH"
                      onBack={() => setMobileActiveView(null)}
                    >
                      <HostManager />
                    </MobileSubViewWrapper>
                  )}
                  {mobileActiveView === 'workspaces' && (
                    <MobileSubViewWrapper
                      title="Workspaces"
                      subtitle="Multi-server layouts"
                      onBack={() => setMobileActiveView(null)}
                    >
                      <WorkspaceManager />
                    </MobileSubViewWrapper>
                  )}
                  {mobileActiveView === 'sftp' && (
                    <MobileSubViewWrapper
                      title="SFTP Manager"
                      subtitle="File transfers & remote storage"
                      onBack={() => setMobileActiveView(null)}
                    >
                      <SftpManager />
                    </MobileSubViewWrapper>
                  )}
                  {mobileActiveView === 'keys' && (
                    <MobileSubViewWrapper
                      title="SSH Keychain"
                      subtitle="Kunci privat & sertifikat"
                      onBack={() => setMobileActiveView(null)}
                    >
                      <KeyManager />
                    </MobileSubViewWrapper>
                  )}
                  {mobileActiveView === 'forwards' && (
                    <MobileSubViewWrapper
                      title="Port Forwarding"
                      subtitle="SSH Tunnels & Ports"
                      onBack={() => setMobileActiveView(null)}
                    >
                      <PortForwardManager />
                    </MobileSubViewWrapper>
                  )}
                  {mobileActiveView === 'snippets' && (
                    <MobileSubViewWrapper
                      title="Command Snippets"
                      subtitle="Simpan & jalankan skrip cepat"
                      onBack={() => setMobileActiveView(null)}
                    >
                      <SnippetManager />
                    </MobileSubViewWrapper>
                  )}
                  {mobileActiveView === 'net_tools' && (
                    <MobileSubViewWrapper
                      title="Network Tools"
                      subtitle="Ping, Traceroute, DNS & Speedtest"
                      onBack={() => setMobileActiveView(null)}
                    >
                      <NetworkToolsView />
                    </MobileSubViewWrapper>
                  )}
                  {mobileActiveView === 'known_hosts' && (
                    <MobileSubViewWrapper
                      title="Known Hosts"
                      subtitle="Verifikasi fingerprint & keamanan"
                      onBack={() => setMobileActiveView(null)}
                    >
                      <KnownHostManager />
                    </MobileSubViewWrapper>
                  )}
                </>
              ) : (
                /* Desktop Normal Views */
                <>
                  {currentView === 'hosts' && <HostManager />}
                  {currentView === 'workspaces' && <WorkspaceManager />}
                  {currentView === 'sftp' && <SftpManager />}
                  {currentView === 'keys' && <KeyManager />}
                  {currentView === 'forwards' && <PortForwardManager />}
                  {currentView === 'snippets' && <SnippetManager />}
                  {currentView === 'net_tools' && <NetworkToolsView />}
                  {currentView === 'known_hosts' && <KnownHostManager />}
                  {currentView === 'settings' && (
                    <SettingsView
                      onBack={() => {
                        const tabs = useAppStore.getState().tabs;
                        useAppStore.getState().setCurrentView(tabs.length > 0 ? 'terminals' : 'hosts');
                      }}
                    />
                  )}
                </>
              )}
              </Suspense>
            </>
          )}
        </main>

        {/* Mutually Exclusive Right Panel (Server Config OR AI Assistant) */}
        {contextualDrawer.isOpen && <ContextualDrawer />}
      </div>

      {/* Responsive Micro-Status Footer Bar & Mobile Bottom Navigation */}
      <BottomBar />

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
