# delfolks.org

Situs Del Folks (alumni SMA Unggul Del): beranda, tentang studi, dan dashboard progres studi alumni.

- Situs statis, GitHub Pages, tanpa build.
- `assets/config.js` — isi `endpoint` dengan URL Web app Apps Script (`.../exec`) setelah di-deploy.
- `dashboard.html?demo` menampilkan data contoh.
- Dashboard memuat dua panel dari `assets/suara.js`, tepat di bawah "Cakupan suara":
  - **Peta suara menurut nada**: satu titik = satu lembar, dikelompokkan menurut kolom `perasaan`. Kaitan = dua lembar memakai kata kunci yang sama (tiap lembar menyimpan 3 kaitan terkuatnya); pita antarkelompok = jumlah kaitan di antara dua kelompok. Frasa = 2–3 kata berurutan yang dipakai minimal dua lembar; frasa yang hanya mengulang kalimat pertanyaan dibuang. Daftar kata umum (`STOP`), kata fungsi (`FUNG`) dan padanan kata (`PETA`) ada di awal berkas itu dan boleh ditambah.
  - **Suara per pertanyaan**: tiap RQ dengan frasa/kata yang paling sering disebut, jawaban dari situs di kiri dan temuan wawancara di kanan. Panel ini menggantikan "Temuan terbaru".
  - Semuanya dihitung di peramban dari data publik yang sama; tidak ada kolom baru di Sheet 09.
- Beranda menampilkan data langsung dari Apps Script; bila Google tidak terjangkau, beranda memakai salinan tersimpan di `index.html` (blok `site-data`). Salinan itu diperbarui setiap hari pukul 04.41 WIB oleh `.github/workflows/data-beranda.yml`, yang menjalankan `tools/data-beranda.js` (bisa juga dijalankan manual dari tab Actions → "Perbarui data beranda" → Run workflow). Salinan hanya memuat kolom yang dibaca beranda; kutipan tidak ikut, hanya frasa yang sudah dihitung.
- Daftar tema di beranda dan tema per regional adalah frasa 2–3 kata yang dipakai bersama oleh paling banyak lembar, dihitung dengan `DFSuara.frasaTeratas` di `assets/suara.js` (aturan yang sama dengan peta suara di dashboard, tanpa jawaban kosong seperti "belum terpikirkan").
- Meja Rapat (`/meja`) memuat bagian **Akar masalah menurut alumni** di bawah meja kartu, dari `assets/sebab.js` dan `assets/sebab.css` (semua kelas berawalan `sa-`):
  - Peta alir sebab → akibat, rincian kutipan, daftar akar atau perantara, dan tabel semua tautan. Tebal pita = jumlah lembar yang menyebut tautan itu.
  - Datanya salinan, bukan data langsung: `assets/data/sebab-tautan.json` (satu baris per tautan: `id` temuan, `lembar`, sebab `s`, akibat `a`, dasar `d`) dan `assets/data/sebab-temuan.json` (kutipan publik tiap temuan). Sumbernya tab "Kode Sebab-Akibat" di Sheet 09. Setelah panitia meninjau kode, ganti kedua berkas itu, ubah tanggal "Data per" di `meja.html`, dan naikkan `?v=` pada berkas data di `assets/sebab.js`.
  - Daftar faktor (nama, nama pendek, jenis, kelompok, arti) ada di awal `assets/sebab.js` dan harus sama dengan tab "Faktor Sebab-Akibat".
- Galeri (`/galeri`) berisi foto dan rekap singkat tiap kumpul alumni. Halamannya statis (`galeri.html`, `assets/galeri.css`, `assets/galeri.js`); foto ada di `assets/galeri/` dalam dua ukuran, `<tanggal>-<kota>-NN-640.jpg` dan `-1600.jpg`, tanpa data EXIF/lokasi. Untuk menambah pertemuan: siapkan kedua ukuran foto, lalu salin satu blok `<article class="g-acara">` dan sesuaikan tanggal, rekap, teks alt, dan jumlah foto (`data-n`). Rekap ditulis tanpa nama orang.

## Me2Mentor (`/mentor`)

Pertemuan mentor–mentee alumni ("Kopi 30 Menit") lewat Google Meet. Tahap 1 (dibuka 4 Januari 2027) hanya pendaftaran mentor: masuk dengan Google, isi profil dan jadwal ketersediaan, lalu diverifikasi perwakilan angkatan. Pencocokan, Papan Kebutuhan, dan undangan Meet menyusul di Tahap 2 (pilot 1 Februari 2027).

- Halaman: `mentor.html`, `assets/mentor.js`, `assets/mentor.css` (kelas berawalan `mm-`; formulir memakai gaya `.isi`).
- Backend: proyek Apps Script **terpisah** milik akun Del Folks, `apps-script/me2mentor/`. Langkah pemasangannya ada di `apps-script/me2mentor/README.md`.
- Sambungan: `me2mentor.endpoint` dan `me2mentor.googleClientId` di `assets/config.js`. Selama keduanya kosong, halaman hanya menampilkan tanggal buka.
- `/mentor?demo` menampilkan contoh tampilan dengan backend tiruan di peramban; tidak ada data yang dikirim.
- Uji backend tanpa Google: `node tools/me2mentor-uji.js`.

## Isian mandiri (`/isi`)

Alumni bisa menulis sendiri jawaban enam pertanyaan studi. Alurnya:

1. `/isi` mengirim jawaban ke `endpoint` (Apps Script, `doPost` di `apps-script/Isian.gs`).
2. Apps Script menyalin TEMPLATE Lembar Temuan ke folder **10 INBOX**, mengisi kelima tabelnya (jenis `Isian mandiri`, kode `M-…`), lalu langsung memprosesnya seperti lembar panitia: data privat ke berkas steward, temuan ke Sheet 09, lembar pindah ke **11 DIPROSES**.
3. Dashboard dan Meja Rapat membaca Sheet 09 seperti biasa.

Pemasangan: tempel `apps-script/Code.gs` dan `apps-script/Isian.gs` ke proyek Apps Script Sheet 09, lalu **Deploy → Manage deployments → edit deployment yang ada → Version: New version → Deploy**. URL `/exec` tetap sama, jadi `config.js` tidak perlu diubah. Selama server belum diperbarui, halaman menampilkan pemberitahuan dan menyimpan isian sebagai draf.

Pengaturan opsional di tab Config: `MANDIRI_AKTIF` (ya/tidak), `MANDIRI_TINJAU` (ya = lembar diberi awalan `TINJAU_` dan menunggu steward menghapus awalan itu), `MANDIRI_MAKS_PER_JAM` (bawaan 20), `TARGET_MANDIRI`.

## Cadangan otomatis (`apps-script/Cadangan.gs`)

Setiap hari sekitar pukul 02.00, `cadangkanHarian()` menyimpan ke `11 DIPROSES/CADANGAN/Harian/<tanggal>/`: salinan statis Sheet 09 (semua tab), salinan berkas 99 KUNCI IDENTITAS, dan `data-publik.json` (data yang dibaca situs). Setiap lembar temuan di 11 DIPROSES juga disalin sekali ke `CADANGAN/Lembar/`. Folder harian disimpan 30 hari; cadangan tanggal 1 tiap bulan disimpan permanen. Hasil setiap putaran tercatat di tab Log Proses dengan nama `CADANGAN <tanggal>`.

Menu Sheet 09 → Del Folks: **Cadangkan sekarang** dan **Pasang cadangan harian**.
