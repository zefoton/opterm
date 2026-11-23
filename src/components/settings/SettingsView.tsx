import React, { useState, useEffect } from 'react';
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
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TauriIpcService } from '../../services/tauriIpc';
import { AppSettings } from '../../types';
import { TERMINAL_THEMES } from '../../themes/terminalThemes';
import { applyUiTheme } from '../../themes/uiThemes';
import { useIsMobile } from '../../hooks/useIsMobile';
import { APP_VERSIONS } from '../../version';
import logoImg from '../../assets/logo.png';

interface SettingsViewProps {
  onBack?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onBack }) => {
  const isMobile = useIsMobile();
  const currentAppVersion = isMobile ? APP_VERSIONS.mobile : APP_VERSIONS.desktop;
  const {
    settings,
    saveSettings,
    isCheckingUpdate,
    checkForUpdates,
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

  const [activeTab, setActiveTab] = useState<'terminal' | 'ai' | 'backup' | 'shortcuts' | 'about'>('terminal');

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
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const b64 = btoa(binary);
      const count = await TauriIpcService.importEncryptedBackup(b64, restorePassphrase);
      await reloadAllVaultData();

      setRestorePassphrase('');
      setRestoreFile(null);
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
          <p className="text-[11px] font-semibold text-slate-300">OpTerm by Bezn</p>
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
        <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-4xl">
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
                    else if (p === 'gemini') setSelectedModel('gemini-1.5-flash');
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
                  <span>Export & Encrypt Vault Backup (.opbackup)</span>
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
                  Import and merge or overwrite your local SQLite vault from an existing `.opbackup` file.
                </p>

                <form onSubmit={handleRestoreBackup} className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="file"
                      accept=".opbackup"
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
                      { action: 'Launch Local Shell', key: 'Ctrl + L', desc: 'Launch PowerShell/Bash instantly' },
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
                  <h3 className="text-base font-bold text-white tracking-tight">OpTerm by Bezn</h3>
                  <p className="text-xs font-mono text-emerald-400 mt-0.5">Version {currentAppVersion}</p>
                  <p className="text-xs text-slate-400 mt-1">
                    The Modern SSH Client for Simple Operations. Engineered by Bezn Technologies.
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-400 leading-relaxed">
                <p>
                  OpTerm is built with a pure-Rust asynchronous SSH engine, local SQLite zero-knowledge vault, and
                  hardware-accelerated WebGL rendering.
                </p>
                <p>
                  Zero Telemetry &bull; Zero Cloud Key Storage &bull; Local-First Architecture.
                </p>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center space-x-4">
                <button
                  type="button"
                  onClick={() => checkForUpdates()}
                  disabled={isCheckingUpdate}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition-colors flex items-center space-x-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
                  <span>{isCheckingUpdate ? 'Checking Updates...' : 'Check for Updates'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
