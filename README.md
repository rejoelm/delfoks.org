# delfolks.org

Situs Del Folks (alumni SMA Unggul Del): beranda, tentang studi, dan dashboard progres studi alumni.

- Situs statis, GitHub Pages, tanpa build.
- `assets/config.js` — isi `endpoint` dengan URL Web app Apps Script (`.../exec`) setelah di-deploy.
- `dashboard.html?demo` menampilkan data contoh.

## Isian mandiri (`isi.html`)

Alumni bisa menulis sendiri jawaban enam pertanyaan studi. Alurnya:

1. `isi.html` mengirim jawaban ke `endpoint` (Apps Script, `doPost` di `apps-script/Isian.gs`).
2. Apps Script menyalin TEMPLATE Lembar Temuan ke folder **10 INBOX**, mengisi kelima tabelnya (jenis `Isian mandiri`, kode `M-…`), lalu langsung memprosesnya seperti lembar panitia: data privat ke berkas steward, temuan ke Sheet 09, lembar pindah ke **11 DIPROSES**.
3. Dashboard dan Meja Rapat membaca Sheet 09 seperti biasa.

Pemasangan: tempel `apps-script/Code.gs` dan `apps-script/Isian.gs` ke proyek Apps Script Sheet 09, lalu **Deploy → Manage deployments → edit deployment yang ada → Version: New version → Deploy**. URL `/exec` tetap sama, jadi `config.js` tidak perlu diubah. Selama server belum diperbarui, halaman menampilkan pemberitahuan dan menyimpan isian sebagai draf.

Pengaturan opsional di tab Config: `MANDIRI_AKTIF` (ya/tidak), `MANDIRI_TINJAU` (ya = lembar diberi awalan `TINJAU_` dan menunggu steward menghapus awalan itu), `MANDIRI_MAKS_PER_JAM` (bawaan 20), `TARGET_MANDIRI`.
