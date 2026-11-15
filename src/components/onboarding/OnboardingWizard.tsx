import React, { useState } from 'react';
import {
  Shield,
  Terminal,
  FolderSync,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  CheckCircle2,
  Palette,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TERMINAL_THEMES } from '../../themes/terminalThemes';
import logoImg from '../../assets/logo.png';

export const OnboardingWizard: React.FC = () => {
  const { settings, saveSettings, setOnboarded } = useAppStore();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Preference draft state
  const [selectedTheme, setSelectedTheme] = useState(settings.theme || 'opterm');
  const [selectedFontSize, setSelectedFontSize] = useState(settings.fontSize || 14);
  const [fontFamily, setFontFamily] = useState(settings.fontFamily || 'Consolas');
  const [workspacePath, setWorkspacePath] = useState(
    typeof window !== 'undefined' && navigator.userAgent.includes('Windows')
      ? 'C:\\Users\\Workspace'
      : '/home/user/workspace'
  );

  const handleFinish = async () => {
    await saveSettings({
      ...settings,
      theme: selectedTheme,
      fontSize: selectedFontSize,
      fontFamily,
    });
    await setOnboarded(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-300 select-none">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col transition-all">
        {/* Step Progress Bar */}
        <div className="h-1 w-full bg-slate-800 flex">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {/* Wizard Header */}
        <div className="px-8 pt-7 pb-4 flex items-center justify-between border-b border-slate-800/80">
          <div className="flex items-center space-x-3">
            <img
              src={logoImg}
              alt="OpTerm Logo"
              className="w-8 h-8 object-contain drop-shadow-[0_0_12px_rgba(16,185,129,0.5)]"
            />
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-base text-white tracking-wide">OpTerm</span>
                <span className="text-[10px] font-medium tracking-wide px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                  by Bezn Project
                </span>
              </div>
              <p className="text-xs text-slate-400">First-Time Setup & Initialization Wizard</p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 text-xs text-slate-400 font-mono">
            <span className="text-emerald-400 font-bold">Step {step}</span>
            <span>/</span>
            <span>3</span>
          </div>
        </div>

        {/* Wizard Step Content */}
        <div className="p-8 flex-1 min-h-[380px] flex flex-col justify-between">
          {step === 1 && (
            <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
              <div className="text-center space-y-2">
                <div className="inline-flex p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 shadow-inner mb-1">
                  <img
                    src={logoImg}
                    alt="OpTerm Hero"
                    className="w-14 h-14 object-contain drop-shadow-[0_0_20px_rgba(16,185,129,0.6)]"
                  />
                </div>
                <h2 className="text-xl font-bold text-white tracking-tight">
                  Welcome to OpTerm
                </h2>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  The Modern SSH Client for Simple Operations. Engineered for speed, safety, and seamless remote infrastructure management.
                </p>
              </div>

              {/* Feature Highlights Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-start space-x-3">
                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-200">Encrypted Local SQLite</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Hardware-backed local database with zero cloud telemetry.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-start space-x-3">
                  <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20 shrink-0">
                    <Terminal className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-200">Real Interactive PTY</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Full ANSI color stream, vim/nano editor support, and auto-reconnect.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-start space-x-3">
                  <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20 shrink-0">
                    <FolderSync className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-200">Dual-Pane SFTP Manager</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Side-by-side workstation file transfers, permissions, and browsing.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-start space-x-3">
                  <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-200">OpTerm Assistant</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Built-in context-aware CLI command generator and operations assistant.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                  <Palette className="w-4 h-4 text-emerald-400" />
                  <span>Choose Your Terminal Theme</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Select a color scheme for your interactive SSH terminal sessions. You can change this anytime.
                </p>
              </div>

              {/* Theme Grid with Color Swatches */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Object.values(TERMINAL_THEMES).map((themeItem) => {
                  const isSelected = selectedTheme === themeItem.id;
                  const colors = themeItem.theme;

                  return (
                    <button
                      key={themeItem.id}
                      type="button"
                      onClick={() => setSelectedTheme(themeItem.id)}
                      className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all ${
                        isSelected
                          ? 'bg-slate-950 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.2)] ring-1 ring-emerald-500'
                          : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-200 truncate">
                          {themeItem.name.replace(' (Default)', '')}
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>

                      {/* Swatch Previews */}
                      <div
                        className="w-full h-8 rounded-lg p-1.5 flex items-center justify-between border border-slate-800"
                        style={{ backgroundColor: colors.background }}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: colors.red }}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: colors.green }}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: colors.yellow }}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: colors.blue }}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: colors.cursor }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Typography & Workspace Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Terminal Font Size ({selectedFontSize}px)
                  </label>
                  <input
                    type="range"
                    min="11"
                    max="20"
                    step="1"
                    value={selectedFontSize}
                    onChange={(e) => setSelectedFontSize(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                    <span>11px</span>
                    <span>14px</span>
                    <span>20px</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Terminal Font Family
                  </label>
                  <select
                    value={fontFamily}
                    onChange={(e) => setFontFamily(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Consolas">Consolas (Default)</option>
                    <option value="'Fira Code', monospace">Fira Code</option>
                    <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
                    <option value="'Cascadia Code', monospace">Cascadia Code</option>
                    <option value="monospace">Standard Monospace</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Default Workstation Workspace Path
                  </label>
                  <input
                    type="text"
                    value={workspacePath}
                    onChange={(e) => setWorkspacePath(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                    placeholder="Local directory for SFTP sync"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 text-center animate-in fade-in zoom-in-95 duration-200">
              <div className="inline-flex p-4 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                <CheckCircle2 className="w-12 h-12" />
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white">Setup Completed</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  Your encrypted SQLite database has been initialized with clean enterprise defaults (zero dummy data). You are ready to configure and connect to your servers.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 max-w-md mx-auto text-left space-y-2 font-mono text-xs text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-500">Theme:</span>
                  <span className="text-emerald-400 font-semibold">{selectedTheme}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Terminal Font:</span>
                  <span>{fontFamily} ({selectedFontSize}px)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Vault Engine:</span>
                  <span>Hardware-Backed SQLite</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">SSH Engine:</span>
                  <span>Interactive Native PTY & OpenSSH</span>
                </div>
              </div>
            </div>
          )}

          {/* Wizard Footer Controls */}
          <div className="flex items-center justify-between pt-6 border-t border-slate-800/80 mt-6">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as any)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-lg flex items-center space-x-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as any)}
                className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-lg flex items-center space-x-1.5 transition-all shadow-md active:scale-95 ml-auto"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="px-6 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-lg flex items-center space-x-2 transition-all shadow-[0_0_20px_rgba(16,185,129,0.4)] active:scale-95 ml-auto"
              >
                <span>Get Started</span>
                <Check className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
