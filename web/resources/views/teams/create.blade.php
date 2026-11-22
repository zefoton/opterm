@extends('layouts.app')

@section('content')
<div class="max-w-2xl mx-auto px-4 py-12 space-y-6">
    <div class="border-b border-slate-800 pb-5 space-y-1">
        <h1 class="text-3xl font-editorial font-semibold text-white tracking-tight">
            Buat Tim Baru
        </h1>
        <p class="text-xs text-slate-400">Anda akan otomatis menjadi Pemilik dan Manager dari tim ini.</p>
    </div>

    <div class="p-8 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-6">
        <form action="{{ route('teams.store') }}" method="POST" class="space-y-4">
            @csrf

            <div class="space-y-1.5">
                <label for="name" class="text-xs font-semibold text-slate-300">Nama Tim</label>
                <input
                    type="text"
                    id="name"
                    name="name"
                    value="{{ old('name') }}"
                    required
                    placeholder="Contoh: Tim DevOps RS Petrokimia"
                    class="w-full h-11 px-3.5 bg-[#090D16] border border-[#1E293B] focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg text-white text-base sm:text-xs placeholder-slate-500 transition-all outline-none"
                >
            </div>

            <div class="space-y-1.5">
                <label for="description" class="text-xs font-semibold text-slate-300">Deskripsi / Ruang Lingkup Tim</label>
                <textarea
                    id="description"
                    name="description"
                    rows="3"
                    placeholder="Contoh: Mengelola server cluster database PostgreSQL dan sistem rekam medis elektronik."
                    class="w-full p-3 bg-[#090D16] border border-[#1E293B] focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg text-white text-base sm:text-xs placeholder-slate-500 transition-all outline-none resize-none"
                >{{ old('description') }}</textarea>
            </div>

            <div class="pt-2 flex items-center space-x-3">
                <button
                    type="submit"
                    class="px-5 h-10 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg transition-all shadow-md shadow-primary/20 cursor-pointer"
                >
                    Simpan &amp; Lanjutkan
                </button>
                <a href="{{ route('teams.index') }}" class="px-4 h-10 flex items-center text-xs text-slate-400 hover:text-white">
                    Batal
                </a>
            </div>
        </form>
    </div>
</div>
@endsection
