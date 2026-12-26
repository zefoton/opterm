import React, { useState, useEffect } from 'react';
import {
  X,
  Server,
  Sparkles,
  Save,
  Play,
  Columns,
  Eye,
  EyeOff,
  FolderPlus,
  Terminal,
  Send,
  Trash2,
  Check,
  Copy,
  AlertTriangle,
  FileUp,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useAiStore } from '../../store/useAiStore';
import { TauriIpcService } from '../../services/tauriIpc';
import { HostConfig, DistroType } from '../../types';
import { OsSelectDropdown } from '../common/ServerSelectDropdown';

export const ContextualDrawer: React.FC = () => {
  const {
    contextualDrawer,
    closeDrawer,
    saveHost,
    saveAndConnectHost,
    mergeHostIntoSplit,
    groups,
    keys,
    saveGroup,
    saveKey,
    activePaneId,
    setCurrentView,
  } = useAppStore();

  const keyFileInputRef = React.useRef<HTMLInputElement>(null);

  const {
    messages,
    sendMessage,
    isGenerating,
    executeActionCard,
    copyActionCard,
    rejectActionCard,
    clearMessages,
    reasoningEffort,
    setReasoningEffort,
  } = useAiStore();

  // === Server Configuration Form State ===
  const [hostId, setHostId] = useState('');
  const [name, setName] = useState('');
  const [hostname, setHostname] = useState('');
  const [port, setPort] = useState(22);
  const [username, setUsername] = useState('root');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [privateKeyId, setPrivateKeyId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [osDistro, setOsDistro] = useState<DistroType>('linux');
  const [startupScript, setStartupScript] = useState('');

  // Quick group creation state
  const [showNewGroupInput, setShowNewGroupInput] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');

  // AI input state
  const [aiPrompt, setAiPrompt] = useState('');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  // Helper function to reset form state completely for new host insertion
  const resetFormState = () => {
    setHostId(`host-${Date.now()}`);
    setName('');
    setHostname('');
    setPort(22);
    setUsername('root');
    setPassword('');
    setPrivateKeyId('');
    setOsDistro('linux');
    setGroupId(groups[0]?.id || '');
    setStartupScript('');
  };

  // Sync form when editingHost changes
  useEffect(() => {
    if (contextualDrawer.editingHost) {
      const h = contextualDrawer.editingHost;
      setHostId(h.id);
      setName(h.name);
      setHostname(h.hostname);
      setPort(h.port);
      setUsername(h.username);
      setPassword(h.password || '');
      setPrivateKeyId(h.privateKeyId || '');
      setGroupId(h.groupId || '');
      setOsDistro(h.osDistro || 'linux');
      setStartupScript(h.startupScript || '');
    } else {
      resetFormState();
    }
  }, [contextualDrawer.editingHost, contextualDrawer.isOpen, groups]);

  if (!contextualDrawer.isOpen) return null;

  const handleSaveHostOnly = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !hostname.trim()) return;

    const effectiveAuthType: 'password' | 'privateKey' = privateKeyId.trim() ? 'privateKey' : 'password';

    const hostPayload: HostConfig = {
      id: hostId || `host-${Date.now()}`,
      name: name.trim(),
      hostname: hostname.trim(),
      port: Number(port) || 22,
      username: username.trim() || 'root',
      authType: effectiveAuthType,
      password: password ? password : undefined,
      privateKeyId: privateKeyId.trim() ? privateKeyId.trim() : undefined,
      groupId: groupId || undefined,
      group: groups.find((g) => g.id === groupId)?.name,
      osDistro: osDistro || 'linux',
      startupScript: startupScript.trim() || undefined,
      createdAt: contextualDrawer.editingHost?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await saveHost(hostPayload);
    closeDrawer();
  };

  const handleSaveAndConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !hostname.trim()) return;

    const effectiveAuthType: 'password' | 'privateKey' = privateKeyId.trim() ? 'privateKey' : 'password';

    const hostPayload: HostConfig = {
      id: hostId || `host-${Date.now()}`,
      name: name.trim(),
      hostname: hostname.trim(),
      port: Number(port) || 22,
      username: username.trim() || 'root',
      authType: effectiveAuthType,
      password: password ? password : undefined,
      privateKeyId: privateKeyId.trim() ? privateKeyId.trim() : undefined,
      groupId: groupId || undefined,
      group: groups.find((g) => g.id === groupId)?.name,
      osDistro: osDistro || 'linux',
      startupScript: startupScript.trim() || undefined,
      createdAt: contextualDrawer.editingHost?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await saveAndConnectHost(hostPayload);
  };

  const handleMergeInActiveSplit = async () => {
    if (!name.trim() || !hostname.trim()) return;

    const effectiveAuthType: 'password' | 'privateKey' = privateKeyId.trim() ? 'privateKey' : 'password';

    const hostPayload: HostConfig = {
      id: hostId || `host-${Date.now()}`,
      name: name.trim(),
      hostname: hostname.trim(),
      port: Number(port) || 22,
      username: username.trim() || 'root',
      authType: effectiveAuthType,
      password: password ? password : undefined,
      privateKeyId: privateKeyId.trim() ? privateKeyId.trim() : undefined,
      groupId: groupId || undefined,
      osDistro: osDistro || 'linux',
      startupScript: startupScript.trim() || undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await saveHost(hostPayload);
    mergeHostIntoSplit(hostPayload, 'vertical');
    closeDrawer();
  };

  const handleQuickAddGroup = async () => {
    if (!newGroupName.trim()) return;
    const newGroup = {
      id: `grp-${Date.now()}`,
      name: newGroupName.trim(),
      color: '#10b981',
    };
    await saveGroup(newGroup);
    setGroupId(newGroup.id);
    setNewGroupName('');
    setShowNewGroupInput(false);
  };

  // Import SSH key file from either File Picker or Drag & Drop
  const importKeyFileObject = (file: File) => {
    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      if (text) {
        const isEd = text.includes('ED25519') || file.name.toLowerCase().includes('ed25519');
        const newKey = {
          id: `key-${Date.now()}`,
          name: file.name.replace(/\.[^/.]+$/, '') || file.name,
          keyType: (isEd ? 'ed25519' : 'rsa') as 'ed25519' | 'rsa',
          publicKey: text.includes('ssh-') ? text.trim() : '',
          privateKey: text,
          fingerprint: 'SHA256:computing...',
          createdAt: new Date().toISOString(),
        };
        await saveKey(newKey);
        setPrivateKeyId(newKey.id);
      }
    };
    reader.readAsText(file);
  };

  const handleKeyDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      importKeyFileObject(files[0]);
    }
  };

  const handleKeyFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      importKeyFileObject(files[0]);
    }
    e.target.value = '';
  };

  const handleAiSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || isGenerating) return;
    sendMessage(aiPrompt.trim());
    setAiPrompt('');
  };

  const handleCopy = async (cmd: string) => {
    await copyActionCard(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(null), 1500);
  };

  // Render inline URLs and Markdown links [label](url) inside AI text
  const renderTextWithLinks = (text: string) => {
    const tokenRegex = /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>()]+)/gi;
    const parts = text.split(tokenRegex);
    return parts.map((part, idx) => {
      const mdMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/i);
      if (mdMatch) {
        const [, label, url] = mdMatch;
        return (
          <span key={idx} className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => TauriIpcService.openExternalUrl(url).catch(() => {})}
              className="text-emerald-400 hover:text-emerald-300 underline cursor-pointer font-medium"
              title={`Open ${url} in default browser`}
            >
              {label}
            </button>
            <button
              type="button"
              onClick={() => handleCopy(url)}
              className="p-0.5 text-slate-400 hover:text-white rounded cursor-pointer"
              title="Copy Link"
            >
              <Copy className="w-3 h-3" />
            </button>
          </span>
        );
      }
      if (/^https?:\/\//i.test(part)) {
        const cleanUrl = part.replace(/[.,;:!?]+$/, '');
        const trailing = part.slice(cleanUrl.length);
        return (
          <React.Fragment key={idx}>
            <span className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => TauriIpcService.openExternalUrl(cleanUrl).catch(() => {})}
                className="text-emerald-400 hover:text-emerald-300 underline cursor-pointer font-mono text-[11px]"
                title={`Open ${cleanUrl} in default browser`}
              >
                {cleanUrl}
              </button>
              <button
                type="button"
                onClick={() => handleCopy(cleanUrl)}
                className="p-0.5 text-slate-400 hover:text-white rounded cursor-pointer"
                title="Copy Link"
              >
                <Copy className="w-3 h-3" />
              </button>
            </span>
            {trailing}
          </React.Fragment>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  // Helper to render AI message with properly contained code blocks and word wrapping
  const renderFormattedMessage = (content: string) => {
    const segments = content.split(/(```[\s\S]*?```)/g);
    return segments.map((seg, i) => {
      if (seg.startsWith('```') && seg.endsWith('```')) {
        const lines = seg.slice(3, -3).split('\n');
        const firstLine = lines[0]?.trim() || '';
        const lang = /^[a-zA-Z0-9_-]+$/.test(firstLine) && lines.length > 1 ? firstLine : 'shell';
        const codeBody =
          /^[a-zA-Z0-9_-]+$/.test(firstLine) && lines.length > 1
            ? lines.slice(1).join('\n').trim()
            : seg.slice(3, -3).trim();
        return (
          <div key={i} className="my-2 rounded-lg bg-slate-900 border border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-2.5 py-1 bg-slate-950/70 border-b border-slate-800/80 text-[10px] font-mono text-slate-400">
              <span>{lang}</span>
              <button
                type="button"
                onClick={() => handleCopy(codeBody)}
                className="flex items-center space-x-1 text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                title="Copy Code"
              >
                <Copy className="w-3 h-3" />
                <span>{copiedCmd === codeBody ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-2.5 font-mono text-[11px] text-emerald-300 overflow-x-auto max-w-full whitespace-pre select-text">
              <code>{codeBody}</code>
            </pre>
          </div>
        );
      }
      if (!seg.trim()) return null;
      return (
        <div
          key={i}
          className="whitespace-pre-wrap break-words [word-break:break-word] [overflow-wrap:anywhere] select-text"
        >
          {renderTextWithLinks(seg)}
        </div>
      );
    });
  };

  return (
    <div className="fixed inset-0 z-50 md:static md:inset-auto md:z-20 p-0 md:p-1 md:pl-0 h-full shrink-0 flex bg-slate-950/80 md:bg-transparent backdrop-blur-sm md:backdrop-blur-none justify-end">
      <div className="w-full md:w-96 bg-slate-900 border-l md:border border-slate-800 md:rounded-[12px] flex flex-col h-full z-20 shrink-0 shadow-2xl md:shadow-md select-none text-slate-200 overflow-hidden">
      {/* Top Header: Mutually Exclusive Panel Title (Server Config OR AI Assistant) */}
      <div className="border-b border-slate-800 px-4 py-3 flex items-center justify-between bg-slate-950/80 shrink-0">
        {contextualDrawer.activeTab === 'config' ? (
          <div className="flex items-center space-x-2">
            <Server className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-bold text-white tracking-wide uppercase">
              {contextualDrawer.editingHost ? 'Edit Server Host' : 'Server Configuration'}
            </span>
          </div>
        ) : (
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-bold text-white tracking-wide uppercase">
              OpTerm Assistant
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={closeDrawer}
          className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors"
          title="Close Panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tab 1: Server Configuration Form */}
      {contextualDrawer.activeTab === 'config' && (
        <form className="flex-1 flex flex-col overflow-y-auto px-4 py-3 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white tracking-wide">
              {contextualDrawer.editingHost ? 'Edit Server Host' : 'New Server Host'}
            </h3>
            {contextualDrawer.editingHost && (
              <span className="text-[10px] font-mono text-slate-500 truncate max-w-[120px]">
                {hostId}
              </span>
            )}
          </div>

          {/* Host Name */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Server Display Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Production Web SG-01"
              className="w-full bg-slate-950 border border-slate-700/80 rounded-md px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Hostname & Port */}
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2 space-y-1">
              <label className="text-xs font-medium text-slate-300">Hostname / IP</label>
              <input
                type="text"
                required
                value={hostname}
                onChange={(e) => setHostname(e.target.value)}
                placeholder="192.168.1.100 or domain.com"
                className="w-full bg-slate-950 border border-slate-700/80 rounded-md px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-300">Port</label>
              <input
                type="number"
                value={port}
                onChange={(e) => setPort(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-700/80 rounded-md px-2 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono text-center"
              />
            </div>
          </div>

          {/* Username */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-300">Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="root, ubuntu, deploy"
              className="w-full bg-slate-950 border border-slate-700/80 rounded-md px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>

          {/* Group / Tag Selector */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-300">Group / Folder</label>
              <button
                type="button"
                onClick={() => setShowNewGroupInput(!showNewGroupInput)}
                className="text-[11px] text-emerald-400 hover:text-emerald-300 flex items-center space-x-1"
              >
                <FolderPlus className="w-3 h-3" />
                <span>+ Group</span>
              </button>
            </div>

            {showNewGroupInput && (
              <div className="flex items-center space-x-1.5 p-1.5 bg-slate-950 rounded border border-slate-700 mb-1">
                <input
                  type="text"
                  placeholder="New group name..."
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="bg-transparent border-none text-xs text-white focus:outline-none flex-1"
                />
                <button
                  type="button"
                  onClick={handleQuickAddGroup}
                  className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded text-xs font-medium hover:bg-emerald-500/30"
                >
                  Add
                </button>
              </div>
            )}

            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="">(No Group / Ungrouped)</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          {/* Unified Authentication Fields (Username, Password, and SSH Key simultaneously) */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-200">Credentials & Key Authentication</label>
              <span className="text-[10px] text-slate-500 font-mono">SSH Key takes priority</span>
            </div>

            {/* Password Field */}
            <div>
              <label className="text-[11px] font-medium text-slate-300 block mb-1">
                Password <span className="text-slate-500 font-normal">(or private key passphrase)</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter server password or passphrase..."
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-3 pr-8 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* SSH Key Selection & Upload */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-medium text-slate-300">
                  SSH Private Key <span className="text-slate-500 font-normal">(Optional / Primary)</span>
                </label>
                {privateKeyId && (
                  <button
                    type="button"
                    onClick={() => setPrivateKeyId('')}
                    className="text-[10px] text-rose-400 hover:underline"
                  >
                    Clear Key
                  </button>
                )}
              </div>

              <select
                value={privateKeyId}
                onChange={(e) => setPrivateKeyId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 transition-colors"
              >
                <option value="">(No SSH Key - Use Password)</option>
                {keys.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name} ({k.keyType.toUpperCase()})
                  </option>
                ))}
              </select>

              {/* Inline File Picker + Drag-and-Drop Zone */}
              <input
                ref={keyFileInputRef}
                type="file"
                accept=".pem,.ppk,.key,.pub,*"
                onChange={handleKeyFileSelect}
                className="hidden"
              />
              <div
                onClick={() => keyFileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleKeyDrop(e);
                }}
                className="border-2 border-dashed border-slate-700/80 hover:border-emerald-500/60 rounded-xl p-3 text-center transition-colors bg-slate-950/40 hover:bg-slate-950/70 cursor-pointer flex flex-col items-center justify-center space-y-1 group"
              >
                <FileUp className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                <p className="text-[11px] text-slate-200 font-medium">
                  Click to Upload or Drop <span className="font-mono text-emerald-400">.pem / .key / id_rsa / id_ed25519</span>
                </p>
                <p className="text-[10px] text-slate-500">Auto-imports into SQLite Keychain</p>
              </div>
            </div>
          </div>

          {/* Operating System / Distribution Selector */}
          <div className="pt-2 border-t border-slate-800 space-y-1.5">
            <label className="text-xs font-medium text-slate-300">OS Distribution</label>
            <OsSelectDropdown
              value={osDistro}
              onChange={(distro) => setOsDistro(distro)}
            />
            <p className="text-[10px] text-slate-500">Auto-probes via /etc/os-release on first SSH connect</p>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-slate-800 flex flex-col space-y-2 mt-auto">
            <button
              type="button"
              onClick={handleSaveAndConnect}
              className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-md text-xs flex items-center justify-center space-x-2 transition-all shadow-md active:scale-[0.99]"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Save & Connect</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSaveHostOnly}
                className="py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md text-xs font-medium flex items-center justify-center space-x-1.5 transition-colors border border-slate-700"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Only</span>
              </button>

              <button
                type="button"
                onClick={handleMergeInActiveSplit}
                className="py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-md text-xs font-medium flex items-center justify-center space-x-1.5 transition-colors border border-slate-700"
                title="Open into active split pane"
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Merge in Split</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Tab 2: AI Assistant Copilot */}
      {contextualDrawer.activeTab === 'ai' && (
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* AI Sub-header: Buffer Context & Reasoning Effort */}
          <div className="px-4 py-2 border-b border-slate-800 bg-slate-950/40 flex items-center justify-between text-xs">
            <div className="flex items-center space-x-1.5 text-slate-400">
              <Terminal className="w-3.5 h-3.5 text-emerald-400" />
              <span className="truncate max-w-[140px]">
                {activePaneId ? `Pane: ${activePaneId}` : 'No pane active'}
              </span>
            </div>

            {/* Effort Control & Clear */}
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-1">
                <span className="text-[10px] text-slate-500">Effort:</span>
                {(['low', 'medium', 'high'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setReasoningEffort(lvl)}
                    className={`px-1.5 py-0.5 text-[10px] rounded uppercase font-bold transition-colors ${
                      reasoningEffort === lvl
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-400 hover:text-white bg-slate-800'
                    }`}
                  >
                    {lvl[0]}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={clearMessages}
                title="Clear conversation"
                className="p-1 rounded text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-3 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col space-y-1.5 min-w-0 w-full ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[92%] min-w-0 px-3 py-2.5 rounded-lg text-xs leading-relaxed break-words [word-break:break-word] [overflow-wrap:anywhere] overflow-hidden ${
                    msg.role === 'user'
                      ? 'bg-emerald-600 text-white rounded-br-none shadow-sm'
                      : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-none'
                  }`}
                >
                  {renderFormattedMessage(msg.content)}

                  {msg.role === 'assistant' &&
                    (msg.content.includes('API Key') || msg.content.includes('Settings (Ctrl+,)')) && (
                      <button
                        type="button"
                        onClick={() => {
                          closeDrawer();
                          setCurrentView('settings');
                        }}
                        className="mt-2.5 px-2.5 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded text-[11px] font-semibold transition-colors"
                      >
                        Open AI Provider Settings
                      </button>
                    )}
                </div>

                {/* Interactive Action Cards */}
                {msg.actionCards && msg.actionCards.length > 0 && (
                  <div className="w-full min-w-0 space-y-2 mt-1">
                    {msg.actionCards.map((card) => (
                      <div
                        key={card.id}
                        className="p-2.5 rounded-md bg-slate-950 border border-emerald-500/30 space-y-2 shadow-sm min-w-0 overflow-hidden"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] min-w-0">
                          <span className="font-semibold text-emerald-400 flex items-center space-x-1 min-w-0 truncate">
                            {card.isReadOnly ? (
                              <Terminal className="w-3 h-3 text-emerald-400 shrink-0" />
                            ) : (
                              <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
                            )}
                            <span className="truncate">{card.description}</span>
                          </span>
                          <span
                            className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold shrink-0 ${
                              card.status === 'executed'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : card.status === 'rejected'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {card.status}
                          </span>
                        </div>

                        <div className="p-2 bg-slate-900 rounded font-mono text-[11px] text-slate-100 overflow-x-auto max-w-full border border-slate-800 whitespace-pre select-text">
                          {card.command}
                        </div>

                        {card.status === 'pending' && (
                          <div className="flex items-center space-x-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => executeActionCard(card)}
                              className="flex-1 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded text-xs flex items-center justify-center space-x-1 transition-colors"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>Run in Terminal</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopy(card.command)}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs transition-colors"
                              title="Copy to clipboard"
                            >
                              {copiedCmd === card.command ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => rejectActionCard(card.id)}
                              className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                              title="Dismiss"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {isGenerating && (
              <div className="flex items-center space-x-2 text-xs text-emerald-400 animate-pulse">
                <Sparkles className="w-3.5 h-3.5" />
                <span>OpTerm Assistant is analyzing server context...</span>
              </div>
            )}
          </div>

          {/* AI Prompt Input Bar */}
          <form
            onSubmit={handleAiSend}
            className="p-3 border-t border-slate-800 bg-slate-950/80 flex items-center space-x-2"
          >
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Ask OpTerm Assistant or diagnose current terminal..."
              className="flex-1 bg-slate-900 border border-slate-700/80 rounded-md px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={!aiPrompt.trim() || isGenerating}
              className="p-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 rounded-md transition-colors shadow-sm"
              title="Send Prompt"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
      </div>
    </div>
  );
};
