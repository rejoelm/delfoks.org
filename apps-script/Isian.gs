/**
 * ISIAN MANDIRI — formulir di delfolks.org/isi.html
 * ------------------------------------------------------------
 * Pengunjung mengisi formulir di situs → doPost() menerima jawabannya →
 *   1. menyalin TEMPLATE Lembar Temuan ke folder 10 INBOX dan mengisi kelima tabelnya
 *   2. langsung memproses lembar itu dengan prosesSatuDokumen_() (sama seperti lembar panitia)
 *      lalu memindahkannya ke 11 DIPROSES; dashboard ikut berubah
 *   Bila pemrosesan langsung gagal, lembar tetap di INBOX dan diambil prosesInbox() 15 menit kemudian.
 *
 * Pengaturan opsional di tab Config (kolom A kunci, kolom B nilai):
 *   MANDIRI_AKTIF        ya / tidak   (bawaan: ya)   matikan formulir tanpa mengubah situs
 *   MANDIRI_TINJAU       ya / tidak   (bawaan: tidak) "ya" = lembar diberi nama TINJAU_… dan
 *                                     menunggu steward menghapus awalan itu sebelum diproses
 *   MANDIRI_MAKS_PER_JAM angka        (bawaan: 20)   batas kiriman per jam untuk seluruh situs
 *   TEMPLATE_DOC_ID      ID dokumen   (bawaan: TEMPLATE di folder 00)
 *   TARGET_MANDIRI       angka        (disarankan)   target lembar isian mandiri; garis target di dashboard
 */

var TEMPLATE_DOC_ID_BAWAAN = '1Y9wgHWMA0dxu1LWhWinGNFkWORajpbCxanOga-KFtIA';
var JENIS_MANDIRI = 'Isian mandiri';

var PILIHAN = {
  regional: ['Sumut', 'Sumsel-Jabodetabek', 'Bandung', 'Jateng-DIY', 'Jatim-Indonesia Timur', 'Luar Negeri'],
  keterlibatan: ['aktif', 'pernah aktif', 'pasif'],
  sikap: ['mendukung', 'kritis', 'tidak peduli', 'belum tahu'],
  perasaan: ['antusias', 'kecewa', 'masa bodoh', 'campur', 'hati-hati'],
  kesediaan: ['pengurus pusat', 'pengurus regional', 'perwakilan regional', 'donatur', 'relawan', 'anggota saja', 'belum tahu'],
  struktur: ['sangat cocok', 'cocok dengan catatan', 'terlalu rumit', 'kurang cocok', 'tidak tahu'],
  iuran: ['setuju wajib', 'setuju bersyarat', 'lebih baik sukarela', 'tolak', 'tidak tahu']
};

var RQ_KODE = { RQ1: 'MAKNA', RQ2: 'HAMBATAN', RQ3: 'HARAPAN', RQ4: 'STRUKTUR', RQ5: 'KEPERCAYAAN', RQ6: 'KESEDIAAN' };

function doPost(e) {
  try {
    var cfg = getConfig_();
    var aktif = !/^tidak$/i.test(String(cfg.MANDIRI_AKTIF || '').trim());
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    // Halaman isi.html mengirim {ping:true} saat dibuka untuk mengecek formulir sudah aktif
    if (d.ping) return jawab_({ ok: true, aktif: aktif });
    if (!aktif) {
      return jawab_({ ok: false, pesan: 'Formulir sedang ditutup. Hubungi narahubung studi untuk ikut bersuara.' });
    }

    // --- penyaring robot: kolom jebakan harus kosong, pengisian minimal 20 detik ---
    if (d.situs) return jawab_({ ok: true, kode: '', status: 'diterima' });
    if (!(Number(d.durasiIsi) >= 20000)) {
      return jawab_({ ok: false, pesan: 'Pengiriman terlalu cepat. Tunggu sebentar, lalu kirim lagi.' });
    }

    var v = validasiIsian_(d);
    if (v.galat.length) return jawab_({ ok: false, pesan: v.galat.join(' '), kolom: v.kolom });

    // --- batas kiriman per jam dan penolakan kiriman ganda ---
    var cache = CacheService.getScriptCache();
    var jamKey = 'mandiri_' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHH');
    var maks = Number(cfg.MANDIRI_MAKS_PER_JAM || 20);
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) return jawab_({ ok: false, pesan: 'Server sedang sibuk. Coba kirim lagi sebentar lagi.' });
    var hasil;
    try {
      var n = Number(cache.get(jamKey) || 0);
      if (n >= maks) return jawab_({ ok: false, pesan: 'Kiriman jam ini sudah mencapai batas. Coba lagi satu jam lagi; isian Anda tetap tersimpan di peramban.' });
      var sidik = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify(v.data.jawaban)));
      if (cache.get('sidik_' + sidik)) return jawab_({ ok: false, pesan: 'Jawaban yang sama sudah kami terima sebelumnya.' });

      var tinjau = /^ya$/i.test(String(cfg.MANDIRI_TINJAU || '').trim());
      var file = buatLembarMandiri_(v.data, cfg, tinjau);
      cache.put(jamKey, String(n + 1), 3700);
      cache.put('sidik_' + sidik, '1', 21600);

      if (tinjau) {
        log_(file, '', 'MENUNGGU', 'Isian mandiri menunggu tinjauan steward');
        hasil = { ok: true, kode: '', status: 'menunggu' };
      } else {
        try {
          var h = prosesSatuDokumen_(file, cfg);
          file.moveTo(DriveApp.getFolderById(cfg.PROCESSED_FOLDER_ID));
          log_(file, h.kode, 'OK', h.jumlahTemuan + ' temuan (isian mandiri)');
          hasil = { ok: true, kode: h.kode, status: 'tampil' };
        } catch (err) {
          // Lembar tetap di INBOX; prosesInbox() akan mencoba lagi pada putaran berikutnya.
          log_(file, '', 'GAGAL', 'Isian mandiri: ' + String(err && err.message || err));
          hasil = { ok: true, kode: '', status: 'antre' };
        }
      }
    } finally {
      lock.releaseLock();
    }
    return jawab_(hasil);
  } catch (err) {
    return jawab_({ ok: false, pesan: 'Jawaban belum tersimpan karena galat di server. Coba kirim lagi; bila terulang, hubungi narahubung.' });
  }
}

