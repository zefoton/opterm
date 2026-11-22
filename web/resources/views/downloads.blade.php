@extends('layouts.app')

@section('content')
<div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800 pb-6">
        <div class="space-y-1.5">
            <h1 class="text-3xl font-editorial font-semibold text-white tracking-tight">
                Pusat Unduhan OpTerm
            </h1>
            <p class="text-xs text-slate-400 max-w-prose-bds">
                Biner resmi yang diverifikasi dengan checksum SHA-256 dan dikontrol secara dinamis oleh gateway enterprise.
            </p>
        </div>
        <span class="inline-flex items-center space-x-1.5 text-xs font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full shrink-0">
            <svg class="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <span>SHA-256 Cryptographically Verified</span>
        </span>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        @forelse($releases as $rel)
            <div class="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between space-y-5 shadow-sm">
                <div class="space-y-3">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center space-x-2.5 text-white font-semibold text-sm">
                            <span class="w-2.5 h-2.5 rounded-full bg-primary"></span>
                            <span>{{ $rel->display_name }}</span>
                        </div>
                        <span class="px-2.5 py-0.5 rounded text-xs font-mono font-bold bg-primary/20 text-primary-light text-blue-300">
                            v{{ $rel->version }}
                        </span>
                    </div>

                    <p class="text-xs text-slate-400 leading-relaxed">
                        {{ $rel->changelog ?? 'Rilis resmi untuk platform ini.' }}
                    </p>

                    @if($rel->sha256)
                        <div class="p-2.5 rounded-lg bg-black/40 border border-slate-800/80 text-[11px] font-mono space-y-1">
                            <div class="text-slate-400 text-[10px]">Checksum SHA-256:</div>
                            <div class="text-emerald-400 break-all tabular-nums font-semibold">{{ $rel->sha256 }}</div>
                        </div>
                    @endif
                </div>

                <div class="pt-2">
                    <a href="{{ $rel->file_url }}" class="w-full py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl flex items-center justify-center space-x-2 transition-all shadow-md shadow-primary/20 active:scale-95">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
                        </svg>
                        <span>Unduh Biner (v{{ $rel->version }})</span>
                    </a>
                </div>
            </div>
        @empty
            <div class="col-span-2 p-12 text-center text-xs text-slate-500 bg-slate-900/60 rounded-2xl border border-slate-800">
                Tidak ada biner rilis yang sedang aktif. Silakan hubungi administrator sistem.
            </div>
        @endforelse
    </div>
</div>
@endsection
