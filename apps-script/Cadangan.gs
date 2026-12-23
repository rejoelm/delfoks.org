/**
 * CADANGAN OTOMATIS — Studi Alumni Del Folks
 * ------------------------------------------------------------
 * cadangkanHarian() berjalan setiap hari sekitar pukul 02.00 (trigger waktu) dan menyimpan:
 *   1. Salinan statis Sheet 09 (semua tab: Temuan, Dokumen, Config, Log Proses, Refleksi, ...)
 *   2. Salinan statis berkas 99 KUNCI IDENTITAS (data privat)
 *   3. data-publik.json: data yang sama persis dengan yang dibaca delfolks.org
 *   4. Satu salinan untuk setiap lembar temuan di 11 DIPROSES yang belum pernah dicadangkan
 *
 * Semua cadangan disimpan di folder CADANGAN DI DALAM 11 DIPROSES, supaya ikut akses terbatas
 * folder itu (data privat tidak boleh ikut terbuka seperti folder induk studi).
 *
 *   11 DIPROSES/CADANGAN/Harian/2026-12-19/   ← satu folder per hari
 *   11 DIPROSES/CADANGAN/Lembar/              ← salinan lembar temuan, satu kali per lembar
 *
 * Folder harian disimpan 30 hari. Yang lebih tua dibuang ke sampah, kecuali cadangan tanggal 1
 * setiap bulan, yang disimpan permanen.
 *
 * Pasang sekali: menu Del Folks → "Pasang cadangan harian" (atau jalankan pasangCadangan dari editor).
 * Memulihkan: buka salinan di folder harian, salin isi tab yang dibutuhkan ke Sheet 09.
 */

var CADANGAN_HARI_DISIMPAN = 30;

function pasangCadangan() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'cadangkanHarian') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('cadangkanHarian').timeBased().everyDays(1).atHour(2).create();
  var hasil = cadangkanHarian();
  try { SpreadsheetApp.getUi().alert('Cadangan harian terpasang (setiap hari sekitar pukul 02.00).\n\nCadangan pertama: ' + hasil); } catch (e) { }
  return hasil;
}

function cadangkanSekarang() {
  var hasil = cadangkanHarian();
  try { SpreadsheetApp.getUi().alert('Cadangan selesai: ' + hasil); } catch (e) { }
  return hasil;
}

function cadangkanHarian() {
  var mulai = Date.now();
  var cfg = getConfig_();
  var tz = Session.getScriptTimeZone();
  var hari = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  var jam = Utilities.formatDate(new Date(), tz, 'HHmm');
  var akar = folderCadangan_(cfg);
  var folderHari = subfolder_(subfolder_(akar, 'Harian'), hari);
  var catatan = [];

  try {
    // 1. Sheet 09
    salinStatis_(SpreadsheetApp.getActive(), '09 Lembar Kerja Riset — cadangan ' + hari + ' ' + jam, folderHari);
    catatan.push('Sheet 09');

    // 2. Berkas privat
    if (cfg.PRIVATE_SHEET_ID) {
      salinStatis_(SpreadsheetApp.openById(cfg.PRIVATE_SHEET_ID), '99 KUNCI IDENTITAS — cadangan ' + hari + ' ' + jam, folderHari);
      catatan.push('data privat');
    }

    // 3. Data publik yang dibaca situs
    folderHari.createFile('data-publik ' + hari + ' ' + jam + '.json', JSON.stringify(getPublicData_(cfg), null, 1), 'application/json');
    catatan.push('data-publik.json');

    // 4. Lembar temuan yang belum pernah dicadangkan
    var n = cadangkanLembar_(cfg, subfolder_(akar, 'Lembar'), mulai);
    catatan.push(n.baru + ' lembar baru' + (n.sisa ? ' (' + n.sisa + ' menunggu putaran berikutnya)' : ''));

    // 5. Bersihkan folder harian lama
    var dibuang = bersihkanCadanganLama_(subfolder_(akar, 'Harian'));
    if (dibuang) catatan.push(dibuang + ' folder harian lama dibuang');

    var pesan = catatan.join(', ');
    catatLog_('OK', pesan, folderHari);
    return pesan;
  } catch (err) {
    var p = 'Cadangan gagal setelah: ' + (catatan.join(', ') || '-') + '. Galat: ' + String(err && err.message || err);
    catatLog_('GAGAL', p, folderHari);
    throw err;
  }
}

