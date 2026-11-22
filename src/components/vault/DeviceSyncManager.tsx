import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Smartphone,
  Monitor,
  Laptop,
  RefreshCw,
  Plus,
  Trash2,
  Wifi,
  Radio,
  ArrowRightLeft,
  X,
  Server,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  Camera,
  Key,
  ShieldCheck,
} from 'lucide-react';
import { TauriIpcService } from '../../services/tauriIpc';
import { useIsMobile } from '../../hooks/useIsMobile';
import type { DeviceIdentity } from '../../types';

export const DeviceSyncManager: React.FC = () => {
  const isMobile = useIsMobile();
  const [identity, setIdentity] = useState<DeviceIdentity | null>(null);
  const [pairedDevices, setPairedDevices] = useState<DeviceIdentity[]>([]);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editNameValue, setEditNameValue] = useState('');

  // Dropdown for Link New Device
  const [showAddMenu, setShowAddMenu] = useState(false);
  const addMenuRef = useRef<HTMLDivElement>(null);

  // Pairing Modal State
  const [showPairModal, setShowPairModal] = useState(false);
  const [pairTarget, setPairTarget] = useState<'mobile' | 'desktop'>('mobile');
  const [desktopRole, setDesktopRole] = useState<'server' | 'client'>('server');

  // Server state
  const [isServerRunning, setIsServerRunning] = useState(false);
  const [syncNetInfo, setSyncNetInfo] = useState<{ ip: string; port: number; bind_address: string } | null>(null);
  const [serverOtp, setServerOtp] = useState<string>('');

  // Mobile QR state
  const [mobileQrUrl, setMobileQrUrl] = useState<string>('');

  // Mobile Camera Scanner state
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [isScannerStarting, setIsScannerStarting] = useState(false);
  const [mobilePairMode, setMobilePairMode] = useState<'camera' | 'manual'>('camera');
  const [mobileManualHost, setMobileManualHost] = useState('');
  const [mobileManualOtp, setMobileManualOtp] = useState('');
  const [isManualPairing, setIsManualPairing] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  // Desktop Client Connect state
  const [clientTargetAddress, setClientTargetAddress] = useState('');
  const [clientHandshakeSuccess, setClientHandshakeSuccess] = useState(false);
  const [clientOtp, setClientOtp] = useState('');
  const [clientBusy, setClientBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ success: boolean; text: string } | null>(null);

  // Network offline detection
  const isOffline = !syncNetInfo || syncNetInfo.ip === '127.0.0.1' || syncNetInfo.ip === '0.0.0.0';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setShowAddMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync server countdown timer
  useEffect(() => {
    if (!isServerRunning) return;
    const timer = setTimeout(() => {
      handleStopSyncServer();
    }, 300000); // 5 min auto-stop
    return () => clearTimeout(timer);
  }, [isServerRunning]);

  const refreshData = async () => {
    try {
      const id = await TauriIpcService.getDeviceIdentity();
      setIdentity(id);
      setEditNameValue(id.deviceName);
      const devices = await TauriIpcService.getPairedDevices();
      setPairedDevices(devices);
      const net = await TauriIpcService.getLocalSyncNetworkInfo();
      setSyncNetInfo(net);
    } catch (err) {
      console.error('Failed to load device identity or paired devices', err);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleStartSyncServer = async () => {
    try {
      const otp = await TauriIpcService.generateSyncOtp();
      setServerOtp(otp);
      const net = await TauriIpcService.getLocalSyncNetworkInfo();
      setSyncNetInfo(net);
      await TauriIpcService.startSyncServer(net.port || 42880, otp);
      setIsServerRunning(true);
    } catch (e: any) {
      console.error('Failed to start sync server', e);
      setStatusMessage({ success: false, text: `Failed to start server: ${e?.message || e}` });
    }
  };

  const handleStopSyncServer = async () => {
    try {
      await TauriIpcService.stopSyncServer();
    } catch {}
    setIsServerRunning(false);
  };

  // Generate QR Code when pairing Mobile
  useEffect(() => {
    if (showPairModal && pairTarget === 'mobile' && !isMobile && identity && syncNetInfo && serverOtp) {
      const payload = JSON.stringify({
        protocol: 'opterm-p2p-v1',
        ip: syncNetInfo.ip,
        port: syncNetInfo.port,
        otp: serverOtp,
        deviceId: identity.deviceId,
        deviceName: identity.deviceName,
        platform: identity.platform,
      });

      QRCode.toDataURL(payload, {
        width: 256,
        margin: 2,
        color: { dark: '#020617', light: '#ffffff' },
        errorCorrectionLevel: 'M',
      })
        .then((url) => setMobileQrUrl(url))
        .catch((err) => console.error('Failed to generate QR code', err));
    }
  }, [showPairModal, pairTarget, isMobile, identity, syncNetInfo, serverOtp]);

  // Auto-start camera scanner on Mobile when showPairModal is opened and in camera mode
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (showPairModal && isMobile && pairTarget === 'mobile' && mobilePairMode === 'camera') {
      // Delay slightly to ensure React has mounted the #qr-reader element in the DOM
      timer = setTimeout(() => {
        startCameraScanner();
      }, 200);
    } else {
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            scannerRef.current.stop().catch(() => {});
          }
        } catch {}
      }
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [showPairModal, isMobile, pairTarget, mobilePairMode]);

  // Clean camera scanner on unmount
  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            scannerRef.current.stop().catch(() => {});
          }
          scannerRef.current.clear();
        } catch {}
      }
    };
  }, []);

  const handleClosePairModal = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {}
      scannerRef.current = null;
    }
    handleStopSyncServer();
    setShowPairModal(false);
    setScannerError(null);
    setIsScannerStarting(false);
  };

  const startCameraScanner = async () => {
    setScannerError(null);
    setIsScannerStarting(true);
    try {
      // Step 1: Ensure DOM element is present
      const container = document.getElementById('qr-reader');
      if (!container) {
        console.warn('QR reader element not yet ready in DOM');
        setIsScannerStarting(false);
        return;
      }

      // Step 2: Clean up previous scanner instance if any
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            await scannerRef.current.stop();
          }
          scannerRef.current.clear();
        } catch (cleanErr) {
          console.warn('Error clearing previous scanner:', cleanErr);
        }
        scannerRef.current = null;
      }

      // Step 3: Trigger mediaDevices getUserMedia to ensure permission prompt appears in WebView
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' } },
          });
          stream.getTracks().forEach((track) => track.stop());
        } catch (mediaErr: any) {
          console.warn('getUserMedia permission check:', mediaErr);
          if (mediaErr?.name === 'NotAllowedError' || mediaErr?.name === 'PermissionDeniedError') {
            setScannerError('Izin kamera ditolak. Harap berikan izin kamera di Pengaturan Aplikasi Android.');
            setIsScannerStarting(false);
            return;
          }
        }
      }

      // Step 4: Initialize Html5Qrcode
      const html5QrCode = new Html5Qrcode('qr-reader');
      scannerRef.current = html5QrCode;

      const qrSuccessCallback = async (decodedText: string) => {
        try {
          const data = JSON.parse(decodedText);
          if (data.protocol === 'opterm-p2p-v1' && data.ip && data.otp) {
            try {
              if (html5QrCode.isScanning) {
                await html5QrCode.stop();
              }
            } catch {}
            handleMobilePairWithHost(data.ip, data.port, data.otp);
          }
        } catch {
          setScannerError('QR Code tidak valid atau bukan dari OpTerm.');
        }
      };

      try {
        await html5QrCode.start(
          { facingMode: { ideal: 'environment' } },
          { fps: 15, qrbox: { width: 220, height: 220 } },
          qrSuccessCallback,
          () => {}
        );
      } catch (backCamErr) {
        console.warn('Failed with environment camera, falling back to any camera:', backCamErr);
        await html5QrCode.start(
          { facingMode: 'user' },
          { fps: 15, qrbox: { width: 220, height: 220 } },
          qrSuccessCallback,
          () => {}
        );
      }
    } catch (err: any) {
      console.error('Html5Qrcode error:', err);
      setScannerError(
        err?.message && !err.message.includes('id=qr-reader')
          ? `Gagal membuka kamera: ${err.message}`
          : 'Izin kamera diperlukan untuk memindai QR code.'
      );
    } finally {
      setIsScannerStarting(false);
    }
  };

  const handleMobilePairWithHost = async (ip: string, port: number, otp: string) => {
    setStatusMessage({ success: true, text: `Connecting to ${ip}:${port}...` });
    try {
      const target = `${ip}:${port}`;
      const probe = await TauriIpcService.syncClientProbe(target);
      if (!probe.success) {
        setStatusMessage({
          success: false,
          text: 'Device not found. Make sure both devices are connected to the same Wi-Fi network.',
        });
        return;
      }

      const commit = await TauriIpcService.syncClientCommit(target, otp);
      if (commit.success) {
        setStatusMessage({
          success: true,
          text: `Paired successfully with ${commit.receiver_name}! Vault synchronized.`,
        });
        await refreshData();
        setTimeout(() => setShowPairModal(false), 2000);
      } else {
        setStatusMessage({
          success: false,
          text: commit.message || 'Verification failed. OTP incorrect or expired.',
        });
      }
    } catch {
      setStatusMessage({
        success: false,
        text: 'Device not found. Make sure both devices are connected to the same Wi-Fi network.',
      });
    }
  };

  // Open pair modal from dropdown
  const handleSelectAddOption = async (target: 'mobile' | 'desktop') => {
    setShowAddMenu(false);
    setPairTarget(target);
    setStatusMessage(null);
    setClientHandshakeSuccess(false);
    setClientOtp('');
    setClientTargetAddress('');

    if (target === 'mobile' && !isMobile) {
      await handleStartSyncServer();
    } else if (target === 'desktop') {
      setDesktopRole('server');
      await handleStartSyncServer();
    }

    setShowPairModal(true);
  };

  // Desktop Client Step 1: Probe Handshake
  const handleClientProbe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientTargetAddress.trim()) return;
    setClientBusy(true);
    setStatusMessage(null);

    try {
      const res = await TauriIpcService.syncClientProbe(clientTargetAddress.trim());
      if (res.success) {
        setClientHandshakeSuccess(true);
        setStatusMessage({
          success: true,
          text: `Host located: ${res.receiver_name} (${res.receiver_id}). Please enter the 6-character pairing code shown on that computer.`,
        });
      } else {
        setStatusMessage({
          success: false,
          text: 'Unable to reach host. Ensure both computers are on the same local network and firewall allows port 42880.',
        });
      }
    } catch {
      setStatusMessage({
        success: false,
        text: 'Device not found. Make sure both devices are connected to the same local network.',
      });
    } finally {
      setClientBusy(false);
    }
  };

  // Desktop Client Step 2: Commit with OTP
  const handleClientCommit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientOtp.trim()) return;
    setClientBusy(true);
    setStatusMessage(null);

    try {
      const res = await TauriIpcService.syncClientCommit(clientTargetAddress.trim(), clientOtp.trim());
      if (res.success) {
        setStatusMessage({
          success: true,
          text: `Connected and synchronized successfully with ${res.receiver_name}!`,
        });
        await refreshData();
        setTimeout(() => setShowPairModal(false), 2000);
      } else {
        setStatusMessage({
          success: false,
          text: res.message || 'Invalid verification code. Please check the OTP on the server screen.',
        });
      }
    } catch {
      setStatusMessage({
        success: false,
        text: 'Sync failed: Communication error with host.',
      });
    } finally {
      setClientBusy(false);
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

  const getPlatformIcon = (type: string) => {
    if (type === 'mobile') return <Smartphone className="w-5 h-5 text-emerald-400" />;
    if (type === 'laptop') return <Laptop className="w-5 h-5 text-blue-400" />;
    return <Monitor className="w-5 h-5 text-indigo-400" />;
  };

  return (
    <div className="h-full w-full flex flex-col p-4 sm:p-6 bg-slate-950 overflow-y-auto select-none">
      {/* Top Header */}
      <div className="mb-6 pb-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-2">
            <Radio className="text-emerald-400" size={22} />
            <span>P2P Local Device Synchronization</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Zero-cloud, encrypted peer-to-peer vault synchronization across your desktop and mobile devices.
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

          {/* Add Dropdown Menu */}
          <div className="relative" ref={addMenuRef}>
            <button
              type="button"
              onClick={() => {
                if (isMobile) {
                  // Mobile opens scanner modal; useEffect handles mounting and activating camera
                  setPairTarget('mobile');
                  setMobilePairMode('camera');
                  setShowPairModal(true);
                } else {
                  setShowAddMenu((prev) => !prev);
                }
              }}
              className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold rounded-xl text-xs flex items-center space-x-2 transition-all shadow-md shadow-emerald-500/20 cursor-pointer"
            >
              <Plus size={15} />
              <span>Link New Device</span>
              {!isMobile && <ChevronDown size={14} />}
            </button>

            {showAddMenu && (
              <div className="absolute right-0 top-full mt-1.5 w-56 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl py-1.5 z-50 text-xs">
                <button
                  type="button"
                  onClick={() => handleSelectAddOption('mobile')}
                  className="w-full flex items-center space-x-3 px-3 py-2 text-slate-200 hover:bg-slate-800 hover:text-emerald-400 transition-colors text-left cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-semibold text-white">Mobile Device</div>
                    <div className="text-[10px] text-slate-400">Android / iOS with Camera QR</div>
                  </div>
                </button>
                <div className="my-1 border-t border-slate-800" />
                <button
                  type="button"
                  onClick={() => handleSelectAddOption('desktop')}
                  className="w-full flex items-center space-x-3 px-3 py-2 text-slate-200 hover:bg-slate-800 hover:text-emerald-400 transition-colors text-left cursor-pointer"
                >
                  <Monitor className="w-4 h-4 text-blue-400 shrink-0" />
                  <div>
                    <div className="font-semibold text-white">Desktop / Laptop</div>
                    <div className="text-[10px] text-slate-400">Windows or Linux Workstation</div>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Local Identity Card */}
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
                      {identity?.deviceName || 'Local Device'}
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
                <span className={`flex items-center space-x-1 ${isOffline ? 'text-rose-400' : 'text-emerald-400'}`}>
                  <Wifi size={12} />
                  <span>{isOffline ? 'Offline / No LAN IP' : `LAN: ${syncNetInfo?.ip}`}</span>
                </span>
              </div>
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
            <Radio size={24} />
          </div>
          <p className="text-sm font-medium text-slate-300">No paired devices yet</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Click <strong>Link New Device</strong> to connect your phone or another desktop on the same Wi-Fi.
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
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono border bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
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

              <button
                type="button"
                onClick={() => handleDeletePairedDevice(dev.deviceId)}
                className="p-2 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="Unpair Device"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Main Pairing Modal */}
      {showPairModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2.5">
                <Radio className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">
                  {isMobile
                    ? 'Scan Desktop QR Code'
                    : pairTarget === 'mobile'
                    ? 'Pair with Mobile Device'
                    : 'Pair Desktop Workstation'}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleClosePairModal}
                className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Offline Alert if not connected */}
            {isOffline && !isMobile && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start space-x-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {pairTarget === 'mobile'
                    ? 'Not connected to any network. Please connect to Wi-Fi or LAN to pair with your mobile device.'
                    : 'No active network connection detected. Please connect to a local network to start the sync server.'}
                </span>
              </div>
            )}

            {/* CASE 1: Mobile Camera Scanner or Manual Entry */}
            {isMobile && (
              <div className="space-y-4 text-center">
                {/* Switch between Scanner and Manual Pairing */}
                <div className="flex items-center justify-center space-x-2 bg-slate-950 p-1 rounded-xl border border-slate-800 max-w-xs mx-auto">
                  <button
                    type="button"
                    onClick={() => setMobilePairMode('camera')}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                      mobilePairMode === 'camera'
                        ? 'bg-emerald-500 text-slate-950 shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Camera size={13} />
                    <span>Scan QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (scannerRef.current) {
                        try {
                          if (scannerRef.current.isScanning) scannerRef.current.stop().catch(() => {});
                        } catch {}
                      }
                      setMobilePairMode('manual');
                    }}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                      mobilePairMode === 'manual'
                        ? 'bg-emerald-500 text-slate-950 shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Key size={13} />
                    <span>Input IP/OTP</span>
                  </button>
                </div>

                {mobilePairMode === 'camera' ? (
                  <div className="space-y-3">
                    <div className="w-64 h-64 mx-auto bg-black rounded-2xl overflow-hidden border border-slate-700 relative flex items-center justify-center shadow-inner">
                      <div id="qr-reader" className="w-full h-full" />
                      {isScannerStarting && (
                        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center space-y-2 text-emerald-400 z-10">
                          <RefreshCw size={24} className="animate-spin" />
                          <span className="text-xs font-mono">Mengaktifkan kamera...</span>
                        </div>
                      )}
                    </div>

                    {scannerError && (
                      <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-xl space-y-2">
                        <p>{scannerError}</p>
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            type="button"
                            onClick={startCameraScanner}
                            className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs transition-all cursor-pointer shadow-md active:scale-95 inline-flex items-center space-x-1.5"
                          >
                            <RefreshCw size={12} />
                            <span>Coba Buka Kamera Lagi</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setMobilePairMode('manual')}
                            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-lg text-xs transition-all cursor-pointer"
                          >
                            <span>Input Manual</span>
                          </button>
                        </div>
                      </div>
                    )}

                    <p className="text-xs text-slate-400">
                      Arahkan kamera ke QR code yang tampil di layar desktop OpTerm.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 text-left max-w-sm mx-auto p-4 bg-slate-950/80 border border-slate-800 rounded-2xl">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-300">Desktop Host (IP:Port)</label>
                      <input
                        type="text"
                        placeholder="Contoh: 192.168.1.100:44321"
                        value={mobileManualHost}
                        onChange={(e) => setMobileManualHost(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-emerald-400 font-mono placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-300">Pairing OTP (6 Digit)</label>
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="123456"
                        value={mobileManualOtp}
                        onChange={(e) => setMobileManualOtp(e.target.value.replace(/\D/g, ''))}
                        className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-emerald-400 font-mono tracking-widest text-center text-base placeholder:text-slate-600 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={isManualPairing || !mobileManualHost.trim() || mobileManualOtp.length !== 6}
                      onClick={async () => {
                        setIsManualPairing(true);
                        const parts = mobileManualHost.trim().split(':');
                        const ip = parts[0];
                        const port = parts[1] ? parseInt(parts[1], 10) : 44321;
                        await handleMobilePairWithHost(ip, port, mobileManualOtp.trim());
                        setIsManualPairing(false);
                      }}
                      className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md active:scale-95 flex items-center justify-center space-x-1.5 cursor-pointer mt-2"
                    >
                      {isManualPairing ? <RefreshCw size={13} className="animate-spin" /> : <ShieldCheck size={13} />}
                      <span>Sambungkan & Sinkronisasi</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* CASE 2: Desktop pairing with Mobile (Show QR Code) */}
            {!isMobile && pairTarget === 'mobile' && (
              <div className="text-center space-y-4 py-2">
                <div className="w-56 h-56 mx-auto bg-white rounded-2xl p-3 flex flex-col items-center justify-center shadow-2xl border-2 border-slate-700">
                  {mobileQrUrl ? (
                    <img src={mobileQrUrl} alt="OpTerm QR" className="w-full h-full object-contain rounded-lg" />
                  ) : (
                    <RefreshCw size={24} className="animate-spin text-slate-600" />
                  )}
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-semibold text-white">Scan with OpTerm Mobile App</p>
                  <p className="text-[11px] text-slate-400">
                    Host IP: <span className="text-emerald-400 font-mono">{syncNetInfo?.ip}:{syncNetInfo?.port}</span> &bull; OTP: <span className="text-emerald-400 font-mono">{serverOtp}</span>
                  </p>
                </div>
              </div>
            )}

            {/* CASE 3: Desktop to Desktop (Server vs Client toggle) */}
            {!isMobile && pairTarget === 'desktop' && (
              <div className="space-y-4">
                <div className="flex items-center space-x-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setDesktopRole('server');
                      handleStartSyncServer();
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                      desktopRole === 'server'
                        ? 'bg-emerald-500 text-slate-950 shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Server size={13} />
                    <span>Act as Server</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDesktopRole('client');
                      handleStopSyncServer();
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                      desktopRole === 'client'
                        ? 'bg-emerald-500 text-slate-950 shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <ArrowRightLeft size={13} />
                    <span>Act as Client</span>
                  </button>
                </div>

                {desktopRole === 'server' ? (
                  <div className="text-center space-y-4 py-2">
                    <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="text-xs text-slate-400">Server Listening on:</div>
                      <div className="text-sm font-mono font-bold text-emerald-400">
                        {syncNetInfo?.ip}:{syncNetInfo?.port}
                      </div>
                      <div className="pt-2 border-t border-slate-800/80">
                        <div className="text-xs text-slate-400">Pairing Code (OTP):</div>
                        <div className="text-2xl font-mono font-bold tracking-widest text-white mt-1">
                          {serverOtp.slice(0, 3)} {serverOtp.slice(3)}
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-slate-400">
                      On the other computer, choose "Act as Client" and enter this IP & OTP.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 py-1">
                    {!clientHandshakeSuccess ? (
                      <form onSubmit={handleClientProbe} className="space-y-3">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-300">
                            Host Computer IP & Port
                          </label>
                          <input
                            type="text"
                            value={clientTargetAddress}
                            onChange={(e) => setClientTargetAddress(e.target.value)}
                            placeholder="192.168.1.100:42880"
                            className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                            required
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={clientBusy}
                          className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
                        >
                          {clientBusy ? 'Locating Host...' : 'Connect to Host'}
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleClientCommit} className="space-y-3 animate-in fade-in">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-300">
                            Enter 6-Digit Pairing OTP
                          </label>
                          <input
                            type="text"
                            maxLength={6}
                            value={clientOtp}
                            onChange={(e) => setClientOtp(e.target.value)}
                            placeholder="123456"
                            className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm font-mono tracking-widest text-emerald-400 focus:outline-none focus:border-emerald-500"
                            required
                            autoFocus
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={clientBusy}
                          className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl text-xs transition-all shadow-md shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
                        >
                          {clientBusy ? 'Verifying & Synchronizing...' : 'Verify OTP & Sync Vault'}
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Status Feedback Message */}
            {statusMessage && (
              <div
                className={`p-3 rounded-xl text-xs flex items-start space-x-2 ${
                  statusMessage.success
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-300 border border-rose-500/20'
                }`}
              >
                {statusMessage.success ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{statusMessage.text}</span>
              </div>
            )}

            <div className="pt-2 border-t border-slate-800 text-center">
              <span className="text-[10px] text-slate-500 font-mono">
                Encrypted with Argon2id + AES-256-GCM &bull; Local Subnet Only
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
