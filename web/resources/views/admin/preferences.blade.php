@extends('layouts.app', ['title' => 'Site Preferences & Global Settings · Admin Portal'])

@section('content')
<div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div class="space-y-1">
            <div class="flex items-center space-x-2.5">
                <div class="p-2 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="3"></circle>
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                    </svg>
                </div>
                <div>
                    <h1 class="text-xl font-bold font-editorial text-white tracking-tight">
                        Site Preferences &amp; Global Parameters
                    </h1>
                    <p class="text-xs text-slate-400">
                        Atur nama web, email kontak resmi, tautan form pengaduan, dan parameter sinkronisasi aplikasi klien
                    </p>
                </div>
            </div>
        </div>

        <div class="flex items-center space-x-2">
            <a href="{{ route('admin.releases') }}" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center space-x-1.5 border border-slate-700 transition-colors">
                <svg class="w-3.5 h-3.5 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10"></path>
                </svg>
                <span>Kelola Platform Releases</span>
            </a>
        </div>
    </div>

    <!-- Preferences Form -->
    <form action="{{ route('admin.preferences.update') }}" method="POST" class="space-y-6">
        @csrf

        <!-- Section 1: Identitas Situs & Branding -->
        <div class="p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
            <h2 class="text-sm font-bold text-white flex items-center space-x-2 border-b border-slate-800/80 pb-3">
                <span class="w-2 h-2 rounded-full bg-primary"></span>
                <span>Identitas Situs &amp; Branding Publik</span>
            </h2>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-1">Nama Web (Site Name)</label>
                    <input
                        type="text"
                        name="site_name"
                        required
                        value="{{ old('site_name', $settings['site_name']) }}"
                        class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-primary"
                    />
                    <span class="text-[10px] text-slate-500 mt-0.5 block">Ditampilkan di header navbar, title bar browser, dan footer.</span>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-1">Tagline Web</label>
                    <input
                        type="text"
                        name="site_tagline"
                        value="{{ old('site_tagline', $settings['site_tagline']) }}"
                        class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-primary"
                    />
                    <span class="text-[10px] text-slate-500 mt-0.5 block">Slogan atau deskripsi ringkas sistem hybrid enterprise.</span>
                </div>
            </div>
        </div>

        <!-- Section 2: Kontak Resmi & Saluran Pengaduan -->
        <div class="p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
            <h2 class="text-sm font-bold text-white flex items-center space-x-2 border-b border-slate-800/80 pb-3">
                <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span>Informasi Kontak &amp; URL Form Pengaduan</span>
            </h2>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-1">Email Kontak Resmi</label>
                    <input
                        type="email"
                        name="contact_email"
                        required
                        value="{{ old('contact_email', $settings['contact_email']) }}"
                        class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-primary"
                    />
                    <span class="text-[10px] text-slate-500 mt-0.5 block">Email tujuan bantuan pengguna dan komunikasi resmi.</span>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-1">Nomor Kontak / WhatsApp</label>
                    <input
                        type="text"
                        name="contact_phone"
                        value="{{ old('contact_phone', $settings['contact_phone']) }}"
                        class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-primary"
                    />
                    <span class="text-[10px] text-slate-500 mt-0.5 block">Hotline operasional institusi (misal: +62 812-3456-7890).</span>
                </div>
            </div>

            <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1">Alamat URL Form Pengaduan Layanan (Complaint URL)</label>
                <div class="relative">
                    <input
                        type="url"
                        name="complaint_url"
                        required
                        value="{{ old('complaint_url', $settings['complaint_url']) }}"
                        placeholder="https://forms.beznproject.com/complaint"
                        class="w-full bg-slate-900 border border-slate-800 rounded-xl pl-3.5 pr-20 py-2 text-xs text-white font-mono focus:outline-none focus:border-primary"
                    />
                    @if(!empty($settings['complaint_url']))
                        <a
                            href="{{ $settings['complaint_url'] }}"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="absolute right-2.5 top-2 text-[11px] font-mono text-primary hover:underline flex items-center space-x-1"
                        >
                            <span>Tes Buka</span>
                            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
                            </svg>
                        </a>
                    @endif
                </div>
                <span class="text-[10px] text-slate-500 mt-0.5 block">Tautan ini muncul secara publik di halaman Kontak, Footer, dan menu Pengaduan.</span>
            </div>

            <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1">Alamat Kantor / Laboratorium</label>
                <input
                    type="text"
                    name="office_address"
                    value="{{ old('office_address', $settings['office_address']) }}"
                    class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-primary"
                />
            </div>
        </div>

        <!-- Section 3: Remote App Config & Legal Compliance (Broadcast ke Desktop) -->
        <div class="p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
            <h2 class="text-sm font-bold text-white flex items-center space-x-2 border-b border-slate-800/80 pb-3">
                <span class="w-2 h-2 rounded-full bg-purple-400"></span>
                <span>Remote Client Version &amp; Legal Compliance (/api/app-config)</span>
            </h2>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-1">Versi Target Aplikasi Global</label>
                    <input
                        type="text"
                        name="app_version"
                        required
                        value="{{ old('app_version', $settings['app_version']) }}"
                        class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-primary"
                    />
                    <span class="text-[10px] text-slate-500 mt-0.5 block">Versi ini dibroadcast ke desktop via API untuk kontrol versi dinamis.</span>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-1">Bulan &amp; Tahun Rilis</label>
                    <input
                        type="text"
                        name="release_date"
                        value="{{ old('release_date', $settings['release_date']) }}"
                        class="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:outline-none focus:border-primary"
                    />
                </div>
            </div>

            <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1">Ketentuan Layanan (Terms of Service)</label>
                <textarea
                    name="terms_of_service"
                    rows="6"
                    class="w-full bg-slate-900 border border-slate-800 rounded-xl p-3.5 text-xs text-white font-mono focus:outline-none focus:border-primary leading-relaxed"
                >{{ old('terms_of_service', $settings['terms_of_service']) }}</textarea>
                <span class="text-[10px] text-slate-500 mt-0.5 block">Teks ini langsung muncul di halaman web /tos dan dialog About di aplikasi desktop.</span>
            </div>

            <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1">Kebijakan Privasi (Privacy Policy)</label>
                <textarea
                    name="privacy_policy"
                    rows="6"
                    class="w-full bg-slate-900 border border-slate-800 rounded-xl p-3.5 text-xs text-white font-mono focus:outline-none focus:border-primary leading-relaxed"
                >{{ old('privacy_policy', $settings['privacy_policy']) }}</textarea>
                <span class="text-[10px] text-slate-500 mt-0.5 block">Teks kebijakan zero-telemetry yang disinkronkan ke web dan aplikasi klien.</span>
            </div>
        </div>

        <!-- Submit Button -->
        <div class="flex items-center justify-end space-x-3 pt-2">
            <button
                type="submit"
                class="px-6 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-semibold flex items-center space-x-2 transition-all shadow-md shadow-primary/20 cursor-pointer"
            >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                </svg>
                <span>Simpan Seluruh Preferensi Situs</span>
            </button>
        </div>
    </form>
</div>
@endsection
