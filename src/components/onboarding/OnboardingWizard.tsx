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
  FileText,
  ExternalLink,
  X,
  Lock,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TERMINAL_THEMES } from '../../themes/terminalThemes';
import logoImg from '../../assets/logo.png';

export const OnboardingWizard: React.FC = () => {
  const { settings, saveSettings, setOnboarded } = useAppStore();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Legal agreement state (Mandatory to proceed)
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [legalLanguage, setLegalLanguage] = useState<'id' | 'en'>('id');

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
    <div className="fixed top-10 inset-x-0 bottom-0 z-40 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-300 select-none">
      <div className="w-full max-w-2xl max-h-[calc(100vh-4rem)] bg-slate-900 border border-slate-800 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col transition-all">
        {/* Step Progress Bar */}
        <div className="h-1 w-full bg-slate-800 flex shrink-0">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {/* Wizard Header */}
        <div className="px-6 sm:px-8 pt-5 pb-4 flex items-center justify-between border-b border-slate-800/80 shrink-0">
          <div className="flex items-center space-x-3">
            <img
              src={logoImg}
              alt="OpTerm Logo"
              className="w-8 h-8 object-contain drop-shadow-[0_0_12px_rgba(16,185,129,0.5)]"
            />
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-base text-white tracking-wide">OpTerm</span>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                  v1.2.2
                </span>
                <span className="text-[10px] font-medium tracking-wide px-1.5 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                  by Bezn Project
                </span>
              </div>
              <p className="text-xs text-slate-400">First-Time Setup & Initialization Wizard</p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 text-xs text-slate-400 font-mono shrink-0">
            <span className="text-emerald-400 font-bold">Step {step}</span>
            <span>/</span>
            <span>3</span>
          </div>
        </div>

        {/* Wizard Step Content */}
        <div className="p-6 sm:p-8 flex-1 overflow-y-auto flex flex-col justify-between">
          {step === 1 && (
            <div className="space-y-5 animate-in fade-in zoom-in-95 duration-200">
              <div className="text-center space-y-1.5">
                <div className="inline-flex p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 shadow-inner mb-1">
                  <img
                    src={logoImg}
                    alt="OpTerm Hero"
                    className="w-12 h-12 object-contain drop-shadow-[0_0_20px_rgba(16,185,129,0.6)]"
                  />
                </div>
                <h2 className="text-xl font-bold text-white tracking-tight">
                  Welcome to OpTerm
                </h2>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  The Modern SSH Client for Simple Operations. Zero-knowledge local vault, multi-split terminal, and zero telemetry.
                </p>
              </div>

              {/* Feature Highlights Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-start space-x-2.5">
                  <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                    <Shield className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-200">Hardware-Backed Vault</h4>
                    <p className="text-[10px] text-slate-400 leading-tight mt-0.5">
                      Argon2id + AES-256-GCM zero-knowledge storage.
                    </p>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-start space-x-2.5">
                  <div className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20 shrink-0">
                    <Terminal className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-200">High-Performance Terminal</h4>
                    <p className="text-[10px] text-slate-400 leading-tight mt-0.5">
                      Interactive PTY, font zoom, and native MOTD.
                    </p>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-start space-x-2.5">
                  <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20 shrink-0">
                    <FolderSync className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-200">Dual-Pane SFTP</h4>
                    <p className="text-[10px] text-slate-400 leading-tight mt-0.5">
                      Fast transfers and remote file operations.
                    </p>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-start space-x-2.5">
                  <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-200">OpTerm Assistant</h4>
                    <p className="text-[10px] text-slate-400 leading-tight mt-0.5">
                      Context-aware CLI operator and explanations.
                    </p>
                  </div>
                </div>
              </div>

              {/* Legal Terms Acceptance Box (Mandatory Checkbox Gate) */}
              <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-xs font-semibold text-slate-200">
                    <Lock className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Ketentuan Layanan & Kebijakan Privasi</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowLegalModal(true)}
                    className="text-[11px] text-emerald-400 hover:text-emerald-300 flex items-center space-x-1 underline font-medium"
                  >
                    <span>Baca Dokumen Lengkap</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  OpTerm beroperasi secara <strong className="text-slate-300">Zero-Telemetry</strong> &amp; <strong className="text-slate-300">Local-First</strong>. Seluruh kredensial tersimpan terenkripsi di perangkat Anda. Penggunaan dilarang untuk akses ilegal/hacking sesuai UU ITE No. 11/2008 jo UU No. 1/2024 dan UU No. 27/2022 (UU PDP).
                </p>

                <label className="flex items-start space-x-2.5 pt-1 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded-md border-slate-700 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900 bg-slate-900 cursor-pointer accent-emerald-500"
                  />
                  <span className="text-xs text-slate-300 group-hover:text-white transition-colors leading-snug">
                    Saya telah membaca, memahami, dan menyetujui <span className="text-emerald-400 font-medium">Ketentuan Layanan</span> dan <span className="text-emerald-400 font-medium">Kebijakan Privasi</span> OpTerm oleh Bezn Project.
                  </span>
                </label>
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
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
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
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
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
          <div className="flex items-center justify-between pt-5 border-t border-slate-800/80 mt-5">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as any)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium rounded-xl flex items-center space-x-1.5 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {step === 1 ? (
              <button
                type="button"
                disabled={!acceptedTerms}
                onClick={() => setStep(2)}
                className={`px-5 py-2.5 text-xs font-bold rounded-xl flex items-center space-x-1.5 transition-all shadow-md ml-auto ${
                  acceptedTerms
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.3)] active:scale-95 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50'
                }`}
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : step === 2 ? (
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl flex items-center space-x-1.5 transition-all shadow-md active:scale-95 ml-auto"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl flex items-center space-x-2 transition-all shadow-[0_0_20px_rgba(16,185,129,0.4)] active:scale-95 ml-auto"
              >
                <span>Get Started</span>
                <Check className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Full Terms & Privacy Policy In-App Modal */}
      {showLegalModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-3xl max-h-[85vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center space-x-2.5">
                <FileText className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-bold text-white">OpTerm Legal &amp; Privacy Agreement</h3>
                  <p className="text-[11px] text-slate-400">Created &amp; Engineered by Bezn Project • Official Support: support@beznproject.com</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                {/* Language Switcher */}
                <div className="flex bg-slate-800 p-0.5 rounded-lg border border-slate-700 text-xs">
                  <button
                    type="button"
                    onClick={() => setLegalLanguage('id')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      legalLanguage === 'id' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Bahasa Indonesia
                  </button>
                  <button
                    type="button"
                    onClick={() => setLegalLanguage('en')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      legalLanguage === 'en' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    English
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowLegalModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body (Scrollable Legal Content) */}
            <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-300 leading-relaxed font-sans select-text">
              {legalLanguage === 'id' ? (
                <>
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
                    <strong>Pernyataan Kepatuhan Hukum:</strong> Ketentuan ini tunduk pada Undang-Undang Republik Indonesia Nomor 11 Tahun 2008 jo UU Nomor 1 Tahun 2024 (UU ITE) dan UU Nomor 27 Tahun 2022 tentang Perlindungan Data Pribadi (UU PDP).
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-sm font-bold text-white border-b border-slate-800 pb-1">
                      BAGIAN I — KETENTUAN LAYANAN (TERMS OF SERVICE)
                    </h4>
                    <div>
                      <p className="font-semibold text-slate-200">Pasal 1 — Kepemilikan Hak Cipta &amp; Kekayaan Intelektual</p>
                      <p className="mt-1">
                        1.1. Seluruh hak cipta, merek dagang, rahasia dagang, paten, kode sumber (source code), arsitektur biner, dan aset antarmuka atas Aplikasi OpTerm diciptakan, dimiliki, dan direkayasa secara mutlak oleh <strong>Bezn Project</strong> (&quot;Kreator&quot;).
                      </p>
                      <p className="mt-1">
                        1.2. Pengguna hanya diberikan lisensi terbatas, non-eksklusif, dan tidak dapat dialihkan untuk penggunaan operasional yang sah. Atribusi <em>&quot;Created &amp; Engineered by Bezn Project&quot;</em> bersifat permanen dan tidak dapat dihapus.
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-slate-200">Pasal 2 — Batasan Hukum &amp; Larangan Akses Ilegal (UU ITE)</p>
                      <p className="mt-1">
                        Sesuai Pasal 30, 31, dan 32 UU ITE, Pengguna dilarang keras menggunakan OpTerm untuk:
                      </p>
                      <ul className="list-disc pl-5 mt-1 space-y-0.5 text-slate-400">
                        <li>Mengakses server atau sistem elektronik milik pihak lain tanpa hak atau melawan hukum (illegal access / hacking).</li>
                        <li>Melakukan penyadapan transmisi data elektronik atau modifikasi sistem tanpa izin.</li>
                        <li>Melakukan serangan Denial of Service (DoS/DDoS) atau aktivitas spionase siber.</li>
                      </ul>
                    </div>

                    <div>
                      <p className="font-semibold text-slate-200">Pasal 3 — Arsitektur Zero-Knowledge &amp; Tanggung Jawab Pengguna</p>
                      <p className="mt-1">
                        OpTerm beroperasi secara lokal (local-first) tanpa server terpusat. Seluruh password, kunci privat SSH, dan konfigurasi vault dienkripsi secara lokal. Pengguna bertanggung jawab penuh atas keamanan fisik perangkat kerasnya.
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-slate-200">Pasal 4 — Batasan Tanggung Jawab &amp; Yurisdiksi</p>
                      <p className="mt-1">
                        Aplikasi disediakan &quot;SEBAGAIMANA ADANYA&quot; (AS-IS). Bezn Project tidak bertanggung jawab atas kerugian tidak langsung atau kehilangan data. Sengketa diselesaikan berdasarkan hukum Negara Kesatuan Republik Indonesia.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-slate-800">
                    <h4 className="text-sm font-bold text-white border-b border-slate-800 pb-1">
                      BAGIAN II — KEBIJAKAN PRIVASI (PRIVACY POLICY)
                    </h4>
                    <div>
                      <p className="font-semibold text-slate-200">1. Prinsip Utama: Zero-Telemetry</p>
                      <p className="mt-1">
                        OpTerm <strong>TIDAK MENGUMPULKAN</strong> dan <strong>TIDAK MELACAK</strong> riwayat pengetikan (keystrokes), perintah terminal, file SFTP, maupun sesi SSH ke server pihak ketiga mana pun.
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-slate-200">2. Keamanan Memori &amp; Penyimpanan (UU PDP)</p>
                      <p className="mt-1">
                        Sesuai Pasal 35 UU PDP: Enkripsi database lokal menggunakan AES-256-GCM / ChaCha20-Poly1305 dengan Argon2id. Buffer memori sensitif secara aktif dibersihkan (zeroize) di tingkat kernel Rust setelah koneksi selesai.
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-slate-200">3. Hak Subjek Data &amp; Kontak Resmi</p>
                      <p className="mt-1">
                        Pengguna memiliki hak penuh untuk mengekspor atau menghapus basis data lokal kapan saja. Hubungi kontak resmi pengembang melalui email: <strong className="text-emerald-400">support@beznproject.com</strong>.
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
                    <strong>Legal Compliance Notice:</strong> These terms are governed by Indonesian Laws (Law No. 11/2008 as amended by Law No. 1/2024 on Electronic Information and Transactions, and Law No. 27/2022 on Personal Data Protection).
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-sm font-bold text-white border-b border-slate-800 pb-1">
                      PART I — TERMS OF SERVICE
                    </h4>
                    <div>
                      <p className="font-semibold text-slate-200">Section 1 — Intellectual Property &amp; Copyright</p>
                      <p className="mt-1">
                        All copyrights, trademarks, trade secrets, source code, and binaries in OpTerm are exclusively owned, created, and engineered by <strong>Bezn Project</strong>. The attribution notice <em>&quot;Created &amp; Engineered by Bezn Project&quot;</em> is permanent and immutable.
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-slate-200">Section 2 — Acceptable Use &amp; Hacking Prohibition</p>
                      <p className="mt-1">
                        Users are strictly prohibited from using OpTerm for unauthorized access to remote systems (illegal hacking), data interception, sabotage, or DDoS attacks.
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-slate-200">Section 3 — Zero-Knowledge Architecture</p>
                      <p className="mt-1">
                        OpTerm functions on a local-first, zero-knowledge architecture. All credentials remain encrypted on the user&apos;s local device. Bezn Project maintains no access to user data or telemetry.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-slate-800">
                    <h4 className="text-sm font-bold text-white border-b border-slate-800 pb-1">
                      PART II — PRIVACY POLICY
                    </h4>
                    <div>
                      <p className="font-semibold text-slate-200">1. Zero-Telemetry Commitment</p>
                      <p className="mt-1">
                        OpTerm does not transmit, collect, or monitor your keystrokes, terminal commands, SSH session logs, or file transfers.
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-slate-200">2. Encryption &amp; In-Memory Zeroization</p>
                      <p className="mt-1">
                        Compliant with Indonesian PDP Law Article 35: Data at rest is encrypted via AEAD ciphers with Argon2id. Secrets in RAM are zeroized immediately after cryptographic handshakes.
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-slate-200">3. Official Contact</p>
                      <p className="mt-1">
                        For inquiries or assistance, contact Bezn Project at <strong className="text-emerald-400">support@beznproject.com</strong>.
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                Persetujuan ini merupakan prasyarat mutlak pengoperasian OpTerm.
              </span>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setShowLegalModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-xl transition-colors"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAcceptedTerms(true);
                    setShowLegalModal(false);
                  }}
                  className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl flex items-center space-x-1.5 transition-all shadow-md active:scale-95"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Saya Mengerti &amp; Setuju</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
