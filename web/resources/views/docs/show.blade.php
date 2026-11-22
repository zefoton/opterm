@extends('layouts.app', ['title' => $currentPage['title'] . ' · Dokumentasi OpTerm Enterprise'])

@section('content')
<div class="max-w-7xl mx-auto flex flex-col md:flex-row min-h-[calc(100vh-8rem)]">
    <!-- Left Docs Sidebar -->
    <aside class="w-full md:w-72 shrink-0 border-b md:border-b-0 md:border-r border-slate-800 bg-[#0F172A]/40 p-5 space-y-5 md:sticky md:top-16 md:h-[calc(100vh-4rem)] md:overflow-y-auto scrollbar-thin">
        <!-- Live Filter Input -->
        <div class="relative">
            <svg class="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
                type="text"
                id="doc-search-input"
                oninput="filterDocMenu(this.value)"
                placeholder="Cari dokumentasi..."
                class="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-primary"
            />
        </div>

        <!-- Categorized Nav Tree -->
        <nav class="space-y-5" id="doc-menu-container">
            @foreach($categories as $cat)
                @php
                    $catPages = array_filter($pages, fn($p) => $p['category'] === $cat);
                @endphp
                @if(count($catPages) > 0)
                    <div class="space-y-1 doc-category-group" data-category="{{ strtolower($cat) }}">
                        <div class="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-2">
                            {{ $cat }}
                        </div>
                        <div class="space-y-0.5">
                            @foreach($catPages as $pageItem)
                                @php
                                    $isActive = $pageItem['slug'] === $currentPage['slug'];
                                @endphp
                                <a
                                    href="{{ route('docs.show', ['slug' => $pageItem['slug']]) }}"
                                    class="doc-menu-item w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between {{ $isActive ? 'bg-primary/15 text-primary font-semibold border border-primary/30' : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent' }}"
                                    data-title="{{ strtolower($pageItem['title']) }}"
                                    data-summary="{{ strtolower($pageItem['summary']) }}"
                                >
                                    <span class="truncate">{{ $pageItem['title'] }}</span>
                                    @if($isActive)
                                        <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <polyline points="9 18 15 12 9 6"></polyline>
                                        </svg>
                                    @endif
                                </a>
                            @endforeach
                        </div>
                    </div>
                @endif
            @endforeach
        </nav>
    </aside>

    <!-- Main Docs Content -->
    <article class="flex-1 p-6 sm:p-10 max-w-4xl space-y-8">
        <!-- Breadcrumbs -->
        <div class="flex items-center space-x-2 text-xs text-slate-500 font-mono">
            <svg class="w-3.5 h-3.5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
            </svg>
            <a href="{{ route('docs.index') }}" class="hover:underline">Docs</a>
            <span>/</span>
            <span>{{ $currentPage['category'] }}</span>
            <span>/</span>
            <span class="text-slate-300">{{ $currentPage['title'] }}</span>
        </div>

        <!-- Header -->
        <header class="space-y-2 border-b border-slate-800 pb-6">
            <h1 class="text-3xl font-bold font-editorial text-white tracking-tight">
                {{ $currentPage['title'] }}
            </h1>
            <p class="text-sm text-slate-400 leading-relaxed max-w-prose-bds">
                {{ $currentPage['summary'] }}
            </p>
        </header>

        <!-- Dynamic Sections -->
        <div class="space-y-8 text-sm">
            @foreach($currentPage['sections'] as $secIdx => $sec)
                <section class="space-y-4">
                    @if(!empty($sec['heading']))
                        <h2 class="text-xl font-bold font-editorial text-white tracking-tight pt-2">
                            {{ $sec['heading'] }}
                        </h2>
                    @endif

                    @if(!empty($sec['paragraphs']))
                        @foreach($sec['paragraphs'] as $p)
                            <p class="text-slate-300 leading-relaxed max-w-prose-bds">
                                {{ $p }}
                            </p>
                        @endforeach
                    @endif

                    <!-- Visual Diagrams -->
                    @if(!empty($sec['diagram']))
                        @if($sec['diagram'] === 'architecture')
                            <div class="p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
                                <div class="flex items-center justify-between text-xs font-mono text-slate-400 border-b border-slate-800 pb-3">
                                    <span class="flex items-center space-x-2">
                                        <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
                                        <span class="font-bold text-white">OpTerm Hybrid Cryptographic Topology</span>
                                    </span>
                                    <span class="text-primary font-semibold">Tauri v2 + Laravel Blade + PostgreSQL</span>
                                </div>
                                <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                    <div class="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                                        <div class="font-bold text-blue-400">1. Client Device</div>
                                        <p class="text-[11px] text-slate-400 leading-relaxed">
                                            Desktop / Mobile Client. WebGL GPU xterm.js dan in-memory SSH async engine (russh v0.65).
                                        </p>
                                    </div>
                                    <div class="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                                        <div class="font-bold text-emerald-400">2. Zero-Knowledge Vault</div>
                                        <p class="text-[11px] text-slate-400 leading-relaxed">
                                            SQLite lokal terenkripsi (AES-256-GCM OPENC1:). Tidak ada kredensial tersimpan dalam format plaintext.
                                        </p>
                                    </div>
                                    <div class="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                                        <div class="font-bold text-purple-400">3. Enterprise Gateway</div>
                                        <p class="text-[11px] text-slate-400 leading-relaxed">
                                            Laravel Cloud + PostgreSQL. Double-layer server-side encryption dan multi-tenant tim RBAC.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        @elseif($sec['diagram'] === 'encryption')
                            <div class="p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
                                <div class="flex items-center space-x-2 text-xs font-mono text-slate-400 border-b border-slate-800 pb-3">
                                    <span class="w-2 h-2 rounded-full bg-blue-400"></span>
                                    <span class="font-bold text-white">Double-Layer Encryption Protocol</span>
                                </div>
                                <div class="flex flex-col md:flex-row items-center justify-between gap-3 text-xs font-mono">
                                    <div class="p-3 rounded-lg bg-slate-900 border border-slate-800 text-center w-full">
                                        <span class="text-slate-400 block text-[10px]">Client Secret</span>
                                        <span class="text-emerald-400 font-bold">Plaintext (RAM)</span>
                                    </div>
                                    <span class="text-slate-500 font-bold">➔</span>
                                    <div class="p-3 rounded-lg bg-slate-900 border border-slate-800 text-center w-full">
                                        <span class="text-slate-400 block text-[10px]">Client Encryption</span>
                                        <span class="text-blue-400 font-bold">AES-256-GCM</span>
                                    </div>
                                    <span class="text-slate-500 font-bold">➔</span>
                                    <div class="p-3 rounded-lg bg-slate-900 border border-slate-800 text-center w-full">
                                        <span class="text-slate-400 block text-[10px]">Server Storage</span>
                                        <span class="text-purple-400 font-bold">Laravel Crypt (DB)</span>
                                    </div>
                                </div>
                            </div>
                        @endif
                    @endif

                    @if(!empty($sec['bullets']))
                        <ul class="list-disc pl-5 space-y-1.5 text-slate-300 max-w-prose-bds">
                            @foreach($sec['bullets'] as $b)
                                <li class="leading-relaxed">{{ $b }}</li>
                            @endforeach
                        </ul>
                    @endif

                    <!-- Code Blocks with Interactive Copy -->
                    @if(!empty($sec['code']))
                        <div class="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-sm">
                            <div class="px-4 py-2 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between text-xs">
                                <span class="font-mono text-slate-400">
                                    {{ $sec['code']['caption'] ?? strtoupper($sec['code']['lang']) }}
                                </span>
                                <button
                                    type="button"
                                    onclick="copyDocCode(this, {{ json_encode($sec['code']['content']) }})"
                                    class="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-mono flex items-center space-x-1 transition-colors cursor-pointer"
                                >
                                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                                    </svg>
                                    <span>Salin</span>
                                </button>
                            </div>
                            <pre class="p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed"><code>{{ $sec['code']['content'] }}</code></pre>
                        </div>
                    @endif

                    <!-- Tables -->
                    @if(!empty($sec['table']))
                        <div class="border border-slate-800 rounded-xl overflow-hidden bg-slate-900/40">
                            <table class="w-full text-left text-xs">
                                <thead class="bg-slate-950 border-b border-slate-800 text-slate-400">
                                    <tr>
                                        @foreach($sec['table']['headers'] as $h)
                                            <th class="px-4 py-3 font-semibold">{{ $h }}</th>
                                        @endforeach
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-800/60 font-mono">
                                    @foreach($sec['table']['rows'] as $row)
                                        <tr class="hover:bg-slate-800/30">
                                            @foreach($row as $cIdx => $cell)
                                                <td class="px-4 py-2.5 tabular-nums {{ $cIdx === 0 ? 'text-primary font-bold' : 'text-slate-300' }}">
                                                    {{ $cell }}
                                                </td>
                                            @endforeach
                                        </tr>
                                    @endforeach
                                </tbody>
                            </table>
                        </div>
                    @endif

                    <!-- Callouts -->
                    @if(!empty($sec['callout']))
                        <div class="p-4 rounded-xl border flex items-start space-x-3 text-xs {{ $sec['callout']['type'] === 'warning' ? 'bg-amber-500/10 border-amber-500/30 text-amber-200' : ($sec['callout']['type'] === 'tip' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' : 'bg-primary/10 border-primary/30 text-blue-200') }}">
                            <div class="space-y-1">
                                <div class="font-semibold">{{ $sec['callout']['title'] }}</div>
                                <p class="text-slate-300 leading-relaxed">{{ $sec['callout']['text'] }}</p>
                            </div>
                        </div>
                    @endif
                </section>
            @endforeach

            <!-- Interactive Sandbox 1: Interactive Shortcut Finder (if slug is shortcuts) -->
            @if($currentPage['slug'] === 'shortcuts')
                <div class="p-6 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
                    <div class="space-y-1">
                        <h3 class="text-base font-bold text-white flex items-center space-x-2">
                            <span>Interactive Shortcut Finder</span>
                        </h3>
                        <p class="text-xs text-slate-400">
                            Ketik kata kunci aksi atau kombinasi tombol di bawah untuk filter cepat:
                        </p>
                    </div>

                    <div class="flex items-center space-x-2">
                        <input
                            type="text"
                            id="shortcut-filter"
                            oninput="filterShortcuts(this.value)"
                            placeholder="Cari pintasan (misal: 'zoom', 'terminal', 'drawer', 'ctrl')..."
                            class="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-primary"
                        />
                    </div>

                    <div id="shortcuts-grid" class="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                        <div class="shortcut-card p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between" data-text="command palette ctrl k shift p navigasi">
                            <span class="text-slate-300">Command Palette</span>
                            <kbd class="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-primary font-mono text-[11px]">Ctrl + K</kbd>
                        </div>
                        <div class="shortcut-card p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between" data-text="drawer konfigurasi ai assistant ctrl b i">
                            <span class="text-slate-300">Contextual Drawer (AI)</span>
                            <kbd class="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-primary font-mono text-[11px]">Ctrl + B</kbd>
                        </div>
                        <div class="shortcut-card p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between" data-text="preferences pengaturan modal ctrl koma">
                            <span class="text-slate-300">Preferences / Settings</span>
                            <kbd class="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-primary font-mono text-[11px]">Ctrl + ,</kbd>
                        </div>
                        <div class="shortcut-card p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between" data-text="zoom in perbesar font terminal ctrl plus">
                            <span class="text-slate-300">Zoom In Font</span>
                            <kbd class="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-emerald-400 font-mono text-[11px]">Ctrl + Plus</kbd>
                        </div>
                        <div class="shortcut-card p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between" data-text="zoom out perkecil font terminal ctrl minus">
                            <span class="text-slate-300">Zoom Out Font</span>
                            <kbd class="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-emerald-400 font-mono text-[11px]">Ctrl + Minus</kbd>
                        </div>
                        <div class="shortcut-card p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between" data-text="fullscreen layar penuh f11">
                            <span class="text-slate-300">Toggle Fullscreen</span>
                            <kbd class="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-purple-400 font-mono text-[11px]">F11</kbd>
                        </div>
                        <div class="shortcut-card p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between" data-text="salin copy terminal ctrl shift c">
                            <span class="text-slate-300">Copy Buffer</span>
                            <kbd class="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono text-[11px]">Ctrl + Shift + C</kbd>
                        </div>
                        <div class="shortcut-card p-3 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between" data-text="tempel paste terminal ctrl shift v">
                            <span class="text-slate-300">Paste Clipboard</span>
                            <kbd class="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono text-[11px]">Ctrl + Shift + V</kbd>
                        </div>
                    </div>
                </div>
            @endif

            <!-- Interactive Sandbox 2: Interactive Terminal Simulator (if overview or terminal-webgl) -->
            @if(in_array($currentPage['slug'], ['overview', 'terminal-webgl']))
                <div class="p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-3">
                    <div class="flex items-center justify-between">
                        <div class="space-y-0.5">
                            <h3 class="text-xs font-bold text-white uppercase tracking-wider font-mono">
                                Interactive WebGL Terminal Sandbox
                            </h3>
                            <p class="text-[11px] text-slate-400">
                                Uji coba interaktif simulator shell terminal OpTerm. Ketik perintah seperti: <code class="text-emerald-400">help</code>, <code class="text-emerald-400">status</code>, <code class="text-emerald-400">sync</code>, atau <code class="text-emerald-400">clear</code>.
                            </p>
                        </div>
                        <span class="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            LIVE PTY 120 FPS
                        </span>
                    </div>

                    <div class="rounded-xl bg-[#090D16] border border-slate-800 p-4 font-mono text-xs text-slate-200 space-y-2 h-56 overflow-y-auto" id="term-simulator-log">
                        <div class="text-slate-500">OpTerm Native Shell Simulator v1.0.1 [russh v0.65 engine]</div>
                        <div class="text-emerald-400">Connected to local virtual session: opterm@enterprise-vault:~$</div>
                        <div class="text-slate-400">Ketik "help" untuk melihat daftar perintah simulasi.</div>
                    </div>

                    <form onsubmit="handleTermInput(event)" class="flex items-center space-x-2 pt-1">
                        <span class="text-emerald-400 font-mono text-xs font-bold">opterm&gt;</span>
                        <input
                            type="text"
                            id="term-input"
                            placeholder="Ketik perintah di sini lalu tekan Enter..."
                            class="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-primary"
                        />
                        <button
                            type="submit"
                            class="px-3 py-1.5 bg-primary hover:bg-primary-hover text-white rounded-lg text-xs font-semibold cursor-pointer"
                        >
                            Execute
                        </button>
                    </form>
                </div>
            @endif
        </div>

        <!-- Previous / Next Navigation Footer -->
        <footer class="pt-8 border-t border-slate-800 flex items-center justify-between gap-4">
            @if($prevPage)
                <a
                    href="{{ route('docs.show', ['slug' => $prevPage['slug']]) }}"
                    class="p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-primary/50 text-left transition-colors group flex-1 max-w-[48%]"
                >
                    <div class="text-[10px] text-slate-500 flex items-center space-x-1">
                        <svg class="w-3 h-3 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <polyline points="15 18 9 12 15 6"></polyline>
                        </svg>
                        <span>Previous</span>
                    </div>
                    <div class="text-xs font-semibold text-white mt-0.5 truncate">{{ $prevPage['title'] }}</div>
                </a>
            @else
                <div></div>
            @endif

            @if($nextPage)
                <a
                    href="{{ route('docs.show', ['slug' => $nextPage['slug']]) }}"
                    class="p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 hover:border-primary/50 text-right transition-colors group flex-1 max-w-[48%]"
                >
                    <div class="text-[10px] text-slate-500 flex items-center justify-end space-x-1">
                        <span>Next</span>
                        <svg class="w-3 h-3 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <polyline points="9 18 15 12 9 6"></polyline>
                        </svg>
                    </div>
                    <div class="text-xs font-semibold text-white mt-0.5 truncate">{{ $nextPage['title'] }}</div>
                </a>
            @endif
        </footer>
    </article>
