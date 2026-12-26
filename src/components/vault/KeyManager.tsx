import React, { useState, useRef, useEffect } from 'react';
import {
  KeyRound,
  Plus,
  FileUp,
  Copy,
  Check,
  Trash2,
  Edit2,
  ShieldCheck,
  X,
  Sparkles,
  Upload,
  ChevronDown,
  FileText,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TauriIpcService } from '../../services/tauriIpc';
import { SshKeyItem } from '../../types';

export const KeyManager: React.FC = () => {
  const { keys, saveKey, deleteKey, generateKey } = useAppStore();

  const [deleteConfirmKeyId, setDeleteConfirmKeyId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [genName, setGenName] = useState('');
  const [genType, setGenType] = useState<'ed25519' | 'rsa'>('ed25519');
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const [editingKey, setEditingKey] = useState<SshKeyItem | null>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [sidebarMode, setSidebarMode] = useState<'manual' | 'file' | 'generate' | 'edit' | null>(null);
  const [manualName, setManualName] = useState('');
  const [manualPrivateKey, setManualPrivateKey] = useState('');
  const [manualPublicKey, setManualPublicKey] = useState('');
  const [editName, setEditName] = useState('');
  const [editPublicKey, setEditPublicKey] = useState('');
  const [editPrivateKey, setEditPrivateKey] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const addDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (addDropdownRef.current && !addDropdownRef.current.contains(e.target as Node)) {
        setAddMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleCopy = async (id: string, text: string) => {
    try {
      await TauriIpcService.writeClipboardText(text);
      setCopiedKeyId(id);
      setTimeout(() => setCopiedKeyId(null), 1500);
    } catch {
      // Fallback
    }
  };

  const handleManualAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim() || !manualPrivateKey.trim()) return;

    const isEd =
      manualPrivateKey.includes('ED25519') ||
      manualPrivateKey.includes('ssh-ed25519') ||
      manualName.toLowerCase().includes('ed25519');

    const newKey: SshKeyItem = {
      id: `key-${Date.now()}`,
      name: manualName.trim(),
      keyType: isEd ? 'ed25519' : 'rsa',
      publicKey: manualPublicKey.trim(),
      privateKey: manualPrivateKey.trim(),
      fingerprint: '',
      createdAt: new Date().toISOString(),
    };

    await saveKey(newKey);
    setManualName('');
    setManualPrivateKey('');
    setManualPublicKey('');
    setSidebarMode(null);
    setUploadStatus(`Saved key "${newKey.name}" into encrypted keychain.`);
    setTimeout(() => setUploadStatus(null), 3000);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genName.trim()) return;
    await generateKey(genName.trim(), genType);
    setGenName('');
    setSidebarMode(null);
  };

  // Shared helper to process imported SSH private/public key files from File Picker or Drag-and-Drop
  const importKeyFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      if (content && content.trim()) {
        const isEd =
          content.includes('ED25519') ||
          content.includes('ssh-ed25519') ||
          file.name.toLowerCase().includes('ed25519');
        const cleanName = file.name.replace(/\.[^/.]+$/, '') || `key_${Date.now()}`;

        const newKey: SshKeyItem = {
          id: `key-${Date.now()}`,
          name: cleanName,
          keyType: isEd ? 'ed25519' : 'rsa',
          publicKey: content.trim().startsWith('ssh-') ? content.trim() : '',
          privateKey: content.trim(),
          fingerprint: '',
          createdAt: new Date().toISOString(),
        };

        await saveKey(newKey);
        setSidebarMode(null);
        setUploadStatus(`Imported key "${cleanName}" into encrypted keychain.`);
        setTimeout(() => setUploadStatus(null), 3000);
      }
    };
    reader.readAsText(file);
  };

  // Drag and Drop Zone Handler
  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      importKeyFile(files[0]);
    }
  };

  // Native File Input Handler
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      importKeyFile(file);
    }
    e.target.value = '';
  };

  const handleStartEdit = (key: SshKeyItem) => {
    setEditingKey(key);
    setEditName(key.name);
    setEditPublicKey(key.publicKey);
    setEditPrivateKey(key.privateKey);
    setSidebarMode('edit');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingKey || !editName.trim()) return;

    const updated: SshKeyItem = {
      ...editingKey,
      name: editName.trim(),
      publicKey: editPublicKey.trim(),
      privateKey: editPrivateKey.trim(),
    };

    await saveKey(updated);
    setEditingKey(null);
    setSidebarMode(null);
  };

  return (
    <div className="flex-1 flex h-full bg-slate-950 overflow-hidden select-none">
      {/* Hidden File Input for Native File Picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pem,.ppk,.key,.pub,*"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Main Keychain List View */}
      <div className="flex-1 flex flex-col h-full p-6 overflow-y-auto">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
              <KeyRound className="w-5 h-5 text-emerald-400" />
              <span>Encrypted Keychain &amp; Identities</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Import or generate Ed25519 and RSA private keys encrypted in your SQLite Vault.
            </p>
          </div>

          <div className="flex items-center space-x-2 self-start sm:self-auto">
            {/* Add Dropdown */}
            <div ref={addDropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setAddMenuOpen((o) => !o)}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold rounded-xl text-xs flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-400" />
                <span>Add</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {addMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-44 bg-slate-900 border border-slate-700/80 rounded-xl shadow-xl py-1 z-30 animate-in fade-in zoom-in-95 duration-100">
                  <button
                    type="button"
                    onClick={() => {
                      setAddMenuOpen(false);
                      setSidebarMode('manual');
                    }}
                    className="w-full px-3 py-2 text-left text-xs text-slate-200 hover:bg-slate-800 flex items-center space-x-2 transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Manual Input</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddMenuOpen(false);
                      setSidebarMode('file');
                    }}
                    className="w-full px-3 py-2 text-left text-xs text-slate-200 hover:bg-slate-800 flex items-center space-x-2 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-emerald-400" />
                    <span>From File</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSidebarMode('generate')}
              className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-xl text-xs flex items-center space-x-1.5 transition-all shadow-md active:scale-[0.99] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate Key Pair</span>
            </button>
          </div>
        </div>

        {uploadStatus && (
          <div className="mt-4 p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 flex items-center space-x-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{uploadStatus}</span>
          </div>
        )}

        {/* Keys List */}
        <div className="space-y-3 mt-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Stored SSH Keys ({keys.length})
          </h2>

          {keys.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs border border-slate-800 rounded-xl bg-slate-900/20">
              No SSH keys in keychain yet. Click &apos;Add&apos; or &apos;Generate Key Pair&apos; above.
            </div>
          ) : (
            keys.map((key) => (
              <div
                key={key.id}
                className="p-4 bg-slate-900/80 hover:bg-slate-900 border border-slate-800 rounded-xl transition-all shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-semibold text-white truncate">{key.name}</span>
                    <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      {key.keyType}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-400 flex items-center space-x-1.5 truncate">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="truncate">{key.fingerprint}</span>
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2 self-end md:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(key.id, key.publicKey || key.privateKey)}
                    className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-medium flex items-center space-x-1.5 transition-colors border border-slate-700 cursor-pointer"
                    title="Copy Public Key"
                  >
                    {copiedKeyId === key.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Public Key</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStartEdit(key)}
                    className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                    title="Edit Key"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteConfirmKeyId(key.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                    title="Delete Key"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right-Hand Rounded Sidebar (Manual Input, From File, Generate, or Edit) */}
      {sidebarMode && (
        <div className="p-1 pl-0 h-full shrink-0 flex">
          <div className="w-96 bg-slate-900 border border-slate-800 rounded-[12px] flex flex-col h-full z-20 shrink-0 shadow-md text-slate-200 overflow-hidden animate-in slide-in-from-right-4 duration-150">
            <div className="border-b border-slate-800 px-4 py-3 flex items-center justify-between bg-slate-950/80 shrink-0">
              <div className="flex items-center space-x-2">
                {sidebarMode === 'manual' ? (
                  <FileText className="w-4 h-4 text-emerald-400" />
                ) : sidebarMode === 'generate' ? (
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                ) : sidebarMode === 'edit' ? (
                  <Edit2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <FileUp className="w-4 h-4 text-emerald-400" />
                )}
                <span className="text-xs font-bold text-white tracking-wide uppercase">
                  {sidebarMode === 'manual'
                    ? 'Manual Input Key'
                    : sidebarMode === 'generate'
                    ? 'Generate SSH Key Pair'
                    : sidebarMode === 'edit'
                    ? 'Edit SSH Key'
                    : 'Import Key From File'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSidebarMode(null);
                  setEditingKey(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="Close Sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {sidebarMode === 'generate' ? (
              <form
                onSubmit={async (e) => {
                  await handleGenerate(e);
                  setSidebarMode(null);
                }}
                className="flex-1 flex flex-col overflow-y-auto p-4 space-y-4"
              >
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">Key Name</label>
                  <input
                    type="text"
                    required
                    value={genName}
                    onChange={(e) => setGenName(e.target.value)}
                    placeholder="e.g. id_ed25519_production"
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1.5">Algorithm</label>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => setGenType('ed25519')}
                      className={`py-2 px-3 text-xs font-medium rounded-xl border text-left transition-colors cursor-pointer ${
                        genType === 'ed25519'
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      Ed25519 (Recommended, fast &amp; modern)
                    </button>
                    <button
                      type="button"
                      onClick={() => setGenType('rsa')}
                      className={`py-2 px-3 text-xs font-medium rounded-xl border text-left transition-colors cursor-pointer ${
                        genType === 'rsa'
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      RSA 4096-bit (Legacy compatibility)
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-800 mt-auto">
                  <button
                    type="button"
                    onClick={() => setSidebarMode(null)}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-xl text-xs transition-colors shadow-sm cursor-pointer"
                  >
                    Generate &amp; Save
                  </button>
                </div>
              </form>
            ) : sidebarMode === 'edit' && editingKey ? (
              <form
                onSubmit={handleSaveEdit}
                className="flex-1 flex flex-col overflow-y-auto p-4 space-y-4"
              >
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">Key Name</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">Public Key</label>
                  <textarea
                    rows={3}
                    value={editPublicKey}
                    onChange={(e) => setEditPublicKey(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-2.5 text-xs text-slate-300 font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">Private Key</label>
                  <textarea
                    rows={7}
                    value={editPrivateKey}
                    onChange={(e) => setEditPrivateKey(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-2.5 text-xs text-emerald-300 font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-800 mt-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingKey(null);
                      setSidebarMode(null);
                    }}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-xl text-xs transition-colors shadow-sm cursor-pointer"
                  >
                    Save Key
                  </button>
                </div>
              </form>
            ) : sidebarMode === 'manual' ? (
              <form
                onSubmit={handleManualAddSubmit}
                className="flex-1 flex flex-col overflow-y-auto p-4 space-y-4"
              >
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">
                    Key Name / Label
                  </label>
                  <input
                    type="text"
                    required
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="e.g. AWS Production Bastion, id_ed25519"
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">
                    Private Key Text (OpenSSH, PEM, or PKCS#8)
                  </label>
                  <textarea
                    rows={7}
                    required
                    value={manualPrivateKey}
                    onChange={(e) => setManualPrivateKey(e.target.value)}
                    placeholder="-----BEGIN OPENSSH PRIVATE KEY-----&#10;...&#10;-----END OPENSSH PRIVATE KEY-----"
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-3 text-xs text-emerald-300 font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1">
                    Public Key (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={manualPublicKey}
                    onChange={(e) => setManualPublicKey(e.target.value)}
                    placeholder="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5... user@host"
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-2.5 text-xs text-slate-300 font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-800 mt-auto">
                  <button
                    type="button"
                    onClick={() => setSidebarMode(null)}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-xl text-xs transition-colors shadow-sm cursor-pointer"
                  >
                    Save to Keychain
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex-1 flex flex-col p-4 space-y-4">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Select or drag and drop an SSH private key file from your workstation to encrypt and store it in your local vault.
                </p>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleFileDrop}
                  className={`flex-1 min-h-[220px] border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                    isDragging
                      ? 'border-emerald-400 bg-emerald-500/10'
                      : 'border-slate-700 hover:border-emerald-500/60 bg-slate-950/60 hover:bg-slate-950'
                  }`}
                >
                  <FileUp
                    className={`w-10 h-10 mb-3 transition-colors ${
                      isDragging ? 'text-emerald-400' : 'text-emerald-500/80'
                    }`}
                  />
                  <h4 className="text-xs font-semibold text-slate-200">
                    Click to Browse or Drag &amp; Drop Key File
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                    Supports <span className="font-mono text-emerald-400">.pem</span>,{' '}
                    <span className="font-mono text-emerald-400">.ppk</span>,{' '}
                    <span className="font-mono text-emerald-400">id_rsa</span>,{' '}
                    <span className="font-mono text-emerald-400">id_ed25519</span>, or{' '}
                    <span className="font-mono text-emerald-400">.key</span>
                  </p>
                  <button
                    type="button"
                    className="mt-4 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-xl text-xs transition-colors shadow-sm"
                  >
                    Choose Key File
                  </button>
                </div>

                <div className="flex items-center justify-end pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSidebarMode(null)}
                    className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete Key Confirmation Modal */}
      {deleteConfirmKeyId && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-semibold text-white">Delete SSH Key?</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Are you sure you want to delete this SSH key from your vault? Servers configured to use this key will no longer be able to authenticate.
            </p>
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmKeyId(null)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteKey(deleteConfirmKeyId);
                  setDeleteConfirmKeyId(null);
                }}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-medium rounded text-xs transition-colors shadow-sm cursor-pointer"
              >
                Delete Key
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
