@extends('layouts.app')

@section('content')
<div class="max-w-md mx-auto px-4 py-16 space-y-6">
    <div class="text-center space-y-2">
        <div class="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-accent p-0.5 shadow-xl shadow-primary/20 mb-2">
            <div class="w-full h-full bg-[#090D16] rounded-[14px] flex items-center justify-center text-white font-mono font-bold">
                ID
            </div>
        </div>
        <h1 class="text-2xl font-editorial font-semibold text-white tracking-tight">
            Masuk dengan BEZN ID
        </h1>
        <p class="text-xs text-slate-400">
            Satu identitas terpadu untuk OpTerm Cloud, Web Gateway, dan Desktop Client.
        </p>
    </div>

    @if(!empty($clientCallback))
        <div class="p-3.5 rounded-xl bg-primary/10 border border-primary/30 text-xs text-primary-light text-blue-300 flex items-start space-x-2.5">
            <svg class="w-4 h-4 text-primary shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <div>
                <span class="font-semibold text-white">SSO Deep-Link Active:</span> Setelah berhasil login, sesi akan langsung dialihkan kembali ke aplikasi OpTerm Desktop Anda (<code class="text-emerald-400 font-mono text-[10px]">opterm://auth/callback</code>).
            </div>
        </div>
    @endif

    <div class="p-8 rounded-2xl bg-[#111827] border border-[#1E293B] shadow-2xl space-y-6">
        <form action="{{ route('login') }}" method="POST" class="space-y-4">
            @csrf
            @if(!empty($clientCallback))
                <input type="hidden" name="client_callback" value="{{ $clientCallback }}">
            @endif

            <div class="space-y-1.5">
                <label for="email" class="text-xs font-semibold text-slate-300">Alamat Email BEZN ID</label>
                <input
                    type="email"
                    id="email"
                    name="email"
                    value="{{ old('email', 'nafiurohman@bezn.me') }}"
                    required
                    placeholder="nama@bezn.me"
                    class="w-full h-11 px-3.5 bg-[#090D16] border border-[#1E293B] focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg text-white text-base sm:text-xs placeholder-slate-500 transition-all outline-none"
                >
            </div>

            <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                    <label for="password" class="text-xs font-semibold text-slate-300">Kata Sandi</label>
                </div>
                <input
                    type="password"
                    id="password"
                    name="password"
                    value="password123"
                    required
                    placeholder="Minimal 8 karakter"
                    class="w-full h-11 px-3.5 bg-[#090D16] border border-[#1E293B] focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg text-white text-base sm:text-xs placeholder-slate-500 transition-all outline-none"
                >
            </div>

            <!-- BDS Primary Submit Button -->
            <button
                type="submit"
                class="w-full h-11 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg flex items-center justify-center space-x-2 transition-all shadow-md shadow-primary/25 active:scale-95 cursor-pointer mt-2"
            >
                <svg class="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                <span>Masuk &amp; Otorisasi Sesi</span>
            </button>
        </form>

        <div class="pt-4 border-t border-[#1E293B] text-center text-xs text-slate-400">
            <span>Belum memiliki akun BEZN ID?</span>
            <a href="{{ route('register', ['client_callback' => $clientCallback]) }}" class="text-primary hover:underline font-semibold ml-1">
                Daftar akun baru di sini &rarr;
            </a>
        </div>
    </div>
</div>
@endsection
