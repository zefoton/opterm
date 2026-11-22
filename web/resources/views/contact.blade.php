@extends('layouts.app', ['title' => 'Hubungi Kami · ' . $siteName])

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
    <!-- Hero / Title -->
    <div class="text-center space-y-3 max-w-2xl mx-auto">
        <div class="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-mono bg-primary/10 text-primary border border-primary/20">
            <span>Enterprise Support &amp; Compliance Channel</span>
        </div>
        <h1 class="text-3xl sm:text-4xl font-bold font-editorial text-white tracking-tight">
            Hubungi Tim Bezn Technologies
        </h1>
        <p class="text-sm text-slate-400 leading-relaxed max-w-prose-bds mx-auto">
            Saluran komunikasi resmi untuk implementasi infrastruktur enterprise, kemitraan lisensi institusi, serta portal pengaduan dan kepatuhan layanan.
        </p>
    </div>

    <!-- Contact Cards & Channels -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <!-- Card 1: Email Resmi -->
        <div class="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3 flex flex-col justify-between">
            <div class="space-y-2">
                <div class="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
                    </svg>
                </div>
                <h3 class="text-sm font-semibold text-white">Email Resmi Dukungan</h3>
                <p class="text-xs text-slate-400 leading-relaxed">
                    Respon cepat untuk pertanyaan teknis dan integrasi sistem.
                </p>
            </div>
            <a href="mailto:{{ $contactEmail }}" class="text-xs font-mono text-primary hover:underline font-semibold truncate block">
                {{ $contactEmail }}
            </a>
        </div>

        <!-- Card 2: Telepon & Hotline -->
        <div class="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3 flex flex-col justify-between">
            <div class="space-y-2">
                <div class="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path>
                    </svg>
                </div>
                <h3 class="text-sm font-semibold text-white">Telepon / WhatsApp</h3>
                <p class="text-xs text-slate-400 leading-relaxed">
                    Hotline konsultasi operasional institusi hari kerja.
                </p>
            </div>
            <span class="text-xs font-mono text-emerald-400 font-semibold tabular-nums">
                {{ $contactPhone }}
            </span>
        </div>

        <!-- Card 3: Form Pengaduan Resmi -->
        <div class="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3 flex flex-col justify-between relative overflow-hidden group">
            <div class="space-y-2">
                <div class="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                    </svg>
                </div>
                <h3 class="text-sm font-semibold text-white">Form Pengaduan Layanan</h3>
                <p class="text-xs text-slate-400 leading-relaxed">
                    Portal tiket resmi pelaporan kendala &amp; kepatuhan regulasi.
                </p>
            </div>
            <a
                href="{{ $complaintUrl }}"
                target="_blank"
                rel="noopener noreferrer"
                class="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors"
            >
                <span>Buka Form Pengaduan</span>
                <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
                </svg>
            </a>
        </div>

        <!-- Card 4: Alamat Laboratorium & Kantor -->
        <div class="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3 flex flex-col justify-between">
            <div class="space-y-2">
                <div class="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
                    </svg>
                </div>
                <h3 class="text-sm font-semibold text-white">Alamat Laboratorium</h3>
                <p class="text-[11px] text-slate-400 leading-relaxed">
                    {{ $officeAddress }}
                </p>
            </div>
            <span class="text-[10px] font-mono text-slate-500">
                Zona Waktu: WIB (UTC+7)
            </span>
        </div>
    </div>

    <!-- Contact Form Section -->
    <div class="max-w-3xl mx-auto rounded-2xl bg-[#111827] border border-slate-800 p-6 sm:p-8 space-y-6">
        <div class="space-y-1">
            <h2 class="text-xl font-bold font-editorial text-white tracking-tight">
                Kirim Pesan atau Permintaan Informasi
            </h2>
            <p class="text-xs text-slate-400 leading-relaxed">
                Silakan lengkapi formulir di bawah ini. Tim kami akan menghubungi Anda sesegera mungkin.
            </p>
        </div>

        <form action="{{ route('contact.submit') }}" method="POST" class="space-y-4">
            @csrf
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-1">Nama Lengkap</label>
                    <input
                        type="text"
                        name="name"
                        required
                        value="{{ old('name', Auth::check() ? Auth::user()->name : '') }}"
                        placeholder="Contoh: Budi Santoso"
                        class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-primary"
                    />
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-1">Email Perusahaan / Institusi</label>
                    <input
                        type="email"
                        name="email"
                        required
                        value="{{ old('email', Auth::check() ? Auth::user()->email : '') }}"
                        placeholder="nama@institusi.ac.id"
                        class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-primary"
                    />
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-1">Kategori Kepentingan</label>
                    <select
                        name="category"
                        required
                        class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-primary cursor-pointer"
                    >
                        <option value="enterprise" {{ old('category') == 'enterprise' ? 'selected' : '' }}>Implementasi Enterprise &amp; Rumah Sakit</option>
                        <option value="support" {{ old('category') == 'support' ? 'selected' : '' }}>Dukungan Teknis &amp; Troubleshooting</option>
                        <option value="security" {{ old('category') == 'security' ? 'selected' : '' }}>Laporan Keamanan (Security Disclosure)</option>
                        <option value="general" {{ old('category') == 'general' ? 'selected' : '' }}>Pertanyaan Umum &amp; Kemitraan</option>
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-1">Subjek Pesan</label>
                    <input
                        type="text"
                        name="subject"
                        required
                        value="{{ old('subject') }}"
                        placeholder="Ringkasan topik kebutuhan Anda"
                        class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-primary"
                    />
                </div>
            </div>

            <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1">Isi Pesan Detail</label>
                <textarea
                    name="message"
                    rows="5"
                    required
                    placeholder="Jelaskan kebutuhan, jumlah server tim, kendala operasional, atau detail pengaduan Anda secara spesifik..."
                    class="w-full bg-slate-900 border border-slate-800 rounded-xl p-3.5 text-xs text-white focus:outline-none focus:border-primary leading-relaxed"
                >{{ old('message') }}</textarea>
            </div>

            <div class="pt-2 flex items-center justify-between">
                <span class="text-[11px] text-slate-500">
                    Dijamin kerahasiaannya di bawah standar UU PDP No. 27/2022.
                </span>
                <button
                    type="submit"
                    class="px-6 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-semibold flex items-center space-x-2 transition-all shadow-md shadow-primary/20 cursor-pointer"
                >
                    <span>Kirim Pesan</span>
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <line x1="22" y1="2" x2="11" y2="13"></line>
                        <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                    </svg>
                </button>
            </div>
        </form>
    </div>
</div>
@endsection
