# Me2Mentor — backend Apps Script

Backend halaman `delfolks.org/mentor`. Proyek ini **terpisah** dari proyek Apps Script Sheet 09 (studi) dan dimiliki akun Google Del Folks, bukan akun pribadi. Datanya disimpan di spreadsheet rahasia milik akun itu.

| Berkas | Isi |
| --- | --- |
| `Me2Mentor.gs` | Seluruh backend: periksa login Google, simpan profil, antrean verifikasi, email, `setup()` |
| `appsscript.json` | Manifest: zona Asia/Jakarta, web app, izin yang dipakai |
| `../../tools/me2mentor-uji.js` | Uji tanpa Google: `node tools/me2mentor-uji.js` |

Halaman `/mentor?demo` memakai backend tiruan di peramban, jadi tampilannya bisa dicoba sebelum backend ini dipasang.

## Tahap 1: yang dikerjakan backend

- **Login:** halaman mengirim ID token dari tombol "Masuk dengan Google". Backend memeriksanya ke Google (`tokeninfo`): penerima token harus `GOOGLE_CLIENT_ID`, email harus terverifikasi, dan token belum kedaluwarsa. Izin yang diminta ke pengguna hanya nama, email, dan foto, jadi Google tidak mewajibkan verifikasi aplikasi.
- **Pendaftaran mentor** (`daftar`): validasi semua kolom, lalu status `menunggu`. Bila email dan tahun lulus ada di tab DaftarAlumni, status langsung `terverifikasi`. Verifikator angkatan itu dikabari lewat email; angkatan yang belum punya verifikator dikabarkan ke admin.
- **Verifikasi** (`antrean`, `verifikasi`): verifikator hanya melihat angkatannya sendiri dan tidak bisa memverifikasi dirinya; admin melihat semua. Pendaftar dikabari hasilnya lewat email, termasuk alasan bila ditolak.
- **Hapus akun** (`hapus`): baris Anggota dan Mentor dihapus. Log hanya menyimpan sidik email.
- **Pengaman:** teks yang diawali `= + - @` disimpan sebagai teks (bukan rumus), batas 30 perubahan per jam per akun, kunci tulis bersama (LockService).

## Tab di spreadsheet

| Tab | Kolom | Diisi oleh |
| --- | --- | --- |
| Anggota | email, nama, tahunLulus, status, dibuat, diperbarui, diverifikasiOleh, diverifikasiPada, alasanTolak | sistem |
| Mentor | email, kota, negara, zonaWaktu, pekerjaan, institusi, jalur, bidang, bisaBantu, kuota, ketersediaan (JSON), tampilFoto, foto, setujuKodeEtik, setujuPrivasi, diperbarui | sistem |
| Peran | email, peran (`admin` / `verifikator`), tahunLulus (untuk verifikator), nama, catatan | admin, manual |
| DaftarAlumni | email, tahunLulus, nama | admin, manual (opsional) |
| Log | waktu, pengguna, aksi, rincian | sistem |

Tahun lulus 2015 = Angkatan I. Satu orang bisa menjadi verifikator lebih dari satu angkatan (satu baris per angkatan).

## Pemasangan (sekali, sekitar satu jam)

1. **Akun Del Folks.** Buat Gmail baru untuk Del Folks, aktifkan verifikasi dua langkah, dan jadikan email admin kedua sebagai email pemulihan.
2. **Client ID untuk tombol Google.** Masuk ke [console.cloud.google.com](https://console.cloud.google.com) dengan akun Del Folks:
   - Buat proyek baru, misalnya "Del Folks".
   - Buka **Google Auth Platform**. Di **Branding**: nama aplikasi "Del Folks Me2Mentor", email dukungan = akun Del Folks, domain resmi `delfolks.org`. Di **Audience**: External, lalu **Publish app**.
   - Di **Clients → Create client**: jenis *Web application*, **Authorized JavaScript origins** `https://delfolks.org` (tambahkan `http://localhost:8000` bila ingin menguji di komputer sendiri). Salin **Client ID**.
3. **Proyek Apps Script.** Di [script.google.com](https://script.google.com) dengan akun Del Folks, buat proyek "Me2Mentor Del Folks".
   - Tempel isi `Me2Mentor.gs` ke berkas kode.
   - **Project Settings** → centang *Show "appsscript.json" manifest file in editor*, lalu tempel isi `appsscript.json`.
   - **Project Settings → Script Properties**: isi `GOOGLE_CLIENT_ID` (dari langkah 2) dan `ADMIN_EMAILS` (email Google pribadi para admin, dipisah koma).
4. **Jalankan `setup`.** Pilih fungsi `setup` lalu **Run**, dan izinkan akses yang diminta. Fungsi ini membuat spreadsheet "Me2Mentor Del Folks — data (rahasia)", kelima tab, baris admin di tab Peran, dan kalender "Del Folks Me2Mentor" untuk Tahap 2. Alamat spreadsheet muncul di **Execution log**. Aman dijalankan ulang.
5. **Deploy.** **Deploy → New deployment → Web app**. *Execute as*: Me (akun Del Folks). *Who has access*: Anyone. Salin URL yang berakhiran `/exec`.
6. **Sambungkan situs.** Di `assets/config.js`, isi `me2mentor.endpoint` dengan URL `/exec` dan `me2mentor.googleClientId` dengan Client ID, lalu commit. Begitu dua isian ini ada, halaman `/mentor` menampilkan tombol masuk Google; sebelum itu halaman hanya menampilkan tanggal buka.
7. **Verifikator.** Di tab Peran, tambahkan satu baris per verifikator: `email`, `verifikator`, `tahunLulus` angkatannya, `nama`.
8. **Daftar alumni (opsional).** Bila ada daftar email alumni per angkatan, isi tab DaftarAlumni supaya mereka lolos tanpa antre.
9. **Coba.** Buka `delfolks.org/mentor`, masuk, daftar sebagai mentor, lalu setujui dari akun verifikator atau admin.

Mengubah kode setelah ini: tempel versi baru, lalu **Deploy → Manage deployments → edit → Version: New version → Deploy**. URL `/exec` tetap sama.

## Script Properties

| Kunci | Wajib | Keterangan |
| --- | --- | --- |
| `GOOGLE_CLIENT_ID` | ya | Client ID jenis Web application |
| `ADMIN_EMAILS` | ya | Email admin, dipisah koma; ditulis ke tab Peran oleh `setup()` |
| `SPREADSHEET_ID` | otomatis | Diisi `setup()` |
| `CALENDAR_ID` | otomatis | Diisi `setup()`; dipakai Tahap 2 untuk undangan Meet |
| `PENDAFTARAN_AKTIF` | tidak | `tidak` = menutup pendaftaran baru; mentor lama tetap bisa mengubah profil |
| `SITUS_URL` | tidak | Bawaan `https://delfolks.org/mentor`, dipakai di email |
| `NAMA_PENGIRIM` | tidak | Bawaan `Del Folks Me2Mentor` |

## Batas yang perlu diingat

- Akun Gmail biasa bisa mengirim email ke 100 penerima per hari lewat Apps Script. Bila kuota habis, data tetap tersimpan dan kegagalannya dicatat di tab Log.
- Serah terima ke pengurus terpilih cukup dengan menyerahkan akun Del Folks: proyek, spreadsheet, dan kalender semuanya milik akun itu.
