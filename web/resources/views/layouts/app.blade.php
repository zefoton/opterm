<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="dark">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    <title>{{ $title ?? 'OpTerm Cloud · Enterprise Hybrid Vault & Terminal' }}</title>

    <!-- Bezn Unified Design System (BDS) Official Typography -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Lora:ital,wght@0,500;0,600;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">

    <!-- Tailwind CSS (BDS Tokenized Configuration) -->
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
        tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    colors: {
                        primary: {
                            DEFAULT: '#2563EB', // Bezn Electric Blue
                            hover: '#1D4ED8',
                            dark: '#1E40AF',
                        },
                        accent: {
                            DEFAULT: '#10B981', // Ecosystem Emerald
                            hover: '#059669',
                        },
                        foreground: '#0F172A',
                        canvas: '#090D16', // Dark Navy Canvas
                        card: '#111827',
                        'border-subtle': '#1E293B',
                        'border-strong': '#334155',
                    },
                    fontFamily: {
                        editorial: ['Lora', 'serif'],
                        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
                        mono: ['"JetBrains Mono"', 'monospace'],
                    },
                    maxWidth: {
                        'prose-bds': '65ch', // BDS Max 60-75ch Measure Rule
                    }
                }
            }
        }
    </script>

    <style>
        /* BDS Strict Standards */
        .tabular-nums {
            font-variant-numeric: tabular-nums;
        }
        h1, h2 {
            text-wrap: balance;
        }
        p {
            text-wrap: pretty;
        }
        /* Custom scrollbar */
        ::-webkit-scrollbar {
            width: 8px;
            height: 8px;
        }
        ::-webkit-scrollbar-track {
            background: #090D16;
        }
        ::-webkit-scrollbar-thumb {
            background: #1E293B;
            border-radius: 4px;
        }
        ::-webkit-scrollbar-thumb:hover {
            background: #334155;
        }
    </style>
