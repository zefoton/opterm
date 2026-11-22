@extends('layouts.app')

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
    <!-- Team Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div class="space-y-1">
            <div class="flex items-center space-x-2 text-xs font-mono">
                <a href="{{ route('teams.index') }}" class="text-slate-400 hover:text-white">&larr; Daftar Tim</a>
                <span class="text-slate-600">/</span>
                <span class="text-primary font-semibold">{{ $team->slug }}</span>
            </div>
            <h1 class="text-3xl font-editorial font-semibold text-white tracking-tight">
                {{ $team->name }}
            </h1>
            <p class="text-xs text-slate-400 max-w-prose-bds">{{ $team->description ?? 'Tidak ada deskripsi.' }}</p>
        </div>

        <div class="flex items-center space-x-3">
            <span class="px-3 py-1 rounded-full text-xs font-mono font-bold {{ $userRole === 'manager' ? 'bg-primary/20 text-blue-300 border border-primary/30' : 'bg-slate-800 text-slate-300' }}">
                WEWENANG ANDA: {{ strtoupper($userRole) }}
            </span>
            @if($isManager)
                <button
                    type="button"
                    onclick="document.getElementById('modal-add-server').classList.remove('hidden')"
                    class="h-10 px-4 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg flex items-center space-x-2 transition-all shadow-md shadow-primary/20 cursor-pointer"
                >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
                    </svg>
                    <span>Tambah Server Tim</span>
                </button>
            @endif
        </div>
    </div>

    <!-- Section 1: Server Inventory in this Team -->
    <div class="space-y-4">
        <div class="flex items-center justify-between">
            <h2 class="text-lg font-semibold text-white flex items-center space-x-2">
                <span>Brankas Server Tim</span>
                <span class="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                    {{ $team->servers->count() }} Server
                </span>
            </h2>
            <span class="text-xs text-slate-400 font-mono">Enkripsi Ganda (Client AES-256 + Server Laravel Crypt)</span>
        </div>

        <div class="overflow-x-auto rounded-xl border border-slate-800 bg-[#111827]">
            <table class="w-full text-left text-xs">
                <thead class="bg-slate-950 text-slate-400 border-b border-slate-800 font-semibold">
                    <tr>
                        <th class="px-4 py-3">Nama Server</th>
                        <th class="px-4 py-3">Host &amp; Port</th>
                        <th class="px-4 py-3">Username</th>
                        <th class="px-4 py-3">Metadata</th>
                        <th class="px-4 py-3">Enkripsi</th>
                        <th class="px-4 py-3 text-right">Aksi</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-800/60">
                    @forelse($team->servers as $srv)
                        <tr class="hover:bg-slate-800/40 transition-colors">
                            <td class="px-4 py-3 font-semibold text-white">
                                {{ $srv->name }}
                            </td>
                            <td class="px-4 py-3 font-mono text-emerald-400 tabular-nums">
                                {{ $srv->host }}:{{ $srv->port }}
                            </td>
                            <td class="px-4 py-3 font-mono text-slate-300">
                                {{ $srv->username }}
                            </td>
                            <td class="px-4 py-3 text-slate-400">
                                @php
                                    $data = json_decode($srv->encrypted_payload, true);
                                    $tags = $data['tags'] ?? [];
                                @endphp
                                <div class="flex flex-wrap gap-1">
                                    @foreach($tags as $t)
                                        <span class="px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded text-[10px] font-mono">{{ $t }}</span>
                                    @endforeach
                                </div>
                            </td>
                            <td class="px-4 py-3 font-mono text-[11px] text-emerald-400 font-semibold">
                                Double-Layer (AES-256)
                            </td>
                            <td class="px-4 py-3 text-right">
                                @if($isManager)
                                    <div class="flex items-center justify-end space-x-2">
                                        <!-- Transfer Button Trigger -->
                                        <button
                                            type="button"
                                            onclick="openTransferModal({{ $srv->id }}, '{{ addslashes($srv->name) }}')"
                                            class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-semibold transition-colors cursor-pointer"
                                            title="Pindahkan Server"
                                        >
                                            Transfer
                                        </button>

                                        <!-- Delete Form -->
                                        <form action="{{ route('servers.destroy', $srv->id) }}" method="POST" onsubmit="return confirm('Apakah Anda yakin ingin menghapus server ini dari brankas tim?');" class="inline">
                                            @csrf
                                            @method('DELETE')
                                            <button type="submit" class="p-1.5 text-slate-400 hover:text-rose-400 rounded transition-colors cursor-pointer" title="Hapus Server">
                                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                                </svg>
                                            </button>
                                        </form>
                                    </div>
                                @else
                                    <span class="text-[11px] text-slate-400 font-mono">Read Only</span>
                                @endif
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="6" class="px-4 py-8 text-center text-xs text-slate-400">
                                Belum ada server di brankas tim ini. Manager dapat menambahkan server menggunakan tombol di atas.
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

    <!-- Section 2: Members & Invitations Management (RBAC) -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-6 border-t border-slate-800">
        <!-- Left: Members List -->
        <div class="lg:col-span-2 space-y-4">
            <h2 class="text-lg font-semibold text-white">Anggota Tim &amp; Hak Akses (RBAC)</h2>

            <div class="rounded-xl border border-slate-800 bg-[#111827] overflow-hidden">
                <table class="w-full text-left text-xs">
                    <thead class="bg-slate-950 text-slate-400 border-b border-slate-800 font-semibold">
                        <tr>
                            <th class="px-4 py-3">Nama Anggota</th>
                            <th class="px-4 py-3">Email</th>
                            <th class="px-4 py-3">Peran (Role)</th>
                            @if($isManager)
                                <th class="px-4 py-3 text-right">Kelola Akses</th>
                            @endif
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-800/60">
                        @foreach($team->members as $member)
                            @php
                                $mRole = $member->pivot->role;
                                $isOwner = $team->owner_id == $member->id;
                            @endphp
                            <tr class="hover:bg-slate-800/40 transition-colors">
                                <td class="px-4 py-3 font-semibold text-white flex items-center space-x-2">
                                    <div class="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center text-[10px] text-white font-bold">
                                        {{ strtoupper(substr($member->name, 0, 1)) }}
                                    </div>
                                    <span>{{ $member->name }}</span>
                                    @if($isOwner)
                                        <span class="px-1.5 py-0.5 rounded text-[9px] font-mono bg-amber-500/20 text-amber-300 font-bold">OWNER</span>
                                    @endif
                                </td>
                                <td class="px-4 py-3 text-slate-400 font-mono">{{ $member->email }}</td>
                                <td class="px-4 py-3">
                                    <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold {{ $mRole === 'manager' ? 'bg-primary/20 text-blue-300' : 'bg-slate-800 text-slate-300' }}">
                                        {{ strtoupper($mRole) }}
                                    </span>
                                </td>
                                @if($isManager)
                                    <td class="px-4 py-3 text-right">
                                        @if(!$isOwner && $member->id !== Auth::id())
                                            <div class="flex items-center justify-end space-x-2">
                                                <!-- Change Role -->
                                                <form action="{{ route('teams.member.role', [$team->id, $member->id]) }}" method="POST" class="inline">
                                                    @csrf
                                                    <input type="hidden" name="role" value="{{ $mRole === 'manager' ? 'member' : 'manager' }}">
                                                    <button type="submit" class="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] transition-colors cursor-pointer">
                                                        Ubah ke {{ $mRole === 'manager' ? 'Member' : 'Manager' }}
                                                    </button>
                                                </form>

                                                <!-- Remove Member -->
                                                <form action="{{ route('teams.member.remove', [$team->id, $member->id]) }}" method="POST" onsubmit="return confirm('Keluarkan anggota ini dari tim?');" class="inline">
                                                    @csrf
                                                    <button type="submit" class="p-1 text-slate-400 hover:text-rose-400 rounded transition-colors cursor-pointer" title="Keluarkan">
                                                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                                                        </svg>
                                                    </button>
                                                </form>
                                            </div>
                                        @else
                                            <span class="text-[10px] text-slate-400">-</span>
                                        @endif
                                    </td>
                                @endif
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Right: Invite Form & Pending Invitations (Managers Only) -->
        <div class="space-y-4">
            <h2 class="text-lg font-semibold text-white">Undang Anggota Baru</h2>

            @if($isManager)
                <div class="p-5 rounded-xl bg-[#111827] border border-[#1E293B] space-y-4">
                    <form action="{{ route('teams.invite', $team->id) }}" method="POST" class="space-y-3">
                        @csrf
                        <div class="space-y-1">
                            <label for="inv_email" class="text-xs font-semibold text-slate-300">Email Anggota</label>
                            <input
                                type="email"
                                id="inv_email"
                                name="email"
                                required
                                placeholder="rekan@bezn.me"
                                class="w-full h-10 px-3 bg-[#090D16] border border-[#1E293B] focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg text-white text-xs placeholder-slate-500 transition-all outline-none"
                            >
                        </div>

                        <div class="space-y-1">
                            <label for="inv_role" class="text-xs font-semibold text-slate-300">Wewenang Peran</label>
                            <select
                                id="inv_role"
                                name="role"
                                class="w-full h-10 px-3 bg-[#090D16] border border-[#1E293B] focus:border-primary rounded-lg text-white text-xs outline-none"
                            >
                                <option value="member">Member (Hanya Akses Sambungan Server)</option>
                                <option value="manager">Manager (Dapat Mengelola Server &amp; Anggota)</option>
                            </select>
                        </div>

                        <button
                            type="submit"
                            class="w-full h-10 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg transition-all shadow-md shadow-primary/20 cursor-pointer"
                        >
                            Kirim Undangan Tim
                        </button>
                    </form>
                </div>

                <!-- Pending Invitations -->
                @if($team->invitations->whereNull('accepted_at')->count() > 0)
                    <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                        <div class="text-xs font-semibold text-slate-300">Undangan Menunggu Konfirmasi:</div>
                        <div class="space-y-2">
                            @foreach($team->invitations->whereNull('accepted_at') as $inv)
                                <div class="p-2.5 rounded-lg bg-black/40 border border-slate-800 text-xs flex flex-col space-y-1">
                                    <div class="flex items-center justify-between">
                                        <span class="font-semibold text-white">{{ $inv->email }}</span>
                                        <span class="text-[10px] font-mono text-amber-400 uppercase font-bold">{{ $inv->role }}</span>
                                    </div>
                                    <div class="text-[10px] text-slate-400">Link Konfirmasi:</div>
                                    <input
                                        type="text"
                                        readonly
                                        value="{{ route('invitations.accept', $inv->token) }}"
                                        onclick="this.select(); navigator.clipboard.writeText(this.value);"
                                        class="p-1 bg-slate-900 border border-slate-800 rounded font-mono text-[10px] text-emerald-400 select-all cursor-pointer"
                                        title="Klik untuk menyalin"
                                    >
                                </div>
                            @endforeach
                        </div>
                    </div>
                @endif
            @else
                <div class="p-5 rounded-xl bg-slate-900/40 border border-slate-800 text-xs text-slate-400">
                    Anda login sebagai <strong>Member</strong>. Hanya <strong>Manager</strong> yang dapat mengundang atau mengelola wewenang anggota tim.
                </div>
            @endif
        </div>
    </div>
