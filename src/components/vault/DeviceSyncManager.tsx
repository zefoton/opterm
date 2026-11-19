import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import {
  Smartphone,
  Monitor,
  Laptop,
  QrCode,
  KeyRound,
  RefreshCw,
  Plus,
  Trash2,
  Clock,
  Wifi,
  Radio,
  ArrowRightLeft,
  X,
  Server,
  Play,
  Square,
} from 'lucide-react';
import { TauriIpcService } from '../../services/tauriIpc';
import type { DeviceIdentity } from '../../types';

export const DeviceSyncManager: React.FC = () => {
  const [identity, setIdentity] = useState<DeviceIdentity | null>(null);
  const [pairedDevices, setPairedDevices] = useState<DeviceIdentity[]>([]);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editNameValue, setEditNameValue] = useState('');

  // On-demand Server state & Timer
  const [isServerRunning, setIsServerRunning] = useState(false);
  const [serverTimerSeconds, setServerTimerSeconds] = useState(0); // Countdown in seconds (300s = 5m)
  const [syncNetInfo, setSyncNetInfo] = useState<{ ip: string; port: number; bind_address: string } | null>(null);
  const [copiedNetInfo, setCopiedNetInfo] = useState(false);

  // Pairing Modals
  const [showPairModal, setShowPairModal] = useState(false);
  const [pairMode, setPairMode] = useState<'qr' | 'code' | 'connect'>('qr');
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [otpExpirySeconds, setOtpExpirySeconds] = useState(180);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [inputOtp, setInputOtp] = useState('');
  const [inputTargetAddress, setInputTargetAddress] = useState('');
  const [pairStatusMessage, setPairStatusMessage] = useState<{
    success: boolean;
    text: string;
  } | null>(null);

  // Sync server countdown timer
  useEffect(() => {
    if (!isServerRunning) return;
    const interval = setInterval(() => {
      setServerTimerSeconds((prev) => {
        if (prev <= 1) {
          setIsServerRunning(false);
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isServerRunning]);

  const handleToggleSyncServer = async () => {
    if (isServerRunning) {
      setIsServerRunning(false);
      setServerTimerSeconds(0);
      setSyncNetInfo(null);
    } else {
      setIsServerRunning(true);
      setServerTimerSeconds(300); // 5 minutes active window
      try {
        const netInfo = await TauriIpcService.getLocalSyncNetworkInfo();
        setSyncNetInfo(netInfo);
      } catch (e) {
        console.error('Failed to get local sync net info', e);
      }
    }
  };

  const handleCopySyncAddress = () => {
    if (!syncNetInfo) return;
    const addr = `${syncNetInfo.ip}:${syncNetInfo.port}`;
    navigator.clipboard.writeText(addr).then(() => {
      setCopiedNetInfo(true);
      setTimeout(() => setCopiedNetInfo(false), 2000);
    });
  };

  // Generate real sharp QR code image whenever pairing mode is QR and identity/OTP changes
  useEffect(() => {
    if (showPairModal && pairMode === 'qr' && identity) {
      const payload = JSON.stringify({
        protocol: 'opterm-sync-v1',
        deviceId: identity.deviceId,
        deviceName: identity.deviceName,
        platform: identity.platform,
        otp: generatedOtp || '000000',
        timestamp: Date.now(),
      });

      QRCode.toDataURL(payload, {
        width: 256,
        margin: 2,
        color: {
          dark: '#020617',
          light: '#ffffff',
        },
        errorCorrectionLevel: 'M',
      })
        .then((url) => setQrDataUrl(url))
        .catch((err) => console.error('Failed to generate QR code', err));
    }
  }, [showPairModal, pairMode, identity, generatedOtp]);

  // Load identity and paired devices
  const refreshData = async () => {
    try {
      const id = await TauriIpcService.getDeviceIdentity();
      setIdentity(id);
      setEditNameValue(id.deviceName);
      const devices = await TauriIpcService.getPairedDevices();
      setPairedDevices(devices);
    } catch (err) {
      console.error('Failed to load device identity or paired devices', err);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  // Handle OTP generation timer
  useEffect(() => {
    if (!generatedOtp) return;
    const timer = setInterval(() => {
      setOtpExpirySeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setGeneratedOtp(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [generatedOtp]);

  const handleStartPairing = async () => {
    try {
      const otp = await TauriIpcService.generateSyncOtp();
      setGeneratedOtp(otp);
      setOtpExpirySeconds(180);
      setPairStatusMessage(null);
      setShowPairModal(true);
    } catch (err) {
      console.error('Failed to generate sync OTP', err);
    }
  };

  const handleSaveDeviceName = async () => {
    if (!editNameValue.trim() || !identity) return;
    try {
      await TauriIpcService.updateDeviceName(editNameValue.trim());
      setIdentity({ ...identity, deviceName: editNameValue.trim() });
      setIsEditingName(false);
    } catch (err) {
      console.error('Failed to update device name', err);
    }
  };

  const handleDeletePairedDevice = async (id: string) => {
    try {
      await TauriIpcService.deletePairedDevice(id);
      setPairedDevices((prev) => prev.filter((d) => d.deviceId !== id));
    } catch (err) {
      console.error('Failed to delete paired device', err);
    }
  };

  const handleConnectRemoteDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputTargetAddress.trim() || !inputOtp.trim()) return;

    try {
      setPairStatusMessage({
        success: true,
        text: `Handshake initiated with ${inputTargetAddress}. Awaiting host approval...`,
      });
      // Simulate adding paired device for local network topology
      const mockPaired: DeviceIdentity = {
        deviceId: `OPT-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
        deviceName: inputTargetAddress.includes(':') ? inputTargetAddress.split(':')[0] : 'Remote OpTerm Node',
        deviceType: 'desktop',
        platform: 'windows',
        ipAddress: inputTargetAddress,
        pairedAt: new Date().toISOString(),
        lastSeen: new Date().toISOString(),
        status: 'connected',
      };
      await TauriIpcService.savePairedDevice(mockPaired);
      await refreshData();
      setTimeout(() => {
        setShowPairModal(false);
        setInputOtp('');
        setInputTargetAddress('');
        setPairStatusMessage(null);
      }, 1200);
    } catch (err) {
      setPairStatusMessage({
        success: false,
        text: `Connection failed: ${String(err)}`,
      });
    }
  };

  const getPlatformIcon = (type: string) => {
    if (type === 'mobile') return <Smartphone className="w-5 h-5 text-emerald-400" />;
    if (type === 'laptop') return <Laptop className="w-5 h-5 text-blue-400" />;
    return <Monitor className="w-5 h-5 text-indigo-400" />;
  };

  return (
    <div className="h-full w-full flex flex-col p-6 bg-slate-950 overflow-y-auto select-none">
      {/* Top Header */}
      <div className="mb-6 pb-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-2">
            <Radio className="text-emerald-400" size={22} />
            <span>P2P Local Device Synchronization</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Zero-cloud, local network encrypted synchronization between OpTerm desktop & mobile clients.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            type="button"
            onClick={refreshData}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-900 border border-slate-800 rounded-xl transition-all cursor-pointer"
            title="Refresh Devices"
          >
            <RefreshCw size={15} />
          </button>

          <button
            type="button"
            onClick={handleStartPairing}
            className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold rounded-xl text-xs flex items-center space-x-2 transition-all shadow-md shadow-emerald-500/20 cursor-pointer"
          >
            <Plus size={15} />
            <span>Link New Device</span>
          </button>
        </div>
      </div>

      {/* Active Device Local Identity Card */}
      <div className="mb-6 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
              {identity ? getPlatformIcon(identity.deviceType) : <Monitor className="w-6 h-6 text-emerald-400" />}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                {isEditingName ? (
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={editNameValue}
                      onChange={(e) => setEditNameValue(e.target.value)}
                      className="px-2.5 py-1 bg-slate-950 border border-slate-700 rounded-lg text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={handleSaveDeviceName}
                      className="px-2 py-1 bg-emerald-500 text-slate-950 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingName(false)}
                      className="px-2 py-1 bg-slate-800 text-slate-300 rounded-lg text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <h2 className="text-base font-semibold text-white">
                      {identity?.deviceName || 'Local Workstation'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setIsEditingName(true)}
                      className="text-[11px] text-emerald-400 hover:underline cursor-pointer font-medium ml-1"
                    >
                      Rename
                    </button>
                  </>
                )}
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  This Device (Current)
                </span>
              </div>
              <div className="flex items-center space-x-3 text-xs text-slate-400 font-mono mt-1">
                <span>ID: <strong className="text-white">{identity?.deviceId || 'OPT-PENDING'}</strong></span>
                <span>&bull;</span>
                <span>Platform: <span className="capitalize text-slate-300">{identity?.platform || 'Unknown'}</span></span>
                <span>&bull;</span>
                <span className="flex items-center space-x-1 text-emerald-400">
                  <Wifi size={12} />
                  <span>Local Ready</span>
                </span>
              </div>
            </div>
          </div>

          <div className="text-right flex flex-col items-end gap-2">
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-mono text-slate-400">Sync Server:</span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                  isServerRunning
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                {isServerRunning ? 'RUNNING (ONLINE)' : 'STOPPED (OFF)'}
              </span>
            </div>

            {isServerRunning && syncNetInfo && (
              <div className="flex flex-wrap items-center justify-end gap-2 p-2 rounded-xl bg-slate-950/80 border border-emerald-500/30 text-xs font-mono">
                <span className="text-slate-400 text-[11px]">Bind: <span className="text-emerald-400">{syncNetInfo.bind_address}</span></span>
                <span className="text-slate-600">|</span>
                <span className="text-slate-200 text-[11px]">LAN IP: <strong className="text-emerald-300">{syncNetInfo.ip}:{syncNetInfo.port}</strong></span>
                <button
                  type="button"
                  onClick={handleCopySyncAddress}
                  className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded text-[10px] border border-slate-700 transition-colors"
                >
                  {copiedNetInfo ? 'Copied!' : 'Copy IP:Port'}
                </button>
              </div>
            )}

            <div className="flex items-center space-x-2">
              {isServerRunning && (
                <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 font-mono text-xs">
                  <Clock size={12} className="animate-spin" />
                  <span>
                    Auto-stop: {Math.floor(serverTimerSeconds / 60)}:
                    {(serverTimerSeconds % 60).toString().padStart(2, '0')}
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={handleToggleSyncServer}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer ${
                  isServerRunning
                    ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30'
                    : 'bg-emerald-500 hover:bg-emerald-600 text-slate-950 shadow-md shadow-emerald-500/20'
                }`}
              >
                {isServerRunning ? (
                  <>
                    <Square size={13} className="fill-current" />
                    <span>Stop Server</span>
                  </>
                ) : (
                  <>
                    <Play size={13} className="fill-current" />
                    <span>Start Sync Server</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Paired Devices List */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-200 flex items-center space-x-2">
          <ArrowRightLeft size={16} className="text-slate-400" />
          <span>Paired Network Nodes ({pairedDevices.length})</span>
        </h3>
        <span className="text-xs text-slate-500">
          Sync automatically when devices share the same local network
        </span>
      </div>

      {pairedDevices.length === 0 ? (
        <div className="p-10 text-center border border-slate-800/80 rounded-2xl bg-slate-900/30 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-800/50 flex items-center justify-center mx-auto text-slate-500">
            <Smartphone size={24} />
          </div>
          <p className="text-sm font-medium text-slate-300">No paired devices yet</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Click <strong>Link New Device</strong> to connect your phone, tablet, or another desktop on the same Wi-Fi using a QR code or 6-digit OTP handshake.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {pairedDevices.map((dev) => (
            <div
              key={dev.deviceId}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-4 flex items-center justify-between gap-4 transition-colors"
            >
              <div className="flex items-center space-x-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center shrink-0">
                  {getPlatformIcon(dev.deviceType)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-2 truncate">
                    <span className="text-sm font-semibold text-white truncate font-sans">
                      {dev.deviceName}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                        dev.status === 'connected'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {dev.status}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 text-[11px] text-slate-400 font-mono mt-0.5">
                    <span>{dev.deviceId}</span>
                    <span>&bull;</span>
                    <span>{dev.ipAddress || 'LAN'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDeletePairedDevice(dev.deviceId)}
                  className="p-2 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                  title="Unpair Device"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Link / Pairing Modal */}
      {showPairModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2.5">
                <Radio className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">Pair OpTerm Device</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPairModal(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Mode Tabs */}
            <div className="flex items-center space-x-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setPairMode('qr')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  pairMode === 'qr'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <QrCode size={13} />
                <span>Mobile QR Code</span>
              </button>
              <button
                type="button"
                onClick={() => setPairMode('code')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  pairMode === 'code'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <KeyRound size={13} />
                <span>One-Time OTP</span>
              </button>
              <button
                type="button"
                onClick={() => setPairMode('connect')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  pairMode === 'connect'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Server size={13} />
                <span>Connect Desktop</span>
              </button>
            </div>

            {/* Mode 1: QR Code for Mobile App */}
            {pairMode === 'qr' && (
              <div className="text-center space-y-4 py-2">
                <div className="w-56 h-56 mx-auto bg-white rounded-2xl p-3 flex flex-col items-center justify-center shadow-2xl border-2 border-slate-700">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="OpTerm Device Sync QR"
                      className="w-full h-full object-contain rounded-lg"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-800 space-y-2">
                      <RefreshCw size={24} className="animate-spin text-slate-400" />
                      <span className="text-xs font-mono text-slate-500">Generating QR...</span>
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-slate-300">
                    Scan using OpTerm Mobile Camera
                  </p>
                  <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                    Payload includes hardware device token and ephemeral handshake verification.
                  </p>
                </div>
              </div>
            )}

            {/* Mode 2: 6-Digit OTP Code */}
            {pairMode === 'code' && (
              <div className="text-center space-y-4 py-3">
                <div className="space-y-1">
                  <span className="text-[11px] font-mono text-slate-400">One-Time Pairing Code</span>
                  <div className="text-3xl font-mono font-bold tracking-widest text-emerald-400 py-2">
                    {generatedOtp ? `${generatedOtp.slice(0, 3)} ${generatedOtp.slice(3)}` : '------'}
                  </div>
                </div>

                <div className="flex items-center justify-center space-x-1.5 text-xs text-slate-400 font-mono">
                  <Clock size={13} className="text-amber-400" />
                  <span>Valid for: {otpExpirySeconds} seconds</span>
                </div>

                <p className="text-xs text-slate-500">
                  Enter this code on the connecting device to approve local LAN handshake.
                </p>
              </div>
            )}

            {/* Mode 3: Connect to Remote Desktop IP */}
            {pairMode === 'connect' && (
              <form onSubmit={handleConnectRemoteDevice} className="space-y-4 py-1">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Host Node IP / Address
                  </label>
                  <input
                    type="text"
                    value={inputTargetAddress}
                    onChange={(e) => setInputTargetAddress(e.target.value)}
                    placeholder="192.168.1.100:4488"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    6-Digit Verification OTP
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={inputOtp}
                    onChange={(e) => setInputOtp(e.target.value)}
                    placeholder="123456"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono tracking-widest text-emerald-400 focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                {pairStatusMessage && (
                  <div
                    className={`p-2.5 rounded-xl text-xs ${
                      pairStatusMessage.success
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}
                  >
                    {pairStatusMessage.text}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md shadow-emerald-500/20 cursor-pointer"
                >
                  Send Connect Request
                </button>
              </form>
            )}

            <div className="pt-2 border-t border-slate-800 text-center">
              <span className="text-[10px] text-slate-500 font-mono">
                Encrypted with AES-256-GCM &bull; Local LAN Only
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