</div>

<!-- Interactive Docs Scripts -->
<script>
    function filterDocMenu(query) {
        const q = query.toLowerCase().trim();
        const items = document.querySelectorAll('.doc-menu-item');
        const groups = document.querySelectorAll('.doc-category-group');

        items.forEach(el => {
            const title = el.getAttribute('data-title') || '';
            const summary = el.getAttribute('data-summary') || '';
            if (!q || title.includes(q) || summary.includes(q)) {
                el.style.display = 'flex';
            } else {
                el.style.display = 'none';
            }
        });

        groups.forEach(g => {
            const visibleItems = g.querySelectorAll('.doc-menu-item:not([style*="display: none"])');
            g.style.display = visibleItems.length > 0 ? 'block' : 'none';
        });
    }

    function filterShortcuts(query) {
        const q = query.toLowerCase().trim();
        const cards = document.querySelectorAll('.shortcut-card');
        cards.forEach(c => {
            const text = c.getAttribute('data-text') || '';
            c.style.display = (!q || text.includes(q)) ? 'flex' : 'none';
        });
    }

    function copyDocCode(btn, code) {
        navigator.clipboard.writeText(code).then(() => {
            const originalHtml = btn.innerHTML;
            btn.innerHTML = `
                <svg class="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                </svg>
                <span class="text-emerald-400">Tersalin!</span>
            `;
            setTimeout(() => {
                btn.innerHTML = originalHtml;
            }, 2000);
        });
    }

    function handleTermInput(e) {
        e.preventDefault();
        const input = document.getElementById('term-input');
        const log = document.getElementById('term-simulator-log');
        const cmd = input.value.trim();
        if (!cmd) return;

        // Append user command
        const userRow = document.createElement('div');
        userRow.innerHTML = `<span class="text-primary font-bold">opterm&gt;</span> <span class="text-white">${cmd}</span>`;
        log.appendChild(userRow);

        // Process command
        const respRow = document.createElement('div');
        respRow.className = 'text-slate-300';

        const lower = cmd.toLowerCase();
        if (lower === 'help') {
            respRow.innerHTML = `Perintah simulator yang tersedia:<br>
  - <span class="text-emerald-400">status</span> : Melihat status enkripsi vault & gateway<br>
  - <span class="text-emerald-400">sync</span> : Simulasi sinkronisasi tim double-layer<br>
  - <span class="text-emerald-400">version</span> : Melihat versi biner aktif<br>
  - <span class="text-emerald-400">clear</span> : Membersihkan buffer terminal`;
        } else if (lower === 'status') {
            respRow.innerHTML = `[OK] Zero-Knowledge SQLite: AES-256-GCM Active (OPENC1:)<br>
[OK] Memory Zeroize: Enabled for credentials buffer<br>
[OK] Web Gateway: PostgreSQL 16 @ localhost:4353 connected`;
        } else if (lower === 'sync') {
            respRow.innerHTML = `➔ Enkripsi client-side payload: OK (SHA-256 fingerprint verified)<br>
➔ Mengirim payload ke web gateway...<br>
➔ Enkripsi ganda server-side (Laravel Crypt): OK<br>
✔ 5 Server tim berhasil disinkronkan.`;
        } else if (lower === 'version') {
            respRow.innerHTML = `OpTerm Enterprise Desktop Engine v1.0.1 (Tauri v2 + Rust)`;
        } else if (lower === 'clear') {
            log.innerHTML = '';
            input.value = '';
            return;
        } else {
            respRow.innerHTML = `Perintah "${cmd}" dieksekusi di virtual sandbox. (Ketik "help" untuk perintah simulasi)`;
        }

        log.appendChild(respRow);
        log.scrollTop = log.scrollHeight;
        input.value = '';
    }
</script>
@endsection
