# OpTerm — Terms of Service & Privacy Policy

**Version:** 1.1.0 | **Effective:** 2026  
**Created & Engineered by:** Bezn Project  
**Official Support:** `support@beznproject.com`

---

## Bagian I — Ketentuan Layanan (Terms of Service - Bahasa Indonesia)
*Tunduk pada Hukum Republik Indonesia (UU ITE No. 11/2008 jo UU No. 1/2024)*

### Pasal 1 — Kepemilikan Hak Cipta & Kekayaan Intelektual
1.1. Seluruh hak cipta, merek dagang, rahasia dagang, paten, kode sumber (*source code*), arsitektur biner, desain antarmuka, aset grafis, dan hak kekayaan intelektual lainnya atas Aplikasi OpTerm diciptakan, dimiliki, dan direkayasa secara mutlak oleh **Bezn Project** ("Kreator").  
1.2. Pengguna hanya diberikan lisensi terbatas, non-eksklusif, tidak dapat dialihkan, dan dapat dibatalkan sewaktu-waktu untuk menggunakan Aplikasi semata-mata untuk keperluan operasional terminal pribadi maupun komersial yang sah sesuai ketentuan hukum yang berlaku.  
1.3. Pernyataan atribusi `"Created & Engineered by Bezn Project"` bersifat permanen dan tidak dapat diubah atau dihapus dari metadata, kode sumber, maupun antarmuka Aplikasi.

### Pasal 2 — Lisensi Penggunaan & Batasan Hukum (UU ITE)
2.1. **Larangan Peretasan & Akses Ilegal:** Sesuai dengan Pasal 30, Pasal 31, dan Pasal 32 UU ITE, Pengguna dilarang keras menggunakan OpTerm untuk mengakses komputer, server, atau sistem elektronik milik pihak lain tanpa hak atau melawan hukum (*illegal access / hacking*), melakukan penyadapan transmisi data elektronik, memanipulasi/merusak sistem tanpa izin, atau melakukan serangan Denial of Service (DoS/DDoS).  
2.2. **Larangan Reverse Engineering Berbahaya:** Pengguna dilarang merekayasa balik, membongkar, atau memodifikasi biner Aplikasi dengan tujuan mendistribusikan salinan bajakan atau menanamkan kode berbahaya.

### Pasal 3 — Arsitektur Zero-Knowledge & Tanggung Jawab Pengguna
3.1. OpTerm beroperasi secara independen tanpa server pusat (*zero-knowledge local vault*). Seluruh data server, kredensial SSH, kata sandi, passphrase, dan kunci privat disimpan dan dienkripsi secara lokal di perangkat keras pengguna.  
3.2. Pengguna bertanggung jawab penuh atas keamanan fisik dan logis perangkat komputer yang digunakan untuk menjalankan Aplikasi.

### Pasal 4 — Batasan Tanggung Jawab & Penyelesaian Sengketa
4.1. Aplikasi OpTerm disediakan berdasarkan prinsip *"SEBAGAIMANA ADANYA"* (*AS-IS*) tanpa jaminan tersurat maupun tersirat.  
4.2. Ketentuan ini diatur oleh hukum Negara Kesatuan Republik Indonesia.

---

## Bagian II — Kebijakan Privasi (Privacy Policy - Bahasa Indonesia)
*Tunduk pada Undang-Undang Republik Indonesia Nomor 27 Tahun 2022 (UU PDP)*

1. **Zero-Telemetry & Zero-Knowledge:** OpTerm **TIDAK MENGUMPULKAN**, **TIDAK MELACAK**, dan **TIDAK MENGIRIMKAN** riwayat pengetikan (*keystrokes*), perintah terminal, aktivitas SSH, maupun file SFTP pengguna ke server Bezn Project atau pihak ketiga mana pun.
2. **Enkripsi At-Rest & Pembersihan Memori (UU PDP Pasal 35):** Seluruh kredensial dienkripsi di database SQLite lokal menggunakan AES-256-GCM / ChaCha20-Poly1305 dengan KDF Argon2id dan *random nonce* unik. Buffer memori sensitif dibersihkan secara aktif (`zeroize`) di level kernel Rust setelah handshake selesai.
3. **Hak Pengguna:** Anda memiliki kendali penuh untuk menghapus atau mencadangkan database lokal kapan saja tanpa *vendor lock-in*.
4. **Kontak Resmi:** `support@beznproject.com`.

---

## Part III — Terms of Service (English Version)
*Governed by the Laws of the Republic of Indonesia*

- **Intellectual Property:** All rights in OpTerm belong exclusively to **Bezn Project**. Attribution `"Created & Engineered by Bezn Project"` is permanent and immutable.
- **Acceptable Use:** Unauthorized system access (*hacking*), traffic interception, data tampering, and DoS/DDoS attacks are strictly prohibited under Indonesian Law.
- **Zero-Knowledge Architecture:** All credentials remain encrypted locally on the user's device. OpTerm is provided "AS-IS".

## Part IV — Privacy Policy (English Version)
*Compliant with Indonesian Law No. 27/2022 (PDP Law)*

- **Zero Telemetry:** OpTerm collects no analytics, terminal commands, keystrokes, or session metadata.
- **Memory & Storage Security:** Local vault encrypted with AEAD (AES-256-GCM / ChaCha20-Poly1305) + Argon2id, with active in-memory `zeroize` post-handshake.
- **Official Contact:** `support@beznproject.com`.