function jawab_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Bersihkan teks bebas: buang karakter kendali, rapikan spasi, batasi panjang.
// " / " diganti "/" supaya tidak dianggap teks petunjuk oleh hapusPetunjuk_().
function teks_(s, maks) {
  s = String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  s = s.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  s = s.replace(/\s\/\s/g, '/');
  return s.length > maks ? s.slice(0, maks) : s;
}

function pilihanSah_(nilai, daftar) {
  nilai = String(nilai || '').trim().toLowerCase();
  for (var i = 0; i < daftar.length; i++) if (daftar[i].toLowerCase() === nilai) return daftar[i];
  return '';
}

function rentangAngkatan_(tahunLulus) {
  var y = Number(tahunLulus);
  var kini = new Date().getFullYear();
  if (!(y >= 2015 && y <= kini)) return '';
  var a = 2014 + 3 * Math.floor((y - 2014) / 3);
  return a + '-' + (a + 2);
}

function validasiIsian_(d) {
  var galat = [], kolom = [];
  var out = {
    angkatan: rentangAngkatan_(d.tahunLulus),
    regional: pilihanSah_(d.regional, PILIHAN.regional),
    keterlibatan: pilihanSah_(d.keterlibatan, PILIHAN.keterlibatan),
    sikap: pilihanSah_(d.sikap, PILIHAN.sikap),
    perasaan: pilihanSah_(d.perasaan, PILIHAN.perasaan),
    kesediaan: pilihanSah_(d.kesediaan, PILIHAN.kesediaan),
    struktur: pilihanSah_(d.struktur, PILIHAN.struktur),
    iuran: pilihanSah_(d.iuran, PILIHAN.iuran),
    tigaHal: teks_(d.tigaHal, 600),
    harusDiubah: teks_(d.harusDiubah, 600),
    nama: teks_(d.nama, 120),
    kontak: teks_(d.kontak, 160),
    jawaban: {}
  };
  if (!out.angkatan) { galat.push('Pilih tahun lulus.'); kolom.push('tahunLulus'); }
  if (!out.regional) { galat.push('Pilih regional tempat Anda tinggal sekarang.'); kolom.push('regional'); }
  var terisi = 0;
  Object.keys(RQ_KODE).forEach(function (rq) {
    var t = teks_(d.jawaban && d.jawaban[rq], 1500);
    if (t) { out.jawaban[rq] = t; if (t.length >= 15) terisi++; }
  });
  if (!terisi) { galat.push('Jawab minimal satu pertanyaan dengan satu-dua kalimat.'); kolom.push('RQ1'); }
  if (d.setuju !== true) { galat.push('Centang persetujuan sebelum mengirim.'); kolom.push('setuju'); }
  return { galat: galat, kolom: kolom, data: out };
}

// Tema = beberapa kata pertama jawaban, sebagai judul sementara sampai tim mengodenya.
function temaDari_(t) {
  var kalimat = t.split(/[.!?;\n]/)[0] || t;
  var kata = kalimat.replace(/[.!?;,:]+$/, '').split(/\s+/);
  return kata.length > 7 ? kata.slice(0, 6).join(' ') + '…' : kata.join(' ');
}

