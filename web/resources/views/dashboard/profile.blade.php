@extends('layouts.app')

@section('content')
<div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
    <div class="border-b border-slate-800 pb-5 space-y-1">
        <h1 class="text-3xl font-editorial font-semibold text-white tracking-tight">
            Pengaturan Akun &amp; BEZN ID
        </h1>
        <p class="text-xs text-slate-400">Kelola informasi profil, kunci SSO, dan kredensial akses.</p>
    </div>

    <!-- BEZN ID Identity Card -->
    <div class="p-6 rounded-2xl bg-gradient-to-r from-primary/10 via-slate-900 to-accent/10 border border-[#1E293B] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-1">
            <div class="text-[10px] font-bold tracking-widest text-primary uppercase font-mono">BEZN UNIFIED IDENTITY</div>
            <div class="text-lg font-bold text-white">{{ $user->name }}</div>
            <div class="text-xs text-slate-400 font-mono">{{ $user->email }} · ID: <span class="text-emerald-400">{{ $user->bezn_id ?? 'BEZN-USER' }}</span></div>
        </div>
        <div>
            <span class="px-3 py-1 rounded-full text-xs font-mono font-bold bg-primary/20 text-blue-300 border border-primary/30">
                ROLE: {{ strtoupper($user->role) }}
            </span>
        </div>
    </div>

    <!-- API Token Card for Desktop SSO Handshake -->
    <div class="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
        <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold text-white">BEZN API &amp; SSO Handshake Token</h3>
            <span class="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">Active</span>
        </div>
        <p class="text-xs text-slate-400">
            Token rahasia ini digunakan oleh OpTerm Desktop Client untuk mengotentikasi pertukaran data secara aman.
        </p>
        <div class="p-3 bg-black/50 border border-slate-800 rounded-xl font-mono text-xs text-emerald-400 break-all select-all">
            {{ $user->api_token }}
        </div>
    </div>

    <!-- Update Form -->
    <div class="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-6">
        <h3 class="text-sm font-semibold text-white">Perbarui Informasi Akun</h3>

        <form action="{{ route('profile.update') }}" method="POST" class="space-y-4">
            @csrf
            <div class="space-y-1.5">
                <label for="name" class="text-xs font-semibold text-slate-300">Nama Lengkap</label>
                <input
                    type="text"
                    id="name"
                    name="name"
                    value="{{ old('name', $user->name) }}"
                    required
                    class="w-full h-11 px-3.5 bg-[#090D16] border border-[#1E293B] focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg text-white text-base sm:text-xs placeholder-slate-500 transition-all outline-none"
                >
            </div>

            <div class="space-y-1.5">
                <label for="password" class="text-xs font-semibold text-slate-300">Kata Sandi Baru (Kosongkan jika tidak diubah)</label>
                <input
                    type="password"
                    id="password"
                    name="password"
                    placeholder="Minimal 8 karakter"
                    class="w-full h-11 px-3.5 bg-[#090D16] border border-[#1E293B] focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg text-white text-base sm:text-xs placeholder-slate-500 transition-all outline-none"
                >
            </div>

            <div class="space-y-1.5">
                <label for="password_confirmation" class="text-xs font-semibold text-slate-300">Konfirmasi Kata Sandi Baru</label>
                <input
                    type="password"
                    id="password_confirmation"
                    name="password_confirmation"
                    placeholder="Ketik ulang kata sandi baru"
                    class="w-full h-11 px-3.5 bg-[#090D16] border border-[#1E293B] focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg text-white text-base sm:text-xs placeholder-slate-500 transition-all outline-none"
                >
            </div>

            <button
                type="submit"
                class="px-5 h-10 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg transition-all shadow-md shadow-primary/20 cursor-pointer"
            >
                Simpan Perubahan
            </button>
        </form>
    </div>
</div>
@endsection
