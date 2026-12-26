import { create } from 'zustand';
import type {
  HostConfig,
  HostGroup,
  SshKeyItem,
  SnippetItem,
  PortForwardRule,
  KnownHostItem,
  AppSettings,
  TerminalTab,
  TerminalPaneNode,
  AppView,
  SavedWorkspace,
} from '../types';
import { TauriIpcService } from '../services/tauriIpc';
import { applyUiTheme } from '../themes/uiThemes';

interface ContextualDrawerState {
  isOpen: boolean;
  activeTab: 'config' | 'ai';
  editingHost: HostConfig | null;
}

interface AppState {
  currentView: AppView;
  setCurrentView: (view: AppView) => void;

  // Vault data
  hosts: HostConfig[];
  groups: HostGroup[];
  keys: SshKeyItem[];
  snippets: SnippetItem[];
  forwards: PortForwardRule[];
  knownHosts: KnownHostItem[];
  workspaces: SavedWorkspace[];
  reloadAllVaultData: () => Promise<void>;
  settings: AppSettings;
  loading: boolean;

  // Group filter
  activeGroupId: string | null;
  setActiveGroupId: (id: string | null) => void;

  // Onboarding
  isOnboarded: boolean;
  setOnboarded: (onboarded: boolean) => Promise<void>;

  // Contextual Left Drawer (Server Configuration & AI Assistant)
  contextualDrawer: ContextualDrawerState;
  openDrawer: (tab: 'config' | 'ai', hostToEdit?: HostConfig | null) => void;
  closeDrawer: () => void;
  setDrawerTab: (tab: 'config' | 'ai') => void;

  // Command Palette
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;

  // SFTP active host
  selectedSftpHostId: string | null;
  setSelectedSftpHostId: (id: string | null) => void;

  // Wi-Fi Sync Listener indicator
  syncListenerActive: boolean;
  setSyncListenerActive: (active: boolean) => void;

  // Terminal Tabs & Panes
  tabs: TerminalTab[];
  activeTabId: string | null;
  activePaneId: string | null;

  // Vault CRUD Actions
  loadInitialData: () => Promise<void>;
  saveHost: (host: HostConfig) => Promise<void>;
  deleteHost: (id: string) => Promise<void>;
  saveAndConnectHost: (host: HostConfig) => Promise<void>;
  saveGroup: (group: HostGroup) => Promise<void>;
  renameGroup: (id: string, newName: string) => Promise<void>;
  deleteGroup: (id: string) => Promise<void>;
  saveKey: (key: SshKeyItem) => Promise<void>;
  deleteKey: (id: string) => Promise<void>;
  generateKey: (name: string, type: 'ed25519' | 'rsa') => Promise<void>;
  saveSnippet: (snippet: SnippetItem) => Promise<void>;
  deleteSnippet: (id: string) => Promise<void>;
  saveForward: (forward: PortForwardRule) => Promise<void>;
  toggleForward: (id: string, active: boolean) => Promise<void>;
  deleteForward: (id: string) => Promise<void>;
  saveKnownHost: (host: KnownHostItem) => Promise<void>;
  deleteKnownHost: (id: string) => Promise<void>;
  saveWorkspace: (ws: SavedWorkspace) => Promise<void>;
  deleteWorkspace: (id: string) => Promise<void>;
  launchWorkspace: (ws: SavedWorkspace) => void;
  launchWorkspaceFromHosts: (hosts: HostConfig[], name?: string) => Promise<void>;
  saveSettings: (settings: AppSettings) => Promise<void>;

  // Terminal & Split Operations
  broadcastInput: boolean;
  setBroadcastInput: (enabled: boolean) => void;
  openLocalTerminal: () => void;
  openTerminalTab: (host: HostConfig) => void;
  openSettingsTab: () => void;
  closeTerminalTab: (tabId: string) => void;
  setActiveTabId: (tabId: string) => void;
  setActivePaneId: (paneId: string) => void;
  splitPane: (targetPaneId: string, orientation: 'vertical' | 'horizontal', host?: HostConfig) => void;
  closePane: (paneId: string) => void;
  mergeHostIntoSplit: (host: HostConfig, orientation?: 'vertical' | 'horizontal') => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  currentView: 'hosts',
  setCurrentView: (view) => set({ currentView: view }),
  broadcastInput: false,
  setBroadcastInput: (enabled) => set({ broadcastInput: enabled }),