</head>
<body class="bg-[#090D16] text-[#CBD5E1] font-sans antialiased min-h-screen flex flex-col selection:bg-primary selection:text-white">

    <!-- Top Announcement Banner -->
    <div class="bg-primary/10 border-b border-primary/20 py-1.5 px-4 text-center text-xs text-primary font-medium flex items-center justify-center space-x-2">
        <span class="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
        <span>BEZN Ecosystem Standard · OpTerm Hybrid Cloud Gateway v1.0.1 (PostgreSQL &amp; Double Encryption Active)</span>
    </div>

    <!-- Main Header & Bezn Auth Bar -->
    <header class="sticky top-0 z-40 bg-[#090D16]/90 backdrop-blur-md border-b border-[#1E293B]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <!-- Brand Logo -->
            <div class="flex items-center space-x-6">
                <a href="{{ route('home') }}" class="flex items-center space-x-3 group">
                    <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-accent p-0.5 shadow-lg shadow-primary/20">
                        <div class="w-full h-full bg-[#090D16] rounded-[10px] flex items-center justify-center text-white font-mono font-bold text-sm">
                            OP
                        </div>
                    </div>
                    <div>
                        <div class="flex items-center space-x-1.5">
                            <span class="text-xs tracking-widest text-primary font-bold">BEZN</span>
                            <span class="text-xs text-slate-500 font-bold">·</span>
                            <span class="text-white font-semibold text-sm">OpTerm Cloud</span>
                        </div>
                        <div class="text-[10px] text-slate-400 font-mono">Hybrid Enterprise Vault</div>
                    </div>
                </a>

                <!-- Navigation Links -->
                <nav class="hidden md:flex items-center space-x-1 text-xs font-medium text-slate-300">
                    <a href="{{ route('home') }}" class="px-3 py-1.5 rounded-lg hover:text-white hover:bg-slate-800/60 transition-colors {{ request()->routeIs('home') ? 'text-primary bg-primary/10 font-semibold' : '' }}">
                        Beranda
                    </a>
                    <a href="{{ route('downloads') }}" class="px-3 py-1.5 rounded-lg hover:text-white hover:bg-slate-800/60 transition-colors {{ request()->routeIs('downloads') ? 'text-primary bg-primary/10 font-semibold' : '' }}">
                        Downloads
                    </a>
                    @auth
                        <a href="{{ route('dashboard') }}" class="px-3 py-1.5 rounded-lg hover:text-white hover:bg-slate-800/60 transition-colors {{ request()->routeIs('dashboard') ? 'text-primary bg-primary/10 font-semibold' : '' }}">
                            Dashboard
                        </a>
                        <a href="{{ route('teams.index') }}" class="px-3 py-1.5 rounded-lg hover:text-white hover:bg-slate-800/60 transition-colors {{ request()->routeIs('teams.*') ? 'text-primary bg-primary/10 font-semibold' : '' }}">
                            Tim &amp; Server
                        </a>
                        @if(Auth::user()->isAdmin())
                            <a href="{{ route('admin.releases') }}" class="px-3 py-1.5 rounded-lg hover:text-white hover:bg-slate-800/60 transition-colors {{ request()->routeIs('admin.*') ? 'text-accent bg-accent/10 font-semibold' : 'text-accent' }}">
                                Platform Releases (Admin)
                            </a>
                        @endif
                    @endauth
                </nav>
            </div>

            <!-- Right: BDS Bezn App Launcher & Auth Bar -->
            <div class="flex items-center space-x-3">
                @guest
                    <a href="{{ route('login') }}" class="h-9 px-4 rounded-lg bg-[#0F172A] border border-[#334155] hover:border-primary/50 text-white text-xs font-semibold flex items-center space-x-2 transition-all shadow-sm">
                        <svg class="w-4 h-4 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                        </svg>
                        <span>Masuk BEZN ID</span>
                    </a>
                    <a href="{{ route('register') }}" class="h-9 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold flex items-center transition-all shadow-sm shadow-primary/20">
                        Daftar Akun
                    </a>
                @else
                    <!-- BDS Launcher Grid Icon -->
                    <div class="hidden sm:flex items-center text-slate-400 hover:text-white p-2 rounded-lg cursor-pointer" title="Bezn App Launcher">
                        <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                            <circle cx="5" cy="5" r="2"></circle>
                            <circle cx="12" cy="5" r="2"></circle>
                            <circle cx="19" cy="5" r="2"></circle>
                            <circle cx="5" cy="12" r="2"></circle>
                            <circle cx="12" cy="12" r="2"></circle>
                            <circle cx="19" cy="12" r="2"></circle>
                            <circle cx="5" cy="19" r="2"></circle>
                            <circle cx="12" cy="19" r="2"></circle>
                            <circle cx="19" cy="19" r="2"></circle>
                        </svg>
                    </div>

                    <!-- BDS User Auth Bar Component -->
                    <div class="flex items-center space-x-2.5 pl-2 border-l border-[#1E293B]">
                        <a href="{{ route('profile') }}" class="flex items-center space-x-2 p-1 pl-1.5 pr-2.5 rounded-full bg-slate-900 border border-[#1E293B] hover:border-slate-700 transition-colors">
                            <div class="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-white text-[11px] font-bold">
                                {{ strtoupper(substr(Auth::user()->name, 0, 1)) }}
                            </div>
                            <span class="text-xs font-semibold text-white max-w-[120px] truncate">{{ Auth::user()->name }}</span>
                            @if(Auth::user()->isAdmin())
                                <span class="px-1.5 py-0.5 rounded text-[9px] font-mono bg-purple-500/20 text-purple-300 font-bold">ADMIN</span>
                            @endif
                        </a>

                        <form action="{{ route('logout') }}" method="POST" class="inline">
                            @csrf
                            <button type="submit" class="p-2 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-900 transition-colors text-xs" title="Keluar">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path>
                                </svg>
                            </button>
                        </form>
                    </div>
                @endguest
            </div>
        </div>
    </header>

    <!-- Flash Notifications (BDS Semantic Feedback) -->
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 w-full">
        @if(session('success'))
            <div class="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start space-x-2.5 mb-4 shadow-sm">
                <svg class="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                </svg>
                <span>{{ session('success') }}</span>
            </div>
        @endif

        @if($errors->any())
            <div class="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs space-y-1 mb-4 shadow-sm">
                <div class="font-semibold flex items-center space-x-1.5">
                    <svg class="w-4 h-4 text-rose-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="12" y1="8" x2="12" y2="12"></line>
                        <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                    <span>Terjadi Kesalahan Validasi:</span>
                </div>
                <ul class="list-disc pl-5 space-y-0.5 text-slate-300">
                    @foreach($errors->all() as $error)
                        <li>{{ $error }}</li>
                    @endforeach
                </ul>
            </div>
        @endif
    </div>

    <!-- Main Content Slot -->
    <main class="flex-1">
        @yield('content')
    </main>

    <!-- Footer (BDS Editorial Standard) -->
    <footer class="mt-20 border-t border-[#1E293B] bg-[#090D16] py-10 text-xs text-slate-400">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div class="space-y-1 text-center md:text-left">
                <div class="flex items-center justify-center md:justify-start space-x-2 text-white font-semibold">
                    <span class="text-primary font-bold">✦ BEZN</span>
                    <span>OpTerm Enterprise Gateway</span>
                </div>
                <p class="text-slate-400 text-[11px] max-w-prose-bds">
                    Sistem hybrid terminal SSH modern dan vault kredensial berenkripsi ganda untuk institusi skala enterprise (RS Petrokimia Gresik standard).
                </p>
            </div>

            <div class="flex flex-wrap items-center justify-center gap-6 text-xs">
                <a href="{{ route('downloads') }}" class="hover:text-white transition-colors">Downloads</a>
                <a href="{{ route('tos') }}" class="hover:text-white transition-colors">Ketentuan Layanan (ToS)</a>
                <a href="{{ route('privacy') }}" class="hover:text-white transition-colors">Kebijakan Privasi</a>
                <span class="text-slate-400 font-mono text-[10px] bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-full">
                    v{{ $appVersion ?? '1.0.1' }} · PostgreSQL 16
                </span>
            </div>
        </div>
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 pt-6 border-t border-slate-900/60 text-center text-[11px] text-slate-400">
            Hak Cipta &copy; 2026 Bezn Technologies. Seluruh hak dilindungi undang-undang.
        </div>
    </footer>

</body>
</html>
