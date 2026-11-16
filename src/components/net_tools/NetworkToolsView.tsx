import React, { useState, useEffect, useRef } from 'react';
import {
  Activity,
  Play,
  Square,
  Search,
  Network,
  Globe,
  Server,
  Radio,
  Gauge,
  ArrowDown,
  ArrowUp,
  Clock,
  Columns,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TauriIpcService } from '../../services/tauriIpc';
import { ServerSelectDropdown } from '../common/ServerSelectDropdown';
import { OsDistroIcon } from '../common/OsDistroIcon';
import {
  PingPacketResult,
  TracerouteHopResult,
  SpeedtestProgressPayload,
  DnsRecordResult,
} from '../../types';

const SpeedSparkline: React.FC<{
  samples: number[];
  strokeColor: string;
  fillId: string;
  gradientTop: string;
}> = ({ samples, strokeColor, fillId, gradientTop }) => {
  const width = 320;
  const height = 96;
  const data = samples.length >= 2 ? samples : samples.length === 1 ? [samples[0], samples[0]] : [0, 0];
  const maxVal = Math.max(...data, 1);
  const points = data.map((val, idx) => {
    const x = (idx / (data.length - 1)) * width;
    const y = height - 8 - (val / maxVal) * (height - 20);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const linePath = `M ${points.join(' L ')}`;
  const areaPath = `${linePath} L ${width},${height} L 0,${height} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-24 overflow-visible" preserveAspectRatio="none">
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={gradientTop} stopOpacity="0.45" />
          <stop offset="100%" stopColor={gradientTop} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <line x1="0" y1={height * 0.25} x2={width} y2={height * 0.25} stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
      <path d={areaPath} fill={`url(#${fillId})`} />
      <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const NetworkToolsView: React.FC = () => {
  const { hosts } = useAppStore();

  const [activeTab, setActiveTab] = useState<'ping' | 'traceroute' | 'speedtest' | 'dns'>('ping');

  // Dual Panel / Split View State
  const [isSplitView, setIsSplitView] = useState(false);
  const [secondaryTab, setSecondaryTab] = useState<'ping' | 'traceroute' | 'speedtest' | 'dns'>('speedtest');

  // Common target host input
  const [targetHost, setTargetHost] = useState(hosts[0]?.hostname || '1.1.1.1');

  // 1. Ping State
  const [pingContinuous, setPingContinuous] = useState(false);
  const [isPinging, setIsPinging] = useState(false);
  const [pingPackets, setPingPackets] = useState<PingPacketResult[]>([]);
  const currentPingSessionRef = useRef<string | null>(null);

  // 2. Traceroute State
  const [isTracing, setIsTracing] = useState(false);
  const [tracerouteHops, setTracerouteHops] = useState<TracerouteHopResult[]>([]);
  const currentTraceSessionRef = useRef<string | null>(null);

  // 3. Server Speedtest State
  const [speedtestHostId, setSpeedtestHostId] = useState<string>(hosts[0]?.id || '');
  const [isSpeedtesting, setIsSpeedtesting] = useState(false);
  const [speedtestData, setSpeedtestData] = useState<SpeedtestProgressPayload | null>(null);
  const [speedtestTime, setSpeedtestTime] = useState<string | null>(null);
  const currentSpeedtestSessionRef = useRef<string | null>(null);
  const speedtestUnlistenRef = useRef<(() => void) | null>(null);

  // 4. DNS State
  const [dnsRecordType, setDnsRecordType] = useState('A');
  const [isDnsLoading, setIsDnsLoading] = useState(false);
  const [dnsResults, setDnsResults] = useState<DnsRecordResult[]>([]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (currentPingSessionRef.current) {
        TauriIpcService.stopPing(currentPingSessionRef.current);
      }
      if (currentTraceSessionRef.current) {
        TauriIpcService.stopTraceroute(currentTraceSessionRef.current);
      }
      if (currentSpeedtestSessionRef.current) {
        TauriIpcService.stopSpeedtest(currentSpeedtestSessionRef.current);
      }
      if (speedtestUnlistenRef.current) {
        speedtestUnlistenRef.current();
      }
    };
  }, []);

  // --- Ping Handlers ---
  const handleStartPing = async () => {
    if (!targetHost.trim() || isPinging) return;

    const sessionId = `ping-${Date.now()}`;
    currentPingSessionRef.current = sessionId;
    setIsPinging(true);
    setPingPackets([]);

    const unlisten = await TauriIpcService.listenPingPacket(sessionId, (packet) => {
      setPingPackets((prev) => [...prev, packet]);
    });

    await TauriIpcService.startPing(sessionId, targetHost.trim(), pingContinuous);

    // If standard 4-packet mode, auto-stop after duration
    if (!pingContinuous) {
      setTimeout(() => {
        setIsPinging(false);
        unlisten();
      }, 5500);
    }
  };

  const handleStopPing = async () => {
    if (currentPingSessionRef.current) {
      await TauriIpcService.stopPing(currentPingSessionRef.current);
      currentPingSessionRef.current = null;
    }
    setIsPinging(false);
  };

  const traceUnlistenRef = useRef<(() => void) | null>(null);

  // --- Traceroute Handlers ---
  const handleStartTraceroute = async () => {
    if (!targetHost.trim() || isTracing) return;

    const sessionId = `trace-${Date.now()}`;
    currentTraceSessionRef.current = sessionId;
    setIsTracing(true);
    setTracerouteHops([]);

    const unlisten = await TauriIpcService.listenTracerouteHop(sessionId, (hop) => {
      setTracerouteHops((prev) => [...prev, hop]);
    });
    traceUnlistenRef.current = unlisten;

    await TauriIpcService.startTraceroute(sessionId, targetHost.trim());
  };

  const handleStopTraceroute = async () => {
    if (currentTraceSessionRef.current) {
      await TauriIpcService.stopTraceroute(currentTraceSessionRef.current);
      currentTraceSessionRef.current = null;
    }
    if (traceUnlistenRef.current) {
      traceUnlistenRef.current();
      traceUnlistenRef.current = null;
    }
    setIsTracing(false);
  };

  // --- Server Speedtest Handlers ---
  const selectedSpeedtestHost = hosts.find((h) => h.id === speedtestHostId) || hosts[0] || null;

  const handleStartSpeedtest = async () => {
    const target = selectedSpeedtestHost;
    if (!target || isSpeedtesting) return;

    const sessionId = `speedtest-${Date.now()}`;
    currentSpeedtestSessionRef.current = sessionId;
    setIsSpeedtesting(true);
    setSpeedtestTime(null);
    setSpeedtestData({
      sessionId,
      hostId: target.id,
      phase: 'latency',
      progressPct: 2,
      downloadMbps: 0,
      uploadMbps: 0,
      latencyMs: 0,
      minLatencyMs: 0,
      maxLatencyMs: 0,
      jitterMs: 0,
      packetLossPct: 0,
      downloadSamples: [],
      uploadSamples: [],
    });

    if (speedtestUnlistenRef.current) {
      speedtestUnlistenRef.current();
    }

    const unlisten = await TauriIpcService.listenSpeedtestProgress(sessionId, (payload) => {
      setSpeedtestData(payload);
      if (payload.phase === 'complete' || payload.phase === 'error') {
        setIsSpeedtesting(false);
        setSpeedtestTime(new Date().toLocaleTimeString());
        currentSpeedtestSessionRef.current = null;
      }
    });
    speedtestUnlistenRef.current = unlisten;

    try {
      await TauriIpcService.startSpeedtest(sessionId, target.id);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setSpeedtestData((prev) =>
        prev ? { ...prev, phase: 'error', error: msg } : null
      );
      setIsSpeedtesting(false);
    }
  };

  const handleStopSpeedtest = async () => {
    if (currentSpeedtestSessionRef.current) {
      await TauriIpcService.stopSpeedtest(currentSpeedtestSessionRef.current);
      currentSpeedtestSessionRef.current = null;
    }
    if (speedtestUnlistenRef.current) {
      speedtestUnlistenRef.current();
      speedtestUnlistenRef.current = null;
    }
    setIsSpeedtesting(false);
  };

  // --- DNS Lookup Handlers ---
  const handleStartDnsLookup = async (typeOverride?: string) => {
    const queryType = typeof typeOverride === 'string' ? typeOverride : dnsRecordType;
    if (!targetHost.trim() || isDnsLoading) return;
    setIsDnsLoading(true);
    setDnsResults([]);

    try {
      const results = await TauriIpcService.lookupDns(targetHost.trim(), [queryType]);
      setDnsResults(results);
    } catch (e) {
      console.error('DNS lookup failed', e);
    } finally {
      setIsDnsLoading(false);
    }
  };

  // Ping statistics calculation
  const validPings = pingPackets.filter((p) => p.rttMs > 0);
  const minRtt = validPings.length > 0 ? Math.min(...validPings.map((p) => p.rttMs)).toFixed(1) : '0';
  const maxRtt = validPings.length > 0 ? Math.max(...validPings.map((p) => p.rttMs)).toFixed(1) : '0';
  const avgRtt =
    validPings.length > 0
      ? (validPings.reduce((sum, p) => sum + p.rttMs, 0) / validPings.length).toFixed(1)
      : '0';
  const lossPct =
    pingPackets.length > 0
      ? (((pingPackets.length - validPings.length) / pingPackets.length) * 100).toFixed(0)
      : '0';

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 p-6 select-none overflow-hidden">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <Activity className="w-5 h-5 text-emerald-400" />
            <span>Network Diagnostic Tools</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real OS-backed network utilities with live streaming output and cancellation.
          </p>
        </div>

        {/* Global Target Host / IP Input Bar */}
        <div className="flex items-center space-x-2">
          <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
          <div className="flex items-center bg-slate-900 border border-slate-800 focus-within:border-emerald-500 rounded-lg shadow-sm">
            <input
              type="text"
              value={targetHost}
              onChange={(e) => setTargetHost(e.target.value)}
              placeholder="e.g. 1.1.1.1, google.com, 192.168.1.1"
              className="bg-transparent px-3 py-1.5 text-xs text-white font-mono focus:outline-none w-48 sm:w-64"
            />
          </div>
          {hosts.length > 0 && (
            <ServerSelectDropdown
              hosts={hosts}
              selectedHostId={hosts.find((h) => h.hostname === targetHost)?.id}
              onSelectHost={(h) => setTargetHost(h.hostname)}
              placeholder="Select Server"
              align="right"
              compact={true}
            />
          )}
        </div>
      </div>

      {/* Tabs & Dual-Panel Split View Toggle */}
      <div className="pt-4 pb-1 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 bg-slate-900/90 border border-slate-800 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('ping')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'ping'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Ping Utility</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('traceroute')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'traceroute'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            <span>Traceroute</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('speedtest')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'speedtest'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>Server Speedtest</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dns')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'dns'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>DNS Lookup</span>
          </button>
        </div>

        {/* Split View Toggle Controls */}
        <div className="flex items-center space-x-2">
          {isSplitView && (
            <div className="inline-flex items-center space-x-1 bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs">
              <span className="text-[10px] text-slate-500 uppercase px-2 font-mono">Right Panel:</span>
              {(['ping', 'traceroute', 'speedtest', 'dns'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSecondaryTab(tab)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium capitalize cursor-pointer transition-colors ${
                    secondaryTab === tab
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsSplitView(!isSplitView)}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
              isSplitView
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 shadow-sm'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border-slate-800'
            }`}
            title={isSplitView ? 'Close Split View (Single Panel)' : 'Open Dual-Panel Split View'}
          >
            <Columns className="w-3.5 h-3.5" />
            <span>{isSplitView ? 'Dual View' : 'Split View'}</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto py-4">
        {/* 1. PING TAB */}
        {activeTab === 'ping' && (
          <div className="space-y-4 h-full flex flex-col">
            {/* Control Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-900 rounded-xl border border-slate-800">
              <div className="flex items-center space-x-3">
                <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pingContinuous}
                    onChange={(e) => setPingContinuous(e.target.checked)}
                    disabled={isPinging}
                    className="w-4 h-4 accent-emerald-500 rounded bg-slate-950 cursor-pointer"
                  />
                  <span>Continuous Ping (-t stream)</span>
                </label>
              </div>

              <div className="flex items-center space-x-2">
                {!isPinging ? (
                  <button
                    type="button"
                    onClick={handleStartPing}
                    className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg text-xs flex items-center space-x-1.5 transition-all shadow-sm"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Start Ping</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStopPing}
                    className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-lg text-xs flex items-center space-x-1.5 transition-all shadow-sm"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Stop</span>
                  </button>
                )}
              </div>
            </div>

            {/* Statistics Bar */}
            {pingPackets.length > 0 && (
              <div className="grid grid-cols-4 gap-3">
                <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 text-center">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Min RTT</span>
                  <span className="text-sm font-mono font-bold text-emerald-400">{minRtt} ms</span>
                </div>
                <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 text-center">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Avg RTT</span>
                  <span className="text-sm font-mono font-bold text-white">{avgRtt} ms</span>
                </div>
                <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 text-center">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Max RTT</span>
                  <span className="text-sm font-mono font-bold text-amber-400">{maxRtt} ms</span>
                </div>
                <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 text-center">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Packet Loss</span>
                  <span className={`text-sm font-mono font-bold ${lossPct === '0' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {lossPct}%
                  </span>
                </div>
              </div>
            )}

            {/* Packet Table */}
            <div className="flex-1 border border-slate-800 rounded-xl overflow-hidden bg-slate-900/60">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 sticky top-0">
                  <tr>
                    <th className="px-4 py-2 font-medium w-16">Seq</th>
                    <th className="px-4 py-2 font-medium">Host</th>
                    <th className="px-4 py-2 font-medium w-24">Bytes</th>
                    <th className="px-4 py-2 font-medium w-28">RTT</th>
                    <th className="px-4 py-2 font-medium w-20">TTL</th>
                    <th className="px-4 py-2 font-medium w-36">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50 font-mono">
                  {pingPackets.map((p) => (
                    <tr key={p.seq} className="hover:bg-slate-800/30">
                      <td className="px-4 py-1.5 text-slate-500">#{p.seq}</td>
                      <td className="px-4 py-1.5 text-slate-300">{p.host}</td>
                      <td className="px-4 py-1.5 text-slate-400">{p.bytes}</td>
                      <td className="px-4 py-1.5 text-emerald-400 font-semibold">{p.rttMs} ms</td>
                      <td className="px-4 py-1.5 text-slate-400">{p.ttl}</td>
                      <td className="px-4 py-1.5">
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded font-sans font-medium ${
                            p.status === 'Success'
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : 'bg-rose-500/10 text-rose-400'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {pingPackets.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500 font-sans">
                        Click 'Start Ping' to begin transmitting diagnostic packets.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. TRACEROUTE TAB */}
        {activeTab === 'traceroute' && (
          <div className="space-y-4 h-full flex flex-col">
            <div className="flex items-center justify-between p-3 bg-slate-900 rounded-xl border border-slate-800">
              <span className="text-xs text-slate-300">
                Trace network hops from this machine to <span className="font-mono text-emerald-400">{targetHost}</span>
              </span>

              <div className="flex items-center space-x-2">
                {!isTracing ? (
                  <button
                    type="button"
                    onClick={handleStartTraceroute}
                    className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-lg text-xs flex items-center space-x-1.5 transition-all shadow-sm"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Start Traceroute</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStopTraceroute}
                    className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-lg text-xs flex items-center space-x-1.5 transition-all shadow-sm"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Stop</span>
                  </button>
                )}
              </div>
            </div>

            {/* Hop Table */}
            <div className="flex-1 border border-slate-800 rounded-xl overflow-hidden bg-slate-900/60">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 sticky top-0">
                  <tr>
                    <th className="px-4 py-2 font-medium w-16">Hop</th>
                    <th className="px-4 py-2 font-medium">IP Address / Gateway</th>
                    <th className="px-4 py-2 font-medium w-28">RTT Latency</th>
                    <th className="px-4 py-2 font-medium w-36">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50 font-mono">
                  {tracerouteHops.map((hop) => (
                    <tr key={hop.hop} className="hover:bg-slate-800/30">
                      <td className="px-4 py-2 text-slate-500">#{hop.hop}</td>
                      <td className="px-4 py-2 text-white font-semibold">{hop.ip}</td>
                      <td className="px-4 py-2 text-emerald-400">{hop.rttMs} ms</td>
                      <td className="px-4 py-2 font-sans">
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded font-medium ${
                            hop.status === 'Reached'
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : 'bg-amber-500/10 text-amber-400'
                          }`}
                        >
                          {hop.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {tracerouteHops.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-500 font-sans">
                        Click 'Start Traceroute' to map route path hops.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. SERVER SPEEDTEST TAB */}
        {activeTab === 'speedtest' && (
          <div className="space-y-4 h-full flex flex-col">
            {/* Target Server Selector & Run Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-slate-900 rounded-xl border border-slate-800">
              <div className="flex items-center space-x-3">
                <span className="text-xs font-medium text-slate-300">Target Server:</span>
                {hosts.length > 0 ? (
                  <ServerSelectDropdown
                    hosts={hosts}
                    selectedHostId={selectedSpeedtestHost?.id}
                    onSelectHost={(h) => setSpeedtestHostId(h.id)}
                    placeholder="Select Registered Server"
                  />
                ) : (
                  <span className="text-xs text-amber-400">
                    No registered servers found in Vault. Add a host first.
                  </span>
                )}
              </div>

              <div className="flex items-center space-x-3">
                {speedtestData && (
                  <span className="text-[11px] font-mono text-slate-400 capitalize">
                    Phase: <span className="text-emerald-400 font-semibold">{speedtestData.phase}</span> ({Math.round(speedtestData.progressPct)}%)
                  </span>
                )}
                {!isSpeedtesting ? (
                  <button
                    type="button"
                    onClick={handleStartSpeedtest}
                    disabled={!selectedSpeedtestHost}
                    className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold rounded-lg text-xs flex items-center space-x-1.5 transition-all shadow-sm cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Start Speedtest</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStopSpeedtest}
                    className="px-4 py-1.5 bg-rose-500 hover:bg-rose-400 text-white font-semibold rounded-lg text-xs flex items-center space-x-1.5 transition-all cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Stop Test</span>
                  </button>
                )}
              </div>
            </div>

            {/* Real-Time Progress Bar */}
            {speedtestData && (
              <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                <div
                  className={`h-full transition-all duration-200 ${
                    speedtestData.phase === 'error'
                      ? 'bg-rose-500'
                      : speedtestData.phase === 'complete'
                      ? 'bg-emerald-500'
                      : 'bg-gradient-to-r from-amber-500 via-emerald-400 to-violet-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(2, speedtestData.progressPct))}%` }}
                />
              </div>
            )}

            {speedtestData?.error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 font-mono">
                {speedtestData.error}
              </div>
            )}

            {/* Minimalist Speedtest Dashboard (Reference Layout) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0">
              {/* Left 8 Columns: Download, Upload, Latency/Jitter/Loss */}
              <div className="lg:col-span-8 bg-slate-900/80 border border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">SSH Tunnel Throughput</h3>
                  {speedtestTime && (
                    <span className="text-[11px] text-slate-400 flex items-center space-x-1 font-mono">
                      <Clock className="w-3 h-3" />
                      <span>Measured at {speedtestTime}</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                  {/* Download Card */}
                  <div className="md:col-span-4 space-y-2">
                    <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                      <ArrowDown className="w-3.5 h-3.5 text-amber-400" />
                      <span>Download</span>
                    </div>
                    <div className="flex items-baseline space-x-1.5">
                      <span className="text-3xl font-bold text-white font-mono tracking-tight">
                        {speedtestData ? speedtestData.downloadMbps.toFixed(2) : '0.00'}
                      </span>
                      <span className="text-xs text-slate-400 font-medium">Mbps</span>
                    </div>
                    <SpeedSparkline
                      samples={speedtestData?.downloadSamples || []}
                      strokeColor="#f59e0b"
                      fillId="dlGrad"
                      gradientTop="#f59e0b"
                    />
                  </div>

                  {/* Upload Card */}
                  <div className="md:col-span-4 space-y-2">
                    <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                      <ArrowUp className="w-3.5 h-3.5 text-violet-400" />
                      <span>Upload</span>
                    </div>
                    <div className="flex items-baseline space-x-1.5">
                      <span className="text-3xl font-bold text-white font-mono tracking-tight">
                        {speedtestData ? speedtestData.uploadMbps.toFixed(2) : '0.00'}
                      </span>
                      <span className="text-xs text-slate-400 font-medium">Mbps</span>
                    </div>
                    <SpeedSparkline
                      samples={speedtestData?.uploadSamples || []}
                      strokeColor="#a78bfa"
                      fillId="ulGrad"
                      gradientTop="#a78bfa"
                    />
                  </div>

                  {/* Latency, Jitter, Packet Loss Column */}
                  <div className="md:col-span-4 space-y-4 md:pl-4 md:border-l border-slate-800/80">
                    <div>
                      <div className="text-xs text-slate-400">Latency</div>
                      <div className="flex items-baseline space-x-1 mt-0.5">
                        <span className="text-2xl font-bold text-white font-mono">
                          {speedtestData ? speedtestData.latencyMs.toFixed(1) : '0.0'}
                        </span>
                        <span className="text-xs text-slate-400">ms</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5 flex items-center space-x-2">
                        <span>↓ {speedtestData && speedtestData.minLatencyMs > 0 ? `${speedtestData.minLatencyMs.toFixed(1)} ms` : '-'}</span>
                        <span>↑ {speedtestData && speedtestData.maxLatencyMs > 0 ? `${speedtestData.maxLatencyMs.toFixed(1)} ms` : '-'}</span>
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-slate-400">Jitter</div>
                      <div className="flex items-baseline space-x-1 mt-0.5">
                        <span className="text-2xl font-bold text-white font-mono">
                          {speedtestData ? speedtestData.jitterMs.toFixed(1) : '0.0'}
                        </span>
                        <span className="text-xs text-slate-400">ms</span>
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-slate-400">Packet Loss</div>
                      <div className="text-xl font-bold text-white font-mono mt-0.5">
                        {speedtestData ? `${speedtestData.packetLossPct.toFixed(0)}%` : '-'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 4 Columns: Target Server Info */}
              <div className="lg:col-span-4 bg-slate-900/80 border border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-white flex items-center space-x-2">
                    <Server className="w-4 h-4 text-emerald-400" />
                    <span>Target Server</span>
                  </h3>

                  {selectedSpeedtestHost ? (
                    <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                      <div className="flex items-center space-x-3">
                        <OsDistroIcon distro={selectedSpeedtestHost.osDistro} size={28} />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">
                            {selectedSpeedtestHost.name}
                          </div>
                          <div className="text-xs font-mono text-emerald-400 truncate">
                            {selectedSpeedtestHost.username}@{selectedSpeedtestHost.hostname}:{selectedSpeedtestHost.port}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Transport</span>
                          <span className="text-slate-200 font-mono">SSH-2.0 Direct Stream</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Auth Method</span>
                          <span className="text-slate-200 font-mono capitalize">{selectedSpeedtestHost.authType}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Payload Size</span>
                          <span className="text-slate-200 font-mono">4 MiB Down / 4 MiB Up</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Status</span>
                          <span className={`font-semibold ${
                            speedtestData?.phase === 'complete'
                              ? 'text-emerald-400'
                              : speedtestData?.phase === 'error'
                              ? 'text-rose-400'
                              : isSpeedtesting
                              ? 'text-amber-400'
                              : 'text-slate-400'
                          }`}>
                            {isSpeedtesting
                              ? 'Testing Active...'
                              : speedtestData?.phase === 'complete'
                              ? 'Completed'
                              : speedtestData?.phase === 'error'
                              ? 'Error'
                              : 'Ready'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 rounded-xl bg-slate-950/60 border border-dashed border-slate-800 text-center text-xs text-slate-500">
                      Select a registered server above to benchmark real-time SSH throughput.
                    </div>
                  )}
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Measures live TCP connect latency, jitter, and raw SSH channel throughput directly between this OpTerm client and the selected server.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 4. DNS LOOKUP TAB */}
        {activeTab === 'dns' && (
          <div className="space-y-4 h-full flex flex-col">
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center space-x-2">
                <span className="text-xs font-medium text-slate-300">Record Type:</span>
                {['A', 'AAAA', 'CNAME', 'MX', 'TXT'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setDnsRecordType(t);
                      if (targetHost.trim() && !isDnsLoading) {
                        handleStartDnsLookup(t);
                      }
                    }}
                    className={`px-3 py-1 rounded text-xs font-mono font-medium transition-colors ${
                      dnsRecordType === t
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                        : 'bg-slate-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleStartDnsLookup()}
                disabled={isDnsLoading}
                className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold rounded-lg text-xs flex items-center space-x-1.5 transition-all shadow-sm"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{isDnsLoading ? 'Resolving...' : 'Lookup Records'}</span>
              </button>
            </div>

            {/* Results Table */}
            <div className="flex-1 border border-slate-800 rounded-xl overflow-auto bg-slate-900/60">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 sticky top-0">
                  <tr>
                    <th className="px-4 py-2 font-medium w-24">Type</th>
                    <th className="px-4 py-2 font-medium w-48">Name</th>
                    <th className="px-4 py-2 font-medium">Value / Target</th>
                    <th className="px-4 py-2 font-medium w-24">TTL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50 font-mono">
                  {dnsResults.map((r, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/30">
                      <td className="px-4 py-2 text-emerald-400 font-bold align-top">{r.recordType}</td>
                      <td className="px-4 py-2 text-slate-300 align-top break-all select-text">{r.name}</td>
                      <td className="px-4 py-2 text-white font-semibold align-top break-all select-text">{r.value}</td>
                      <td className="px-4 py-2 text-slate-500 align-top">{r.ttl}s</td>
                    </tr>
                  ))}
                  {dnsResults.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-500 font-sans">
                        Click 'Lookup Records' to resolve DNS entries.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
