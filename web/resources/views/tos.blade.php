@extends('layouts.app')

@section('content')
<div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
    <div class="border-b border-slate-800 pb-5 space-y-1">
        <h1 class="text-3xl font-editorial font-semibold text-white tracking-tight">
            Ketentuan Layanan (Terms of Service)
        </h1>
        <p class="text-xs text-slate-400">Versi Dinamis: v{{ $appVersion }} · Terakhir disinkronkan dari database gateway</p>
    </div>

    <div class="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-sm text-slate-300 leading-relaxed space-y-6 font-mono whitespace-pre-wrap">
{{ $tos }}
    </div>
</div>
@endsection