function cariTabel_(body) {
  var found = {};
  body.getTables().forEach(function (t) {
    if (!t.getNumRows()) return;
    var head = clean_(t.getCell(0, 0).getText()).toUpperCase();
    for (var k in LABEL) if (head.indexOf(LABEL[k]) === 0) found[k] = t;
  });
  return found;
}

// Isi sel nilai (kolom kanan) pada baris yang labelnya memuat potongan teks.
function isiKV_(table, potongan, nilai) {
  for (var r = 1; r < table.getNumRows(); r++) {
    var row = table.getRow(r);
    if (row.getNumCells() < 2) continue;
    if (clean_(row.getCell(0).getText()).toLowerCase().indexOf(potongan) !== -1) {
      row.getCell(1).setText(nilai || '');
      return;
    }
  }
}

function buatLembarMandiri_(d, cfg, tinjau) {
  var tz = Session.getScriptTimeZone();
  var kini = new Date();
  var nama = (tinjau ? 'TINJAU_' : '') + 'Temuan_MANDIRI_' + Utilities.formatDate(kini, tz, 'yyyy-MM-dd_HHmmss');
  var inbox = DriveApp.getFolderById(cfg.INBOX_FOLDER_ID);
  var file = DriveApp.getFileById(cfg.TEMPLATE_DOC_ID || TEMPLATE_DOC_ID_BAWAAN).makeCopy(nama, inbox);
  var doc = DocumentApp.openById(file.getId());
  var body = doc.getBody();

  var cara = body.findText('Cara pakai');
  if (cara) {
    cara.getElement().getParent().asParagraph().setText(
      'Lembar ini dibuat otomatis dari formulir isian mandiri di delfolks.org/isi.html pada ' +
      Utilities.formatDate(kini, tz, 'd MMM yyyy HH:mm') + '. Isinya ditulis sendiri oleh alumni; kolom makna dan refleksi sengaja kosong sampai tim studi mengodenya.');
  }

  var t = cariTabel_(body);
  if (!t.META || !t.TEMUAN) throw new Error('Template tidak memuat tabel METADATA/TEMUAN.');

  if (t.PRIVAT) {
    isiKV_(t.PRIVAT, 'nama informan', d.nama);
    isiKV_(t.PRIVAT, 'kontak', d.kontak);
    isiKV_(t.PRIVAT, 'pewawancara', '');
    isiKV_(t.PRIVAT, 'orang kedua', '');
  }

  isiKV_(t.META, 'jenis kegiatan', JENIS_MANDIRI);
  isiKV_(t.META, 'tanggal', Utilities.formatDate(kini, tz, 'yyyy-MM-dd'));
  isiKV_(t.META, 'angkatan', d.angkatan);
  isiKV_(t.META, 'regional', d.regional);
  isiKV_(t.META, 'tingkat keterlibatan', d.keterlibatan);
  isiKV_(t.META, 'sikap awal', d.sikap);
  isiKV_(t.META, 'durasi', '');
  isiKV_(t.META, 'format data', 'isian tertulis');
  isiKV_(t.META, 'persetujuan', 'ya');
  isiKV_(t.META, 'inisial', '');

  // TEMUAN: pakai baris data pertama template sebagai cetakan, hapus baris contoh, tambah satu baris per jawaban
  var tt = t.TEMUAN;
  var cetakan = tt.getRow(2).copy();
  for (var r = tt.getNumRows() - 1; r >= 2; r--) tt.removeRow(r);
  Object.keys(RQ_KODE).forEach(function (rq) {
    var jawab = d.jawaban[rq];
    if (!jawab) return;
    var row = tt.appendTableRow(cetakan.copy());
    var isi = [rq, temaDari_(jawab), jawab, '', RQ_KODE[rq]];
    for (var c = 0; c < 5 && c < row.getNumCells(); c++) row.getCell(c).setText(isi[c]);
  });

  if (t.RINGKASAN) {
    isiKV_(t.RINGKASAN, 'tiga hal', d.tigaHal);
    isiKV_(t.RINGKASAN, 'perasaan dominan', d.perasaan);
    isiKV_(t.RINGKASAN, 'mengejutkan', '');
    isiKV_(t.RINGKASAN, 'harus diubah', d.harusDiubah);
    isiKV_(t.RINGKASAN, 'kesediaan', d.kesediaan);
    isiKV_(t.RINGKASAN, 'penilaian struktur', d.struktur);
    isiKV_(t.RINGKASAN, 'sikap iuran', d.iuran);
  }
  if (t.REFLEKSI) {
    isiKV_(t.REFLEKSI, 'mewarnai', '');
    isiKV_(t.REFLEKSI, 'tema baru', '');
    isiKV_(t.REFLEKSI, 'siapa lagi', '');
  }

  doc.saveAndClose();
  return file;
}