  hosts: [],
  groups: [],
  keys: [],
  snippets: [],
  forwards: [],
  knownHosts: [],
  workspaces: [],
  settings: {
    aiProvider: 'openai',
    aiApiKey: '',
    aiCustomBaseUrl: undefined,
    aiSelectedModel: 'gpt-4o-mini',
    aiReasoningEffort: 'medium',
    aiLoadedModels: ['gpt-4o', 'gpt-4o-mini', 'o3-mini', 'o1'],
    fontFamily: 'Consolas',
    fontSize: 14,
    cursorStyle: 'block',
    cursorBlink: true,
    scrollbackLimit: 5000,
    theme: 'opterm',
    keepAliveInterval: 15,
    vaultUnlocked: true,
  },
  loading: true,
  isOnboarded: true,
  setOnboarded: async (onboarded: boolean) => {
    await TauriIpcService.setOnboarded(onboarded);
    set({ isOnboarded: onboarded });
  },

  activeGroupId: null,
  setActiveGroupId: (id) => set({ activeGroupId: id }),

  contextualDrawer: {
    isOpen: false,
    activeTab: 'config',
    editingHost: null,
  },
  openDrawer: (tab, hostToEdit = null) =>
    set({
      contextualDrawer: {
        isOpen: true,
        activeTab: tab,
        editingHost: hostToEdit,
      },
    }),
  closeDrawer: () =>
    set((state) => ({
      contextualDrawer: { ...state.contextualDrawer, isOpen: false, editingHost: null },
    })),
  setDrawerTab: (tab) =>
    set((state) => ({
      contextualDrawer: { ...state.contextualDrawer, activeTab: tab },
    })),