</div>

<!-- Modal Add Server to Team -->
@if($isManager)
    <div id="modal-add-server" class="hidden fixed inset-0 bg-black/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
        <div class="w-full max-w-lg bg-[#111827] border border-[#1E293B] rounded-2xl p-6 space-y-5 shadow-2xl">
            <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 class="text-sm font-semibold text-white">Tambah Server ke Brankas Tim: {{ $team->name }}</h3>
                <button type="button" onclick="document.getElementById('modal-add-server').classList.add('hidden')" class="text-slate-400 hover:text-white cursor-pointer">
                    &times;
                </button>
            </div>

            <form action="{{ route('servers.store') }}" method="POST" class="space-y-3.5">
                @csrf
                <input type="hidden" name="team_id" value="{{ $team->id }}">

                <div class="space-y-1">
                    <label class="text-xs font-semibold text-slate-300">Nama Server</label>
                    <input type="text" name="name" required placeholder="Contoh: RSPG Database Main 01" class="w-full h-10 px-3 bg-[#090D16] border border-[#1E293B] rounded-lg text-white text-xs outline-none focus:border-primary">
                </div>

                <div class="grid grid-cols-3 gap-3">
                    <div class="col-span-2 space-y-1">
                        <label class="text-xs font-semibold text-slate-300">Host / IP Address</label>
                        <input type="text" name="host" required placeholder="10.20.1.50" class="w-full h-10 px-3 bg-[#090D16] border border-[#1E293B] rounded-lg text-white text-xs outline-none focus:border-primary font-mono">
                    </div>
                    <div class="space-y-1">
                        <label class="text-xs font-semibold text-slate-300">SSH Port</label>
                        <input type="number" name="port" value="22" required class="w-full h-10 px-3 bg-[#090D16] border border-[#1E293B] rounded-lg text-white text-xs outline-none focus:border-primary font-mono">
                    </div>
                </div>

                <div class="space-y-1">
                    <label class="text-xs font-semibold text-slate-300">Username SSH</label>
                    <input type="text" name="username" value="root" required class="w-full h-10 px-3 bg-[#090D16] border border-[#1E293B] rounded-lg text-white text-xs outline-none focus:border-primary font-mono">
                </div>

                <div class="space-y-1">
                    <label class="text-xs font-semibold text-slate-300">Metode Autentikasi</label>
                    <select name="auth_type" class="w-full h-10 px-3 bg-[#090D16] border border-[#1E293B] rounded-lg text-white text-xs outline-none">
                        <option value="password">Password</option>
                        <option value="key">Private Key (OpenSSH)</option>
                    </select>
                </div>

                <div class="space-y-1">
                    <label class="text-xs font-semibold text-slate-300">Kredensial (Password / Private Key Text)</label>
                    <textarea name="credential" required rows="3" placeholder="Masukkan password atau paste private key..." class="w-full p-2.5 bg-[#090D16] border border-[#1E293B] rounded-lg text-white text-xs outline-none focus:border-primary font-mono resize-none"></textarea>
                </div>

                <div class="space-y-1">
                    <label class="text-xs font-semibold text-slate-300">Tags (Pisahkan dengan koma)</label>
                    <input type="text" name="tags" placeholder="SIMRS, Database, Critical" class="w-full h-10 px-3 bg-[#090D16] border border-[#1E293B] rounded-lg text-white text-xs outline-none focus:border-primary">
                </div>

                <div class="pt-2 flex items-center justify-end space-x-2">
                    <button type="button" onclick="document.getElementById('modal-add-server').classList.add('hidden')" class="px-4 h-9 text-xs text-slate-400 hover:text-white cursor-pointer">
                        Batal
                    </button>
                    <button type="submit" class="px-5 h-9 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg cursor-pointer">
                        Simpan Server (Enkripsi Ganda)
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- Modal Transfer Server -->
    <div id="modal-transfer-server" class="hidden fixed inset-0 bg-black/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
        <div class="w-full max-w-md bg-[#111827] border border-[#1E293B] rounded-2xl p-6 space-y-5 shadow-2xl">
            <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 class="text-sm font-semibold text-white">Transfer Server: <span id="transfer-server-name" class="text-primary"></span></h3>
                <button type="button" onclick="document.getElementById('modal-transfer-server').classList.add('hidden')" class="text-slate-400 hover:text-white cursor-pointer">
                    &times;
                </button>
            </div>

            <form id="transfer-form" method="POST" class="space-y-4">
                @csrf
                <div class="space-y-1.5">
                    <label class="text-xs font-semibold text-slate-300">Pindahkan Server Ke:</label>
                    <select name="target_type" id="transfer-target-type" onchange="toggleTransferDestination(this.value)" class="w-full h-10 px-3 bg-[#090D16] border border-[#1E293B] rounded-lg text-white text-xs outline-none">
                        <option value="team">Tim Lain</option>
                        <option value="personal">Personal Server Saya (Privat Lokal)</option>
                    </select>
                </div>

                <div id="transfer-team-group" class="space-y-1.5">
                    <label class="text-xs font-semibold text-slate-300">Pilih Tim Tujuan:</label>
                    <select name="target_team_id" class="w-full h-10 px-3 bg-[#090D16] border border-[#1E293B] rounded-lg text-white text-xs outline-none">
                        @forelse($transferableTeams as $tTeam)
                            <option value="{{ $tTeam->id }}">{{ $tTeam->name }} ({{ $tTeam->slug }})</option>
                        @empty
                            <option value="" disabled>Tidak ada tim lain di mana Anda menjadi Manager</option>
                        @endforelse
                    </select>
                </div>

                <div class="pt-2 flex items-center justify-end space-x-2">
                    <button type="button" onclick="document.getElementById('modal-transfer-server').classList.add('hidden')" class="px-4 h-9 text-xs text-slate-400 hover:text-white cursor-pointer">
                        Batal
                    </button>
                    <button type="submit" class="px-5 h-9 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg cursor-pointer">
                        Konfirmasi Transfer
                    </button>
                </div>
            </form>
        </div>
    </div>

    <script>
        function openTransferModal(serverId, serverName) {
            document.getElementById('transfer-server-name').innerText = serverName;
            document.getElementById('transfer-form').action = '/servers/' + serverId + '/transfer';
            document.getElementById('modal-transfer-server').classList.remove('hidden');
        }

        function toggleTransferDestination(val) {
            const group = document.getElementById('transfer-team-group');
            if (val === 'personal') {
                group.classList.add('hidden');
            } else {
                group.classList.remove('hidden');
            }
        }
    </script>
@endif
@endsection