// Salinan berupa nilai saja (rumus dibekukan), di spreadsheet baru tanpa skrip terikat.
function salinStatis_(sumber, nama, folder) {
  var baru = SpreadsheetApp.create(nama);
  DriveApp.getFileById(baru.getId()).moveTo(folder); // langsung ke folder terbatas, sebelum diisi
  var bawaan = baru.getSheets()[0];
  bawaan.setName('__kosong_' + Date.now()); // hindari bentrok dengan tab bernama "Sheet1"
  sumber.getSheets().forEach(function (sh) {
    var c = sh.copyTo(baru);
    c.setName(sh.getName());
    // Aturan validasi yang merujuk tab lain (mis. dropdown Sebab/Akibat ke tab Faktor Sebab-Akibat)
    // rusak di spreadsheet baru dan menolak nilai yang ditempel. Salinan statis tidak memerlukannya.
    c.getRange(1, 1, c.getMaxRows(), c.getMaxColumns()).clearDataValidations();
    var r = sh.getLastRow(), k = sh.getLastColumn();
    if (r > 0 && k > 0) c.getRange(1, 1, r, k).setValues(sh.getRange(1, 1, r, k).getValues());
  });
  baru.deleteSheet(bawaan);
  return baru;
}

function cadangkanLembar_(cfg, folderLembar, mulai) {
  var props = PropertiesService.getScriptProperties();
  var sudah = props.getProperties();
  var it = DriveApp.getFolderById(cfg.PROCESSED_FOLDER_ID).getFilesByType(MimeType.GOOGLE_DOCS);
  var baru = 0, sisa = 0;
  while (it.hasNext()) {
    var f = it.next();
    if (sudah['CAD_' + f.getId()]) continue;
    if (Date.now() - mulai > 4.5 * 60 * 1000) { sisa++; continue; } // batas waktu eksekusi 6 menit
    var salinan = f.makeCopy(f.getName(), folderLembar);
    props.setProperty('CAD_' + f.getId(), salinan.getId());
    baru++;
  }
  return { baru: baru, sisa: sisa };
}

function bersihkanCadanganLama_(folderHarian) {
  var batas = new Date(Date.now() - CADANGAN_HARI_DISIMPAN * 864e5);
  var it = folderHarian.getFolders(), n = 0;
  while (it.hasNext()) {
    var f = it.next(), nama = f.getName();
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(nama);
    if (!m || m[3] === '01') continue; // cadangan tanggal 1 disimpan permanen
    if (new Date(+m[1], +m[2] - 1, +m[3]) < batas) { f.setTrashed(true); n++; }
  }
  return n;
}

function folderCadangan_(cfg) {
  if (cfg.BACKUP_FOLDER_ID) {
    try { return DriveApp.getFolderById(cfg.BACKUP_FOLDER_ID); } catch (e) { }
  }
  var induk = DriveApp.getFolderById(cfg.PROCESSED_FOLDER_ID);
  var f = subfolder_(induk, 'CADANGAN');
  simpanConfig_('BACKUP_FOLDER_ID', f.getId(), 'Folder cadangan harian (di dalam 11 DIPROSES, akses terbatas). Dibuat otomatis.');
  return f;
}

function subfolder_(folder, nama) {
  var it = folder.getFoldersByName(nama);
  return it.hasNext() ? it.next() : folder.createFolder(nama);
}

function simpanConfig_(kunci, nilai, ket) {
  var sh = SpreadsheetApp.getActive().getSheetByName('Config');
  var rows = sh.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === kunci) { sh.getRange(i + 1, 2).setValue(nilai); return; }
  }
  sh.appendRow([kunci, nilai, ket || '']);
}

function catatLog_(status, pesan, folder) {
  SpreadsheetApp.getActive().getSheetByName('Log Proses')
    .appendRow([new Date(), folder.getId(), 'CADANGAN ' + folder.getName(), '', status, pesan]);
}
