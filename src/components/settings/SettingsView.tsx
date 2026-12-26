import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Sparkles,
  Terminal,
  Keyboard,
  Info,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Save,
  Archive,
  Download,
  Upload,
  Wifi,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TauriIpcService } from '../../services/tauriIpc';
import { AppSettings, WifiSyncStatus } from '../../types';
import { TERMINAL_THEMES } from '../../themes/terminalThemes';
import { applyUiTheme } from '../../themes/uiThemes';
import { APP_VERSIONS } from '../../version';
import logoImg from '../../assets/logo.png';

interface SettingsViewProps {
  onBack?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onBack }) => {
  const currentAppVersion = APP_VERSIONS.desktop;
  const {
    settings,
    saveSettings,
    reloadAllVaultData,
    setCurrentView,
    tabs,
  } = useAppStore();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      setCurrentView(tabs.length > 0 ? 'terminals' : 'hosts');
    }
  };

  // Keyboard shortcut: Esc to go back
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleBack();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [tabs.length]);

  const [activeTab, setActiveTab] = useState<'terminal' | 'ai' | 'backup' | 'sync' | 'shortcuts' | 'about'>('terminal');
  const restoreInputRef = useRef<HTMLInputElement>(null);

  // Wi-Fi Direct QR Sync state
  const [syncStatus, setSyncStatus] = useState<WifiSyncStatus | null>(null);
  const [selectedSyncHost, setSelectedSyncHost] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [syncBusy, setSyncBusy] = useState(false);
  const [joinEndpointInput, setJoinEndpointInput] = useState('');
  const [joinPinInput, setJoinPinInput] = useState('');
  const [syncNotice, setSyncNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedAbout, setCopiedAbout] = useState<string | null>(null);

  const buildPayloadForSelectedHost = (st: WifiSyncStatus, hostOverride?: string): string => {
    const targetHost = hostOverride || st.host;
    if (!st.qrPayload) return '';
    try {
      const parsed = JSON.parse(st.qrPayload);
      parsed.host = targetHost;
      return JSON.stringify(parsed);
    } catch {
      return st.qrPayload;
    }
  };

  useEffect(() => {
    if (activeTab === 'sync') {
      TauriIpcService.getWifiSyncStatus().then(async (st) => {
        setSyncStatus(st);
        setSelectedSyncHost(st.host);
        if (st.active && st.qrPayload) {
          const url = await QRCode.toDataURL(st.qrPayload, { width: 220, margin: 2 });
          setQrDataUrl(url);
        } else {
          setQrDataUrl('');
        }
      }).catch(() => {});
    }
  }, [activeTab]);

  const handleSelectSyncHost = async (nextHost: string) => {
    setSelectedSyncHost(nextHost);
    if (syncStatus?.active) {
      const nextPayload = buildPayloadForSelectedHost(syncStatus, nextHost);
      const url = await QRCode.toDataURL(nextPayload, { width: 220, margin: 2 });
      setQrDataUrl(url);
    }
  };

  const handleStartWifiSync = async () => {
    setSyncBusy(true);
    setSyncNotice(null);
    try {
      const st = await TauriIpcService.startWifiSync();
      setSyncStatus(st);
      setSelectedSyncHost(st.host);
      const url = await QRCode.toDataURL(st.qrPayload, { width: 220, margin: 2 });
      setQrDataUrl(url);
    } catch (e) {
      setSyncNotice({ type: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setSyncBusy(false);
    }
  };

  const handleStopWifiSync = async () => {
    await TauriIpcService.stopWifiSync().catch(() => {});
    setSyncStatus({ active: false, host: '', hosts: [], port: 0, pin: '', qrPayload: '', expiresAt: '', lastMergedCount: 0 });
    setQrDataUrl('');
  };

  const handleJoinWifiSyncByPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinEndpointInput.trim() || !joinPinInput.trim()) return;
    setSyncBusy(true);
    setSyncNotice(null);
    try {
      const merged = await TauriIpcService.joinWifiSyncPin(joinEndpointInput.trim(), joinPinInput.trim());
      await reloadAllVaultData();
      setJoinPinInput('');
      setSyncNotice({ type: 'success', text: `Sinkronisasi berhasil! ${merged} item baru/terbaru digabungkan.` });
    } catch (e) {
      setSyncNotice({ type: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setSyncBusy(false);
    }
  };

  // Backup & Restore state
  const [exportPassphrase, setExportPassphrase] = useState('');
  const [exportPassphraseConfirm, setExportPassphraseConfirm] = useState('');
  const [restorePassphrase, setRestorePassphrase] = useState('');
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form state
  const [provider, setProvider] = useState(settings.aiProvider || 'openai');
  const [apiKey, setApiKey] = useState(settings.aiApiKey || '');
  const [showApiKey, setShowApiKey] = useState(false);
  const [customBaseUrl, setCustomBaseUrl] = useState(
    settings.aiCustomBaseUrl || 'http://localhost:11434/v1'
  );
  const [selectedModel, setSelectedModel] = useState(settings.aiSelectedModel || 'gpt-4o-mini');
  const [loadedModels, setLoadedModels] = useState<string[]>(settings.aiLoadedModels || []);
  const [reasoningEffort, setReasoningEffort] = useState(settings.aiReasoningEffort || 'medium');

  const [themeId, setThemeId] = useState(settings.theme || 'opterm');
  const [uiThemeId, setUiThemeId] = useState(settings.uiTheme || 'sync_terminal');
  const [terminalCategory, setTerminalCategory] = useState<'all' | 'exclusive' | 'dark' | 'light' | 'classic'>('all');
  const [fontFamily, setFontFamily] = useState(settings.fontFamily || 'Consolas');
  const [fontSize, setFontSize] = useState(settings.fontSize || 14);
  const [cursorStyle, setCursorStyle] = useState(settings.cursorStyle || 'block');
  const [cursorBlink, setCursorBlink] = useState(settings.cursorBlink);
  const [scrollbackLimit, setScrollbackLimit] = useState(settings.scrollbackLimit || 5000);
  const [keepAliveInterval, setKeepAliveInterval] = useState(settings.keepAliveInterval || 15);

  // Model loading state
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [modelLoadStatus, setModelLoadStatus] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  // Sync state when store settings change
  useEffect(() => {
    setProvider(settings.aiProvider || 'openai');
    setApiKey(settings.aiApiKey || '');
    setCustomBaseUrl(settings.aiCustomBaseUrl || 'http://localhost:11434/v1');
    setSelectedModel(settings.aiSelectedModel || 'gpt-4o-mini');
    setLoadedModels(settings.aiLoadedModels || []);
    setReasoningEffort(settings.aiReasoningEffort || 'medium');
    setThemeId(settings.theme || 'opterm');
    setUiThemeId(settings.uiTheme || 'sync_terminal');
    setFontFamily(settings.fontFamily || 'Consolas');
    setFontSize(settings.fontSize || 14);
    setCursorStyle(settings.cursorStyle || 'block');
    setCursorBlink(settings.cursorBlink);
    setScrollbackLimit(settings.scrollbackLimit || 5000);
    setKeepAliveInterval(settings.keepAliveInterval || 15);
  }, [settings]);

  // Load Models Action
  const handleLoadModels = async () => {
    if (!apiKey && provider !== 'custom') {
      setModelLoadStatus({
        success: false,
        message: 'Please enter an API Key first.',
      });
      return;
    }

    setIsLoadingModels(true);
    setModelLoadStatus(null);

    try {
      let models: string[] = [];

      if (provider === 'openai') {
        const res = await fetch('https://api.openai.com/v1/models', {
          headers: { Authorization: `Bearer ${apiKey}` },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        const data = await res.json();
        models = (data.data || [])
          .map((m: { id: string }) => m.id)
          .filter((id: string) => id.includes('gpt') || id.includes('o1') || id.includes('o3'));
      } else if (provider === 'gemini') {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        const data = await res.json();
        models = (data.models || [])
          .map((m: { name: string }) => m.name.replace('models/', ''))
          .filter((id: string) => id.includes('gemini'));
      } else if (provider === 'anthropic') {
        models = [
          'claude-3-5-sonnet-20241022',
          'claude-3-5-haiku-20241022',
          'claude-3-opus-20240229',
        ];
      } else if (provider === 'openrouter') {
        const res = await fetch('https://openrouter.ai/api/v1/models', {
          headers: { Authorization: `Bearer ${apiKey}` },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        const data = await res.json();
        models = (data.data || []).map((m: { id: string }) => m.id).slice(0, 30);
      } else if (provider === 'custom') {
        const baseUrl = customBaseUrl.replace(/\/+$/, '');
        const res = await fetch(`${baseUrl}/models`, {
          headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        const data = await res.json();
        models = (data.data || []).map((m: { id: string }) => m.id);
      }

      if (models.length === 0) {
        throw new Error('No compatible models found for this provider.');
      }

      setLoadedModels(models);
      if (!models.includes(selectedModel)) {
        setSelectedModel(models[0]);
      }

      setModelLoadStatus({
        success: true,
        message: `Successfully loaded ${models.length} models.`,
      });
    } catch (err: unknown) {
      setModelLoadStatus({
        success: false,
        message: err instanceof Error ? err.message : 'Failed to fetch models.',
      });
    } finally {
      setIsLoadingModels(false);
    }
  };

  const [saveSuccess, setSaveSuccess] = useState(false);
  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const updatedSettings: AppSettings = {
      ...settings,
      aiProvider: provider,
      aiApiKey: apiKey,
      aiCustomBaseUrl: customBaseUrl,
      aiSelectedModel: selectedModel,
      aiLoadedModels: loadedModels,
      aiReasoningEffort: reasoningEffort,
      theme: themeId,
      uiTheme: uiThemeId,
      fontFamily,
      fontSize: Number(fontSize),
      cursorStyle,
      cursorBlink,
      scrollbackLimit: Number(scrollbackLimit),
      keepAliveInterval: Number(keepAliveInterval),
    };

    await saveSettings(updatedSettings);
    applyUiTheme(uiThemeId);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleExportBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    setBackupMessage(null);

    if (exportPassphrase.length < 8) {
      setBackupMessage({
        type: 'error',
        text: 'Passphrase enkripsi backup minimal harus 8 karakter.',
      });
      return;
    }
    if (exportPassphrase !== exportPassphraseConfirm) {
      setBackupMessage({
        type: 'error',
        text: 'Konfirmasi passphrase tidak cocok.',
      });
      return;
    }

    setBackupBusy(true);
    try {
      const b64 = await TauriIpcService.exportEncryptedBackup(exportPassphrase);
      const binStr = atob(b64);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) {
        bytes[i] = binStr.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'application/gzip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      a.href = url;
      a.download = `opterm-vault-backup-${timestamp}.tar.gz`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExportPassphrase('');
      setExportPassphraseConfirm('');
      setBackupMessage({
        type: 'success',
        text: 'Brankas berhasil diekspor dan dienkripsi (AES-256-GCM + Argon2id). Simpan file tersebut di tempat aman.',
      });
    } catch (err: unknown) {
      setBackupMessage({
        type: 'error',
        text: `Gagal mengekspor brankas: ${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      setBackupBusy(false);
    }
  };

  const handleRestoreBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    setBackupMessage(null);

    if (!restoreFile) {
      setBackupMessage({
        type: 'error',
        text: 'Pilih file backup (.tar.gz) terlebih dahulu.',
      });
      return;
    }
    if (!restorePassphrase) {
      setBackupMessage({
        type: 'error',
        text: 'Masukkan passphrase enkripsi untuk mendekripsi file backup.',
      });
      return;
    }

    setBackupBusy(true);
    try {
      const buffer = await restoreFile.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const chunks: string[] = [];
      const CHUNK_SIZE = 8192;
      for (let i = 0; i < bytes.byteLength; i += CHUNK_SIZE) {
        chunks.push(String.fromCharCode(...bytes.subarray(i, i + CHUNK_SIZE)));
      }
      const b64 = btoa(chunks.join(''));
      const count = await TauriIpcService.importEncryptedBackup(b64, restorePassphrase);
      await reloadAllVaultData();

      setRestorePassphrase('');
      setRestoreFile(null);
      if (restoreInputRef.current) restoreInputRef.current.value = '';
      setBackupMessage({
        type: 'success',
        text: `Brankas berhasil dipulihkan! ${count} data server, kunci, dan pengaturan berhasil dimuat ulang.`,
      });
    } catch (err: unknown) {
      setBackupMessage({
        type: 'error',
        text: `Gagal memulihkan backup: ${err instanceof Error ? err.message : String(err)}. Pastikan passphrase benar.`,
      });
    } finally {
      setBackupBusy(false);
    }
  };

  return (
    <div className="flex-1 flex h-full w-full bg-slate-950 overflow-hidden select-none">
      {/* Left Column: Navigation Sidebar */}
      <div className="w-64 border-r border-slate-800/80 bg-slate-900/60 flex flex-col justify-between shrink-0">
        <div className="p-4 space-y-4">
          {/* Back to Workspace button */}
          <button
            type="button"
            onClick={handleBack}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 hover:text-white border border-slate-700/60 transition-all shadow-sm cursor-pointer group"
          >
            <div className="flex items-center space-x-2 text-xs font-semibold">
              <ArrowLeft className="w-4 h-4 text-emerald-400 group-hover:-translate-x-0.5 transition-transform" />
              <span>Back to Terminal</span>
            </div>
            <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-mono text-slate-400">
              Esc
            </kbd>
          </button>

          <div>
            <h2 className="text-sm font-bold text-white px-2 tracking-tight">Preferences</h2>
            <p className="text-[11px] text-slate-400 px-2 mt-0.5">Customize your OpTerm environment</p>
          </div>

          {/* Navigation Categories */}
          <nav className="space-y-1">
            <button
              type="button"
              onClick={() => setActiveTab('terminal')}
              className={`w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'terminal'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <Terminal className="w-4 h-4 shrink-0" />
              <span>Terminal Appearance</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('ai')}
              className={`w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'ai'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>AI Assistant Engine</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('backup')}
              className={`w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'backup'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <Archive className="w-4 h-4 shrink-0" />
              <span>Vault Backup & Restore</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('sync')}
              className={`w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'sync'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <Wifi className="w-4 h-4 shrink-0" />
              <span>Wi-Fi Direct QR Sync</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('shortcuts')}
              className={`w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'shortcuts'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <Keyboard className="w-4 h-4 shrink-0" />
              <span>Keyboard Shortcuts</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('about')}
              className={`w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'about'
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <Info className="w-4 h-4 shrink-0" />
              <span>About & System</span>
            </button>
          </nav>
        </div>

        {/* Bottom Footer Info */}
        <div className="p-4 border-t border-slate-800/80 space-y-1 text-center">
          <p className="text-[11px] font-semibold text-slate-300">OpTerm by Zefoton</p>
          <p className="text-[10px] font-mono text-emerald-400">v{currentAppVersion}</p>
        </div>
      </div>

      {/* Right Column: Active Content Panel */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-slate-950">
        {/* Category Header */}
        <div className="h-14 border-b border-slate-800/80 px-6 flex items-center justify-between shrink-0 bg-slate-900/30">
          <div>
            <h1 className="text-sm font-bold text-white capitalize flex items-center space-x-2">
              {activeTab === 'terminal' && <span>Terminal Appearance & Themes</span>}
              {activeTab === 'ai' && <span>AI Assistant & Provider Models</span>}
              {activeTab === 'backup' && <span>Vault Backup, Encryption & Restore</span>}
              {activeTab === 'sync' && <span>Wi-Fi Direct QR Sync (Desktop ↔ Mobile)</span>}
              {activeTab === 'shortcuts' && <span>Keyboard Navigation Reference</span>}
              {activeTab === 'about' && <span>About OpTerm & Legal Information</span>}
            </h1>
          </div>

          {/* Quick Save Feedback button */}
          <div className="flex items-center space-x-3">
            {saveSuccess && (
              <span className="flex items-center space-x-1 text-xs text-emerald-400 font-medium animate-in fade-in">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Preferences Saved!</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => handleSave()}
              className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Changes</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 w-full">
          {/* TAB 1: TERMINAL APPEARANCE */}
          {activeTab === 'terminal' && (
            <div className="space-y-6">
              {/* Theme Categories & Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-200">Terminal Color Scheme</label>
                  <div className="flex items-center space-x-1 bg-slate-900 border border-slate-800 p-0.5 rounded-lg text-[11px]">
                    {(['all', 'exclusive', 'dark', 'light', 'classic'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setTerminalCategory(cat)}
                        className={`px-2.5 py-0.5 rounded-md capitalize transition-colors ${
                          terminalCategory === cat
                            ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {Object.values(TERMINAL_THEMES)
                    .filter((t) => terminalCategory === 'all' || t.category === terminalCategory)
                    .map((t) => {
                      const isSelected = themeId === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setThemeId(t.id)}
                          className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-slate-900 border-emerald-500 shadow-md ring-1 ring-emerald-500/50'
                              : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-slate-200">{t.name}</span>
                            {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                          </div>
                          <div
                            className="w-full h-7 rounded-lg p-1.5 flex items-center justify-between border border-slate-800"
                            style={{ backgroundColor: t.theme.background }}
                          >
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.theme.red }} />
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.theme.green }} />
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.theme.yellow }} />
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.theme.blue }} />
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.theme.magenta }} />
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.theme.cyan }} />
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Typography & Dimensions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-200">Font Family</label>
                  <select
                    value={fontFamily}
                    onChange={(e) => setFontFamily(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Consolas">Consolas (Default)</option>
                    <option value="Cascadia Code">Cascadia Code</option>
                    <option value="Fira Code">Fira Code</option>
                    <option value="JetBrains Mono">JetBrains Mono</option>
                    <option value="Source Code Pro">Source Code Pro</option>
                    <option value="Courier New">Courier New</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-200">
                    Font Size ({fontSize}px)
                  </label>
                  <input
                    type="range"
                    min="10"
                    max="28"
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-800/80">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-200">Cursor Style</label>
                  <select
                    value={cursorStyle}
                    onChange={(e) => setCursorStyle(e.target.value as 'block' | 'underline' | 'bar')}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="block">Block (█)</option>
                    <option value="underline">Underline (_)</option>
                    <option value="bar">Bar (|)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-200">Scrollback Buffer (Lines)</label>
                  <input
                    type="number"
                    value={scrollbackLimit}
                    onChange={(e) => setScrollbackLimit(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-200">SSH Keep-Alive Interval (Seconds)</label>
                  <input
                    type="number"
                    value={keepAliveInterval}
                    onChange={(e) => setKeepAliveInterval(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AI ASSISTANT */}
          {activeTab === 'ai' && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-200">AI Provider</label>
                <select
                  value={provider}
                  onChange={(e) => {
                    const p = e.target.value as AppSettings['aiProvider'];
                    setProvider(p);
                    setLoadedModels([]);
                    if (p === 'openai') setSelectedModel('gpt-4o-mini');
                    else if (p === 'gemini') setSelectedModel('gemini-2.5-flash');
                    else if (p === 'anthropic') setSelectedModel('claude-3-5-sonnet-20241022');
                    else if (p === 'openrouter') setSelectedModel('meta-llama/llama-3.1-70b-instruct');
                    else if (p === 'custom') setSelectedModel('llama3.2');
                  }}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="openai">OpenAI (Official)</option>
                  <option value="gemini">Google Gemini</option>
                  <option value="anthropic">Anthropic Claude</option>
                  <option value="openrouter">OpenRouter AI</option>
                  <option value="custom">Ollama / Custom Local Model (v1/chat/completions)</option>
                </select>
              </div>

              {provider !== 'custom' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-200">API Key</label>
                  <div className="relative">
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="sk-..."
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 pr-10 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              )}

              {provider === 'custom' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-200">Custom Base URL (OpenAI-compatible)</label>
                  <input
                    type="text"
                    value={customBaseUrl}
                    onChange={(e) => setCustomBaseUrl(e.target.value)}
                    placeholder="http://localhost:11434/v1"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              {/* Model Discovery */}
              <div className="space-y-2 pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-200">Active Model</label>
                  <button
                    type="button"
                    onClick={handleLoadModels}
                    disabled={isLoadingModels}
                    className="flex items-center space-x-1.5 text-xs text-emerald-400 hover:text-emerald-300 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingModels ? 'animate-spin' : ''}`} />
                    <span>{isLoadingModels ? 'Fetching Models...' : 'Fetch Available Models'}</span>
                  </button>
                </div>

                {loadedModels.length > 0 ? (
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    {loadedModels.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    placeholder="e.g. gpt-4o, gemini-1.5-flash, claude-3-5-sonnet"
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                )}

                {modelLoadStatus && (
                  <p
                    className={`text-[11px] flex items-center space-x-1 mt-1 ${
                      modelLoadStatus.success ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {modelLoadStatus.success ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5" />
                    )}
                    <span>{modelLoadStatus.message}</span>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: BACKUP & RESTORE */}
          {activeTab === 'backup' && (
            <div className="space-y-6">
              {backupMessage && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-start space-x-2 ${
                    backupMessage.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  {backupMessage.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                  )}
                  <span>{backupMessage.text}</span>
                </div>
              )}

              {/* Export Vault Section */}
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40 space-y-3">
                <div className="flex items-center space-x-2 text-xs font-semibold text-white">
                  <Download className="w-4 h-4 text-emerald-400" />
                  <span>Export &amp; Encrypt Vault Backup (.tar.gz)</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Export all servers, SSH keys, port forwards, and settings into a single password-protected file
                  encrypted with AES-256-GCM.
                </p>

                <form onSubmit={handleExportBackup} className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="password"
                      value={exportPassphrase}
                      onChange={(e) => setExportPassphrase(e.target.value)}
                      placeholder="Passphrase (min 8 chars)..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                    <input
                      type="password"
                      value={exportPassphraseConfirm}
                      onChange={(e) => setExportPassphraseConfirm(e.target.value)}
                      placeholder="Confirm Passphrase..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={backupBusy}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors shadow-sm disabled:opacity-50 cursor-pointer flex items-center space-x-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{backupBusy ? 'Exporting...' : 'Export Encrypted Backup'}</span>
                  </button>
                </form>
              </div>

              {/* Restore Vault Section */}
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40 space-y-3">
                <div className="flex items-center space-x-2 text-xs font-semibold text-white">
                  <Upload className="w-4 h-4 text-emerald-400" />
                  <span>Restore Vault from Backup</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Import and merge or overwrite your local SQLite vault from an existing `.tar.gz` backup file.
                </p>

                <form onSubmit={handleRestoreBackup} className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      ref={restoreInputRef}
                      type="file"
                      accept=".tar.gz,.gz,.opbackup"
                      onChange={(e) => setRestoreFile(e.target.files?.[0] || null)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-[11px] file:bg-slate-800 file:text-slate-200"
                    />
                    <input
                      type="password"
                      value={restorePassphrase}
                      onChange={(e) => setRestorePassphrase(e.target.value)}
                      placeholder="Backup Decryption Passphrase..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={backupBusy}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs transition-colors border border-slate-700 disabled:opacity-50 cursor-pointer flex items-center space-x-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{backupBusy ? 'Restoring...' : 'Restore Backup File'}</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB: WI-FI DIRECT QR SYNC */}
          {activeTab === 'sync' && (
            <div className="space-y-6">
              {syncNotice && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-start space-x-2 ${
                    syncNotice.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  {syncNotice.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                  )}
                  <span>{syncNotice.text}</span>
                </div>
              )}

              <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/40 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xs font-semibold text-white flex items-center space-x-2">
                      <Wifi className="w-4 h-4 text-emerald-400" />
                      <span>Host Wi-Fi Direct Sync Server (Offline AES-256-GCM)</span>
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                      Scan QR code from OpTerm Mobile (Flutter) or another Desktop on the same Wi-Fi/Hotspot to securely merge hosts, SSH keys, snippets, and known hosts.
                    </p>
                  </div>
                  {syncStatus?.active ? (
                    <button
                      type="button"
                      onClick={handleStopWifiSync}
                      className="px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-semibold text-xs cursor-pointer shrink-0"
                    >
                      Stop Sync Server
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={syncBusy}
                      onClick={handleStartWifiSync}
                      className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {syncBusy ? 'Starting...' : 'Start Local Sync'}
                    </button>
                  )}
                </div>

                {syncStatus?.active && qrDataUrl && (
                  <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center gap-6">
                    <div className="p-2.5 bg-white rounded-xl shrink-0 shadow-lg">
                      <img src={qrDataUrl} alt="OpTerm Wi-Fi Sync QR" className="w-44 h-44" />
                    </div>
                    <div className="space-y-2.5 text-xs flex-1 min-w-0 w-full">
                      {(syncStatus.hosts && syncStatus.hosts.length > 1) && (
                        <div className="space-y-1">
                          <label className="text-[11px] text-slate-400">Network Adapter IP (All LAN IPs are embedded in QR):</label>
                          <select
                            value={selectedSyncHost || syncStatus.host}
                            onChange={(e) => handleSelectSyncHost(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-emerald-400 focus:outline-none focus:border-emerald-500"
                          >
                            {syncStatus.hosts.map((ip) => (
                              <option key={ip} value={ip}>
                                {ip}:{syncStatus.port}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800 font-mono">
                        <span className="text-slate-400">Endpoint:</span>
                        <span className="text-emerald-400 font-semibold">{selectedSyncHost || syncStatus.host}:{syncStatus.port}</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800 font-mono">
                        <span className="text-slate-400">One-Time PIN:</span>
                        <span className="text-white font-bold tracking-widest text-sm">{syncStatus.pin}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const payload = buildPayloadForSelectedHost(syncStatus, selectedSyncHost || syncStatus.host);
                            TauriIpcService.writeClipboardText(payload).catch(() => {});
                            setCopiedAbout('qr');
                            setTimeout(() => setCopiedAbout(null), 1500);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs flex items-center space-x-1.5 cursor-pointer"
                        >
                          {copiedAbout === 'qr' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>Copy Sync Payload JSON</span>
                        </button>
                      </div>
                      {syncStatus.lastSyncedAt && (
                        <p className="text-[11px] text-emerald-400 font-mono">
                          Last synced: {new Date(syncStatus.lastSyncedAt).toLocaleTimeString()} ({syncStatus.lastMergedCount} merged)
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <form onSubmit={handleJoinWifiSyncByPin} className="p-5 rounded-xl border border-emerald-500/30 bg-slate-900/60 space-y-3">
                <h3 className="text-xs font-semibold text-white flex items-center space-x-2">
                  <Wifi className="w-4 h-4 text-emerald-400" />
                  <span>Connect to Mobile / Peer Sync Server (IP:Port + 6-Digit PIN)</span>
                </h3>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Recommended if Windows Firewall blocks incoming connections from Mobile: open <strong>OpTerm Mobile &gt; More &gt; Wi-Fi Direct Sync &gt; Host on Mobile</strong>, then enter the Mobile IP:Port and 6-digit PIN below.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={joinEndpointInput}
                    onChange={(e) => setJoinEndpointInput(e.target.value)}
                    placeholder="192.168.1.25:42890"
                    className="sm:col-span-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                  <input
                    type="text"
                    maxLength={6}
                    value={joinPinInput}
                    onChange={(e) => setJoinPinInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="6-Digit PIN"
                    className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono tracking-widest focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={syncBusy || !joinEndpointInput.trim() || joinPinInput.trim().length !== 6}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer disabled:opacity-50"
                >
                  {syncBusy ? 'Syncing...' : 'Connect & Sync via PIN'}
                </button>
              </form>
            </div>
          )}

          {/* TAB 4: KEYBOARD SHORTCUTS */}
          {activeTab === 'shortcuts' && (
            <div className="space-y-4">
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-900/40">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Action</th>
                      <th className="px-4 py-2.5 font-medium">Shortcut</th>
                      <th className="px-4 py-2.5 font-medium">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {[
                      { action: 'Switch Tab 1..9', key: 'Ctrl + 1..9', desc: 'Jump directly to the N-th terminal tab' },
                      { action: 'Split Vertically', key: 'Alt + Shift + D', desc: 'Split terminal into side-by-side columns' },
                      { action: 'Split Horizontally', key: 'Alt + Shift + H', desc: 'Split terminal into stacked rows' },
                      { action: 'Find in Terminal', key: 'Ctrl + Shift + F', desc: 'Open in-terminal search bar' },
                      { action: 'Copy Text', key: 'Ctrl + Shift + C', desc: 'Copy selected terminal buffer' },
                      { action: 'Paste Text', key: 'Ctrl + Shift + V', desc: 'Paste clipboard without duplication' },
                      { action: 'Command Palette', key: 'Ctrl + K', desc: 'Quick command search & host launcher' },
                      { action: 'Open Preferences', key: 'Ctrl + ,', desc: 'Open this settings view' },
                      { action: 'Toggle AI Drawer', key: 'Ctrl + B', desc: 'Open/close side AI assistant' },
                      { action: 'Launch Local Shell', key: 'Ctrl + Shift + L', desc: 'Launch PowerShell/Bash instantly' },
                    ].map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/30">
                        <td className="px-4 py-2.5 font-semibold text-white">{item.action}</td>
                        <td className="px-4 py-2.5 font-mono text-emerald-400 font-semibold">{item.key}</td>
                        <td className="px-4 py-2.5 text-slate-400">{item.desc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: ABOUT */}
          {activeTab === 'about' && (
            <div className="space-y-6">
              <div className="flex items-center space-x-4 p-4 rounded-xl border border-slate-800 bg-slate-900/40">
                <img src={logoImg} alt="OpTerm Logo" className="w-14 h-14 object-contain" />
                <div>
                  <h3 className="text-base font-bold text-white tracking-tight">OpTerm by Zefoton</h3>
                  <p className="text-xs font-mono text-emerald-400 mt-0.5">Version {currentAppVersion}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    The Modern SSH Client for Simple Operations. Engineered by Zefoton Technologies.
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs text-slate-400 leading-relaxed">
                <p>
                  OpTerm is built with a pure-Rust asynchronous SSH engine, local SQLite zero-knowledge vault, and
                  hardware-accelerated WebGL rendering.
                </p>
                <p>
                  Zero Telemetry &bull; Zero Cloud Key Storage &bull; Offline Local-First Architecture.
                </p>
                <div className="pt-2 space-y-2">
                  <div className="flex items-center space-x-2 font-mono text-slate-300">
                    <span>Official Support:</span>
                    <button
                      type="button"
                      onClick={() => TauriIpcService.openExternalUrl('mailto:support@zefoton.com').catch(() => {})}
                      className="text-emerald-400 hover:text-emerald-300 underline inline-flex items-center space-x-1 cursor-pointer"
                    >
                      <span>support@zefoton.com</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        TauriIpcService.writeClipboardText('support@zefoton.com').catch(() => {});
                        setCopiedAbout('email');
                        setTimeout(() => setCopiedAbout(null), 1500);
                      }}
                      className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
                      title="Copy Email"
                    >
                      {copiedAbout === 'email' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>

                  <div className="flex items-center space-x-2 font-mono text-slate-300">
                    <span>GitHub Repository:</span>
                    <button
                      type="button"
                      onClick={() => TauriIpcService.openExternalUrl('https://github.com/zefoton/opterm').catch(() => {})}
                      className="text-emerald-400 hover:text-emerald-300 underline inline-flex items-center space-x-1 cursor-pointer"
                    >
                      <span>https://github.com/zefoton/opterm</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        TauriIpcService.writeClipboardText('https://github.com/zefoton/opterm').catch(() => {});
                        setCopiedAbout('gh');
                        setTimeout(() => setCopiedAbout(null), 1500);
                      }}
                      className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
                      title="Copy Repository URL"
                    >
                      {copiedAbout === 'gh' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
