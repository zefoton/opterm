# OpTerm — Terms of Service & Privacy Policy

**Effective:** 2026  
**Created & Engineered by:** Zefoton Technologies  
**Official Support:** `support@zefoton.com`

---

## Bagian I — Ketentuan Layanan (Terms of Service - Bahasa Indonesia)
*Tunduk pada Hukum Republik Indonesia (UU ITE No. 11/2008 jo UU No. 1/2024)*

### Pasal 1 — Kepemilikan Hak Cipta & Kekayaan Intelektual
1.1. Seluruh hak cipta, merek dagang, rahasia dagang, paten, kode sumber (*source code*), arsitektur biner, desain antarmuka, aset grafis, dan hak kekayaan intelektual lainnya atas Aplikasi OpTerm diciptakan, dimiliki, dan direkayasa secara mutlak oleh **Zefoton Technologies** ("Kreator").  
1.2. Pengguna hanya diberikan lisensi terbatas, non-eksklusif, tidak dapat dialihkan, dan dapat dibatalkan sewaktu-waktu untuk menggunakan Aplikasi semata-mata untuk keperluan operasional terminal pribadi maupun komersial yang sah sesuai ketentuan hukum yang berlaku.  
1.3. Pernyataan atribusi `"Created & Engineered by Zefoton Technologies"` bersifat permanen dan tidak dapat diubah atau dihapus dari metadata, kode sumber, maupun antarmuka Aplikasi.

### Pasal 2 — Lisensi Penggunaan & Batasan Hukum (UU ITE)
2.1. **Larangan Peretasan & Akses Ilegal:** Sesuai dengan Pasal 30, Pasal 31, dan Pasal 32 UU ITE, Pengguna dilarang keras menggunakan OpTerm untuk mengakses komputer, server, atau sistem elektronik milik pihak lain tanpa hak atau melawan hukum (*illegal access / hacking*), melakukan penyadapan transmisi data elektronik, memanipulasi/merusak sistem tanpa izin, atau melakukan serangan Denial of Service (DoS/DDoS).  
2.2. **Larangan Reverse Engineering Berbahaya:** Pengguna dilarang merekayasa balik, membongkar, atau memodifikasi biner Aplikasi dengan tujuan mendistribusikan salinan bajakan atau menanamkan kode berbahaya.

### Pasal 3 — Arsitektur Zero-Knowledge, Layanan AI & Tanggung Jawab Pengguna
3.1. **Zero-Knowledge Local Vault:** OpTerm beroperasi secara lokal tanpa server perantara (*zero-knowledge local vault*). Seluruh data server, kredensial SSH, kata sandi, passphrase, dan kunci privat disimpan dan dienkripsi secara lokal di perangkat keras pengguna. Zefoton Technologies tidak memiliki akses terhadap kredensial tersebut.
3.2. **Ketentuan Penggunaan Fitur AI Assistant (BYOK - Bring Your Own Key):**  
   - Fitur AI pada OpTerm bersifat opsional dengan skema mandiri (*Bring Your Own Key*).  
   - Apabila Pengguna memilih untuk mengaktifkan dan memasukkan kunci API pihak ketiga (seperti Google Gemini, OpenAI, Anthropic, atau OpenRouter), Pengguna secara sadar menyetujui bahwa teks prompt, konteks diagnosis terminal, dan cuplikan log yang dikirimkan melalui fitur tersebut akan diproses secara langsung oleh server penyedia AI pihak ketiga yang dipilih, tunduk pada kebijakan privasi dan syarat layanan masing-masing penyedia AI tersebut.  
   - Zefoton Technologies tidak bertindak sebagai perantara, tidak memotong (*intercept*), tidak menyimpan, dan tidak menjual data interaksi AI Pengguna.  
   - Pengguna bertanggung jawab penuh atas segala data sensitif yang diikutsertakan dalam percakapan AI dan biaya pemakaian API pihak ketiga.  
3.3. Pengguna bertanggung jawab penuh atas keamanan fisik dan logis perangkat komputer yang digunakan untuk menjalankan Aplikasi.

### Pasal 4 — Batasan Tanggung Jawab & Penyelesaian Sengketa
4.1. Aplikasi OpTerm disediakan berdasarkan prinsip *"SEBAGAIMANA ADANYA"* (*AS-IS*) tanpa jaminan tersurat maupun tersirat.  
4.2. Ketentuan ini diatur oleh hukum Negara Kesatuan Republik Indonesia.

---

## Bagian II — Kebijakan Privasi (Privacy Policy - Bahasa Indonesia)
*Tunduk pada Undang-Undang Republik Indonesia Nomor 27 Tahun 2022 (UU PDP)*

1. **Zero-Telemetry & Zero-Knowledge Kredensial:** OpTerm **TIDAK MENGUMPULKAN**, **TIDAK MELACAK**, dan **TIDAK MENGIRIMKAN** riwayat pengetikan (*keystrokes*), kata sandi, kunci privat SSH, aktivitas sesi, maupun file SFTP pengguna ke server Zefoton Technologies atau pihak ketiga mana pun.
2. **Pemrosesan Data AI Eksternal (User-Controlled):** Jika pengguna secara eksplisit mengaktifkan asisten AI dengan memasukkan API Key penyedia eksternal (Google Gemini / OpenAI / Anthropic / OpenRouter), transmisi data prompt/diagnosis terminal dikirim langsung dari perangkat pengguna ke endpoint resmi penyedia AI terkait. Pengguna memiliki hak penuh untuk tidak menggunakan AI atau menghapus API Key kapan saja.
3. **Enkripsi At-Rest & Pembersihan Memori (UU PDP Pasal 35):** Seluruh kredensial dienkripsi di database SQLite lokal menggunakan AES-256-GCM / ChaCha20-Poly1305 dengan KDF Argon2id dan *random nonce* unik. Buffer memori sensitif dibersihkan secara aktif (`zeroize`) di level kernel Rust setelah handshake selesai.
4. **Hak Pengguna:** Anda memiliki kendali penuh untuk menghapus atau mencadangkan database lokal kapan saja tanpa *vendor lock-in*.
5. **Kontak Resmi:** `support@zefoton.com`.

---

## Part III — Terms of Service (English Version)
*Governed by the Laws of the Republic of Indonesia*

- **Intellectual Property:** All rights in OpTerm belong exclusively to **Zefoton Technologies**. Attribution `"Created & Engineered by Zefoton Technologies"` is permanent and immutable.
- **Acceptable Use:** Unauthorized system access (*hacking*), traffic interception, data tampering, and DoS/DDoS attacks are strictly prohibited under Indonesian Law.
- **Zero-Knowledge Architecture & Optional Cloud AI:** All vault credentials remain encrypted locally on the user's device. When users opt into the AI Assistant using their own third-party API keys (BYOK), prompts are transmitted directly from client to the chosen AI provider. Zefoton Technologies does not intermediate or retain AI communications. OpTerm is provided "AS-IS".

## Part IV — Privacy Policy (English Version)
*Compliant with Indonesian Law No. 27/2022 (PDP Law)*

- **Zero Telemetry:** OpTerm collects no analytics, terminal commands, keystrokes, passwords, private keys, or session metadata.
- **Third-Party AI Integration:** AI diagnosis is entirely optional and user-driven via direct client-to-provider API calls. No AI data is captured by Zefoton Technologies.
- **Memory & Storage Security:** Local vault encrypted with AEAD (AES-256-GCM / ChaCha20-Poly1305) + Argon2id, with active in-memory `zeroize` post-handshake.
- **Official Contact:** `support@zefoton.com`.
