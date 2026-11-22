<?php

namespace App\Services;

class DocsService
{
    public static function getCategories(): array
    {
        return [
            'Getting Started',
            'Core Workspace',
            'Networking & Security',
            'Cloud & Team Synchronization',
            'Mobile & Updates',
            'Reference & Shortcuts',
        ];
    }

    public static function getPages(): array
    {
        return [
            [
                'slug' => 'overview',
                'title' => 'Overview & Architecture',
                'category' => 'Getting Started',
                'summary' => 'Pengenalan ekosistem OpTerm Enterprise, arsitektur native Rust, zero-telemetry, dan hybrid cloud gateway.',
                'sections' => [
                    [
                        'paragraphs' => [
                            'OpTerm adalah terminal SSH modern dan infrastructure workspace kelas enterprise yang dikembangkan oleh Bezn Technologies. Dirancang menggunakan kombinasi native core performa tinggi (Rust + Tokio async runtime) serta antarmuka web/desktop responsif berakselerasi WebGL GPU rendering.',
                            'Berbeda dari tool terminal konvensional, OpTerm mengusung prinsip Local-First Zero-Knowledge dengan opsi Hybrid Cloud Sync. Kredensial lokal tersimpan dalam format terenkripsi (AES-256-GCM / SQLCipher), sementara sinkronisasi tim ke cloud dilindungi dengan enkripsi ganda (double-layer encryption).',
                        ],
                    ],
                    [
                        'heading' => 'Arsitektur Sistem Hybrid',
                        'diagram' => 'architecture',
                        'bullets' => [
                            'Desktop & Mobile Client: Dibangun dengan Tauri v2, Rust async runtime (russh v0.65), portable-pty / ConPTY, dan WebGL xterm.js rendering 60–120 FPS.',
                            'Zero-Knowledge Local Vault: Seluruh baris database SQLite (nama host, username, port, password, private key) dienkripsi secara field-level dengan kunci lokal berbasis OS Credential Store.',
                            'Web Cloud Gateway: Backend Laravel Full Blade + PostgreSQL dengan multi-tenant RBAC isolasi tim total dan platform release manager dinamis.',
                            'Zero-Telemetry Policy: Tanpa pelacak keystroke, tanpa analitik pihak ketiga, dan tanpa transmisi data plaintext ke cloud.',
                        ],
                    ],
                ],
            ],
            [
                'slug' => 'installation',
                'title' => 'Instalasi & Pengaturan Awal',
                'category' => 'Getting Started',
                'summary' => 'Panduan instalasi OpTerm di Windows, Linux (.deb / .AppImage), macOS, dan Android APK.',
                'sections' => [
                    [
                        'heading' => 'Windows (x64 Setup & Portable)',
                        'bullets' => [
                            'Unduh berkas instalasi OpTerm_1.4.3_x64-setup.exe dari menu Downloads.',
                            'Jalankan wizard instalasi NSIS untuk setup otomatis ke Program Files dan pembuatan shortcut.',
                            'Deep-link protocol opterm:// akan otomatis didaftarkan ke registri Windows HKCU.',
                        ],
                    ],
                    [
                        'heading' => 'Linux (Debian/Ubuntu & AppImage)',
                        'code' => [
                            'lang' => 'bash',
                            'caption' => 'Instalasi paket .deb atau jalankan portable AppImage',
                            'content' => "# Opsi 1: Instalasi paket .deb (Ubuntu / Debian / Mint)\nsudo apt install ./OpTerm_1.4.3_amd64.deb\nopterm\n\n# Opsi 2: Universal Linux AppImage (Semua Distro)\nchmod +x OpTerm_1.4.3_amd64.AppImage\n./OpTerm_1.4.3_amd64.AppImage",
                        ],
                    ],
                    [
                        'heading' => 'Android (ARM64 APK)',
                        'bullets' => [
                            'Unduh biner APK OpTerm_1.3.5_arm64.apk.',
                            'Buka berkas di file manager Android dan izinkan instalasi aplikasi dari sumber ini.',
                            'Aplikasi mendukung pemindaian kamera QR untuk pairing cepat dan kamera izin otomatis.',
                        ],
                    ],
                ],
            ],
            [
                'slug' => 'quick-start',
                'title' => 'Quick Start: Koneksi SSH Pertama',
                'category' => 'Getting Started',
                'summary' => 'Langkah cepat menambahkan server, verifikasi fingerprint host (TOFU), dan membuka sesi shell interaktif.',
                'sections' => [
                    [
                        'heading' => 'Langkah 1: Tambahkan Server Host',
                        'bullets' => [
                            'Buka menu Hosts & Groups dari sidebar kiri aplikasi.',
                            'Klik tombol + Add Host untuk memunculkan panel konfigurasi server.',
                            'Isi Label Server, Hostname atau Alamat IP, Port SSH (default: 22), dan Username.',
                            'Pilih jenis autentikasi (Kata Sandi atau SSH Key) lalu klik Save Host.',
                        ],
                    ],
                    [
                        'heading' => 'Langkah 2: Handshake & Verifikasi Fingerprint',
                        'paragraphs' => [
                            'Saat pertama kali terhubung ke server baru, OpTerm akan menjalankan verifikasi kriptografis Trust On First Use (TOFU). Fingerprint SHA-256 server akan ditampilkan di terminal untuk diverifikasi sebelum sesi shell dibuka.',
                        ],
                        'callout' => [
                            'type' => 'tip',
                            'title' => 'Penyimpanan Kunci Otomatis',
                            'text' => 'Fingerprint server yang telah Anda setujui akan tersimpan di tabel Known Hosts lokal terenkripsi sehingga koneksi berikutnya berlangsung instan tanpa prompt konfirmasi ulang.',
                        ],
                    ],
                ],
            ],
            [
                'slug' => 'terminal-webgl',
                'title' => 'Terminal & Akselerasi WebGL GPU',
                'category' => 'Core Workspace',
                'summary' => 'Fitur rendering xterm.js WebGL, multi-split panes, session persistence tmux, dan burst coalescing.',
                'sections' => [
                    [
                        'heading' => 'High-Performance WebGL Engine',
                        'paragraphs' => [
                            'OpTerm mengintegrasikan addon WebGL pada core xterm.js, memindahkan proses rendering glyph dan rasterisasi teks dari CPU ke GPU. Hal ini menghasilkan scrollback ultra-mulus pada kecepatan 60–120 FPS bahkan saat memproses output log gigabit yang intensif.',
                        ],
                        'bullets' => [
                            'Hardware-accelerated glyph caching.',
                            'Animation-frame burst coalescing (RAF) untuk mencegah UI freeze saat streaming data deras.',
                            'Dukungan Truecolor (24-bit 16.7M warna) dan full font ligature.',
                        ],
                    ],
                    [
                        'heading' => 'Tmux Session Persistence',
                        'paragraphs' => [
                            'Setiap tab terminal dapat dikonfigurasi untuk otomatis tersambung ke sesi tmux di remote server. Jika koneksi jaringan Anda terputus sesaat, proses kerja yang sedang berjalan di remote server tetap aman dan akan otomatis resume saat tersambung kembali.',
                        ],
                    ],
                ],
            ],
            [
                'slug' => 'zero-knowledge-vault',
                'title' => 'Zero-Knowledge Encrypted Vault',
                'category' => 'Networking & Security',
                'summary' => 'Enkripsi data lokal AES-256-GCM, zero-plaintext di disk, in-memory private keys, dan memory zeroization.',
                'sections' => [
                    [
                        'heading' => 'Field-Level Cryptographic Isolation',
                        'diagram' => 'encryption',
                        'paragraphs' => [
                            'Mulai versi 1.0.1, OpTerm menerapkan perlindungan Zero-Knowledge Database Encryption penuh. Tidak ada satu pun informasi kredensial yang ditulis dalam bentuk plaintext ke disk lokal.',
                        ],
                        'table' => [
                            'headers' => ['Field / Kolom', 'Penyimpanan Disk', 'Algoritma Kriptografi', 'Kunci Master'],
                            'rows' => [
                                ['Hostname & IP', 'Ciphertext (OPENC1:...)', 'AES-256-GCM (12-byte Nonce)', 'OS Hardware / Protected Key'],
                                ['Port & Protocol', 'Ciphertext (OPENC1:...)', 'AES-256-GCM (12-byte Nonce)', 'OS Hardware / Protected Key'],
                                ['Password & Passphrase', 'Ciphertext (OPENC1:...)', 'AES-256-GCM (12-byte Nonce)', 'OS Hardware / Protected Key'],
                                ['SSH Private Key', 'Ciphertext (OPENC1:...)', 'AES-256-GCM (12-byte Nonce)', 'OS Hardware / Protected Key'],
                                ['Memory Buffer', 'Zeroized Buffer', 'zeroize::Zeroize crate', 'Ephemeral RAM Only'],
                            ],
                        ],
                    ],
                    [
                        'heading' => 'Zeroize RAM Defense',
                        'paragraphs' => [
                            'Buffer RAM yang menampung private key dan password secara otomatis dibersihkan dengan byte penimpa 0x00 melalui trait Zeroize segera setelah proses autentikasi SSH selesai.',
                        ],
                    ],
                ],
            ],
            [
                'slug' => 'team-sync-rbac',
                'title' => 'Cloud & Multi-Tenant Team RBAC',
                'category' => 'Cloud & Team Synchronization',
                'summary' => 'Sinkronisasi tim multi-tenant, autentikasi SSO BEZN ID, double-layer encryption, dan kontrol hak akses granular.',
                'sections' => [
                    [
                        'heading' => 'Arsitektur Multi-Tenant & Isolasi Tim',
                        'paragraphs' => [
                            'OpTerm Cloud memungkinkan kolaborasi tim terpusat dengan kepatuhan tinggi. Pengguna dapat bergabung ke beberapa tim sekaligus dengan isolasi data penuh: server Team A dilarang keras dapat dilihat atau diakses oleh anggota Team B.',
                        ],
                        'bullets' => [
                            'Role Manager: Mengundang anggota via token email, mengatur izin anggota (Manager / Member), menambah/menghapus server tim, dan transfer server antar tim.',
                            'Role Member: Read-only access untuk melihat dan menghubungkan diri ke server tim yang didelegasikan.',
                            'SSO BEZN ID Login: Autentikasi satu pintu yang aman dengan deep-link opterm://auth/callback.',
                        ],
                    ],
                    [
                        'heading' => 'Double-Layer Encryption Flow',
                        'paragraphs' => [
                            'Inventaris server yang dikirim dari klien desktop dienkripsi terlebih dahulu di client-side. Saat tiba di server web Laravel, data tersebut dienkripsi ulang (double encryption) menggunakan Laravel Cryptography sebelum disimpan ke database PostgreSQL.',
                        ],
                        'callout' => [
                            'type' => 'info',
                            'title' => 'Kepatuhan Regulasi & Institusi Besar',
                            'text' => 'Enkripsi berlapis ini memenuhi standar keamanan institusi ketat seperti RS Petrokimia Gresik dan institusi finansial, sesuai amanat UU Pelindungan Data Pribadi (UU PDP No. 27/2022).',
                        ],
                    ],
                ],
            ],
            [
                'slug' => 'shortcuts',
                'title' => 'Daftar Shortcut & Pintasan Keyboard',
                'category' => 'Reference & Shortcuts',
                'summary' => 'Pintasan keyboard desktop untuk navigasi cepat, split terminal, zoom, dan pengaturan.',
                'sections' => [
                    [
                        'heading' => 'Tabel Pintasan Keyboard Resmi',
                        'table' => [
                            'headers' => ['Pintasan Keyboard', 'Aksi / Fungsi', 'Kategori Workspace'],
                            'rows' => [
                                ['Ctrl + K / Ctrl + Shift + P', 'Membuka Command Palette pencarian global', 'Navigasi'],
                                ['Ctrl + B / Ctrl + I', 'Membuka Drawer Konfigurasi / AI Assistant', 'Workspace'],
                                ['Ctrl + ,', 'Membuka Modal Preferences & Pengaturan', 'Pengaturan'],
                                ['Ctrl + Plus (+)', 'Memperbesar ukuran font terminal (Zoom In)', 'Terminal'],
                                ['Ctrl + Minus (-)', 'Memperkecil ukuran font terminal (Zoom Out)', 'Terminal'],
                                ['F11', 'Toggle mode Fullscreen layar penuh', 'Window'],
                                ['Ctrl + Shift + C', 'Salin teks terpilih di buffer terminal', 'Terminal'],
                                ['Ctrl + Shift + V', 'Tempel teks clipboard ke terminal shell', 'Terminal'],
                            ],
                        ],
                        'callout' => [
                            'type' => 'tip',
                            'title' => 'Pintasan yang Dinonaktifkan',
                            'text' => 'Pintasan Ctrl+0 telah dihapus dari sistem agar tidak menimbulkan interferensi dengan zoom browser WebView2.',
                        ],
                    ],
                ],
            ],
            [
                'slug' => 'releases',
                'title' => 'Catatan Rilis & Verifikasi Biner',
                'category' => 'Reference & Shortcuts',
                'summary' => 'Daftar rilis platform v1.0.1, checksum SHA-256 terverifikasi, dan changelog pembaruan.',
                'sections' => [
                    [
                        'heading' => 'Rilis Resmi v1.0.1 Enterprise',
                        'table' => [
                            'headers' => ['Platform', 'Versi', 'Berkas Biner', 'Checksum SHA-256'],
                            'rows' => [
                                ['Windows (x64 Setup)', 'v1.0.1', 'OpTerm_1.4.3_x64-setup.exe', 'cc966aa00adc0af80c23c5f01b2066b50e4d3616fa2b1a7815e6c3d9ea3eb905'],
                                ['Linux (Debian/Ubuntu)', 'v1.0.1', 'OpTerm_1.4.3_amd64.deb', 'ebccbd832dff1576483569a712f54519965cb23bc1177651069dfb43936666ad'],
                                ['Linux (AppImage)', 'v1.0.1', 'OpTerm_1.4.3_amd64.AppImage', '3b99472db43ebef25f058097b6bf873c3fa36c4bfe089cb151b72e90be9bfbbd'],
                                ['Android (ARM64 APK)', 'v1.0.1', 'OpTerm_1.3.5_arm64.apk', '9cd316fc1cb475c808ea8e65839ff5ce219a184eeb1d7b38eb15e5b326cbcfd8'],
                            ],
                        ],
                    ],
                ],
            ],
        ];
    }

    public static function getPage(string $slug): ?array
    {
        foreach (self::getPages() as $page) {
            if ($page['slug'] === $slug) {
                return $page;
            }
        }
        return null;
    }
}
