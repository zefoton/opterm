@extends('layouts.app')

@section('content')
<div class="max-w-md mx-auto px-4 py-16 space-y-6">
    <div class="text-center space-y-2">
        <h1 class="text-2xl font-editorial font-semibold text-white tracking-tight">
            Pendaftaran Akun BEZN ID
        </h1>
        <p class="text-xs text-slate-400">
            Daftar untuk mengakses inventaris server tim dan sinkronisasi vault.
        </p>
    </div>

    <div class="p-8 rounded-2xl bg-[#111827] border border-[#1E293B] shadow-2xl space-y-6">
        <form action="{{ route('register') }}" method="POST" class="space-y-4">
            @csrf
            @if(!empty($clientCallback))
                <input type="hidden" name="client_callback" value="{{ $clientCallback }}">
            @endif

            <div class="space-y-1.5">
                <label for="name" class="text-xs font-semibold text-slate-300">Nama Lengkap</label>
                <input
                    type="text"
                    id="name"
                    name="name"
                    value="{{ old('name') }}"
                    required
                    placeholder="Contoh: Andi Pratama"
                    class="w-full h-11 px-3.5 bg-[#090D16] border border-[#1E293B] focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg text-white text-base sm:text-xs placeholder-slate-500 transition-all outline-none"
                >
            </div>

            <div class="space-y-1.5">
                <label for="email" class="text-xs font-semibold text-slate-300">Alamat Email</label>
                <input
                    type="email"
                    id="email"
                    name="email"
                    value="{{ old('email') }}"
                    required
                    placeholder="nama@perusahaan.com"
                    class="w-full h-11 px-3.5 bg-[#090D16] border border-[#1E293B] focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg text-white text-base sm:text-xs placeholder-slate-500 transition-all outline-none"
                >
            </div>

            <div class="space-y-1.5">
                <label for="password" class="text-xs font-semibold text-slate-300">Kata Sandi</label>
                <input
                    type="password"
                    id="password"
                    name="password"
                    required
                    placeholder="Minimal 8 karakter"
                    class="w-full h-11 px-3.5 bg-[#090D16] border border-[#1E293B] focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg text-white text-base sm:text-xs placeholder-slate-500 transition-all outline-none"
                >
            </div>

            <div class="space-y-1.5">
                <label for="password_confirmation" class="text-xs font-semibold text-slate-300">Konfirmasi Kata Sandi</label>
                <input
                    type="password"
                    id="password_confirmation"
                    name="password_confirmation"
                    required
                    placeholder="Ketik ulang kata sandi"
                    class="w-full h-11 px-3.5 bg-[#090D16] border border-[#1E293B] focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg text-white text-base sm:text-xs placeholder-slate-500 transition-all outline-none"
                >
            </div>

            <button
                type="submit"
                class="w-full h-11 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg flex items-center justify-center space-x-2 transition-all shadow-md shadow-primary/25 active:scale-95 cursor-pointer mt-2"
            >
                <span>Daftar Akun Baru</span>
            </button>
        </form>

        <div class="pt-4 border-t border-[#1E293B] text-center text-xs text-slate-400">
            <span>Sudah memiliki akun BEZN ID?</span>
            <a href="{{ route('login', ['client_callback' => $clientCallback]) }}" class="text-primary hover:underline font-semibold ml-1">
                Masuk di sini &rarr;
            </a>
        </div>
    </div>
</div>
@endsection
