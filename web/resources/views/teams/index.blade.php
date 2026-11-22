@extends('layouts.app')

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
            <h1 class="text-3xl font-editorial font-semibold text-white tracking-tight">
                Manajemen Tim Multi-Tenant
            </h1>
            <p class="text-xs text-slate-400 mt-1 max-w-prose-bds">
                Setiap tim memiliki brankas server terisolasi dengan kontrol akses peran (Manager &amp; Member).
            </p>
        </div>

        <a href="{{ route('teams.create') }}" class="h-10 px-4 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg flex items-center space-x-2 transition-all shadow-md shadow-primary/20 cursor-pointer">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
            </svg>
            <span>Buat Tim Baru</span>
        </a>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        @forelse($teams as $team)
            @php
                $membership = $team->members->where('id', Auth::id())->first();
                $role = $membership ? $membership->pivot->role : 'member';
            @endphp
            <div class="p-6 rounded-2xl bg-[#111827] border border-[#1E293B] flex flex-col justify-between space-y-5 shadow-sm hover:border-slate-700 transition-all">
                <div class="space-y-3">
                    <div class="flex items-center justify-between">
                        <span class="text-sm font-semibold text-white truncate max-w-[200px]">{{ $team->name }}</span>
                        <span class="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold {{ $role === 'manager' ? 'bg-primary/20 text-blue-300' : 'bg-slate-800 text-slate-400' }}">
                            {{ strtoupper($role) }}
                        </span>
                    </div>

                    <p class="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {{ $team->description ?? 'Tidak ada deskripsi tim.' }}
                    </p>

                    <div class="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-400">
                        <span>{{ $team->members->count() }} Anggota</span>
                        <span>{{ $team->servers->count() }} Server</span>
                    </div>
                </div>

                <div class="pt-2">
                    <a href="{{ route('teams.show', $team->id) }}" class="w-full py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-lg flex items-center justify-center space-x-1.5 transition-colors cursor-pointer">
                        <span>Kelola Brankas &amp; Server</span>
                        <span>&rarr;</span>
                    </a>
                </div>
            </div>
        @empty
            <div class="col-span-3 p-12 text-center text-xs text-slate-500 bg-slate-900/40 rounded-2xl border border-slate-800 space-y-3">
                <p>Anda belum bergabung dalam tim manapun.</p>
                <a href="{{ route('teams.create') }}" class="inline-block px-4 py-2 bg-primary text-white font-semibold rounded-lg text-xs">
                    Buat Tim Pertama Anda
                </a>
            </div>
        @endforelse
    </div>
</div>
@endsection
