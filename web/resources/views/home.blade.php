@extends('layouts.app')

@section('content')
<div class="space-y-24 py-12">
    <!-- Hero Section (BDS Modern Editorial Tech) -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
        <div class="inline-flex items-center space-x-2 bg-slate-900/90 border border-slate-800 px-3.5 py-1.5 rounded-full text-xs text-slate-300 shadow-sm">
            <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span class="font-semibold text-white">Versi Rilis Stabil {{ $appVersion }}</span>
            <span class="text-slate-500">·</span>
            <span>Desain Sesuai Bezn Unified Standard</span>
        </div>

        <div class="space-y-4 max-w-4xl mx-auto">
            <h1 class="text-4xl sm:text-5xl md:text-6xl font-editorial font-semibold text-white tracking-tight leading-[1.15]">
                Terminal SSH Hybrid &amp; Enterprise Vault Terenkripsi.
            </h1>
            <p class="text-base sm:text-lg text-slate-400 max-w-prose-bds mx-auto leading-relaxed">
                OpTerm menggabungkan kecepatan terminal GPU-accelerated lokal dengan keamanan sinkronisasi multi-tenant cloud berenkripsi ganda untuk tim devops dan sysadmin institusi.
            </p>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-4 pt-2">
            <a href="{{ route('downloads') }}" class="h-11 px-6 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold flex items-center space-x-2.5 transition-all shadow-lg shadow-primary/25 active:scale-95">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
                </svg>
                <span>Unduh OpTerm Client v{{ $appVersion }}</span>
            </a>
            @guest
                <a href="{{ route('login') }}" class="h-11 px-6 rounded-lg bg-[#0F172A] border border-[#334155] hover:border-slate-500 text-white text-sm font-semibold flex items-center space-x-2 transition-all shadow-sm active:scale-95">
                    <svg class="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                    </svg>
                    <span>Masuk Portal BEZN ID</span>
                </a>
            @else
                <a href="{{ route('dashboard') }}" class="h-11 px-6 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-white text-sm font-semibold flex items-center space-x-2 transition-all">
                    <span>Buka Dashboard Tim</span>
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path>
                    </svg>
                </a>
            @endguest
        </div>

        <!-- Terminal Architecture Visual Banner -->
        <div class="mt-12 max-w-4xl mx-auto rounded-2xl overflow-hidden border border-[#1E293B] bg-[#0F172A] p-4 sm:p-6 shadow-2xl text-left">
            <div class="flex items-center justify-between pb-4 border-b border-slate-800 text-xs font-mono">
                <div class="flex items-center space-x-2">
                    <span class="w-3 h-3 rounded-full bg-rose-500/80"></span>
                    <span class="w-3 h-3 rounded-full bg-amber-500/80"></span>
                    <span class="w-3 h-3 rounded-full bg-emerald-500/80"></span>
                    <span class="text-slate-400 ml-2">opterm-hybrid-gateway — PostgreSQL 16 · Zero-Knowledge Sync</span>
                </div>
                <span class="text-emerald-400 font-bold">DOUBLE_ENCRYPT_ACTIVE</span>
            </div>
            <div class="pt-4 font-mono text-xs sm:text-sm text-slate-300 space-y-2 leading-relaxed">
                <p><span class="text-primary font-bold">[CLIENT]</span> Local Database: <span class="text-emerald-400">AES-256 Encrypted SQLite</span> (Zero plaintext credentials on disk)</p>
                <p><span class="text-accent font-bold">[SSO]</span> Protocol Handshake: <span class="text-sky-300 font-semibold">opterm://auth/callback?token=...</span> (Deep Link Native Hook)</p>
                <p><span class="text-amber-400 font-bold">[CLOUD]</span> Gateway Server: <span class="text-slate-200">PostgreSQL Double Layer Envelope Encryption</span> (Laravel Crypt)</p>
                <p><span class="text-purple-400 font-bold">[ACCESS]</span> Multi-Tenant Isolation: <span class="text-slate-200">Strict RBAC (Team Manager &amp; Member Separation)</span></p>
            </div>
        </div>
    </section>

    <!-- 4 Pillars of Architecture (BDS Purpose-Driven UI) -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div class="text-center space-y-3">
            <h2 class="text-3xl font-editorial font-semibold text-white tracking-tight">
                Standar Keamanan Institusi &amp; Rumah Sakit
            </h2>
            <p class="text-sm text-slate-400 max-w-prose-bds mx-auto">
                Dirancang untuk memenuhi kepatuhan regulasi UU PDP, ISO/IEC 27001, dan standar pengelolaan data medis rumah sakit.
            </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div class="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div class="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-bold">
                    01
                </div>
                <h3 class="text-base font-semibold text-white">Zero-Knowledge Vault</h3>
                <p class="text-xs text-slate-400 leading-relaxed">
                    Kredensial SSH, passphrase, dan kunci privat dienkripsi di disk lokal menggunakan AES-256. Tidak ada satu pun teks polos tersimpan di disk.
                </p>
            </div>

            <div class="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div class="w-10 h-10 rounded-xl bg-accent/10 border border-accent/20 text-accent flex items-center justify-center font-bold">
                    02
                </div>
                <h3 class="text-base font-semibold text-white">Double-Layer Encryption</h3>
                <p class="text-xs text-slate-400 leading-relaxed">
                    Data inventaris yang dikirim ke cloud dibungkus enkripsi lapis ganda di sisi server sebelum disimpan ke database PostgreSQL.
                </p>
            </div>

            <div class="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div class="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
                    03
                </div>
                <h3 class="text-base font-semibold text-white">Isolasi Multi-Tenant</h3>
                <p class="text-xs text-slate-400 leading-relaxed">
                    Sistem tim terisolasi total. Anggota Tim A dilarang keras melihat server Tim B. Akses dikelola ketat oleh Manager Tim.
                </p>
            </div>

            <div class="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div class="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                    04
                </div>
                <h3 class="text-base font-semibold text-white">BEZN ID SSO Native</h3>
                <p class="text-xs text-slate-400 leading-relaxed">
                    Otentikasi satu pintu dengan alur deep linking <code class="text-emerald-400 font-mono text-[11px]">opterm://auth/callback</code> langsung menghubungkan aplikasi desktop.
                </p>
            </div>
        </div>
    </section>

    <!-- Platform Availability Section -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
                <h2 class="text-2xl font-editorial font-semibold text-white">Ketersediaan Platform Aktif</h2>
                <p class="text-xs text-slate-400 mt-1">Daftar biner rilis aplikasi yang diverifikasi secara kriptografis.</p>
            </div>
            <a href="{{ route('downloads') }}" class="text-xs font-semibold text-primary hover:text-primary-hover flex items-center space-x-1">
                <span>Lihat Halaman Downloads Lengkap</span>
                <span>&rarr;</span>
            </a>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            @forelse($releases as $rel)
                <div class="p-5 rounded-xl bg-[#0F172A] border border-[#1E293B] flex flex-col justify-between space-y-4">
                    <div class="space-y-2">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-semibold text-white">{{ $rel->display_name }}</span>
                            <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300">
                                v{{ $rel->version }}
                            </span>
                        </div>
                        <p class="text-[11px] text-slate-400 line-clamp-2">
                            {{ $rel->changelog }}
                        </p>
                    </div>
                    <a href="{{ $rel->file_url }}" class="w-full py-2 rounded-lg bg-slate-800 hover:bg-primary text-white text-xs font-semibold text-center transition-colors">
                        Download Biner
                    </a>
                </div>
            @empty
                <div class="col-span-4 p-8 text-center text-xs text-slate-500 bg-slate-900 rounded-xl">
                    Belum ada platform yang diaktifkan oleh administrator.
                </div>
            @endforelse
        </div>
    </section>
</div>
@endsection
