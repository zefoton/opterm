import {
  HostConfig,
  HostGroup,
  SshKeyItem,
  SnippetItem,
  PortForwardRule,
  KnownHostItem,
  DeviceIdentity,
  AppSettings,
  AttachedPaneBuffer,
  SftpItem,
  PingPacketResult,
  TracerouteHopResult,
  SpeedtestProgressPayload,
  UpdateCheckResult,
  DnsRecordResult,
  SavedWorkspace,
  SftpProgressPayload,
  DistroType,
} from '../types';

declare global {
  interface Window {
    __TAURI_INTERNALS__?: Record<string, unknown>;
  }
}

const isTauriEnv = (): boolean => typeof window !== 'undefined' && !!window.__TAURI_INTERNALS__;

// Web Fallback LocalStorage Keys
const STORAGE_PREFIX = 'opterm_vault_';
const storageGet = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};
const storageSet = <T>(key: string, value: T): void => {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.error('Storage set failed', e);
  }
};

// Initial default seed for clean enterprise deployment (ZERO dummy hosts)
const DEFAULT_GROUPS: HostGroup[] = [];
const DEFAULT_HOSTS: HostConfig[] = [];
const DEFAULT_KEYS: SshKeyItem[] = [];
const DEFAULT_SNIPPETS: SnippetItem[] = [];
const DEFAULT_FORWARDS: PortForwardRule[] = [];
const DEFAULT_WORKSPACES: SavedWorkspace[] = [];

const DEFAULT_SETTINGS: AppSettings = {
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
  defaultTmuxSession: 'opterm-session',
  theme: 'dark',
  keepAliveInterval: 30,
  vaultUnlocked: true,
};

// Web Simulator Virtual PTY State
interface SimPty {
  currentLine: string;
  buffer: string[];
  history: string[];
  historyCursor: number | null;
  listeners: ((data: string) => void)[];
  prompt: string;
}
const virtualPtys = new Map<string, SimPty>();

