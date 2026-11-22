import React, { useState, useEffect } from 'react';
import {
  X,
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
  Palette,
  Archive,
  Download,
  Upload,
  Lock,
  ExternalLink,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TauriIpcService } from '../../services/tauriIpc';
import { AppSettings } from '../../types';
import { TERMINAL_THEMES } from '../../themes/terminalThemes';
import { UI_THEMES, applyUiTheme } from '../../themes/uiThemes';
import { useIsMobile } from '../../hooks/useIsMobile';
import { APP_VERSIONS, setDynamicAppConfig } from '../../version';
import { CloudSyncService } from '../../services/cloudSyncService';
import { RemoteAppConfig } from '../../types';
import logoImg from '../../assets/logo.png';

export const SettingsModal: React.FC = () => {
  const isMobile = useIsMobile();
  const currentAppVersion = isMobile ? APP_VERSIONS.mobile : APP_VERSIONS.desktop;
  const {
    settingsModalOpen,
    setSettingsModalOpen,
    settings,
    saveSettings,
    updateInfo,
    isCheckingUpdate,
    checkForUpdates,
    reloadAllVaultData,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<'ai' | 'terminal' | 'shortcuts' | 'backup' | 'about'>('terminal');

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

  // Sync local form state when modal opens or store settings change
  useEffect(() => {
    if (settingsModalOpen) {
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
    }
  }, [settingsModalOpen, settings]);

  // Dynamic Remote Web Config (Version 1.0.1, ToS, Privacy Policy)
  const [remoteConfig, setRemoteConfig] = useState<RemoteAppConfig | null>(null);
  const [showTosModal, setShowTosModal] = useState(false);

  useEffect(() => {
    if (settingsModalOpen) {
      CloudSyncService.fetchAppConfig()
        .then((cfg) => {
          if (cfg) {
            setRemoteConfig(cfg);
            setDynamicAppConfig(cfg.version, cfg.terms_of_service, cfg.privacy_policy);
          }
        });
    }
  }, [settingsModalOpen]);

  // Model loading state
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [modelLoadStatus, setModelLoadStatus] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!settingsModalOpen) return null;

  const handleFetchModels = async () => {
    if (!apiKey.trim()) return;

    try {
      setIsLoadingModels(true);
      setModelLoadStatus(null);

      const models = await TauriIpcService.fetchAiModels(
        provider,
        apiKey.trim(),
        provider === 'custom' ? customBaseUrl : undefined
      );

      if (models.length > 0) {
        setLoadedModels(models);
        setSelectedModel(models[0]);
        setModelLoadStatus({
          success: true,
          message: `Successfully loaded ${models.length} compatible models.`,
        });
      } else {
        setModelLoadStatus({
          success: false,
          message: 'No compatible models returned from provider.',
        });
      }
    } catch (e: any) {
      setModelLoadStatus({
        success: false,
        message:
          typeof e === 'string'
            ? e
            : e?.message || 'Failed to connect to provider endpoint. Verify your API key.',
      });
    } finally {
      setIsLoadingModels(false);
    }
  };

  // Apply theme/font preview live to active terminals and persist when Save Changes is clicked
  const applyTerminalPreview = (overrides: Partial<AppSettings>) => {
    const nextTheme = overrides.theme || themeId;
    const nextUiTheme = overrides.uiTheme || uiThemeId;
    applyUiTheme(nextUiTheme, nextTheme);
    const previewSettings: AppSettings = {
      ...settings,
      theme: nextTheme,
      uiTheme: nextUiTheme,
      fontFamily,
      fontSize: Number(fontSize),
      cursorStyle: cursorStyle as any,
      cursorBlink,
      scrollbackLimit: Number(scrollbackLimit),
      keepAliveInterval: Number(keepAliveInterval),
      ...overrides,
    };
    saveSettings(previewSettings);
  };

  const handleSaveAll = async () => {
    applyUiTheme(uiThemeId, themeId);
    const updatedSettings: AppSettings = {
      ...settings,
      theme: themeId,
      uiTheme: uiThemeId,
      aiProvider: provider as any,
      aiApiKey: apiKey.trim(),
      aiCustomBaseUrl: provider === 'custom' ? customBaseUrl.trim() : undefined,
      aiSelectedModel: selectedModel,
      aiReasoningEffort: reasoningEffort as any,
      aiLoadedModels: loadedModels,
      fontFamily,
      fontSize: Number(fontSize),
      cursorStyle: cursorStyle as any,
      cursorBlink,
      scrollbackLimit: Number(scrollbackLimit),
      keepAliveInterval: Number(keepAliveInterval),
    };

    await saveSettings(updatedSettings);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      setSettingsModalOpen(false);
    }, 650);
  };

  const handleExportBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    setBackupMessage(null);
    if (exportPassphrase.trim().length < 4) {
      setBackupMessage({ type: 'error', text: 'Encryption passphrase must be at least 4 characters.' });
      return;
    }
    if (exportPassphrase !== exportPassphraseConfirm) {
      setBackupMessage({ type: 'error', text: 'Passphrase confirmation does not match.' });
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
      const dateTag = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `opterm-vault-backup-${dateTag}.tar.gz`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExportPassphrase('');
      setExportPassphraseConfirm('');
      setBackupMessage({
        type: 'success',
        text: 'Encrypted .tar.gz backup exported successfully (Argon2id + AES-256-GCM).',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setBackupMessage({ type: 'error', text: msg });
    } finally {
      setBackupBusy(false);
    }
  };

  const handleRestoreBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    setBackupMessage(null);
    if (!restoreFile) {
      setBackupMessage({ type: 'error', text: 'Please select an encrypted .tar.gz backup file.' });
      return;
    }
    if (!restorePassphrase) {
      setBackupMessage({ type: 'error', text: 'Please enter the decryption passphrase.' });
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
        text: `Vault restored successfully (${count} encrypted records imported into SQLite).`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setBackupMessage({ type: 'error', text: msg });
    } finally {
      setBackupBusy(false);
    }
  };

  const handleOpenDownloadUrl = async (url: string) => {
    try {
      if (typeof window !== 'undefined' && window.__TAURI_INTERNALS__) {
        const { open } = await import('@tauri-apps/plugin-shell');
        await open(url);
        return;
      }
    } catch {
      // Fallback to window.open
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 select-none">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-2.5">
            <img
              src={logoImg}
              alt="OpTerm"
              className="w-5 h-5 object-contain drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]"
            />
            <h2 className="text-sm font-semibold text-white tracking-wide">OpTerm Preferences</h2>
          </div>

          <button
            type="button"
            onClick={() => setSettingsModalOpen(false)}
            className="p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Standardized Preferences Navigation Tabs */}
        <div className="flex items-center gap-1.5 border-b border-slate-800 bg-slate-950/60 px-5 py-2.5 overflow-x-auto scrollbar-none">
          {(
            [
              { id: 'terminal', label: 'Terminal & Theme', icon: Terminal },
              ...(!isMobile ? [{ id: 'ai', label: 'AI Provider', icon: Sparkles } as const] : []),
              { id: 'shortcuts', label: 'Hotkeys & Shortcuts', icon: Keyboard },
              { id: 'backup', label: 'Backup', icon: Archive },
              { id: 'about', label: 'About', icon: Info },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const showDot = tab.id === 'about' && updateInfo?.hasUpdate;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center space-x-2 px-3.5 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 shadow-sm'
                    : 'bg-transparent text-slate-400 border-transparent hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                {showDot && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* TAB 1: Terminal Theme & UI Theme & Font Appearance */}
          {activeTab === 'terminal' && (
            <div className="space-y-5">
              {/* UI Theme Selector */}
              <div>
                <label className="text-xs font-semibold text-slate-200 flex items-center space-x-1.5 mb-2">
                  <Palette className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Application UI Theme (Window, Header, Sidebar & Modals)</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {Object.values(UI_THEMES).map((t) => {
                    const isSelected = uiThemeId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setUiThemeId(t.id);
                          applyTerminalPreview({ uiTheme: t.id });
                        }}
                        className={`p-2.5 rounded-lg border text-left transition-all flex flex-col justify-between cursor-pointer ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-500/10 shadow-sm'
                            : 'border-slate-800 bg-slate-950/80 hover:border-slate-700'
                        }`}
                      >
                        <span className="font-semibold text-white text-xs">{t.name}</span>
                        <span className="text-[10px] text-slate-400 mt-0.5">{t.description}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Terminal Color Scheme Selector with Categories */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-slate-200 flex items-center space-x-1.5">
                    <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Terminal Color Scheme (40+ Palettes)</span>
                  </label>

                  {/* Category Filter Tabs */}
                  <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                    {(['all', 'exclusive', 'dark', 'light', 'classic'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setTerminalCategory(cat)}
                        className={`px-2.5 py-1 text-[11px] rounded-lg border font-semibold transition-all cursor-pointer capitalize ${
                          terminalCategory === cat
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                  {Object.values(TERMINAL_THEMES)
                    .filter((opt) => terminalCategory === 'all' || opt.category === terminalCategory)
                    .map((opt) => {
                      const isSelected = themeId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setThemeId(opt.id);
                            applyTerminalPreview({ theme: opt.id });
                          }}
                          className={`p-2 rounded-lg border text-left transition-all flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? 'border-emerald-500 bg-emerald-500/10 shadow-sm'
                              : 'border-slate-800 bg-slate-950/80 hover:border-slate-700'
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="font-semibold text-white text-xs truncate">
                              {opt.name}
                            </div>
                            <div className="text-[9px] text-slate-400 truncate mt-0.5">
                              {opt.description}
                            </div>
                          </div>
                          {/* Swatches */}
                          <div
                            className="flex items-center space-x-1 px-1.5 py-1 rounded border border-slate-700/60 shrink-0"
                            style={{ backgroundColor: opt.theme.background }}
                          >
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: opt.theme.cursor }}
                            />
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: opt.theme.green }}
                            />
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: opt.theme.blue }}
                            />
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: opt.theme.magenta }}
                            />
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Font Family */}
              <div>
                <label className="text-xs font-semibold text-slate-200 block mb-1">
                  Font Family
                </label>
                <select
                  value={fontFamily}
                  onChange={(e) => {
                    setFontFamily(e.target.value);
                    applyTerminalPreview({ fontFamily: e.target.value });
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                >
                  <option value="Consolas, monospace">Consolas (System Monospace)</option>
                  <option value="'JetBrains Mono', Consolas, monospace">JetBrains Mono</option>
                  <option value="'Fira Code', Consolas, monospace">Fira Code</option>
                  <option value="'Cascadia Code', Consolas, monospace">Cascadia Code</option>
                  <option value="'Source Code Pro', Consolas, monospace">Source Code Pro</option>
                  <option value="'Courier New', monospace">Courier New</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-200 block mb-1">
                    Font Size ({fontSize}px)
                  </label>
                  <input
                    type="range"
                    min="10"
                    max="24"
                    value={fontSize}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setFontSize(val);
                      applyTerminalPreview({ fontSize: val });
                    }}
                    className="w-full accent-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-200 block mb-1">
                    Cursor Style
                  </label>
                  <select
                    value={cursorStyle}
                    onChange={(e) => {
                      const val = e.target.value as any;
                      setCursorStyle(val);
                      applyTerminalPreview({ cursorStyle: val });
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 capitalize"
                  >
                    <option value="block">Block</option>
                    <option value="underline">Underline</option>
                    <option value="bar">Vertical Bar</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-950 rounded-lg border border-slate-800">
                <div>
                  <span className="font-semibold text-slate-200">Cursor Blinking</span>
                  <p className="text-[11px] text-slate-400">Animate cursor pulse in active PTY</p>
                </div>
                <input
                  type="checkbox"
                  checked={cursorBlink}
                  onChange={(e) => {
                    setCursorBlink(e.target.checked);
                    applyTerminalPreview({ cursorBlink: e.target.checked });
                  }}
                  className="w-4 h-4 accent-emerald-500 rounded bg-slate-900 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-200 block">
                      Scrollback Buffer (Lines)
                    </label>
                    <button
                      type="button"
                      onClick={() => setScrollbackLimit(1000000)}
                      className="text-[10px] text-emerald-400 hover:underline font-mono cursor-pointer"
                    >
                      Set Unlimited (1M)
                    </button>
                  </div>
                  <input
                    type="number"
                    value={scrollbackLimit}
                    onChange={(e) => setScrollbackLimit(Number(e.target.value))}
                    placeholder="e.g. 500000 or 0 for Unlimited"
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">0 atau 1,000,000 = Mode Unlimited (GPU Accelerated)</span>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-200 block mb-1">
                    SSH Keep-Alive Interval (Seconds)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="120"
                    value={keepAliveInterval}
                    onChange={(e) => setKeepAliveInterval(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: AI Provider Configuration */}
          {activeTab === 'ai' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-200 block mb-1">
                  AI Provider Engine
                </label>
                <select
                  value={provider}
                  onChange={(e) => {
                    const nextProv = e.target.value as any;
                    setProvider(nextProv);
                    setModelLoadStatus(null);
                    if (nextProv === 'gemini') setSelectedModel('gemini-2.5-flash');
                    else if (nextProv === 'anthropic') setSelectedModel('claude-3-5-sonnet-latest');
                    else if (nextProv === 'openrouter') setSelectedModel('openai/gpt-4o-mini');
                    else setSelectedModel('gpt-4o-mini');
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="openai">OpenAI (Official)</option>
                  <option value="gemini">Google Gemini API</option>
                  <option value="anthropic">Anthropic Claude</option>
                  <option value="openrouter">OpenRouter / Groq / DeepSeek</option>
                  <option value="custom">Custom (OpenAI-Compatible Base URL)</option>
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  Connect your preferred AI model engine for live terminal assistance.
                </p>
              </div>

              {provider === 'custom' && (
                <div>
                  <label className="text-xs font-semibold text-slate-200 block mb-1">
                    Custom Base URL
                  </label>
                  <input
                    type="text"
                    value={customBaseUrl}
                    onChange={(e) => setCustomBaseUrl(e.target.value)}
                    placeholder="e.g. http://localhost:11434/v1"
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              {/* Step 1: API Key Input */}
              <div>
                <label className="text-xs font-semibold text-slate-200 block mb-1">
                  Step 1: Provider API Key
                </label>
                <div className="relative">
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    value={apiKey}
                    onChange={(e) => {
                      setApiKey(e.target.value);
                      setModelLoadStatus(null);
                    }}
                    placeholder="Enter your API Key..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-md pl-3 pr-8 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-200"
                  >
                    {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Your key is securely stored in hardware-backed encrypted SQLite vault.
                </p>
              </div>

              {/* Step 2: Load Models Button */}
              <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-slate-200">Step 2: Model Synchronization</span>
                    <p className="text-[11px] text-slate-400">
                      Query live provider endpoint to fetch authorized models.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleFetchModels}
                    disabled={!apiKey.trim() || isLoadingModels}
                    className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:hover:bg-emerald-500 text-slate-950 font-semibold rounded text-xs flex items-center space-x-1.5 transition-colors shadow-sm"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingModels ? 'animate-spin' : ''}`} />
                    <span>{isLoadingModels ? 'Fetching...' : 'Load Models'}</span>
                  </button>
                </div>

                {modelLoadStatus && (
                  <div
                    className={`flex items-center space-x-1.5 text-[11px] p-2 rounded ${modelLoadStatus.success
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}
                  >
                    {modelLoadStatus.success ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{modelLoadStatus.message}</span>
                  </div>
                )}
              </div>

              {/* Step 3: Select or Enter Active Model */}
              <div>
                <label className="text-xs font-semibold text-slate-200 block mb-1">
                  Step 3: Active Model ID
                </label>
                {loadedModels.length > 0 ? (
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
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
                    placeholder="e.g. gpt-4o-mini, gemini-2.5-flash, claude-3-5-sonnet-latest"
                    className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                )}
              </div>

              {/* Step 4: Reasoning Effort */}
              <div>
                <label className="text-xs font-semibold text-slate-200 block mb-1.5">
                  Step 4: Reasoning Effort (Thinking Budget)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['low', 'medium', 'high'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setReasoningEffort(level)}
                      className={`py-1.5 rounded-md font-medium capitalize text-xs border transition-all ${reasoningEffort === level
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                        }`}
                    >
                      {level} Effort
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Shortcuts Table */}
          {activeTab === 'shortcuts' && (
            <div className="space-y-3">
              <p className="text-slate-400">
                Standard desktop keybindings configured across OpTerm:
              </p>
              <div className="border border-slate-800 rounded-lg overflow-hidden bg-slate-950">
                <table className="w-full text-left">
                  <thead className="bg-slate-900/80 border-b border-slate-800 text-slate-400 text-[11px]">
                    <tr>
                      <th className="px-3 py-2 font-medium">Action</th>
                      <th className="px-3 py-2 font-medium">Shortcut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono text-slate-300">
                    <tr>
                      <td className="px-3 py-1.5 text-slate-200 font-sans">Launch Local Shell</td>
                      <td className="px-3 py-1.5 text-emerald-400">Ctrl+L</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 text-slate-200 font-sans">New Terminal Tab</td>
                      <td className="px-3 py-1.5 text-emerald-400">Ctrl+Shift+T</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 text-slate-200 font-sans">
                        Split Vertically (Side-by-Side | Columns)
                      </td>
                      <td className="px-3 py-1.5 text-emerald-400">Ctrl+Shift+D</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 text-slate-200 font-sans">
                        Split Horizontally (Stacked | Rows)
                      </td>
                      <td className="px-3 py-1.5 text-emerald-400">Alt+Shift+D</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 text-slate-200 font-sans">Copy Selected Text</td>
                      <td className="px-3 py-1.5 text-emerald-400">Ctrl+Shift+C</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 text-slate-200 font-sans">Paste Clipboard Text</td>
                      <td className="px-3 py-1.5 text-emerald-400">Ctrl+Shift+V</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 text-slate-200 font-sans">Zoom In / Zoom Out Font</td>
                      <td className="px-3 py-1.5 text-emerald-400">Ctrl+= / Ctrl+-</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 text-slate-200 font-sans">Quick Command Palette</td>
                      <td className="px-3 py-1.5 text-emerald-400">Ctrl+K</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 text-slate-200 font-sans">Toggle OpTerm Assistant</td>
                      <td className="px-3 py-1.5 text-emerald-400">Ctrl+B</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 text-slate-200 font-sans">Open Settings Modal</td>
                      <td className="px-3 py-1.5 text-emerald-400">Ctrl+,</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: Encrypted Backup & Restore (.tar.gz) */}
          {activeTab === 'backup' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start space-x-3">
                <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <h4 className="text-xs font-semibold text-emerald-300">
                    Zero-Knowledge Encrypted Vault Archive (.tar.gz)
                  </h4>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Exports all hosts, groups, SSH keys, snippets, workspaces, known hosts, port forwards, and preferences into a <span className="font-mono text-emerald-300">.tar.gz</span> archive. All vault contents inside are encrypted with <span className="font-mono">Argon2id + AES-256-GCM</span> and remain unreadable ciphertext even if manually extracted.
                  </p>
                </div>
              </div>

              {backupMessage && (
                <div
                  className={`p-3 rounded-lg border flex items-center space-x-2 text-xs ${
                    backupMessage.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  {backupMessage.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{backupMessage.text}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <form
                  onSubmit={handleExportBackup}
                  className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3"
                >
                  <div className="flex items-center space-x-2 text-white font-semibold">
                    <Download className="w-4 h-4 text-emerald-400" />
                    <span>Export Encrypted Backup</span>
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Encryption Passphrase</label>
                    <input
                      type="password"
                      required
                      minLength={4}
                      value={exportPassphrase}
                      onChange={(e) => setExportPassphrase(e.target.value)}
                      placeholder="Min 4 characters..."
                      className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Confirm Passphrase</label>
                    <input
                      type="password"
                      required
                      minLength={4}
                      value={exportPassphraseConfirm}
                      onChange={(e) => setExportPassphraseConfirm(e.target.value)}
                      placeholder="Repeat passphrase..."
                      className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={backupBusy}
                    className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold rounded-lg text-xs flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{backupBusy ? 'Encrypting...' : 'Export .tar.gz Backup'}</span>
                  </button>
                </form>

                <form
                  onSubmit={handleRestoreBackup}
                  className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3"
                >
                  <div className="flex items-center space-x-2 text-white font-semibold">
                    <Upload className="w-4 h-4 text-sky-400" />
                    <span>Restore Encrypted Backup</span>
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Select .tar.gz Archive</label>
                    <input
                      type="file"
                      accept=".tar.gz,.gz"
                      onChange={(e) => setRestoreFile(e.target.files?.[0] || null)}
                      className="w-full text-[11px] text-slate-300 file:mr-2 file:py-1 file:px-2.5 file:rounded file:border-0 file:text-[11px] file:font-semibold file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Decryption Passphrase</label>
                    <input
                      type="password"
                      required
                      value={restorePassphrase}
                      onChange={(e) => setRestorePassphrase(e.target.value)}
                      placeholder="Enter backup passphrase..."
                      className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={backupBusy}
                    className="w-full py-2 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold rounded-lg text-xs flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{backupBusy ? 'Decrypting...' : 'Restore Vault'}</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 5: About / Information & Update Check */}
          {activeTab === 'about' && (
            <div className="py-6 px-4 flex flex-col items-center text-center space-y-4">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 shadow-inner">
                <img
                  src={logoImg}
                  alt="OpTerm Logo"
                  className="w-16 h-16 object-contain drop-shadow-[0_0_16px_rgba(16,185,129,0.45)]"
                />
              </div>

              <div className="space-y-1.5 max-w-md">
                <h3 className="text-lg font-bold text-white tracking-tight">OpTerm</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  The Modern SSH Client for Simple Operations. Engineered for speed, clarity, and seamless remote infrastructure management.
                </p>
                <p className="text-xs font-semibold text-emerald-400 pt-1">
                  Created & Engineered by Bezn Technologies
                </p>
                <p className="text-[11px] text-slate-400 font-mono">
                  support@bezn.me
                </p>
                <p className="text-[10px] text-slate-500 font-mono">
                  Copyright © 2026 Bezn Technologies. All rights reserved.
                </p>
              </div>

              <div className="flex flex-col items-center space-y-2 pt-1">
                <div className="flex items-center space-x-2">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-mono font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    Version {remoteConfig?.version || currentAppVersion}
                  </span>
                  <button
                    type="button"
                    onClick={() => checkForUpdates()}
                    disabled={isCheckingUpdate}
                    className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
                    <span>{isCheckingUpdate ? 'Checking...' : 'Check for Updates'}</span>
                  </button>
                </div>
                {remoteConfig && (
                  <span className="text-[10px] font-mono text-slate-400 flex items-center space-x-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>Remote Config Synced: {remoteConfig.app_name} (DB Port 4353)</span>
                  </span>
                )}
              </div>

              {/* Dynamic Remote Terms of Service & Privacy Policy from PostgreSQL Database */}
              {remoteConfig?.terms_of_service && (
                <div className="w-full max-w-md text-left p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-200 flex items-center space-x-1.5">
                      <Lock className="w-3.5 h-3.5 text-blue-400" />
                      <span>Enterprise Policies & Compliance</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowTosModal(!showTosModal)}
                      className="text-[11px] text-blue-400 hover:text-blue-300 font-medium"
                    >
                      {showTosModal ? 'Sembunyikan' : 'Lihat Ketentuan (ToS)'}
                    </button>
                  </div>
                  {showTosModal && (
                    <div className="p-3 rounded-lg bg-slate-950 border border-slate-800/80 max-h-48 overflow-y-auto text-[11px] text-slate-300 font-mono whitespace-pre-wrap leading-relaxed">
                      {remoteConfig.terms_of_service}
                      {remoteConfig.privacy_policy && (
                        <>
                          {'\n\n----------------------------------------\n\n'}
                          {remoteConfig.privacy_policy}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {isCheckingUpdate ? (
                <div className="w-full max-w-md p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center space-x-2 text-xs text-slate-400">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                  <span>Connecting to opterm.beznproject.com update manifest...</span>
                </div>
              ) : updateInfo?.hasUpdate ? (
                <div className="w-full max-w-md p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-left space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-300 flex items-center space-x-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>New Version Available: v{updateInfo.latestVersion}</span>
                    </span>
                    {updateInfo.encryptedVerified && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        AEAD Verified
                      </span>
                    )}
                  </div>
                  {updateInfo.changelog && (
                    <p className="text-[11px] text-slate-300 leading-relaxed">{updateInfo.changelog}</p>
                  )}
                  <button
                    type="button"
                    onClick={() => handleOpenDownloadUrl(updateInfo.downloadUrl)}
                    className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg text-xs flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Download & Update to v{updateInfo.latestVersion}</span>
                  </button>
                </div>
              ) : updateInfo ? (
                <div className="w-full max-w-md p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center space-x-2 text-xs text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span className="font-semibold">OpTerm is up to date (Version {currentAppVersion})</span>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Footer */}
        {activeTab !== 'shortcuts' && activeTab !== 'backup' && activeTab !== 'about' && (
          <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              {savedSuccess ? (
                <span className="text-emerald-400 flex items-center space-x-1 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Preferences saved successfully!</span>
                </span>
              ) : (
                'Changes are applied live and committed to encrypted SQLite vault.'
              )}
            </span>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setSettingsModalOpen(false)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleSaveAll}
                className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded text-xs flex items-center space-x-1.5 transition-colors shadow-sm"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
