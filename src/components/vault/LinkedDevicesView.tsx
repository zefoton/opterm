import React, { useState, useEffect, useCallback } from 'react';
import QRCode from 'qrcode';
import {
  Smartphone,
  Laptop,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Wifi,
  WifiOff,
  Trash2,
  Edit3,
  Check,
  QrCode,
  ArrowLeftRight,
} from 'lucide-react';
import { TauriIpcService } from '../../services/tauriIpc';
import { useAppStore } from '../../store/useAppStore';
import {
  DeviceIdentity,
  LinkedDeviceCheckResult,
  LinkedDeviceItem,
  WifiSyncStatus,
} from '../../types';

export const LinkedDevicesView: React.FC = () => {
  const { reloadAllVaultData, setSyncListenerActive } = useAppStore();

  const [identity, setIdentity] = useState<DeviceIdentity | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');

  const [syncStatus, setSyncStatus] = useState<WifiSyncStatus | null>(null);
  const [selectedHost, setSelectedHost] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [totpRemaining, setTotpRemaining] = useState(30);

  const [devices, setDevices] = useState<LinkedDeviceItem[]>([]);
  const [checkMap, setCheckMap] = useState<Record<string, LinkedDeviceCheckResult>>({});
  const [checkingAll, setCheckingAll] = useState(false);
  const [syncingDeviceId, setSyncingDeviceId] = useState<string | null>(null);

  const [pairEndpoint, setPairEndpoint] = useState('');
  const [pairPin, setPairPin] = useState('');
  const [pairingBusy, setPairingBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const renderQrForHost = useCallback(async (st: WifiSyncStatus, hostIp?: string) => {
    if (!st.active || !st.qrPayload) {
      setQrDataUrl('');
      return;
    }
    try {
      const parsed = JSON.parse(st.qrPayload);
      if (hostIp) parsed.host = hostIp;
      const url = await QRCode.toDataURL(JSON.stringify(parsed), { width: 200, margin: 2 });
      setQrDataUrl(url);
    } catch {
      const url = await QRCode.toDataURL(st.qrPayload, { width: 200, margin: 2 });
      setQrDataUrl(url);
    }
  }, []);

  const checkAllStatuses = useCallback(async (list: LinkedDeviceItem[]) => {
    if (list.length === 0) return;
    setCheckingAll(true);
    try {
      const results = await Promise.all(
        list.map((d) => TauriIpcService.checkLinkedDevice(d.deviceId).catch(() => null))
      );
      const next: Record<string, LinkedDeviceCheckResult> = {};
      results.forEach((r) => {
        if (r) next[r.deviceId] = r;
      });
      setCheckMap(next);
    } finally {
      setCheckingAll(false);
    }
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [ident, st, list] = await Promise.all([
        TauriIpcService.getDeviceIdentity(),
        TauriIpcService.getWifiSyncStatus(),
        TauriIpcService.getLinkedDevices(),
      ]);
      setIdentity(ident);
      setNameInput(ident.deviceName);
      setSyncStatus(st);
      setSyncListenerActive(st.active);
      setSelectedHost(st.host);
      setTotpRemaining(st.totpRemaining ?? 30);
      setDevices(list);
      if (st.active) {
        await renderQrForHost(st, st.host);
      }
      await checkAllStatuses(list);
    } catch {
      // ignore
    }
  }, [checkAllStatuses, renderQrForHost]);

  useEffect(() => {
    loadAll();
    let unlisten: (() => void) | undefined;
    TauriIpcService.listenVaultSynced(() => {
      loadAll();
    }).then((fn) => {
      unlisten = fn;
    });
    return () => {
      if (unlisten) unlisten();
    };
  }, [loadAll]);

  useEffect(() => {
    if (!syncStatus?.active) return;
    const timer = setInterval(() => {
      const secs = Math.floor(Date.now() / 1000);
      const rem = 30 - (secs % 30);
      setTotpRemaining(rem);
      if (rem === 30) {
        TauriIpcService.getWifiSyncStatus()
          .then(async (st) => {
            setSyncStatus(st);
            const targetHost = selectedHost || st.host;
            await renderQrForHost(st, targetHost);
          })
          .catch(() => {});
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [syncStatus?.active, selectedHost, renderQrForHost]);

  const handleSaveName = async () => {
    if (!nameInput.trim()) return;
    try {
      const updated = await TauriIpcService.updateDeviceName(nameInput.trim());
      setIdentity(updated);
      setEditingName(false);
      setNotice({ type: 'success', text: `Nama perangkat diubah menjadi "${updated.deviceName}".` });
    } catch (e) {
      setNotice({ type: 'error', text: String(e) });
    }
  };

  const [togglingListener, setTogglingListener] = useState(false);

  const handleToggleListener = async () => {
    setTogglingListener(true);
    setNotice(null);
    try {
      if (syncStatus?.active) {
        await TauriIpcService.stopWifiSync();
        const st = await TauriIpcService.getWifiSyncStatus();
        setSyncStatus(st);
        setSyncListenerActive(false);
        setQrDataUrl('');
        setNotice({ type: 'success', text: 'Sync Listener dimatikan. Port 42890 kini tertutup.' });
      } else {
        const st = await TauriIpcService.startWifiSync();
        setSyncStatus(st);
        setSyncListenerActive(st.active);
        setSelectedHost(st.host);
        setTotpRemaining(st.totpRemaining ?? 30);
        await renderQrForHost(st, st.host);
        setNotice({ type: 'success', text: `Sync Listener aktif di ${st.host}:${st.port} (X25519 + TOTP 30s).` });
      }
    } catch (e) {
      setNotice({ type: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setTogglingListener(false);
    }
  };

  const handlePairByPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pairEndpoint.trim() || pairPin.trim().length !== 6) return;
    setPairingBusy(true);
    setNotice(null);
    try {
      const merged = await TauriIpcService.joinWifiSyncPin(pairEndpoint.trim(), pairPin.trim());
      await reloadAllVaultData();
      setPairPin('');
      await loadAll();
      setNotice({
        type: 'success',
        text: `Berhasil terhubung & menyimpan perangkat baru (${merged} item digabungkan).`,
      });
    } catch (e) {
      setNotice({ type: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setPairingBusy(false);
    }
  };

  const handleSyncDevice = async (dev: LinkedDeviceItem) => {
    setSyncingDeviceId(dev.deviceId);
    setNotice(null);
    try {
      const merged = await TauriIpcService.syncWithLinkedDevice(dev.deviceId);
      await reloadAllVaultData();
      await loadAll();
      setNotice({
        type: 'success',
        text: `Sinkronisasi dengan ${dev.deviceName} selesai (${merged} pembaruan digabungkan).`,
      });
    } catch (e) {
      setNotice({ type: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setSyncingDeviceId(null);
    }
  };

  const handleUnlink = async (dev: LinkedDeviceItem) => {
    await TauriIpcService.deleteLinkedDevice(dev.deviceId);
    await loadAll();
    setNotice({ type: 'success', text: `Perangkat "${dev.deviceName}" telah diputus.` });
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 overflow-hidden select-none">
      {/* Header */}
      <div className="h-14 border-b border-slate-800/80 px-6 flex items-center justify-between bg-slate-900/30 shrink-0">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <ArrowLeftRight className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white">Linked Devices</h1>
            <p className="text-[11px] text-slate-400">
              Identitas perangkat, cek status koneksi, dan sinkronisasi cepat tanpa QR ulang
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            role="switch"
            aria-checked={syncStatus?.active === true}
            disabled={togglingListener}
            onClick={handleToggleListener}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center space-x-2 cursor-pointer transition-colors disabled:opacity-50 ${
              syncStatus?.active
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                syncStatus?.active ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
              }`}
            />
            <span>{syncStatus?.active ? 'Sync Listener: ON' : 'Sync Listener: OFF'}</span>
            <span
              className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                syncStatus?.active ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-white shadow" />
            </span>
          </button>
          <button
            type="button"
            onClick={() => checkAllStatuses(devices)}
            disabled={checkingAll}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${checkingAll ? 'animate-spin' : ''}`} />
            <span>{checkingAll ? 'Checking...' : 'Check Status & Sync'}</span>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 w-full">
        {notice && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-start space-x-2 ${
              notice.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        {/* This Device Identity Card */}
        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-emerald-400">
                <Laptop className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  {editingName ? (
                    <div className="flex items-center space-x-1.5">
                      <input
                        type="text"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        className="bg-slate-950 border border-emerald-500 rounded-lg px-2.5 py-1 text-xs text-white font-semibold focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleSaveName}
                        className="p-1.5 rounded-lg bg-emerald-500 text-slate-950 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm font-bold text-white">
                        {identity?.deviceName || 'OpTerm Workstation'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingName(true)}
                        className="p-1 text-slate-400 hover:text-white cursor-pointer"
                        title="Edit Device Name"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
                <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                  Device ID: <span className="text-slate-300">{identity?.deviceId || '...'}</span> &bull; Platform:{' '}
                  <span className="uppercase text-emerald-400">{identity?.platform || 'desktop'}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs">
              <span
                className={`w-2 h-2 rounded-full ${
                  syncStatus?.active ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
                }`}
              />
              <span className="text-slate-300">
                {syncStatus?.active
                  ? `Always-On Listener: ${selectedHost || syncStatus.host}:${syncStatus.port}`
                  : 'Listener Offline'}
              </span>
            </div>
          </div>
        </div>

        {/* Linked Devices List */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Connected / Paired Devices ({devices.length})
          </h2>

          {devices.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-slate-800 bg-slate-900/20 text-center space-y-2">
              <Smartphone className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-xs font-semibold text-slate-300">Belum ada perangkat yang terhubung</p>
              <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                Scan QR Code di bawah dari OpTerm Mobile (atau masukkan IP:Port + PIN Mobile) sekali saja untuk menautkan perangkat secara permanen. Jika gagal di Wi-Fi publik/kantor, gunakan Hotspot HP atau Wi-Fi pribadi.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {devices.map((dev) => {
                const st = checkMap[dev.deviceId];
                const isOnline = st?.online === true;
                const isInSync = st?.inSync === true;
                const isSyncing = syncingDeviceId === dev.deviceId;

                return (
                  <div
                    key={dev.deviceId}
                    className="p-4 rounded-2xl border border-slate-800 bg-slate-900/50 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center space-x-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-emerald-400 shrink-0">
                          {dev.platform === 'android' || dev.platform === 'ios' ? (
                            <Smartphone className="w-5 h-5" />
                          ) : (
                            <Laptop className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-white truncate">{dev.deviceName}</h3>
                          <p className="text-[11px] font-mono text-slate-400 truncate">
                            {dev.lastIp}:{dev.port} &bull; {dev.platform.toUpperCase()}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleUnlink(dev)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        title="Unlink Device"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* 2 Status Indicators: Connection + Sync */}
                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                      <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center space-x-1.5">
                        {isOnline ? (
                          <>
                            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400 font-semibold">Online</span>
                          </>
                        ) : (
                          <>
                            <WifiOff className="w-3.5 h-3.5 text-slate-500" />
                            <span className="text-slate-400">Offline</span>
                          </>
                        )}
                      </div>

                      <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center space-x-1.5">
                        {!isOnline ? (
                          <span className="text-slate-500">Sync: Unknown</span>
                        ) : isInSync ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400 font-semibold">In Sync</span>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                            <span className="text-amber-300 font-semibold">Changes Available</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[10px] font-mono text-slate-500 truncate">
                        {!isOnline && st?.error
                          ? st.error
                          : `Last sync: ${dev.lastSyncedAt ? new Date(dev.lastSyncedAt).toLocaleString() : 'Never'}`}
                      </span>
                      <button
                        type="button"
                        disabled={!isOnline || isSyncing}
                        onClick={() => handleSyncDevice(dev)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-xs flex items-center space-x-1.5 cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                        <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pair New Device */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Option 1: Scan This Desktop QR */}
          <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/40 space-y-4">
            <div className="flex items-center space-x-2 text-xs font-semibold text-white">
              <QrCode className="w-4 h-4 text-emerald-400" />
              <span>Pair New Device (Scan QR from Mobile)</span>
            </div>

            {syncStatus?.active && qrDataUrl ? (
              <div className="flex items-center gap-4">
                <div className="p-2 bg-white rounded-xl shrink-0">
                  <img src={qrDataUrl} alt="Pair QR" className="w-36 h-36" />
                </div>
                <div className="space-y-2 text-xs flex-1 min-w-0">
                  {syncStatus.hosts && syncStatus.hosts.length > 1 && (
                    <select
                      value={selectedHost || syncStatus.host}
                      onChange={(e) => {
                        setSelectedHost(e.target.value);
                        renderQrForHost(syncStatus, e.target.value);
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-[11px] font-mono text-emerald-400"
                    >
                      {syncStatus.hosts.map((ip) => (
                        <option key={ip} value={ip}>
                          {ip}:{syncStatus.port}
                        </option>
                      ))}
                    </select>
                  )}
                  <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px]">
                    <div className="text-slate-400">Endpoint</div>
                    <div className="text-emerald-400 font-bold">
                      {selectedHost || syncStatus.host}:{syncStatus.port}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">TOTP PIN (30s)</span>
                      <span className="text-emerald-400 font-semibold">{totpRemaining}s</span>
                    </div>
                    <div className="text-white font-bold tracking-widest text-sm">{syncStatus.pin}</div>
                    <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 transition-all duration-500"
                        style={{ width: `${Math.round((totpRemaining / 30) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-950/70 border border-dashed border-slate-800 space-y-3">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Sync Listener sedang <strong>OFF</strong> (port 42890 tertutup agar aman di Wi-Fi umum). Nyalakan saat ingin menghubungkan Mobile.
                </p>
                <button
                  type="button"
                  disabled={togglingListener}
                  onClick={handleToggleListener}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
                >
                  Turn ON Sync Listener
                </button>
              </div>
            )}
          </div>

          {/* Option 2: Connect Desktop -> Mobile */}
          <form
            onSubmit={handlePairByPin}
            className="p-5 rounded-2xl border border-slate-800 bg-slate-900/40 space-y-3"
          >
            <div className="flex items-center space-x-2 text-xs font-semibold text-white">
              <Wifi className="w-4 h-4 text-emerald-400" />
              <span>Or Connect to Mobile / Peer (IP:Port + PIN)</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Buka <strong>OpTerm Mobile &gt; More &gt; Linked Devices &gt; Host on Mobile</strong>, lalu masukkan IP:Port dan PIN 6 digit untuk menautkan perangkat.
            </p>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <input
                type="text"
                value={pairEndpoint}
                onChange={(e) => setPairEndpoint(e.target.value)}
                placeholder="192.168.1.25:42890"
                className="col-span-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
              />
              <input
                type="text"
                maxLength={6}
                value={pairPin}
                onChange={(e) => setPairPin(e.target.value.replace(/\D/g, ''))}
                placeholder="6-Digit PIN"
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono tracking-widest focus:outline-none focus:border-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={pairingBusy || !pairEndpoint.trim() || pairPin.trim().length !== 6}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer disabled:opacity-50"
            >
              {pairingBusy ? 'Pairing...' : 'Pair & Save Device'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