export const TauriIpcService = {
  // === System Shell & External Browser ===
  async openExternalUrl(url: string): Promise<void> {
    try {
      if (isTauriEnv()) {
        const { open } = await import('@tauri-apps/plugin-shell');
        await open(url);
        return;
      }
    } catch (e) {
      console.warn('[TauriIpcService] plugin-shell open failed, falling back to window.open', e);
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  },

  // === Vault: Hosts ===
  async getHosts(): Promise<HostConfig[]> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<HostConfig[]>('get_hosts');
    }
    return storageGet<HostConfig[]>('hosts', DEFAULT_HOSTS);
  },

  async saveHost(host: HostConfig): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('save_host', { host });
    }
    const list = storageGet<HostConfig[]>('hosts', DEFAULT_HOSTS);
    const idx = list.findIndex((h) => h.id === host.id);
    if (idx >= 0) list[idx] = host;
    else list.push(host);
    storageSet('hosts', list);
  },

  async deleteHost(id: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('delete_host', { id });
    }
    const list = storageGet<HostConfig[]>('hosts', DEFAULT_HOSTS).filter((h) => h.id !== id);
    storageSet('hosts', list);
  },

  async updateHostOsDistro(id: string, osDistro: DistroType): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('update_host_os_distro', { id, osDistro });
    }
    const list = storageGet<HostConfig[]>('hosts', DEFAULT_HOSTS);
    const host = list.find((h) => h.id === id);
    if (host) {
      host.osDistro = osDistro;
      storageSet('hosts', list);
    }
  },

  // === Vault: Workspaces ===
  async getWorkspaces(): Promise<SavedWorkspace[]> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<SavedWorkspace[]>('get_workspaces');
    }
    return storageGet<SavedWorkspace[]>('workspaces', DEFAULT_WORKSPACES);
  },

  async saveWorkspace(workspace: SavedWorkspace): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('save_workspace', { workspace });
    }
    const list = storageGet<SavedWorkspace[]>('workspaces', DEFAULT_WORKSPACES);
    const idx = list.findIndex((w) => w.id === workspace.id);
    if (idx >= 0) list[idx] = workspace;
    else list.push(workspace);
    storageSet('workspaces', list);
  },

  async deleteWorkspace(id: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('delete_workspace', { id });
    }
    const list = storageGet<SavedWorkspace[]>('workspaces', DEFAULT_WORKSPACES).filter((w) => w.id !== id);
    storageSet('workspaces', list);
  },

  // === Vault: Groups ===
  async getGroups(): Promise<HostGroup[]> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<HostGroup[]>('get_groups');
    }
    return storageGet<HostGroup[]>('groups', DEFAULT_GROUPS);
  },

  async saveGroup(group: HostGroup): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('save_group', { group });
    }
    const list = storageGet<HostGroup[]>('groups', DEFAULT_GROUPS);
    const idx = list.findIndex((g) => g.id === group.id);
    if (idx >= 0) list[idx] = group;
    else list.push(group);
    storageSet('groups', list);
  },

  async deleteGroup(id: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('delete_group', { id });
    }
    const list = storageGet<HostGroup[]>('groups', DEFAULT_GROUPS).filter((g) => g.id !== id);
    storageSet('groups', list);
  },

  // === Vault: SSH Keys ===
  async getSshKeys(): Promise<SshKeyItem[]> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<SshKeyItem[]>('get_ssh_keys');
    }
    return storageGet<SshKeyItem[]>('keys', DEFAULT_KEYS);
  },

  async saveSshKey(keyItem: SshKeyItem): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('save_ssh_key', { keyItem });
    }
    const list = storageGet<SshKeyItem[]>('keys', DEFAULT_KEYS);
    const idx = list.findIndex((k) => k.id === keyItem.id);
    if (idx >= 0) list[idx] = keyItem;
    else list.push(keyItem);
    storageSet('keys', list);
  },

  async deleteSshKey(id: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('delete_ssh_key', { id });
    }
    const list = storageGet<SshKeyItem[]>('keys', DEFAULT_KEYS).filter((k) => k.id !== id);
    storageSet('keys', list);
  },

  async generateSshKey(name: string, keyType: string): Promise<SshKeyItem> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<SshKeyItem>('generate_ssh_key', { name, keyType });
    }
    const id = `key-${Math.random().toString(36).substring(2, 9)}`;
    const newItem: SshKeyItem = {
      id,
      name,
      keyType: keyType as 'ed25519' | 'rsa',
      publicKey: `ssh-${keyType} AAAAC3NzaC1lZDI1NTE5AAAAI${Math.random().toString(36)} ${name}@opterm`,
      privateKey: `-----BEGIN OPENSSH PRIVATE KEY-----\n${btoa(name + id)}\n-----END OPENSSH PRIVATE KEY-----`,
      fingerprint: `SHA256:${Math.random().toString(36).substring(2, 18)}`,
      createdAt: new Date().toISOString(),
    };
    await this.saveSshKey(newItem);
    return newItem;
  },

  // === Vault: Snippets ===
  async getSnippets(): Promise<SnippetItem[]> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<SnippetItem[]>('get_snippets');
    }
    return storageGet<SnippetItem[]>('snippets', DEFAULT_SNIPPETS);
  },

  async saveSnippet(snippet: SnippetItem): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('save_snippet', { snippet });
    }
    const list = storageGet<SnippetItem[]>('snippets', DEFAULT_SNIPPETS);
    const idx = list.findIndex((s) => s.id === snippet.id);
    if (idx >= 0) list[idx] = snippet;
    else list.push(snippet);
    storageSet('snippets', list);
  },

  async deleteSnippet(id: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('delete_snippet', { id });
    }
    const list = storageGet<SnippetItem[]>('snippets', DEFAULT_SNIPPETS).filter((s) => s.id !== id);
    storageSet('snippets', list);
  },

  // === Vault: Port Forwards ===
  async getPortForwards(): Promise<PortForwardRule[]> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<PortForwardRule[]>('get_port_forwards');
    }
    return storageGet<PortForwardRule[]>('forwards', DEFAULT_FORWARDS);
  },

  async savePortForward(rule: PortForwardRule): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('save_port_forward', { rule });
    }
    const list = storageGet<PortForwardRule[]>('forwards', DEFAULT_FORWARDS);
    const idx = list.findIndex((r) => r.id === rule.id);
    if (idx >= 0) list[idx] = rule;
    else list.push(rule);
    storageSet('forwards', list);
  },

  async togglePortForward(id: string, active: boolean): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('toggle_port_forward', { id, active });
    }
    const list = storageGet<PortForwardRule[]>('forwards', DEFAULT_FORWARDS);
    const idx = list.findIndex((r) => r.id === id);
    if (idx >= 0) {
      list[idx].active = active;
      list[idx].status = active ? 'running' : 'stopped';
      storageSet('forwards', list);
    }
  },

  async deletePortForward(id: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('delete_port_forward', { id });
    }
    const list = storageGet<PortForwardRule[]>('forwards', DEFAULT_FORWARDS).filter((r) => r.id !== id);
    storageSet('forwards', list);
  },

  // === Vault: Known Hosts & Settings ===
  async getKnownHosts(): Promise<KnownHostItem[]> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<KnownHostItem[]>('get_known_hosts');
    }
    return storageGet<KnownHostItem[]>('known_hosts', []);
  },

  async deleteKnownHost(id: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('delete_known_host', { id });
    }
    const list = storageGet<KnownHostItem[]>('known_hosts', []).filter((h) => h.id !== id);
    storageSet('known_hosts', list);
  },

  async saveKnownHost(host: KnownHostItem): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('save_known_host', { host });
    }
    const list = storageGet<KnownHostItem[]>('known_hosts', []);
    const idx = list.findIndex((h) => h.id === host.id);
    if (idx >= 0) list[idx] = host;
    else list.push(host);
    storageSet('known_hosts', list);
  },

  async getSettings(): Promise<AppSettings> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<AppSettings>('get_settings');
    }
    return storageGet<AppSettings>('settings', DEFAULT_SETTINGS);
  },

  async saveSettings(settings: AppSettings): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('save_settings', { settings });
    }
    storageSet('settings', settings);
  },

  // === Onboarding Status ===
  async isOnboarded(): Promise<boolean> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<boolean>('is_onboarded');
    }
    return storageGet<boolean>('is_onboarded', false);
  },

  async setOnboarded(onboarded: boolean): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('set_onboarded', { onboarded });
    }
    storageSet('is_onboarded', onboarded);
  },

  // === P2P Device Identity & Sync Commands ===
  async getDeviceIdentity(): Promise<DeviceIdentity> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<DeviceIdentity>('get_device_identity');
    }
    return {
      deviceId: 'OPT-WEB-DEMO',
      deviceName: 'Browser-Client',
      deviceType: 'desktop',
      platform: 'windows',
      ipAddress: '127.0.0.1',
      pairedAt: new Date().toISOString(),
      lastSeen: new Date().toISOString(),
      status: 'connected',
    };
  },

  async updateDeviceName(newName: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('update_device_name', { newName });
    }
  },

  async getPairedDevices(): Promise<DeviceIdentity[]> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<DeviceIdentity[]>('get_paired_devices');
    }
    return storageGet<DeviceIdentity[]>('paired_devices', []);
  },

  async savePairedDevice(device: DeviceIdentity): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('save_paired_device', { device });
    }
    const list = storageGet<DeviceIdentity[]>('paired_devices', []);
    const idx = list.findIndex((d) => d.deviceId === device.deviceId);
    if (idx >= 0) list[idx] = device;
    else list.push(device);
    storageSet('paired_devices', list);
  },

  async deletePairedDevice(deviceId: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('delete_paired_device', { deviceId });
    }
    const list = storageGet<DeviceIdentity[]>('paired_devices', []);
    storageSet('paired_devices', list.filter((d) => d.deviceId !== deviceId));
  },

  async generateSyncOtp(): Promise<string> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<string>('generate_sync_otp');
    }
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  async getLocalSyncNetworkInfo(): Promise<{ ip: string; port: number; bind_address: string }> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<{ ip: string; port: number; bind_address: string }>('get_local_sync_network_info');
    }
    return {
      ip: '192.168.1.100',
      port: 42880,
      bind_address: '0.0.0.0:42880',
    };
  },

  async getAppVersion(): Promise<string> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<string>('get_app_version');
    }
    const { APP_VERSION } = await import('../version');
    return APP_VERSION;
  },

  async startSyncServer(port: number, otp: string): Promise<string> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<string>('start_sync_server', { port, otp });
    }
    return 'Mock sync server running';
  },

  async stopSyncServer(): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('stop_sync_server');
    }
  },

  async syncClientProbe(targetAddress: string): Promise<{
    success: boolean;
    message: string;
    receiver_id: string;
    receiver_name: string;
  }> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('sync_client_probe', { targetAddress });
    }
    return {
      success: true,
      message: 'Mock Probe Ready',
      receiver_id: 'OPT-PROBE',
      receiver_name: 'Mock Remote Device',
    };
  },

  async syncClientCommit(targetAddress: string, otp: string): Promise<{
    success: boolean;
    message: string;
    receiver_id: string;
    receiver_name: string;
  }> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('sync_client_commit', { targetAddress, otp });
    }
    return {
      success: true,
      message: 'Mock Sync Commit Successful',
      receiver_id: 'OPT-PROBE',
      receiver_name: 'Mock Remote Device',
    };
  },

  // === Terminal & SSH Commands ===
  async openSshSession(
    paneId: string,
    hostId: string,
    cols: number,
    rows: number,
    useTmux: boolean,
    tmuxSessionName?: string
  ): Promise<boolean> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<boolean>('open_ssh_session', {
        paneId,
        hostId,
        cols,
        rows,
        useTmux,
        tmuxSessionName,
      });
    }

    // Web Simulator PTY Setup
    const host = (await this.getHosts()).find((h) => h.id === hostId) || DEFAULT_HOSTS[0];
    const isLocal = host.id.startsWith('host-local') || host.name.toLowerCase().includes('local');
    const prompt = isLocal ? 'PS C:\\Users\\Administrator> ' : `root@${host.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}:~# `;

    let sim = virtualPtys.get(paneId);
    if (!sim) {
      sim = {
        currentLine: '',
        buffer: [],
        history: [],
        historyCursor: null,
        listeners: [],
        prompt,
      };
      virtualPtys.set(paneId, sim);
    } else {
      sim.prompt = prompt;
    }

    setTimeout(() => {
      const banner: string[] = [];
      if (isLocal) {
        banner.push(
          `\x1b[1;36m[OpTerm]\x1b[0m Spawning Local Interactive Shell [Terminal: ${cols}x${rows}]\r\n`,
          `\x1b[2mInteractive session initiated. Type Windows / CLI commands below:\x1b[0m\r\n\r\n`
        );
      } else {
        banner.push(
          `\x1b[1;36m[OpTerm]\x1b[0m Connecting to \x1b[1;32m${host.name}\x1b[0m (${host.hostname}:${host.port})...\r\n`,
          `\x1b[1;36m[OpTerm]\x1b[0m Authenticated as \x1b[1;33m${host.username}\x1b[0m with zero-knowledge vault.\r\n`
        );
        if (useTmux) {
          banner.push(
            `\x1b[1;36m[OpTerm]\x1b[0m Attaching to server-side tmux session: \x1b[1;32m[${
              tmuxSessionName || 'opterm-session'
            }]\x1b[0m\r\n\x1b[2mPress Ctrl+B D to detach\x1b[0m\r\n\r\n`
          );
        } else {
          banner.push('\r\n');
        }
      }
      banner.push(prompt);

      for (const line of banner) {
        sim!.buffer.push(line);
        sim!.listeners.forEach((fn) => fn(line));
      }
    }, 80);

    return true;
  },

  async writePty(paneId: string, data: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('write_pty', { paneId, data });
    }

    // Web Simulator Interactive Terminal Engine
    let sim = virtualPtys.get(paneId);
    if (!sim) {
      sim = {
        currentLine: '',
        buffer: [],
        history: [],
        historyCursor: null,
        listeners: [],
        prompt: 'root@opterm:~# ',
      };
      virtualPtys.set(paneId, sim);
    }

    // Handle Up Arrow (\x1b[A)
    if (data === '\x1b[A') {
      if (sim.history.length > 0) {
        const newIdx = sim.historyCursor === null
          ? sim.history.length - 1
          : Math.max(0, sim.historyCursor - 1);
        sim.historyCursor = newIdx;
        const target = sim.history[newIdx];
        sim.listeners.forEach((fn) => fn(`\r\x1b[K${sim!.prompt}${target}`));
        sim.currentLine = target;
      }
      return;
    }

    // Handle Down Arrow (\x1b[B)
    if (data === '\x1b[B') {
      if (sim.historyCursor !== null) {
        if (sim.historyCursor + 1 < sim.history.length) {
          const newIdx = sim.historyCursor + 1;
          sim.historyCursor = newIdx;
          const target = sim.history[newIdx];
          sim.listeners.forEach((fn) => fn(`\r\x1b[K${sim!.prompt}${target}`));
          sim.currentLine = target;
        } else {
          sim.historyCursor = null;
          sim.currentLine = '';
          sim.listeners.forEach((fn) => fn(`\r\x1b[K${sim!.prompt}`));
        }
      }
      return;
    }

    // Handle Tab Completion (\t)
    if (data === '\t') {
      const candidates = ['uptime', 'df -h', 'free -h', 'docker ps', 'ss -tulpn', 'clear', 'help', 'whoami', 'pwd', 'date', 'ls'];
      for (const c of candidates) {
        if (c.startsWith(sim.currentLine) && sim.currentLine.length > 0) {
          const remainder = c.slice(sim.currentLine.length);
          sim.currentLine += remainder;
          sim.listeners.forEach((fn) => fn(remainder));
          break;
        }
      }
      return;
    }

    // Handle Enter (\r or \n)
    if (data === '\r' || data === '\n') {
      sim.listeners.forEach((fn) => fn('\r\n'));
      sim.buffer.push('\n');
      const cmd = sim.currentLine.trim();
      if (cmd.length > 0) {
        sim.history.push(cmd);
      }
      sim.historyCursor = null;
      sim.currentLine = '';

      let output = '';
      if (cmd === '') {
        output = '';
      } else if (cmd === 'clear') {
        output = '\x1b[2J\x1b[H';
      } else if (cmd === 'uptime') {
        output = ' 15:30:12 up 28 days,  4 users,  load average: 0.15, 0.10, 0.08\r\n';
      } else if (cmd === 'free -h' || cmd === 'free') {
        output = '               total        used        free      shared  buff/cache   available\r\nMem:           15Gi       4.2Gi       8.1Gi       210Mi       3.1Gi        11Gi\r\nSwap:         2.0Gi          0B       2.0Gi\r\n';
      } else if (cmd === 'df -h' || cmd === 'df') {
        output = 'Filesystem      Size  Used Avail Use% Mounted on\r\n/dev/sda1        50G   21G   27G  44% /\r\ntmpfs           7.8G     0  7.8G   0% /dev/shm\r\n/dev/sda15      105M  6.1M   99M   6% /boot/efi\r\n';
      } else if (cmd.includes('docker ps')) {
        output = 'CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS         PORTS                    NAMES\r\n8a2b3c4d5e6f   redis:7-alpine "docker-entrypoint.s…"   2 days ago      Up 2 days      0.0.0.0:6379->6379/tcp   redis-prod\r\n1f2e3d4c5b6a   postgres:16    "docker-entrypoint.s…"   5 days ago      Up 5 days      0.0.0.0:5432->5432/tcp   pg-main\r\n';
      } else if (cmd.includes('ss') || cmd.includes('netstat')) {
        output = 'Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process\r\ntcp   LISTEN 0      128          0.0.0.0:22          0.0.0.0:*     users:(("sshd",pid=924,fd=3))\r\ntcp   LISTEN 0      4096         0.0.0.0:5432        0.0.0.0:*     users:(("docker-proxy",pid=1120,fd=4))\r\ntcp   LISTEN 0      511          0.0.0.0:6379        0.0.0.0:*     users:(("docker-proxy",pid=1340,fd=4))\r\n';
      } else if (cmd === 'whoami') {
        output = 'root\r\n';
      } else if (cmd === 'pwd') {
        output = '/root\r\n';
      } else if (cmd === 'date') {
        output = `${new Date().toUTCString()}\r\n`;
      } else if (cmd === 'ls' || cmd === 'dir') {
        output = 'docker-compose.yml  app.log  nginx.conf  src/  logs/  package.json\r\n';
      } else if (cmd === 'help') {
        output = '\x1b[1;36mOpTerm Interactive Shell Engine\x1b[0m\r\nAvailable operations: uptime, free -h, df -h, docker ps, ss -tulpn, whoami, pwd, date, ls, clear, help\r\n';
      } else if (cmd.startsWith('cat ')) {
        output = '# OpTerm Configuration\n# Production node active\nversion=1.0.0\r\n';
      } else {
        output = `bash: ${cmd}: command not found\r\n`;
      }

      if (output) {
        sim.buffer.push(output);
        sim.listeners.forEach((fn) => fn(output));
      }
      sim.listeners.forEach((fn) => fn(sim!.prompt));
      return;
    }

    // Handle Backspace (\x7f or \b)
    if (data === '\u007f' || data === '\b') {
      if (sim.currentLine.length > 0) {
        sim.currentLine = sim.currentLine.slice(0, -1);
        sim.listeners.forEach((fn) => fn('\b \b'));
      }
      return;
    }

    // Handle Ctrl+C (\x03)
    if (data === '\x03') {
      sim.currentLine = '';
      sim.historyCursor = null;
      sim.listeners.forEach((fn) => fn(`^C\r\n${sim!.prompt}`));
      return;
    }

    // Handle Ctrl+L (\x0c)
    if (data === '\x0c') {
      sim.listeners.forEach((fn) => fn(`\x1b[2J\x1b[H${sim!.prompt}${sim!.currentLine}`));
      return;
    }

    // Normal characters
    sim.currentLine += data;
    sim.buffer.push(data);
    sim.listeners.forEach((fn) => fn(data));
  },

  async resizePty(paneId: string, cols: number, rows: number): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('resize_pty', { paneId, cols, rows });
    }
  },

  async closePty(paneId: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('close_pty', { paneId });
    }
    virtualPtys.delete(paneId);
  },

  async listenPtyOutput(paneId: string, callback: (data: string) => void): Promise<() => void> {
    if (isTauriEnv()) {
      const { listen } = await import('@tauri-apps/api/event');
      const unlisten = await listen<string>(`pty-output-${paneId}`, (event) => {
        callback(event.payload);
      });
      return unlisten;
    }

    const sim = virtualPtys.get(paneId);
    if (sim) {
      sim.listeners.push(callback);
    }
    return () => {
      const current = virtualPtys.get(paneId);
      if (current) {
        current.listeners = current.listeners.filter((fn) => fn !== callback);
      }
    };
  },

  async listenPtyStatus(paneId: string, callback: (status: string) => void): Promise<() => void> {
    if (isTauriEnv()) {
      const { listen } = await import('@tauri-apps/api/event');
      const unlisten = await listen<string>(`pty-status-${paneId}`, (event) => {
        callback(event.payload);
      });
      return unlisten;
    }

    const handler = (e: Event) => {
      const custom = e as CustomEvent<string>;
      callback(custom.detail);
    };
    window.addEventListener(`pty-status-${paneId}`, handler);
    return () => window.removeEventListener(`pty-status-${paneId}`, handler);
  },

  async getPaneBuffer(paneId: string): Promise<string[]> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<string[]>('get_pane_buffer', { paneId });
    }
    const sim = virtualPtys.get(paneId);
    return sim ? sim.buffer.slice(-100) : [];
  },

  // === SFTP Commands ===
  async sftpList(hostId: string, path: string): Promise<SftpItem[]> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<SftpItem[]>('sftp_list', { hostId, path });
    }

    // Web mock SFTP items
    const now = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    if (path === '/' || path === '') {
      return [
        { name: 'etc', path: '/etc', isDir: true, size: 4096, permissions: 'drwxr-xr-x', modified: now },
        { name: 'home', path: '/home', isDir: true, size: 4096, permissions: 'drwxr-xr-x', modified: now },
        { name: 'var', path: '/var', isDir: true, size: 4096, permissions: 'drwxr-xr-x', modified: now },
      ];
    } else if (path === '/home') {
      return [
        { name: 'ubuntu', path: '/home/ubuntu', isDir: true, size: 4096, permissions: 'drwxr-xr-x', modified: now },
      ];
    } else {
      return [
        { name: 'docker-compose.yml', path: `${path}/docker-compose.yml`, isDir: false, size: 824, permissions: '-rw-rw-r--', modified: now },
        { name: 'app.log', path: `${path}/app.log`, isDir: false, size: 4210, permissions: '-rw-r--r--', modified: now },
        { name: 'config.json', path: `${path}/config.json`, isDir: false, size: 512, permissions: '-rw-r--r--', modified: now },
      ];
    }
  },

  async sftpCreateDir(hostId: string, path: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('sftp_create_dir', { hostId, path });
    }
  },

  async sftpDeleteEntry(hostId: string, path: string, isDir: boolean): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('sftp_delete_entry', { hostId, path, isDir });
    }
  },

  async sftpRenameEntry(hostId: string, oldPath: string, newPath: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('sftp_rename_entry', { hostId, oldPath, newPath });
    }
  },

  async sftpUploadFile(hostId: string, remotePath: string, contentBase64: string): Promise<number> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<number>('sftp_upload_file', { hostId, remotePath, contentBase64 });
    }
    return contentBase64.length;
  },

  async sftpDownloadFile(hostId: string, remotePath: string): Promise<string> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<string>('sftp_download_file', { hostId, remotePath });
    }
    return btoa('# OpTerm Downloaded File\nSample content for: ' + remotePath);
  },

  async sftpChmod(hostId: string, path: string, mode: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('sftp_chmod', { hostId, path, mode });
    }
  },

  async sftpTransferFile(
    srcHostId: string,
    srcPath: string,
    dstHostId: string,
    dstPath: string
  ): Promise<number> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<number>('sftp_transfer_file', {
        srcHostId,
        srcPath,
        dstHostId,
        dstPath,
      });
    }
    return 0;
  },

  async listenSftpProgress(callback: (payload: SftpProgressPayload) => void): Promise<() => void> {
    if (isTauriEnv()) {
      const { listen } = await import('@tauri-apps/api/event');
      return listen<SftpProgressPayload>('sftp-progress', (e) => callback(e.payload));
    }
    const handler = (e: Event) => callback((e as CustomEvent).detail);
    window.addEventListener('sftp-progress', handler);
    return () => window.removeEventListener('sftp-progress', handler);
  },

  // === Dual-Pane Local File System Commands ===
  async localFsList(dirPath: string): Promise<SftpItem[]> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<SftpItem[]>('local_fs_list', { dirPath });
    }
    return [
      { name: 'Documents', path: 'C:\\Users\\Workspace\\Documents', isDir: true, size: 4096, permissions: 'drwxr-xr-x', modified: 'Today' },
      { name: 'Downloads', path: 'C:\\Users\\Workspace\\Downloads', isDir: true, size: 4096, permissions: 'drwxr-xr-x', modified: 'Today' },
      { name: 'projects', path: 'C:\\Users\\Workspace\\projects', isDir: true, size: 4096, permissions: 'drwxr-xr-x', modified: 'Today' },
      { name: 'config.yaml', path: 'C:\\Users\\Workspace\\config.yaml', isDir: false, size: 1024, permissions: '-rw-r--r--', modified: 'Today' },
    ];
  },

  async localFsCreateDir(path: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('local_fs_create_dir', { path });
    }
  },

  async localFsDelete(path: string, isDir: boolean): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('local_fs_delete', { path, isDir });
    }
  },

  async localFsRename(oldPath: string, newPath: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('local_fs_rename', { oldPath, newPath });
    }
  },

  async localFsGetDefaultPath(): Promise<string> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<string>('local_fs_get_default_path');
    }
    return 'C:\\Users\\Workspace';
  },

  // === Native Window Chrome Commands ===
  async minimizeWindow(): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('minimize_window');
    }
  },

  async maximizeWindow(): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('maximize_window');
    }
  },

  async closeWindow(): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('close_window');
    }
  },

  async isWindowMaximized(): Promise<boolean> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<boolean>('is_window_maximized');
    }
    return false;
  },

  async toggleFullscreen(): Promise<boolean> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<boolean>('toggle_fullscreen');
    }
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen().catch(() => {});
      return true;
    } else {
      await document.exitFullscreen().catch(() => {});
      return false;
    }
  },

  async listenHostOsUpdated(
    callback: (payload: { hostId: string; osDistro: DistroType }) => void
  ): Promise<() => void> {
    if (isTauriEnv()) {
      const { listen } = await import('@tauri-apps/api/event');
      return listen<{ hostId: string; osDistro: DistroType }>('host-os-updated', (e) =>
        callback(e.payload)
      );
    }
    return () => {};
  },

  // === Network Tools Commands ===
  async startPing(sessionId: string, host: string, continuous: boolean): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('start_ping', { sessionId, host, continuous });
    }

    // Web mock ping emission
    let count = 0;
    const max = continuous ? 50 : 4;
    const interval = setInterval(() => {
      count++;
      const packet: PingPacketResult = {
        host,
        seq: count,
        rttMs: Math.round((12 + Math.random() * 8) * 10) / 10,
        ttl: 58,
        bytes: 32,
        status: 'Success',
        timestamp: new Date().toISOString(),
      };
      const event = new CustomEvent(`net-ping-packet-${sessionId}`, { detail: packet });
      window.dispatchEvent(event);

      if (count >= max) {
        clearInterval(interval);
        window.dispatchEvent(new CustomEvent(`net-ping-done-${sessionId}`));
      }
    }, 1000);
  },

  async stopPing(sessionId: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('stop_ping', { sessionId });
    }
  },

  async listenPingPacket(sessionId: string, callback: (res: PingPacketResult) => void): Promise<() => void> {
    if (isTauriEnv()) {
      const { listen } = await import('@tauri-apps/api/event');
      return listen<PingPacketResult>(`net-ping-packet-${sessionId}`, (e) => callback(e.payload));
    }
    const handler = (e: Event) => callback((e as CustomEvent).detail);
    window.addEventListener(`net-ping-packet-${sessionId}`, handler);
    return () => window.removeEventListener(`net-ping-packet-${sessionId}`, handler);
  },

  async startTraceroute(sessionId: string, host: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('start_traceroute', { sessionId, host });
    }

    // Web mock traceroute
    const hops = [
      { hop: 1, ip: '192.168.1.1', rttMs: 1.2, status: 'Reached' },
      { hop: 2, ip: '10.0.0.1', rttMs: 4.8, status: 'Reached' },
      { hop: 3, ip: '172.16.20.1', rttMs: 9.5, status: 'Reached' },
      { hop: 4, ip: '104.244.42.1', rttMs: 18.2, status: 'Reached' },
      { hop: 5, ip: host, rttMs: 24.1, status: 'Reached' },
    ];
    let idx = 0;
    const interval = setInterval(() => {
      if (idx < hops.length) {
        window.dispatchEvent(new CustomEvent(`net-traceroute-hop-${sessionId}`, { detail: hops[idx] }));
        idx++;
      } else {
        clearInterval(interval);
        window.dispatchEvent(new CustomEvent(`net-traceroute-done-${sessionId}`));
      }
    }, 600);
  },

  async stopTraceroute(sessionId: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke('stop_traceroute', { sessionId });
    }
  },

  async listenTracerouteHop(sessionId: string, callback: (res: TracerouteHopResult) => void): Promise<() => void> {
    if (isTauriEnv()) {
      const { listen } = await import('@tauri-apps/api/event');
      return listen<TracerouteHopResult>(`net-traceroute-hop-${sessionId}`, (e) => callback(e.payload));
    }
    const handler = (e: Event) => callback((e as CustomEvent).detail);
    window.addEventListener(`net-traceroute-hop-${sessionId}`, handler);
    return () => window.removeEventListener(`net-traceroute-hop-${sessionId}`, handler);
  },

  async startSpeedtest(sessionId: string, hostId: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<void>('start_speedtest', { sessionId, hostId });
    }
    throw new Error('Server speedtest requires the native OpTerm runtime.');
  },

  async stopSpeedtest(sessionId: string): Promise<void> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<void>('stop_speedtest', { sessionId });
    }
  },

  async listenSpeedtestProgress(
    sessionId: string,
    callback: (payload: SpeedtestProgressPayload) => void
  ): Promise<() => void> {
    if (isTauriEnv()) {
      const { listen } = await import('@tauri-apps/api/event');
      return listen<SpeedtestProgressPayload>(`speedtest-progress:${sessionId}`, (e) =>
        callback(e.payload)
      );
    }
    return () => {};
  },

  async exportEncryptedBackup(passphrase: string): Promise<string> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<string>('export_encrypted_backup', { passphrase });
    }
    throw new Error('Encrypted backup export requires the native OpTerm runtime.');
  },

  async importEncryptedBackup(archiveBase64: string, passphrase: string): Promise<number> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<number>('import_encrypted_backup', { archiveBase64, passphrase });
    }
    throw new Error('Encrypted backup restore requires the native OpTerm runtime.');
  },

  async checkForUpdates(feedUrl?: string): Promise<UpdateCheckResult> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<UpdateCheckResult>('check_for_updates', { feedUrl: feedUrl || null });
    }
    const url = feedUrl || 'https://opterm.beznproject.com/version.json';
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const currentVersion = '1.4.2';
    return {
      hasUpdate: data.version !== currentVersion && data.version > currentVersion,
      currentVersion,
      latestVersion: data.version || currentVersion,
      versionCode: data.versionCode || 142,
      changelog: data.changelog || '',
      releaseDate: data.releaseDate || '',
      downloadUrl: data.downloads?.windows || 'https://opterm.beznproject.com/#download',
      sha256: data.sha256?.windows,
      encryptedVerified: false,
    };
  },

  async lookupDns(host: string, recordTypes: string[]): Promise<DnsRecordResult[]> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<DnsRecordResult[]>('lookup_dns', { host, recordTypes });
    }

    // Web fallback DNS resolution via Google Public DNS DoH API
    const allResults: DnsRecordResult[] = [];
    const typeMap: Record<string, number> = {
      A: 1,
      CNAME: 5,
      MX: 15,
      TXT: 16,
      AAAA: 28,
    };
    for (const rtype of recordTypes) {
      const upper = rtype.toUpperCase();
      const qtype = typeMap[upper] || 1;
      try {
        const res = await fetch(
          `https://dns.google/resolve?name=${encodeURIComponent(host)}&type=${encodeURIComponent(upper)}`
        );
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json.Answer)) {
            for (const ans of json.Answer) {
              if (ans.type === qtype || (upper === 'CNAME' && ans.type === 5)) {
                const rawName = String(ans.name || host).replace(/\.$/, '');
                let val = String(ans.data || '').replace(/^"|"$/g, '').replace(/\.$/, '');
                if (upper === 'MX') {
                  const parts = val.split(/\s+/);
                  if (parts.length >= 2) {
                    val = `${parts[1].replace(/\.$/, '')} (priority: ${parts[0]})`;
                  }
                }
                allResults.push({
                  recordType: upper,
                  name: rawName,
                  value: val,
                  ttl: Number(ans.TTL) || 300,
                });
              }
            }
          }
        }
      } catch {
        // Fallback if offline
      }
      if (!allResults.some((r) => r.recordType === upper)) {
        allResults.push({
          recordType: upper,
          name: host,
          value: `No ${upper} records found for ${host}`,
          ttl: 0,
        });
      }
    }
    return allResults;
  },

  // === AI Commands ===
  async fetchAiModels(provider: string, apiKey: string, customBaseUrl?: string): Promise<string[]> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<string[]>('fetch_ai_models', { provider, apiKey, customBaseUrl });
    }

    if (!apiKey.trim()) {
      throw new Error('API Key is required to fetch available models.');
    }

    // Web simulation model list per provider
    if (provider === 'gemini') {
      return ['gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.0-flash'];
    } else if (provider === 'anthropic') {
      return ['claude-3-7-sonnet-20250219', 'claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022'];
    } else if (provider === 'openrouter') {
      return ['deepseek/deepseek-r1', 'meta-llama/llama-3.3-70b-instruct', 'anthropic/claude-3.5-sonnet'];
    } else {
      return ['gpt-4o', 'gpt-4o-mini', 'o3-mini', 'o1'];
    }
  },

  async queryAiAgent(
    prompt: string,
    attachedPaneBuffers: AttachedPaneBuffer[],
    effort?: string
  ): Promise<string> {
    if (isTauriEnv()) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<string>('query_ai_agent', {
        prompt,
        attachedPaneBuffers,
        effort,
      });
    }

    const lower = prompt.toLowerCase();
    let analysis = 'I analyzed your operations prompt.';
    let cmd = 'uptime && free -h && df -h';
    let desc = 'Comprehensive health audit: check load averages, memory, and disk space';

    if (lower.includes('disk') || lower.includes('storage') || lower.includes('space')) {
      analysis = 'I analyzed your request regarding storage capacity and disk consumption.';
      cmd = 'df -h && du -sh /* 2>/dev/null | sort -rh | head -n 10';
      desc = 'Inspect filesystem mount points and top 10 root disk space consumers';
    } else if (lower.includes('memory') || lower.includes('ram') || lower.includes('oom')) {
      analysis = 'I analyzed your request regarding system memory and process consumption.';
      cmd = 'free -h && ps aux --sort=-%mem | head -n 10';
      desc = 'Inspect available memory and top 10 memory-consuming processes';
    } else if (lower.includes('cpu') || lower.includes('load') || lower.includes('slow') || lower.includes('top')) {
      analysis = 'I analyzed your request regarding CPU utilization and load averages.';
      cmd = 'uptime && top -b -n 1 | head -n 20';
      desc = 'Inspect 1/5/15-minute system load averages and active tasks';
    } else if (lower.includes('docker') || lower.includes('container') || lower.includes('pod')) {
      analysis = 'I analyzed your container infrastructure management request.';
      cmd = 'docker ps -a --format "table {{.ID}}\\t{{.Image}}\\t{{.Status}}\\t{{.Ports}}\\t{{.Names}}"';
      desc = 'List all running and stopped containers with exposed ports';
    } else if (lower.includes('port') || lower.includes('network') || lower.includes('listen') || lower.includes('ip')) {
      analysis = 'I analyzed your request regarding networking sockets and open listening ports.';
      cmd = 'ss -tulpn || netstat -tulpn';
      desc = 'Display all active TCP/UDP listening daemon sockets';
    } else if (lower.includes('log') || lower.includes('error') || lower.includes('journal') || lower.includes('service')) {
      analysis = 'I analyzed your request for recent error diagnostics and service logs.';
      cmd = 'journalctl -xe -n 50 --no-pager';
      desc = 'Display the last 50 systemd journal events and fatal errors';
    } else if (lower.includes('find') || lower.includes('search') || lower.includes('large')) {
      analysis = 'I analyzed your file search and archival query.';
      cmd = 'find . -type f -size +100M -exec ls -lh {} + 2>/dev/null';
      desc = 'Find all files larger than 100MB in the current subtree';
    }

    return (
      `### 🛡️ OpTerm Assistant Guidance\n\n` +
      `${analysis}\n\n` +
      `**Recommended Command:**\n\n` +
      `\`\`\`bash\n` +
      `${cmd}\n` +
      `\`\`\`\n\n` +
      `*${desc}*\n\n` +
      `> 💡 *Note: Using Built-in OpTerm Assistant Intelligence (${effort || 'medium'} reasoning effort). Configure an API Key in Settings (Ctrl+,) > AI Provider for multi-model cloud generation.*`
    );
  },
};
