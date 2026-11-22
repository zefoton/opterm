import React, { useState, useEffect } from 'react';
import {
  Users,
  Server,
  Shield,
  ExternalLink,
  RefreshCw,
  LogIn,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Terminal,
  Building,
  Globe,
} from 'lucide-react';
import { CloudSyncService } from '../../services/cloudSyncService';
import { CloudUser, CloudTeam, TeamServer, HostConfig } from '../../types';
import { useAppStore } from '../../store/useAppStore';

export const TeamManager: React.FC = () => {
  const { openTerminalTab } = useAppStore();
  const [authUser, setAuthUser] = useState<CloudUser | null>(null);
  const [teams, setTeams] = useState<CloudTeam[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [manualToken, setManualToken] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [webUrl, setWebUrl] = useState(CloudSyncService.getRemoteWebUrl());
  const [editingUrl, setEditingUrl] = useState(false);

  // Load auth user on mount
  useEffect(() => {
    const user = CloudSyncService.getAuthUser();
    setAuthUser(user);
    if (user?.token) {
      loadTeams(user.token);
    }
  }, []);

  // Listen to deep-link events
  useEffect(() => {
    let unlistenFn: (() => void) | null = null;
    CloudSyncService.initDeepLinkListener((user) => {
      setAuthUser(user);
      loadTeams(user.token);
    }).then((unlisten) => {
      unlistenFn = unlisten;
    });

    return () => {
      if (unlistenFn) unlistenFn();
    };
  }, []);

  const loadTeams = async (token?: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await CloudSyncService.fetchUserTeams(token);
      if (data && data.teams) {
        setTeams(data.teams);
        if (data.teams.length > 0 && selectedTeamId === null) {
          setSelectedTeamId(data.teams[0].id);
        }
      } else {
        setErrorMsg('Tidak dapat memuat daftar tim. Pastikan web server aktif dan token sesi valid.');
      }
    } catch {
      setErrorMsg('Gagal terhubung ke web server OpTerm Cloud.');
    } finally {
      setLoading(false);
    }
  };

  const handleSsoLogin = async () => {
    await CloudSyncService.openSsoLogin();
  };

  const handleManualTokenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualToken.trim()) return;

    const dummyUser: CloudUser = {
      id: 1,
      name: 'BEZN Operator',
      email: 'operator@bezn.me',
      role: 'user',
      bezn_id: 'BEZN-OPR',
      token: manualToken.trim(),
    };
    CloudSyncService.setAuthUser(dummyUser);
    setAuthUser(dummyUser);
    setShowManualInput(false);
    loadTeams(manualToken.trim());
  };

  const handleLogout = () => {
    CloudSyncService.setAuthUser(null);
    setAuthUser(null);
    setTeams([]);
    setSelectedTeamId(null);
  };

  const handleSaveWebUrl = (e: React.FormEvent) => {
    e.preventDefault();
    CloudSyncService.setRemoteWebUrl(webUrl);
    setEditingUrl(false);
    if (authUser?.token) {
      loadTeams(authUser.token);
    }
  };

  const handleConnectServer = (server: TeamServer) => {
    // Generate temporary HostConfig to launch terminal immediately
    const hostCfg: HostConfig = {
      id: server.id || `team-${Date.now()}`,
      name: server.name,
      hostname: server.host,
      port: server.port || 22,
      username: server.username || 'root',
      authType: 'password',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    openTerminalTab(hostCfg);
  };

  const currentTeam = teams.find((t) => t.id === selectedTeamId) || teams[0];

  return (
    <div className="flex-1 flex flex-col h-full bg-[#090D16] text-slate-100 overflow-y-auto">
      {/* Top Header / Bar */}
      <div className="border-b border-slate-800 bg-[#0F172A]/80 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-blue-600/15 border border-blue-500/30 text-blue-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold font-serif text-white tracking-tight">
                Enterprise Team Vault
              </h1>
              <p className="text-xs text-slate-400">
                Multi-tenant server inventories, RBAC controls, and double-layer encrypted sync
              </p>
            </div>
          </div>
        </div>

        {/* Server Endpoint & Status Pill */}
        <div className="flex items-center space-x-2">
          {editingUrl ? (
            <form onSubmit={handleSaveWebUrl} className="flex items-center space-x-1.5">
              <input
                type="text"
                value={webUrl}
                onChange={(e) => setWebUrl(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                placeholder="http://localhost:4353"
              />
              <button
                type="submit"
                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-semibold"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditingUrl(false)}
                className="px-2 py-1 bg-slate-800 text-slate-400 hover:text-white rounded text-xs"
              >
                Cancel
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setEditingUrl(true)}
              className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[11px] font-mono bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700/80 transition-colors"
              title="Click to edit web backend URL"
            >
              <Globe className="w-3 h-3 text-blue-400" />
              <span>{webUrl}</span>
            </button>
          )}

          {authUser && (
            <button
              type="button"
              onClick={() => loadTeams(authUser.token)}
              disabled={loading}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
              title="Refresh Teams"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 p-6 max-w-6xl w-full mx-auto space-y-6">
        {/* State 1: Not Logged In */}
        {!authUser ? (
          <div className="py-12 px-6 flex flex-col items-center text-center max-w-xl mx-auto space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-blue-600/10 border border-blue-500/30 flex items-center justify-center text-blue-400 shadow-lg shadow-blue-500/10">
              <Shield className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold font-serif text-white tracking-tight">
                Connect to OpTerm Enterprise Cloud
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed max-w-[55ch] mx-auto">
                Masuk menggunakan akun SSO BEZN ID untuk mengakses inventaris server tim Anda dengan perlindungan enkripsi ganda (double-layer encryption).
              </p>
            </div>

            <div className="w-full space-y-3 pt-2">
              <button
                type="button"
                onClick={handleSsoLogin}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs flex items-center justify-center space-x-2 transition-all shadow-md shadow-blue-600/20 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In with BEZN ID / OpTerm Cloud</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-70" />
              </button>

              <button
                type="button"
                onClick={() => setShowManualInput(!showManualInput)}
                className="w-full py-2 text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
              >
                {showManualInput ? 'Tutup Input Manual' : 'Gunakan Token API Manual (Air-Gapped / Test)'}
              </button>

              {showManualInput && (
                <form
                  onSubmit={handleManualTokenSubmit}
                  className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 text-left"
                >
                  <label className="text-[11px] font-medium text-slate-300 block">
                    User API Token
                  </label>
                  <input
                    type="password"
                    value={manualToken}
                    onChange={(e) => setManualToken(e.target.value)}
                    placeholder="Masukkan 60-char API token dari web portal..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-lg text-xs"
                  >
                    Authenticate Token
                  </button>
                </form>
              )}
            </div>

            <div className="pt-6 border-t border-slate-800/80 grid grid-cols-2 gap-4 text-left w-full text-xs text-slate-400">
              <div className="p-3 rounded-lg bg-slate-900/50 border border-slate-800/80 space-y-1">
                <span className="font-semibold text-slate-200 flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
                  <span>Isolasi Multi-Tenant</span>
                </span>
                <p className="text-[11px] text-slate-400">
                  Data server antar tim terisolasi secara kriptografis dan tidak dapat diakses tim lain.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-900/50 border border-slate-800/80 space-y-1">
                <span className="font-semibold text-slate-200 flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
                  <span>Enkripsi Ganda</span>
                </span>
                <p className="text-[11px] text-slate-400">
                  Kredensial dienkripsi di client dan dienkripsi ulang di server PostgreSQL.
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* State 2: Authenticated */
          <div className="space-y-6">
            {/* Identity Bar */}
            <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-md">
                  {authUser.name ? authUser.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-bold text-white">{authUser.name}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30 uppercase">
                      {authUser.role}
                    </span>
                    {authUser.bezn_id && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono text-slate-300 bg-slate-800 border border-slate-700">
                        {authUser.bezn_id}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-400">{authUser.email}</span>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => CloudSyncService.openTeamWebPortal()}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center space-x-1.5 border border-slate-700 transition-colors"
                >
                  <Building className="w-3.5 h-3.5 text-blue-400" />
                  <span>Web Portal</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-medium flex items-center space-x-1.5 border border-rose-500/30 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center space-x-2 text-xs text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Team Navigation & Selection Tabs */}
            {teams.length === 0 ? (
              <div className="py-12 text-center rounded-2xl bg-[#111827] border border-slate-800 p-8 space-y-3">
                <Users className="w-10 h-10 text-slate-600 mx-auto" />
                <h3 className="text-sm font-semibold text-slate-300">Belum Ada Tim Terdaftar</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Anda belum menjadi anggota tim manapun. Buat tim baru di portal web atau minta pengelola tim untuk mengundang email Anda.
                </p>
                <button
                  type="button"
                  onClick={() => CloudSyncService.openTeamWebPortal()}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Web Portal untuk Buat Tim</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Team Selector Pills */}
                <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-thin">
                  {teams.map((t) => {
                    const isSelected = t.id === currentTeam?.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTeamId(t.id)}
                        className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center space-x-2 transition-all cursor-pointer border whitespace-nowrap ${
                          isSelected
                            ? 'bg-blue-600/15 border-blue-500/50 text-white shadow-sm'
                            : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                        }`}
                      >
                        <Building className={`w-3.5 h-3.5 ${isSelected ? 'text-blue-400' : 'text-slate-500'}`} />
                        <span>{t.name}</span>
                        <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                          t.role === 'manager'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        }`}>
                          {t.role.toUpperCase()}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Team Details Card */}
                {currentTeam && (
                  <div className="rounded-2xl bg-[#111827] border border-slate-800 overflow-hidden">
                    <div className="p-5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 bg-slate-900/40">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2.5">
                          <h2 className="text-base font-bold font-serif text-white tracking-tight">
                            {currentTeam.name}
                          </h2>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                            {currentTeam.member_count} Members
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                            currentTeam.role === 'manager'
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                          }`}>
                            Role: {currentTeam.role.toUpperCase()}
                          </span>
                        </div>
                        {currentTeam.description && (
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {currentTeam.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => CloudSyncService.openTeamWebPortal(currentTeam.id)}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-lg flex items-center space-x-1.5 border border-slate-700 transition-colors"
                        >
                          <span>Manage in Web</span>
                          <ExternalLink className="w-3 h-3 text-slate-400" />
                        </button>
                      </div>
                    </div>

                    {/* Server Inventory List */}
                    <div className="p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
                          <Server className="w-3.5 h-3.5 text-blue-400" />
                          <span>Team Server Inventory ({currentTeam.servers?.length || 0})</span>
                        </h3>
                        <span className="text-[11px] text-slate-500 font-mono">
                          Zero-Knowledge Client Decrypted
                        </span>
                      </div>

                      {(!currentTeam.servers || currentTeam.servers.length === 0) ? (
                        <div className="py-8 text-center border border-dashed border-slate-800 rounded-xl space-y-2">
                          <Server className="w-8 h-8 text-slate-600 mx-auto" />
                          <p className="text-xs text-slate-400">Belum ada server dalam tim ini.</p>
                          {currentTeam.role === 'manager' && (
                            <button
                              type="button"
                              onClick={() => CloudSyncService.openTeamWebPortal(currentTeam.id)}
                              className="text-xs text-blue-400 hover:text-blue-300 underline font-medium"
                            >
                              Tambah server baru via web portal
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {currentTeam.servers.map((server) => (
                            <div
                              key={server.id}
                              className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/90 hover:border-blue-500/40 transition-all flex flex-col justify-between space-y-3 group"
                            >
                              <div className="flex items-start justify-between">
                                <div className="space-y-0.5">
                                  <h4 className="text-sm font-semibold text-white group-hover:text-blue-300 transition-colors">
                                    {server.name}
                                  </h4>
                                  <div className="flex items-center space-x-2 text-xs font-mono text-slate-400">
                                    <span>{server.username}@{server.host}</span>
                                    <span className="text-slate-600">·</span>
                                    <span className="text-slate-500">:{server.port}</span>
                                  </div>
                                </div>
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                  TEAM
                                </span>
                              </div>

                              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                                <span className="text-[10px] font-mono text-slate-500">
                                  Port {server.port}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleConnectServer(server)}
                                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer shadow-sm shadow-blue-600/20"
                                >
                                  <Terminal className="w-3.5 h-3.5" />
                                  <span>Connect SSH</span>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
