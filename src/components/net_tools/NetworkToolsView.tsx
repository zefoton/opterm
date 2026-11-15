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
  CheckCircle2,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { TauriIpcService } from '../../services/tauriIpc';
import { ServerSelectDropdown } from '../common/ServerSelectDropdown';
import {
  PingPacketResult,
  TracerouteHopResult,
  PortScanResult,
  DnsRecordResult,
} from '../../types';

export const NetworkToolsView: React.FC = () => {
  const { hosts } = useAppStore();

  const [activeTab, setActiveTab] = useState<'ping' | 'traceroute' | 'portscan' | 'dns'>('ping');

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

  // 3. Port Scan State
  const [portPreset, setPortPreset] = useState<'common' | 'web' | 'database' | 'custom'>('common');
  const [customPorts, setCustomPorts] = useState('22, 80, 443, 3306, 5432, 6379, 8080');
  const [isScanning, setIsScanning] = useState(false);
  const [scanResults, setScanResults] = useState<PortScanResult[]>([]);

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

  // --- Port Scan Handlers ---
  const handleStartPortScan = async () => {
    if (!targetHost.trim() || isScanning) return;
    setIsScanning(true);
    setScanResults([]);

    let portsToScan: number[] = [];
    if (portPreset === 'common') {
      portsToScan = [21, 22, 23, 25, 53, 80, 110, 143, 443, 3306, 5432, 6379, 8080, 27017];
    } else if (portPreset === 'web') {
      portsToScan = [80, 443, 8080, 8443, 3000, 5000];
    } else if (portPreset === 'database') {
      portsToScan = [3306, 5432, 6379, 27017, 1433, 9200];
    } else {
      portsToScan = customPorts
        .split(',')
        .map((p) => Number(p.trim()))
        .filter((p) => !isNaN(p) && p > 0 && p <= 65535);
    }

    try {
      const results = await TauriIpcService.scanPorts(targetHost.trim(), portsToScan);
      setScanResults(results);
    } catch (e) {
      console.error('Port scan failed', e);
    } finally {
      setIsScanning(false);
    }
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

      {/* Tabs */}
      <div className="flex border-b border-slate-800 bg-slate-950/60 pt-3">
        <button
          type="button"
          onClick={() => setActiveTab('ping')}
          className={`flex items-center space-x-2 px-4 py-2 text-xs font-medium border-b-2 transition-all ${
            activeTab === 'ping'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          <span>Ping Utility</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('traceroute')}
          className={`flex items-center space-x-2 px-4 py-2 text-xs font-medium border-b-2 transition-all ${
            activeTab === 'traceroute'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Network className="w-3.5 h-3.5" />
          <span>Traceroute</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('portscan')}
          className={`flex items-center space-x-2 px-4 py-2 text-xs font-medium border-b-2 transition-all ${
            activeTab === 'portscan'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Server className="w-3.5 h-3.5" />
          <span>TCP Port Scanner</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('dns')}
          className={`flex items-center space-x-2 px-4 py-2 text-xs font-medium border-b-2 transition-all ${
            activeTab === 'dns'
              ? 'border-emerald-500 text-emerald-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>DNS Lookup</span>
        </button>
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

        {/* 3. PORT SCANNER TAB */}
        {activeTab === 'portscan' && (
          <div className="space-y-4 h-full flex flex-col">
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-medium text-slate-300">Preset:</span>
                  {(['common', 'web', 'database', 'custom'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPortPreset(p)}
                      className={`px-3 py-1 rounded text-xs font-medium capitalize transition-colors ${
                        portPreset === p
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                          : 'bg-slate-950 text-slate-400 hover:text-white'
                      }`}
                    >
                      {p} Ports
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleStartPortScan}
                  disabled={isScanning}
                  className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold rounded-lg text-xs flex items-center space-x-1.5 transition-all shadow-sm"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                  <span>{isScanning ? 'Scanning...' : 'Scan Ports'}</span>
                </button>
              </div>

              {portPreset === 'custom' && (
                <input
                  type="text"
                  value={customPorts}
                  onChange={(e) => setCustomPorts(e.target.value)}
                  placeholder="Comma-separated ports: 22, 80, 443, 8080..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              )}
            </div>

            {/* Results Grid */}
            <div className="flex-1 border border-slate-800 rounded-xl overflow-hidden bg-slate-900/60">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 sticky top-0">
                  <tr>
                    <th className="px-4 py-2 font-medium w-24">Port</th>
                    <th className="px-4 py-2 font-medium w-36">Common Service</th>
                    <th className="px-4 py-2 font-medium w-28">Status</th>
                    <th className="px-4 py-2 font-medium">Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50 font-mono">
                  {scanResults.map((r) => (
                    <tr key={r.port} className="hover:bg-slate-800/30">
                      <td className="px-4 py-2 text-white font-bold">{r.port}</td>
                      <td className="px-4 py-2 text-slate-300 font-sans">{r.service}</td>
                      <td className="px-4 py-2">
                        {r.open ? (
                          <span className="flex items-center space-x-1.5 text-emerald-400 font-sans font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>OPEN</span>
                          </span>
                        ) : (
                          <span className="flex items-center space-x-1.5 text-slate-500 font-sans">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>CLOSED</span>
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2 text-slate-400">
                        {r.open ? `${r.latencyMs} ms` : '-'}
                      </td>
                    </tr>
                  ))}
                  {scanResults.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-500 font-sans">
                        Select a port preset and click 'Scan Ports' to test connectivity.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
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