  commandPaletteOpen: false,
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),

  selectedSftpHostId: null,
  setSelectedSftpHostId: (id) => set({ selectedSftpHostId: id }),

  syncListenerActive: false,
  setSyncListenerActive: (active) => set({ syncListenerActive: active }),

  tabs: [],
  activeTabId: null,
  activePaneId: null,

  loadInitialData: async () => {
    try {
      set({ loading: true });
      const [hosts, groups, keys, snippets, forwards, knownHosts, workspaces, settings, isOnboarded] = await Promise.all([
        TauriIpcService.getHosts(),
        TauriIpcService.getGroups(),
        TauriIpcService.getSshKeys(),
        TauriIpcService.getSnippets(),
        TauriIpcService.getPortForwards(),
        TauriIpcService.getKnownHosts(),
        TauriIpcService.getWorkspaces(),
        TauriIpcService.getSettings(),
        TauriIpcService.isOnboarded(),
      ]);

      applyUiTheme(settings?.uiTheme || 'sync_terminal', settings?.theme);

      set({
        hosts,
        groups,
        keys,
        snippets,
        forwards,
        knownHosts,
        workspaces,
        settings,
        isOnboarded,
        selectedSftpHostId: hosts[0]?.id || null,
        loading: false,
      });

      // Listen for real-time OS distro updates detected during SSH connections
      TauriIpcService.listenHostOsUpdated(({ hostId, osDistro }) => {
        set((state) => ({
          hosts: state.hosts.map((h) => (h.id === hostId ? { ...h, osDistro } : h)),
        }));
      }).catch(() => {});

      // Listen for real-time port forwarding RX/TX telemetry and stop events
      TauriIpcService.listenPortForwardStats(({ ruleId, bytesSent, bytesReceived, bytesTransferred }) => {
        set((state) => ({
          forwards: state.forwards.map((f) =>
            f.id === ruleId ? { ...f, bytesSent, bytesReceived, bytesTransferred } : f
          ),
        }));
      }).catch(() => {});

      TauriIpcService.listenPortForwardStopped((ruleId) => {
        set((state) => ({
          forwards: state.forwards.map((f) =>
            f.id === ruleId ? { ...f, active: false, status: 'stopped' } : f
          ),
        }));
      }).catch(() => {});

      TauriIpcService.listenVaultSynced(() => {
        get().reloadAllVaultData().catch(() => {});
      }).catch(() => {});

      // Offline-first build: no automatic remote update polling
    } catch (e) {
      console.error('Failed to load initial data from vault', e);
      set({ loading: false });
    }
  },

  reloadAllVaultData: async () => {
    const [hosts, groups, keys, snippets, forwards, knownHosts, workspaces, settings] = await Promise.all([
      TauriIpcService.getHosts(),
      TauriIpcService.getGroups(),
      TauriIpcService.getSshKeys(),
      TauriIpcService.getSnippets(),
      TauriIpcService.getPortForwards(),
      TauriIpcService.getKnownHosts(),
      TauriIpcService.getWorkspaces(),
      TauriIpcService.getSettings(),
    ]);
    applyUiTheme(settings?.uiTheme || 'sync_terminal', settings?.theme);
    set({ hosts, groups, keys, snippets, forwards, knownHosts, workspaces, settings });
  },

  saveHost: async (host) => {
    await TauriIpcService.saveHost(host);
    const updated = await TauriIpcService.getHosts();
    set({ hosts: updated });
  },

  deleteHost: async (id) => {
    await TauriIpcService.deleteHost(id);
    const updated = await TauriIpcService.getHosts();
    set({ hosts: updated });
  },

  saveAndConnectHost: async (host) => {
    await TauriIpcService.saveHost(host);
    const updated = await TauriIpcService.getHosts();
    set({ hosts: updated });
    get().closeDrawer();
    get().openTerminalTab(host);
  },

  saveGroup: async (group) => {
    await TauriIpcService.saveGroup(group);
    const updated = await TauriIpcService.getGroups();
    set({ groups: updated });
  },

  renameGroup: async (id, newName) => {
    const group = get().groups.find((g) => g.id === id);
    if (!group) return;
    const updatedGroup = { ...group, name: newName };
    await TauriIpcService.saveGroup(updatedGroup);
    const updated = await TauriIpcService.getGroups();
    set({ groups: updated });
  },

  deleteGroup: async (id) => {
    await TauriIpcService.deleteGroup(id);
    const [groups, hosts] = await Promise.all([
      TauriIpcService.getGroups(),
      TauriIpcService.getHosts(),
    ]);
    set({
      groups,
      hosts,
      activeGroupId: get().activeGroupId === id ? null : get().activeGroupId,
    });
  },

  saveKey: async (key) => {
    await TauriIpcService.saveSshKey(key);
    const updated = await TauriIpcService.getSshKeys();
    set({ keys: updated });
  },

  deleteKey: async (id) => {
    await TauriIpcService.deleteSshKey(id);
    const updated = await TauriIpcService.getSshKeys();
    set({ keys: updated });
  },

  generateKey: async (name, type) => {
    await TauriIpcService.generateSshKey(name, type);
    const updated = await TauriIpcService.getSshKeys();
    set({ keys: updated });
  },

  saveSnippet: async (snippet) => {
    await TauriIpcService.saveSnippet(snippet);
    const updated = await TauriIpcService.getSnippets();
    set({ snippets: updated });
  },

  deleteSnippet: async (id) => {
    await TauriIpcService.deleteSnippet(id);
    const updated = await TauriIpcService.getSnippets();
    set({ snippets: updated });
  },

  saveForward: async (forward) => {
    await TauriIpcService.savePortForward(forward);
    const updated = await TauriIpcService.getPortForwards();
    set({ forwards: updated });
  },

  toggleForward: async (id, active) => {
    await TauriIpcService.togglePortForward(id, active);
    const updated = await TauriIpcService.getPortForwards();
    set({ forwards: updated });
  },

  deleteForward: async (id) => {
    await TauriIpcService.deletePortForward(id);
    const updated = await TauriIpcService.getPortForwards();
    set({ forwards: updated });
  },

  saveKnownHost: async (host) => {
    await TauriIpcService.saveKnownHost(host);
    const updated = await TauriIpcService.getKnownHosts();
    set({ knownHosts: updated });
  },

  deleteKnownHost: async (id) => {
    await TauriIpcService.deleteKnownHost(id);
    const updated = await TauriIpcService.getKnownHosts();
    set({ knownHosts: updated });
  },

  saveWorkspace: async (ws) => {
    await TauriIpcService.saveWorkspace(ws);
    const updated = await TauriIpcService.getWorkspaces();
    set({ workspaces: updated });
  },

  deleteWorkspace: async (id) => {
    await TauriIpcService.deleteWorkspace(id);
    const updated = await TauriIpcService.getWorkspaces();
    set({ workspaces: updated });
  },

  launchWorkspace: (ws) => {
    const allHosts = get().hosts;
    const targetHosts = ws.hostIds
      .map((hid) => allHosts.find((h) => h.id === hid))
      .filter((h): h is HostConfig => !!h);

    if (targetHosts.length === 0) return;
    get().launchWorkspaceFromHosts(targetHosts, ws.name);
  },

  launchWorkspaceFromHosts: async (hosts, name) => {
    if (hosts.length === 0) return;
    const tabId = `tab-ws-${Date.now()}`;
    const tabTitle = name || `Workspace (${hosts.length} Hosts)`;

    // Construct balanced split tree
    let rootNode: TerminalPaneNode;
    let initialActivePaneId = '';

    if (hosts.length === 1) {
      const paneId = `pane-${Date.now()}-0`;
      initialActivePaneId = paneId;
      rootNode = { id: `node-${Date.now()}-0`, type: 'leaf', paneId, hostId: hosts[0].id, hostName: hosts[0].name };
    } else if (hosts.length === 2) {
      const p1 = `pane-${Date.now()}-0`;
      const p2 = `pane-${Date.now()}-1`;
      initialActivePaneId = p1;
      rootNode = {
        id: `node-${Date.now()}-root`,
        type: 'vertical',
        sizes: [50, 50],
        children: [
          { id: `node-${Date.now()}-0`, type: 'leaf', paneId: p1, hostId: hosts[0].id, hostName: hosts[0].name },
          { id: `node-${Date.now()}-1`, type: 'leaf', paneId: p2, hostId: hosts[1].id, hostName: hosts[1].name },
        ],
      };
    } else if (hosts.length === 3) {
      const p1 = `pane-${Date.now()}-0`;
      const p2 = `pane-${Date.now()}-1`;
      const p3 = `pane-${Date.now()}-2`;
      initialActivePaneId = p1;
      rootNode = {
        id: `node-${Date.now()}-root`,
        type: 'vertical',
        sizes: [50, 50],
        children: [
          { id: `node-${Date.now()}-0`, type: 'leaf', paneId: p1, hostId: hosts[0].id, hostName: hosts[0].name },
          {
            id: `node-${Date.now()}-sub`,
            type: 'horizontal',
            sizes: [50, 50],
            children: [
              { id: `node-${Date.now()}-1`, type: 'leaf', paneId: p2, hostId: hosts[1].id, hostName: hosts[1].name },
              { id: `node-${Date.now()}-2`, type: 'leaf', paneId: p3, hostId: hosts[2].id, hostName: hosts[2].name },
            ],
          },
        ],
      };
    } else {
      // 4 or more: 2x2 grid (vertical halves, each split horizontally)
      const p1 = `pane-${Date.now()}-0`;
      const p2 = `pane-${Date.now()}-1`;
      const p3 = `pane-${Date.now()}-2`;
      const p4 = `pane-${Date.now()}-3`;
      initialActivePaneId = p1;
      rootNode = {
        id: `node-${Date.now()}-root`,
        type: 'vertical',
        sizes: [50, 50],
        children: [
          {
            id: `node-${Date.now()}-sub0`,
            type: 'horizontal',
            sizes: [50, 50],
            children: [
              { id: `node-${Date.now()}-0`, type: 'leaf', paneId: p1, hostId: hosts[0].id, hostName: hosts[0].name },
              { id: `node-${Date.now()}-1`, type: 'leaf', paneId: p2, hostId: hosts[1].id, hostName: hosts[1].name },
            ],
          },
          {
            id: `node-${Date.now()}-sub1`,
            type: 'horizontal',
            sizes: [50, 50],
            children: [
              { id: `node-${Date.now()}-2`, type: 'leaf', paneId: p3, hostId: hosts[2].id, hostName: hosts[2].name },
              { id: `node-${Date.now()}-3`, type: 'leaf', paneId: p4, hostId: (hosts[3] || hosts[0]).id, hostName: (hosts[3] || hosts[0]).name },
            ],
          },
        ],
      };
    }

    const newTab: TerminalTab = {
      id: tabId,
      title: tabTitle,
      activePaneId: initialActivePaneId,
      rootNode,
    };

    set((state) => ({
      tabs: [...state.tabs, newTab],
      activeTabId: tabId,
      activePaneId: initialActivePaneId,
      currentView: 'terminals',
    }));
  },

  saveSettings: async (settings) => {
    applyUiTheme(settings.uiTheme || 'sync_terminal', settings.theme);
    await TauriIpcService.saveSettings(settings);
    set({ settings });
  },

  // === Terminal Operations ===
  openLocalTerminal: () => {
    const localHost = get().hosts.find((h) => h.id === 'host-local' || h.name.toLowerCase().includes('local')) || {
      id: 'host-local',
      name: 'Local Shell (Workstation)',
      hostname: '127.0.0.1',
      port: 22,
      username: 'local',
      authType: 'password',
      tags: ['local', 'shell', 'workstation'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    get().openTerminalTab(localHost);
  },

  openSettingsTab: () => {
    const existing = get().tabs.find((t) => t.isSettings || t.id === 'tab-settings');
    if (existing) {
      set({ activeTabId: existing.id, currentView: 'terminals' });
      return;
    }
    const settingsTab: TerminalTab = {
      id: 'tab-settings',
      title: 'Settings',
      activePaneId: 'pane-settings',
      isSettings: true,
      rootNode: {
        id: 'node-settings',
        type: 'leaf',
        paneId: 'pane-settings',
        hostName: 'Settings',
      },
    };
    set((state) => ({
      tabs: [...state.tabs, settingsTab],
      activeTabId: 'tab-settings',
      currentView: 'terminals',
    }));
  },

  openTerminalTab: (host) => {
    const paneId = `pane-${Math.random().toString(36).substring(2, 9)}`;
    const tabId = `tab-${Math.random().toString(36).substring(2, 9)}`;

    const newTab: TerminalTab = {
      id: tabId,
      title: host.name,
      activePaneId: paneId,
      rootNode: {
        id: `node-${paneId}`,
        type: 'leaf',
        paneId,
        hostId: host.id,
        hostName: host.name,
      },
    };

    set((state) => ({
      tabs: [...state.tabs, newTab],
      activeTabId: tabId,
      activePaneId: paneId,
      currentView: 'terminals',
    }));
  },

  closeTerminalTab: (tabId) => {
    const tabToClose = get().tabs.find((t) => t.id === tabId);
    if (tabToClose) {
      const collectLeafPanes = (node: TerminalPaneNode) => {
        if (node.type === 'leaf' && node.paneId) {
          TauriIpcService.closePty(node.paneId);
        }
        if (node.children) {
          node.children.forEach(collectLeafPanes);
        }
      };
      collectLeafPanes(tabToClose.rootNode);
    }
    set((state) => {
      const remainingTabs = state.tabs.filter((t) => t.id !== tabId);
      const newActiveTab =
        state.activeTabId === tabId
          ? remainingTabs[remainingTabs.length - 1]?.id || null
          : state.activeTabId;

      const activeTab = remainingTabs.find((t) => t.id === newActiveTab);
      return {
        tabs: remainingTabs,
        activeTabId: newActiveTab,
        activePaneId: activeTab?.activePaneId || null,
        currentView: remainingTabs.length === 0 ? 'hosts' : state.currentView,
      };
    });
  },

  setActiveTabId: (tabId) => {
    const tab = get().tabs.find((t) => t.id === tabId);
    if (tab) {
      set({ activeTabId: tabId, activePaneId: tab.activePaneId, currentView: 'terminals' });
    }
  },

  setActivePaneId: (paneId) => {
    set({ activePaneId: paneId });
  },

  splitPane: (targetPaneId, orientation, targetHost) => {
    let host = targetHost;
    if (!host) {
      const currentTab = get().tabs.find((t) => t.id === get().activeTabId);
      const findHostInNode = (node: TerminalPaneNode): string | null => {
        if (node.type === 'leaf' && node.paneId === targetPaneId) return node.hostId || null;
        if (node.children) {
          for (const c of node.children) {
            const found = findHostInNode(c);
            if (found) return found;
          }
        }
        return null;
      };
      const foundHostId = currentTab ? findHostInNode(currentTab.rootNode) : null;
      if (foundHostId) {
        host = get().hosts.find((h) => h.id === foundHostId);
      }
      if (!host && (foundHostId === 'host-local' || !get().hosts[0])) {
        host = {
          id: 'host-local',
          name: 'Local Shell (Workstation)',
          hostname: '127.0.0.1',
          port: 22,
          username: 'local',
          authType: 'password',
          tags: ['local', 'shell'],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      } else if (!host) {
        host = get().hosts[0];
      }
    }
    if (!host) return;

    const newPaneId = `pane-${Math.random().toString(36).substring(2, 9)}`;

    set((state) => {
      const tabs = state.tabs.map((tab) => {
        if (tab.id !== state.activeTabId) return tab;

        const updateNode = (node: TerminalPaneNode): TerminalPaneNode => {
          if (node.type === 'leaf' && node.paneId === targetPaneId) {
            // Replace leaf with a split node containing the original leaf and new leaf
            return {
              id: `split-${Math.random().toString(36).substring(2, 9)}`,
              type: orientation, // 'vertical' = Side-by-Side columns, 'horizontal' = Stacked rows
              sizes: [50, 50],
              children: [
                node,
                {
                  id: `node-${newPaneId}`,
                  type: 'leaf',
                  paneId: newPaneId,
                  hostId: host.id,
                  hostName: host.name,
                },
              ],
            };
          }

          if (node.children) {
            return {
              ...node,
              children: node.children.map(updateNode),
            };
          }

          return node;
        };

        return {
          ...tab,
          activePaneId: newPaneId,
          rootNode: updateNode(tab.rootNode),
        };
      });

      return { tabs, activePaneId: newPaneId };
    });
  },

  mergeHostIntoSplit: (host, orientation = 'vertical') => {
    const activePane = get().activePaneId;
    if (activePane && get().tabs.length > 0) {
      get().splitPane(activePane, orientation, host);
      get().setCurrentView('terminals');
    } else {
      get().openTerminalTab(host);
    }
  },

  closePane: (paneId) => {
    TauriIpcService.closePty(paneId);
    set((state) => {
      const tabs = state.tabs
        .map((tab) => {
          if (tab.id !== state.activeTabId) return tab;

          // If leaf is the root, closing pane closes the tab
          if (tab.rootNode.type === 'leaf' && tab.rootNode.paneId === paneId) {
            return null;
          }

          const pruneNode = (node: TerminalPaneNode): TerminalPaneNode | null => {
            if (node.type === 'leaf') {
              return node.paneId === paneId ? null : node;
            }
            if (node.children) {
              const remaining = node.children
                .map(pruneNode)
                .filter((n): n is TerminalPaneNode => n !== null);
              if (remaining.length === 0) return null;
              if (remaining.length === 1) return remaining[0];
              return { ...node, children: remaining };
            }
            return node;
          };

          const newRoot = pruneNode(tab.rootNode);
          if (!newRoot) return null;

          // Find first available leaf
          let fallbackPaneId: string | null = null;
          const findLeaf = (n: TerminalPaneNode) => {
            if (n.type === 'leaf' && n.paneId) fallbackPaneId = n.paneId;
            else if (n.children) n.children.forEach(findLeaf);
          };
          findLeaf(newRoot);

          return {
            ...tab,
            rootNode: newRoot,
            activePaneId: fallbackPaneId || tab.activePaneId,
          };
        })
        .filter((t): t is TerminalTab => t !== null);

      const activeTab = tabs.find((t) => t.id === state.activeTabId) || tabs[tabs.length - 1] || null;
      return {
        tabs,
        activeTabId: activeTab?.id || null,
        activePaneId: activeTab?.activePaneId || null,
        currentView: tabs.length === 0 ? 'hosts' : state.currentView,
      };
    });
  },
}));
