@extends('layouts.app')

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
    <!-- Header Greeting & Quick Actions -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
            <div class="flex items-center space-x-2 text-xs text-primary font-mono font-bold tracking-wider uppercase mb-1">
                <span>Enterprise Dashboard</span>
                <span>·</span>
                <span>BEZN ID: {{ $user->bezn_id ?? 'BEZN-USR' }}</span>
            </div>
            <h1 class="text-3xl font-editorial font-semibold text-white tracking-tight">
                Selamat Datang, {{ $user->name }}
            </h1>
        </div>

        <div class="flex items-center space-x-3">
            <a href="{{ route('teams.create') }}" class="h-10 px-4 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg flex items-center space-x-2 transition-all shadow-md shadow-primary/20 cursor-pointer">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
                </svg>
                <span>Buat Tim Baru</span>
            </a>
        </div>
    </div>

    <!-- Metrics Cards (BDS Metric Presentation) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div class="p-5 rounded-2xl bg-[#111827] border border-[#1E293B] space-y-1">
            <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Server Terkelola</div>
            <div class="text-3xl font-mono font-bold text-white tabular-nums">{{ $totalServersCount }}</div>
            <div class="text-[11px] text-emerald-400 font-mono">Enkripsi Ganda Aktif</div>
        </div>

        <div class="p-5 rounded-2xl bg-[#111827] border border-[#1E293B] space-y-1">
            <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Server Tim (Shared Vault)</div>
            <div class="text-3xl font-mono font-bold text-accent tabular-nums">{{ $teamServersCount }}</div>
            <div class="text-[11px] text-slate-400">Terisolasi per kelompok tim</div>
        </div>

        <div class="p-5 rounded-2xl bg-[#111827] border border-[#1E293B] space-y-1">
            <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Server Personal Lokal</div>
            <div class="text-3xl font-mono font-bold text-primary tabular-nums">{{ $personalServersCount }}</div>
            <div class="text-[11px] text-slate-400">Privat untuk akun Anda</div>
        </div>

        <div class="p-5 rounded-2xl bg-[#111827] border border-[#1E293B] space-y-1">
            <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tim Tergabung</div>
            <div class="text-3xl font-mono font-bold text-purple-400 tabular-nums">{{ $teams->count() }}</div>
            <div class="text-[11px] text-slate-400">Multi-tenant Membership</div>
        </div>
    </div>

    <!-- Teams & Servers Two-Column Section -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <!-- Left: Teams List -->
        <div class="space-y-4">
            <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                <h2 class="text-base font-semibold text-white">Tim Saya</h2>
                <a href="{{ route('teams.index') }}" class="text-xs text-primary hover:underline font-semibold">Lihat Semua &rarr;</a>
            </div>

            <div class="space-y-3">
                @forelse($teams as $team)
                    @php
                        $role = $team->members->where('id', $user->id)->first()->pivot->role ?? 'member';
                    @endphp
                    <a href="{{ route('teams.show', $team->id) }}" class="block p-4 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all group">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-semibold text-white group-hover:text-primary transition-colors">{{ $team->name }}</span>
                            <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold {{ $role === 'manager' ? 'bg-primary/20 text-primary-light text-blue-300' : 'bg-slate-800 text-slate-300' }}">
                                {{ strtoupper($role) }}
                            </span>
                        </div>
                        <p class="text-[11px] text-slate-400 mt-1 line-clamp-1">{{ $team->description ?? 'Tidak ada deskripsi.' }}</p>
                        <div class="flex items-center space-x-3 mt-3 text-[10px] text-slate-400 font-mono">
                            <span>{{ $team->members->count() }} Anggota</span>
                            <span>·</span>
                            <span>{{ $team->servers->count() }} Server</span>
                        </div>
                    </a>
                @empty
                    <div class="p-6 text-center text-xs text-slate-500 bg-slate-900/40 rounded-xl border border-slate-800">
                        Anda belum bergabung dalam tim manapun.
                    </div>
                @endforelse
            </div>
        </div>

        <!-- Right: Recent Servers List -->
        <div class="lg:col-span-2 space-y-4">
            <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                <h2 class="text-base font-semibold text-white">Inventaris Server Terbaru</h2>
                <span class="text-xs text-slate-400 font-mono">Sinkronisasi Kriptografis Aktif</span>
            </div>

            <div class="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
                <table class="w-full text-left text-xs">
                    <thead class="bg-slate-950 text-slate-400 border-b border-slate-800 font-semibold">
                        <tr>
                            <th class="px-4 py-3">Nama Server</th>
                            <th class="px-4 py-3">Host &amp; Port</th>
                            <th class="px-4 py-3">Scope / Tim</th>
                            <th class="px-4 py-3">Enkripsi</th>
                            <th class="px-4 py-3 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-800/60">
                        @forelse($recentServers as $srv)
                            <tr class="hover:bg-slate-800/40 transition-colors">
                                <td class="px-4 py-3 font-semibold text-white">
                                    {{ $srv->name }}
                                </td>
                                <td class="px-4 py-3 font-mono text-emerald-400 tabular-nums">
                                    {{ $srv->username }}@<span>{{ $srv->host }}:{{ $srv->port }}</span>
                                </td>
                                <td class="px-4 py-3">
                                    @if($srv->team)
                                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-accent/15 text-accent border border-accent/20">
                                            Tim: {{ $srv->team->name }}
                                        </span>
                                    @else
                                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-300">
                                            Personal
                                        </span>
                                    @endif
                                </td>
                                <td class="px-4 py-3 font-mono text-[10px] text-slate-400">
                                    <span class="text-emerald-400">Double Layer</span> (AES-256)
                                </td>
                                <td class="px-4 py-3 text-right">
                                    <span class="text-[11px] text-slate-400 font-mono">Sync Ready</span>
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="5" class="px-4 py-8 text-center text-xs text-slate-500">
                                    Belum ada server yang tersimpan. Buka detail tim untuk menambahkan server.
                                </td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</div>
@endsection
