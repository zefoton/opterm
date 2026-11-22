@extends('layouts.app')

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
            <div class="flex items-center space-x-2 text-xs font-mono font-bold text-accent uppercase mb-1">
                <span>Admin Master Control</span>
                <span>·</span>
                <span>Dynamic Release Gateway</span>
            </div>
            <h1 class="text-3xl font-editorial font-semibold text-white tracking-tight">
                Manajemen Rilis Platform &amp; API Toggle
            </h1>
            <p class="text-xs text-slate-400 mt-1 max-w-prose-bds">
                Kelola versi biner, checksum SHA-256, dan toggle aktif/nonaktif untuk setiap platform target.
            </p>
        </div>
    </div>

    <!-- Platform Toggle Switch Matrix -->
    <div class="space-y-4">
        <h2 class="text-lg font-semibold text-white">Matriks Platform Rilis (Dynamic Endpoint /api/{platform})</h2>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            @foreach($releases as $rel)
                <div class="p-6 rounded-2xl bg-[#111827] border {{ $rel->is_active ? 'border-[#1E293B]' : 'border-rose-900/40 bg-rose-950/10' }} flex flex-col justify-between space-y-5">
                    <div class="space-y-3">
                        <div class="flex items-center justify-between">
                            <span class="text-sm font-semibold text-white">{{ $rel->display_name }}</span>
                            <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold {{ $rel->is_active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300' }}">
                                {{ $rel->is_active ? 'AKTIF (200 OK)' : 'NONAKTIF (404/503)' }}
                            </span>
                        </div>

                        <div class="p-3 bg-black/40 rounded-xl space-y-1 font-mono text-[11px]">
                            <div class="flex justify-between text-slate-400">
                                <span>Platform Identifier:</span>
                                <span class="text-white font-bold">{{ $rel->platform }}</span>
                            </div>
                            <div class="flex justify-between text-slate-400">
                                <span>Versi Aktif:</span>
                                <span class="text-primary font-bold">v{{ $rel->version }}</span>
                            </div>
                            <div class="flex justify-between text-slate-400">
                                <span>API Endpoint:</span>
                                <span class="text-emerald-400 font-semibold">/api/{{ $rel->platform }}</span>
                            </div>
                        </div>

                        <form action="{{ route('admin.releases.update', $rel->id) }}" method="POST" class="space-y-2 pt-2 text-xs">
                            @csrf
                            <div>
                                <label class="text-[10px] text-slate-400 font-semibold">Versi</label>
                                <input type="text" name="version" value="{{ $rel->version }}" class="w-full h-8 px-2.5 bg-[#090D16] border border-slate-800 rounded text-white font-mono text-xs outline-none focus:border-primary">
                            </div>

                            <div>
                                <label class="text-[10px] text-slate-400 font-semibold">File URL / Download Path</label>
                                <input type="text" name="file_url" value="{{ $rel->file_url }}" class="w-full h-8 px-2.5 bg-[#090D16] border border-slate-800 rounded text-white font-mono text-xs outline-none focus:border-primary">
                            </div>

                            <div>
                                <label class="text-[10px] text-slate-400 font-semibold">SHA-256 Checksum</label>
                                <input type="text" name="sha256" value="{{ $rel->sha256 }}" class="w-full h-8 px-2.5 bg-[#090D16] border border-slate-800 rounded text-emerald-400 font-mono text-[10px] outline-none focus:border-primary">
                            </div>

                            <div>
                                <label class="text-[10px] text-slate-400 font-semibold">Catatan Rilis / Changelog</label>
                                <textarea name="changelog" rows="2" class="w-full p-2 bg-[#090D16] border border-slate-800 rounded text-white text-[11px] outline-none focus:border-primary resize-none">{{ $rel->changelog }}</textarea>
                            </div>

                            <button type="submit" class="w-full py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded text-xs transition-colors cursor-pointer">
                                Simpan Perubahan Metadata
                            </button>
                        </form>
                    </div>

                    <!-- BDS Toggle Switch Form -->
                    <div class="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                        <span class="text-xs text-slate-400">Toggle Status Platform</span>
                        <form action="{{ route('admin.releases.toggle', $rel->id) }}" method="POST">
                            @csrf
                            <button
                                type="submit"
                                class="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all cursor-pointer {{ $rel->is_active ? 'bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20' : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20' }}"
                            >
                                <span>{{ $rel->is_active ? 'Nonaktifkan Platform' : 'Aktifkan Platform' }}</span>
                            </button>
                        </form>
                    </div>
                </div>
            @endforeach
        </div>
    </div>

    <!-- Global Client Settings & Remote App Control -->
    <div class="space-y-4 pt-6 border-t border-slate-800">
        <div class="flex items-center justify-between">
            <h2 class="text-lg font-semibold text-white">Kontrol Dinamis Aplikasi Desktop (/api/app-config)</h2>
            <span class="text-xs text-slate-400 font-mono">Disinkronkan secara realtime ke Desktop Client</span>
        </div>

        <div class="p-6 rounded-2xl bg-[#111827] border border-[#1E293B]">
            <form action="{{ route('admin.settings.update') }}" method="POST" class="space-y-4">
                @csrf
                <div class="space-y-1.5">
                    <label class="text-xs font-semibold text-slate-300">Versi Global Aplikasi OpTerm</label>
                    <input
                        type="text"
                        name="app_version"
                        value="{{ $appVersion }}"
                        required
                        class="w-full h-10 px-3 bg-[#090D16] border border-[#1E293B] rounded-lg text-emerald-400 font-mono text-sm font-bold outline-none focus:border-primary"
                    >
                    <p class="text-[11px] text-slate-400">Nilai versi ini akan diambil oleh desktop client di halaman Preferences &amp; Banner.</p>
                </div>

                <div class="space-y-1.5">
                    <label class="text-xs font-semibold text-slate-300">Ketentuan Layanan (Terms of Service Text)</label>
                    <textarea
                        name="terms_of_service"
                        rows="5"
                        required
                        class="w-full p-3 bg-[#090D16] border border-[#1E293B] rounded-lg text-slate-200 font-mono text-xs outline-none focus:border-primary"
                    >{{ $tos }}</textarea>
                </div>

                <div class="space-y-1.5">
                    <label class="text-xs font-semibold text-slate-300">Kebijakan Privasi (Privacy Policy Text)</label>
                    <textarea
                        name="privacy_policy"
                        rows="4"
                        required
                        class="w-full p-3 bg-[#090D16] border border-[#1E293B] rounded-lg text-slate-200 font-mono text-xs outline-none focus:border-primary"
                    >{{ $privacy }}</textarea>
                </div>

                <button
                    type="submit"
                    class="px-6 h-10 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg transition-all shadow-md shadow-primary/20 cursor-pointer"
                >
                    Publikasikan Konfigurasi ke Seluruh Client
                </button>
            </form>
        </div>
    </div>
</div>
@endsection
