# OpTerm Versioning Policy & Single Source of Truth

Dokumentasi resmi pengelolaan versi aplikasi OpTerm oleh **Zefoton Technologies**.

---

## 1. Single Source of Truth: `version.json`

Seluruh versi rilis OpTerm (Desktop Windows, Linux, dan Android) dikelola **hanya dari satu file tunggal**:
```
version.json
```
Lokasi file: Berada di root direktori project (`./version.json`).

Contoh isi:
```json
{
  "desktop": "1.0.1-no-sync",
  "mobile": "1.0.1-no-sync",
  "linux": "1.0.1-no-sync"
}
```

---

## 2. Cara Mengubah Versi Aplikasi

Ketika ingin menaikkan versi (misal ke `1.0.2` atau `1.1.0-no-sync`):

1. **Ubah hanya di `version.json`**:
   Ganti nilai `"desktop"` (dan `"linux"` / `"mobile"`) sesuai versi yang diinginkan.
2. **Jalankan Sinkronisasi Otomatis**:
   ```bash
   npm run sync-version
   ```
   *(Skrip ini juga otomatis terpanggil setiap kali kamu menjalankan `npm run build` atau `npm run tauri build`).*

---

## 3. File yang Otomatis Tersinkronisasi

Skrip `scripts/sync-version.js` akan secara otomatis menyelaraskan versi ke seluruh file berikut:
- **`package.json`**: Field `"version"`.
- **`src-tauri/tauri.conf.json`**: Field `"version"`.
- **`src-tauri/Cargo.toml`**: Metadata `[package]` field `version`.
- **`src-tauri/installer.nsi`**: Variabel `VERSION`, `VERSIONWITHBUILD`, dan `OriginalFilename` installer NSIS Windows.
- **`LICENSE.txt` & `src-tauri/LICENSE.txt`**: Header versi Ketentuan Layanan (ToS) & Kebijakan Privasi.
- **`docs/TERMS_AND_PRIVACY.md`**: Dokumen ToS & Privacy Policy resmi.
- **Frontend Preferences / Settings**: Mengimpor langsung dari `version.json` via `src/version.ts`.

---

## 4. Format Penamaan Versi

- **Versi Standar**: `X.Y.Z` (misal: `1.0.1`).
- **Versi Offline / No-Sync**: `X.Y.Z-no-sync` (misal: `1.0.1-no-sync`).
  - Flag `-no-sync` menandakan build biner lokal murni tanpa modul cloud/P2P sync untuk privasi maksimal.
- Pada installer Windows (NSIS `VIProductVersion`), format angka murni `X.Y.Z.0` (misal: `1.0.1.0`) akan diekstrak otomatis agar memenuhi standar header PE Windows tanpa error.
