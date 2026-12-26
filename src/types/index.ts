export interface HostGroup {
  id: string;
  name: string;
  description?: string;
  color?: string;
}

export type DistroType =
  | 'ubuntu'
  | 'debian'
  | 'fedora'
  | 'centos'
  | 'rhel'
  | 'arch'
  | 'alpine'
  | 'kali'
  | 'amazon'
  | 'windows'
  | 'macos'
  | 'linux'
  | 'suse'
  | 'freebsd'
  | 'oracle'
  | 'raspberry'
  | 'proxmox'
  | 'docker'
  | 'kubernetes'
  | 'aws'
  | 'digitalocean'
  | 'googlecloud'
  | 'other';

export interface HostConfig {
  id: string;
  name: string;
  hostname: string;
  port: number;
  username: string;
  authType: 'password' | 'privateKey' | 'agent';
  password?: string;
  privateKeyId?: string;
  passphrase?: string;
  groupId?: string;
  group?: string;
  tags?: string[];
  osDistro?: DistroType;
  startupScript?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SshKeyItem {
  id: string;
  name: string;
  keyType: 'ed25519' | 'rsa';
  publicKey: string;
  privateKey: string;
  fingerprint: string;
  createdAt: string;
}

export interface SnippetItem {
  id: string;
  title: string;
  command: string;
  tags: string[];
  description?: string;
}

export interface PortForwardRule {
  id: string;
  name: string;
  hostId: string;
  forwardType: 'local' | 'remote' | 'dynamic';
  localPort: number;
  remoteHost: string;
  remotePort: number;
  active: boolean;
  status: 'stopped' | 'running' | 'error';
  bytesTransferred: number;
  bytesSent?: number;
  bytesReceived?: number;
}

export interface KnownHostItem {
  id: string;
  hostname: string;
  port: number;
  keyType: string;
  fingerprint: string;
  trusted: boolean;
  firstSeen: string;
}

export interface AppSettings {
  aiProvider: 'openai' | 'gemini' | 'anthropic' | 'openrouter' | 'custom';
  aiApiKey: string;
  aiCustomBaseUrl?: string;
  aiSelectedModel: string;
  aiReasoningEffort: 'low' | 'medium' | 'high';
  aiLoadedModels: string[];
  fontFamily: string;
  fontSize: number;
  cursorStyle: 'block' | 'underline' | 'bar';
  cursorBlink: boolean;
  scrollbackLimit: number;
  theme: string; // Terminal Color Scheme
  uiTheme?: string; // UI Theme (CSS Variables)
  hostsViewMode?: 'grid' | 'list';
  keepAliveInterval: number;
  vaultUnlocked: boolean;
}

export interface AttachedPaneBuffer {
  paneId: string;
  buffer: string[];
}

export interface TerminalPaneNode {
  id: string;
  type: 'leaf' | 'vertical' | 'horizontal'; // 'vertical' = Side-by-Side columns, 'horizontal' = Stacked rows
  paneId?: string;
  hostId?: string;
  hostName?: string;
  children?: TerminalPaneNode[];
  sizes?: number[];
}

export interface TerminalTab {
  id: string;
  title: string;
  rootNode: TerminalPaneNode;
  activePaneId: string;
  workspaceId?: string;
  isSettings?: boolean;
}

export interface SavedWorkspace {
  id: string;
  name: string;
  hostIds: string[];
  layout: 'grid_2' | 'grid_3' | 'grid_4' | 'horizontal' | 'vertical';
  createdAt: string;
}

export interface SftpItem {
  name: string;
  path: string;
  isDir: boolean;
  size: number;
  permissions: string;
  modified: string;
}

export interface SftpProgressPayload {
  transferId: string;
  fileName: string;
  bytesTransferred: number;
  totalBytes: number;
  percentage: number;
  status: 'starting' | 'transferring' | 'completed' | 'error';
  error?: string;
}

export interface PingPacketResult {
  host: string;
  seq: number;
  rttMs: number;
  ttl: number;
  bytes: number;
  status: string;
  timestamp: string;
}

export interface TracerouteHopResult {
  hop: number;
  ip: string;
  hostname?: string;
  rttMs: number;
  status: string;
}

export interface SpeedtestProgressPayload {
  sessionId: string;
  hostId: string;
  phase: 'latency' | 'download' | 'upload' | 'complete' | 'error';
  progressPct: number;
  downloadMbps: number;
  uploadMbps: number;
  latencyMs: number;
  minLatencyMs: number;
  maxLatencyMs: number;
  jitterMs: number;
  packetLossPct: number;
  downloadSamples: number[];
  uploadSamples: number[];
  error?: string;
}

export interface DnsRecordResult {
  recordType: string;
  name: string;
  value: string;
  ttl: number;
}

export interface AiActionCard {
  id: string;
  command: string;
  description: string;
  isReadOnly: boolean;
  status: 'pending' | 'executed' | 'rejected';
}

export interface AiMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  actionCards?: AiActionCard[];
}

export interface DeviceIdentity {
  deviceId: string;
  deviceName: string;
  platform: string;
}

export interface LinkedDeviceItem {
  deviceId: string;
  deviceName: string;
  platform: string;
  lastIp: string;
  port: number;
  sharedKey: string;
  lastSyncedAt?: string;
  lastVaultHash?: string;
}

export interface LinkedDeviceCheckResult {
  deviceId: string;
  online: boolean;
  inSync: boolean;
  localVaultHash: string;
  remoteVaultHash?: string;
  remoteDeviceName?: string;
  error?: string;
}

export interface WifiSyncStatus {
  active: boolean;
  host: string;
  hosts?: string[];
  port: number;
  pin: string;
  qrPayload: string;
  expiresAt: string;
  lastSyncedAt?: string;
  lastMergedCount: number;
  deviceId?: string;
  deviceName?: string;
  platform?: string;
  vaultHash?: string;
  totpRemaining?: number;
}

export interface CloudUser {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'user';
  bezn_id?: string;
  token?: string;
}

export interface TeamServer {
  id: string;
  name: string;
  host: string;
  port: number;
  username: string;
  encrypted_payload?: string;
  updated_at: string;
}

export interface CloudTeam {
  id: number;
  name: string;
  slug: string;
  description?: string;
  role: 'manager' | 'member';
  is_owner: boolean;
  member_count: number;
  servers: TeamServer[];
}

export interface RemoteAppConfig {
  success: boolean;
  app_name: string;
  version: string;
  release_date: string;
  terms_of_service: string;
  privacy_policy: string;
  active_platforms: string[];
  timestamp: number;
}

export type AppView =
  | 'hosts'
  | 'workspaces'
  | 'terminals'
  | 'sftp'
  | 'keys'
  | 'forwards'
  | 'snippets'
  | 'net_tools'
  | 'known_hosts'
  | 'linked_devices'
  | 'settings';
