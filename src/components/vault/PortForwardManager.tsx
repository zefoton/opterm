import React, { useState } from 'react';
import {
  Network,
  Plus,
  ArrowRight,
  Play,
  Square,
  Trash2,
  X,
  AlertCircle,
  Edit2,
  Laptop,
  Server,
  Globe,
  Shield,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import type { PortForwardRule } from '../../types';
import { useAppStore } from '../../store/useAppStore';
import { TauriIpcService } from '../../services/tauriIpc';
import { ServerSelectDropdown } from '../common/ServerSelectDropdown';

export const PortForwardManager: React.FC = () => {
  const { forwards, hosts, saveForward, toggleForward, deleteForward } = useAppStore();

  const [deleteConfirmRuleId, setDeleteConfirmRuleId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<PortForwardRule | null>(null);
  const [formName, setFormName] = useState('');
  const [formHostId, setFormHostId] = useState(hosts[0]?.id || '');
  const [formType, setFormType] = useState<'local' | 'remote' | 'dynamic'>('local');
  const [formLocalPort, setFormLocalPort] = useState<string>('8080');
  const [formRemoteHost, setFormRemoteHost] = useState('127.0.0.1');
  const [formRemotePort, setFormRemotePort] = useState<string>('80');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [copiedRuleId, setCopiedRuleId] = useState<string | null>(null);

  const handleCopyEndpoint = (rule: PortForwardRule) => {
    const addr = rule.forwardType === 'local'
      ? `http://127.0.0.1:${rule.localPort}`
      : `127.0.0.1:${rule.localPort}`;
    TauriIpcService.writeClipboardText(addr).catch(() => {});
    setCopiedRuleId(rule.id);
    setTimeout(() => setCopiedRuleId(null), 1500);
  };

  const isLocalPortEmpty = formLocalPort.trim() === '';
  const isRemotePortEmpty = formType !== 'dynamic' && formRemotePort.trim() === '';
  const isPortInvalid =
    isLocalPortEmpty ||
    isRemotePortEmpty ||
    Number(formLocalPort) < 1 ||
    Number(formLocalPort) > 65535 ||
    (formType !== 'dynamic' && (Number(formRemotePort) < 1 || Number(formRemotePort) > 65535));

  const handleOpenAdd = () => {
    setEditingRule(null);
    setFormName('');
    setFormHostId(hosts[0]?.id || '');
    setFormType('local');
    setFormLocalPort('8080');
    setFormRemoteHost('127.0.0.1');
    setFormRemotePort('80');
    setIsSidebarOpen(true);
  };

  const handleStartEdit = (rule: PortForwardRule) => {
    setEditingRule(rule);
    setFormName(rule.name);
    setFormHostId(rule.hostId);
    setFormType(rule.forwardType);
    setFormLocalPort(String(rule.localPort));
    setFormRemoteHost(rule.remoteHost === 'SOCKS5' ? '127.0.0.1' : rule.remoteHost);
    setFormRemotePort(rule.remotePort > 0 ? String(rule.remotePort) : '80');
    setIsSidebarOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPortInvalid) return;

    const defaultName =
      formType === 'dynamic'
        ? `SOCKS5 Proxy :${formLocalPort}`
        : `Tunnel ${formLocalPort} -> ${formRemotePort}`;

    const rulePayload: PortForwardRule = {
      id: editingRule ? editingRule.id : `fwd-${Date.now()}`,
      name: formName.trim() || defaultName,
      hostId: formHostId || hosts[0]?.id || '',
      forwardType: formType,
      localPort: Number(formLocalPort),
      remoteHost: formType === 'dynamic' ? 'SOCKS5' : formRemoteHost,
      remotePort: formType === 'dynamic' ? 0 : Number(formRemotePort),
      active: editingRule ? editingRule.active : false,
      status: editingRule ? editingRule.status : 'stopped',
      bytesTransferred: editingRule ? editingRule.bytesTransferred : 0,
    };

    await saveForward(rulePayload);
    setEditingRule(null);
    setFormName('');
    setFormLocalPort('8080');
    setFormRemotePort('80');
    setIsSidebarOpen(false);
  };

  const handleToggle = async (rule: PortForwardRule) => {
    try {
      setErrorMessage(null);
      setTogglingId(rule.id);
      await toggleForward(rule.id, !rule.active);
    } catch (e: any) {
      setErrorMessage(typeof e === 'string' ? e : e?.message || 'Failed to toggle SSH tunnel');
    } finally {
      setTogglingId(null);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="flex-1 flex h-full w-full bg-slate-950 overflow-hidden select-none">
      {/* Main Port Forwarding List */}
      <div className="flex-1 flex flex-col h-full p-6 overflow-y-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-2">
            <Network className="text-emerald-400" size={22} />
            <span>Port Forwarding &amp; SSH Tunnels</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Local (<span className="font-mono text-emerald-400">-L</span>), Remote (<span className="font-mono text-emerald-400">-R</span>), and Dynamic SOCKS5 (<span className="font-mono text-emerald-400">-D</span>) SSH tunnels.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold shadow-md transition-all self-start md:self-auto cursor-pointer"
        >
          <Plus size={15} />
          <span>Add Forward Rule</span>
        </button>
      </div>

      {errorMessage && (
        <div className="mt-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle size={15} className="text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-[11px] underline hover:text-white ml-3"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Rules Grid */}
      <div className="space-y-3 mt-4">
        {forwards.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs border border-slate-800 rounded-lg bg-slate-900/20">
            No port forwarding rules created. Click 'Add Forward Rule' to configure Local (-L), Remote (-R), or Dynamic (-D) tunnels.
          </div>
        ) : (
          forwards.map((rule) => {
            const host = hosts.find((h) => h.id === rule.hostId);
            const isToggling = togglingId === rule.id;
            return (
              <div
                key={rule.id}
                className={`bg-slate-900 border rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${
                  rule.active
                    ? 'border-emerald-500/60 shadow-md shadow-emerald-500/5'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center space-x-2">
                    <span className="font-semibold text-sm text-white font-mono">
                      {rule.name}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                        rule.active
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}
                    >
                      {rule.status}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 border border-slate-700 text-slate-400">
                      {rule.forwardType === 'local'
                        ? 'Local (-L)'
                        : rule.forwardType === 'remote'
                        ? 'Remote (-R)'
                        : 'Dynamic SOCKS5 (-D)'}
                    </span>
                  </div>

                  {/* Tunnel endpoints */}
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-300">
                    <span className="text-emerald-400">127.0.0.1:{rule.localPort}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyEndpoint(rule)}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                      title="Copy Local Address"
                    >
                      {copiedRuleId === rule.id ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                    </button>
                    {rule.active && rule.forwardType === 'local' && (
                      <button
                        type="button"
                        onClick={() => TauriIpcService.openExternalUrl(`http://127.0.0.1:${rule.localPort}`).catch(() => {})}
                        className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[10px] font-sans font-medium transition-colors cursor-pointer"
                        title={`Open http://127.0.0.1:${rule.localPort} in default browser`}
                      >
                        <ExternalLink size={10} />
                        <span>Open in Browser</span>
                      </button>
                    )}
                    <ArrowRight size={13} className="text-slate-500" />
                    <span className="text-white">
                      {rule.forwardType === 'dynamic'
                        ? 'SOCKS5 Dynamic Proxy'
                        : `${rule.remoteHost}:${rule.remotePort}`}
                    </span>
                    <span className="text-slate-500 text-[11px]">
                      via {host?.name || 'Server'}
                    </span>
                  </div>
                </div>

                {/* Right metrics & actions */}
                <div className="flex items-center space-x-3 self-end md:self-auto">
                  <div className="flex items-center space-x-3 text-xs font-mono">
                    <span className="flex items-center space-x-1 text-sky-400 bg-sky-950/40 px-2 py-0.5 rounded border border-sky-800/40" title="Request / Bytes Sent (Tx)">
                      <span className="text-[10px]">↑ Tx:</span>
                      <span>{formatBytes(rule.bytesSent ?? 0)}</span>
                    </span>
                    <span className="flex items-center space-x-1 text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40" title="Response / Bytes Received (Rx)">
                      <span className="text-[10px]">↓ Rx:</span>
                      <span>{formatBytes(rule.bytesReceived ?? 0)}</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={isToggling}
                    onClick={() => handleToggle(rule)}
                    className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                      rule.active
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                    }`}
                  >
                    {rule.active ? (
                      <Square size={12} fill="currentColor" />
                    ) : (
                      <Play size={12} fill="currentColor" />
                    )}
                    <span>
                      {isToggling ? 'Connecting...' : rule.active ? 'Stop' : 'Start'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStartEdit(rule)}
                    className="p-1.5 text-slate-400 hover:text-emerald-400 transition-colors rounded-lg hover:bg-slate-800 cursor-pointer"
                    title="Edit Rule"
                  >
                    <Edit2 size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteConfirmRuleId(rule.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors rounded-lg hover:bg-slate-800 cursor-pointer"
                    title="Delete Rule"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}
        </div>
      </div>

      {/* Right-Hand Rounded Sidebar for Add & Edit Rule */}
      {isSidebarOpen && (
        <div className="p-1 pl-0 h-full shrink-0 flex">
          <div className="w-96 bg-slate-900 border border-slate-800 rounded-[12px] flex flex-col h-full z-20 shrink-0 shadow-md text-slate-200 overflow-hidden animate-in slide-in-from-right-4 duration-150">
            <div className="border-b border-slate-800 px-4 py-3 flex items-center justify-between bg-slate-950/80 shrink-0">
              <div className="flex items-center space-x-2">
                <Network className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-white tracking-wide uppercase">
                  {editingRule ? 'Edit Forward Rule' : 'New Forward Rule'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsSidebarOpen(false);
                  setEditingRule(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="Close Sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 flex flex-col overflow-y-auto p-4 space-y-4">
              {/* Functional Tunnel Illustration Card */}
              <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    {formType === 'local'
                      ? 'Local Tunnel (-L)'
                      : formType === 'remote'
                      ? 'Remote Tunnel (-R)'
                      : 'Dynamic SOCKS5 (-D)'}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 flex items-center space-x-1">
                    <Shield className="w-3 h-3 text-emerald-500" />
                    <span>SSH Encrypted</span>
                  </span>
                </div>

                {/* Visual Diagram */}
                <div className="flex items-center justify-between gap-1.5 py-2 px-1">
                  {/* Left Node */}
                  <div className="flex flex-col items-center text-center min-w-[68px]">
                    <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-sky-400">
                      {formType === 'remote' ? <Server className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                    </div>
                    <span className="text-[10px] font-semibold text-slate-200 mt-1">
                      {formType === 'remote' ? 'SSH Server' : 'Your PC'}
                    </span>
                    <span className="text-[9px] font-mono text-emerald-400">
                      :{formLocalPort || '8080'}
                    </span>
                  </div>

                  {/* Connector 1 */}
                  <div className="flex-1 flex flex-col items-center">
                    <div className="w-full h-[2px] bg-gradient-to-r from-sky-500/60 to-emerald-500/60 relative flex items-center justify-center">
                      <ArrowRight className="w-3 h-3 text-emerald-400 bg-slate-950 rounded-full" />
                    </div>
                    <span className="text-[8px] font-mono text-slate-500 mt-1">SSH</span>
                  </div>

                  {/* Middle Node */}
                  <div className="flex flex-col items-center text-center min-w-[68px]">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                      {formType === 'remote' ? <Laptop className="w-4 h-4" /> : <Server className="w-4 h-4" />}
                    </div>
                    <span className="text-[10px] font-semibold text-slate-200 mt-1 truncate max-w-[70px]">
                      {formType === 'remote'
                        ? 'Your PC'
                        : hosts.find((h) => h.id === formHostId)?.name || 'SSH Host'}
                    </span>
                    <span className="text-[9px] font-mono text-slate-400">Relay</span>
                  </div>

                  {/* Connector 2 */}
                  <div className="flex-1 flex flex-col items-center">
                    <div className="w-full h-[2px] bg-gradient-to-r from-emerald-500/60 to-amber-500/60 relative flex items-center justify-center">
                      <ArrowRight className="w-3 h-3 text-amber-400 bg-slate-950 rounded-full" />
                    </div>
                    <span className="text-[8px] font-mono text-slate-500 mt-1">TCP</span>
                  </div>

                  {/* Right Node */}
                  <div className="flex flex-col items-center text-center min-w-[68px]">
                    <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-amber-400">
                      <Globe className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-200 mt-1 truncate max-w-[70px]">
                      {formType === 'dynamic' ? 'Any Host' : formRemoteHost || 'Target'}
                    </span>
                    <span className="text-[9px] font-mono text-amber-400">
                      {formType === 'dynamic' ? 'SOCKS5' : `:${formRemotePort || '80'}`}
                    </span>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 leading-relaxed border-t border-slate-800/80 pt-2">
                  {formType === 'local'
                    ? `Forwards local port :${formLocalPort || '8080'} on your PC through the SSH server to ${formRemoteHost || '127.0.0.1'}:${formRemotePort || '80'}.`
                    : formType === 'remote'
                    ? `Exposes your local service (${formRemoteHost || '127.0.0.1'}:${formRemotePort || '80'}) on remote port :${formLocalPort || '8080'} of the SSH server.`
                    : `Creates an encrypted SOCKS5 proxy at 127.0.0.1:${formLocalPort || '8080'} to route browser & app traffic through the SSH server.`}
                </p>
              </div>

            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1">Rule Name</label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Postgres Remote DB Tunnel"
                className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1">Target SSH Host</label>
              <ServerSelectDropdown
                hosts={hosts}
                selectedHostId={formHostId}
                onSelectHost={(h) => setFormHostId(h.id)}
                placeholder="Select Target Server..."
                buttonClassName="w-full"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 block mb-1">Forward Type</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setFormType('local')}
                  className={`py-1.5 text-xs font-medium rounded border transition-colors ${
                    formType === 'local'
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  Local (-L)
                </button>
                <button
                  type="button"
                  onClick={() => setFormType('remote')}
                  className={`py-1.5 text-xs font-medium rounded border transition-colors ${
                    formType === 'remote'
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  Remote (-R)
                </button>
                <button
                  type="button"
                  onClick={() => setFormType('dynamic')}
                  className={`py-1.5 text-xs font-medium rounded border transition-colors ${
                    formType === 'dynamic'
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  Dynamic (-D)
                </button>
              </div>
            </div>

            {formType === 'dynamic' ? (
              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">
                  Local SOCKS5 Bind Port (127.0.0.1)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formLocalPort}
                  onChange={(e) => setFormLocalPort(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="8080"
                  className={`w-full bg-slate-950 border rounded-xl px-3 py-1.5 text-xs text-white font-mono focus:outline-none ${
                    isLocalPortEmpty
                      ? 'border-amber-500/80 focus:border-amber-400'
                      : 'border-slate-700 focus:border-emerald-500'
                  }`}
                />
                {isLocalPortEmpty && (
                  <p className="text-[10px] text-amber-400 mt-1 flex items-center space-x-1">
                    <AlertCircle size={11} />
                    <span>Port is required</span>
                  </p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">Local Port</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formLocalPort}
                    onChange={(e) => setFormLocalPort(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="8080"
                    className={`w-full bg-slate-950 border rounded-xl px-2 py-1.5 text-xs text-white font-mono focus:outline-none text-center ${
                      isLocalPortEmpty
                        ? 'border-amber-500/80 focus:border-amber-400'
                        : 'border-slate-700 focus:border-emerald-500'
                    }`}
                  />
                  {isLocalPortEmpty && (
                    <p className="text-[10px] text-amber-400 mt-1">Port is required</p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">Remote Host</label>
                  <input
                    type="text"
                    required
                    value={formRemoteHost}
                    onChange={(e) => setFormRemoteHost(e.target.value)}
                    placeholder="127.0.0.1"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500 text-center"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">Remote Port</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formRemotePort}
                    onChange={(e) => setFormRemotePort(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="80"
                    className={`w-full bg-slate-950 border rounded-xl px-2 py-1.5 text-xs text-white font-mono focus:outline-none text-center ${
                      isRemotePortEmpty
                        ? 'border-amber-500/80 focus:border-amber-400'
                        : 'border-slate-700 focus:border-emerald-500'
                    }`}
                  />
                  {isRemotePortEmpty && (
                    <p className="text-[10px] text-amber-400 mt-1">Port is required</p>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-800 mt-auto">
              <button
                type="button"
                onClick={() => {
                  setIsSidebarOpen(false);
                  setEditingRule(null);
                }}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPortInvalid}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-semibold rounded-xl text-xs transition-colors shadow-sm cursor-pointer"
              >
                {editingRule ? 'Update Rule' : 'Save Rule'}
              </button>
            </div>
          </form>
        </div>
      </div>
      )}

      {/* Delete Port Forward Rule Confirmation Modal */}
      {deleteConfirmRuleId && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-semibold text-white">Delete Port Forward Rule?</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Are you sure you want to delete this forwarding rule? Active tunnels using this rule will be terminated.
            </p>
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmRuleId(null)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteForward(deleteConfirmRuleId);
                  setDeleteConfirmRuleId(null);
                }}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-medium rounded text-xs transition-colors shadow-sm cursor-pointer"
              >
                Delete Rule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
