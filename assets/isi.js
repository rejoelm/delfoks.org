/* Isi Suara — formulir isian mandiri.
   Mengirim JSON ke Apps Script (doPost di Isian.gs) yang membuat lembar temuan di 10 INBOX,
   memprosesnya ke 11 DIPROSES, dan menambah baris di Sheet 09 yang dibaca dashboard. */
(function () {
  'use strict';
  var CFG = window.DELFOLKS || {};
  var form = document.getElementById('isian');
  var $ = function (id) { return document.getElementById(id); };
  var DRAF = 'delfolks-isi-draf';
  var mulai = Date.now();
  var ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];

  // --- tahun lulus: 2015 = Angkatan I ---
  var sel = $('tahunLulus');
  for (var y = new Date().getFullYear(); y >= 2015; y--) {
    var o = document.createElement('option');
    o.value = String(y);
    o.textContent = y + ' · Angkatan ' + (ROMAWI[y - 2015] || (y - 2014));
    sel.appendChild(o);
  }

  // --- kelompok pilihan (radio) dari data-opts ---
  Array.prototype.forEach.call(document.querySelectorAll('.opsi'), function (box) {
    var name = box.getAttribute('data-name');
    box.setAttribute('role', 'radiogroup');
    box.getAttribute('data-opts').split('|').forEach(function (v, i) {
      var id = name + '-' + i;
      var lab = document.createElement('label');
      lab.className = 'pil';
      lab.setAttribute('for', id);
      lab.innerHTML = '<input type="radio" name="' + name + '" id="' + id + '"><span></span>';
      lab.querySelector('input').value = v;
      lab.querySelector('span').textContent = v;
      box.appendChild(lab);
    });
  });

  if (CFG.adart) { var la = $('link-adart'); la.href = CFG.adart; la.textContent = 'Google Dokumen draft AD/ART'; la.target = '_blank'; la.rel = 'noopener'; }

  // --- draf tersimpan di peramban ini saja ---
  function kumpul() {
    var fd = new FormData(form), d = { jawaban: {} };
    fd.forEach(function (v, k) {
      if (/^RQ\d$/.test(k)) d.jawaban[k] = String(v);
      else d[k] = String(v);
    });
    d.setuju = $('setuju').checked;
    return d;
  }
  function simpanDraf() {
    try {
      var d = kumpul(); delete d.situs; d._mulai = mulai;
      localStorage.setItem(DRAF, JSON.stringify(d));
      $('draf').textContent = 'Draf tersimpan di peramban ini.';
    } catch (e) { /* penyimpanan tidak tersedia: abaikan */ }
  }
  function pulihkanDraf() {
    var d;
    try { d = JSON.parse(localStorage.getItem(DRAF) || 'null'); } catch (e) { d = null; }
    if (!d) return;
    if (d._mulai && d._mulai < mulai) mulai = d._mulai;
    Object.keys(d).forEach(function (k) {
      if (k === 'jawaban') { Object.keys(d.jawaban).forEach(function (rq) { if ($(rq)) $(rq).value = d.jawaban[rq]; }); return; }
      if (k === 'setuju' || k === '_mulai') return;
      var el = form.elements[k];
      if (!el) return;
      if (el instanceof RadioNodeList || (el.length && el[0] && el[0].type === 'radio')) {
        Array.prototype.forEach.call(el, function (r) { r.checked = r.value === d[k]; });
      } else el.value = d[k];
    });
    $('draf').textContent = 'Melanjutkan draf yang tersimpan di peramban ini.';
  }
  pulihkanDraf();
  var tunda;
  form.addEventListener('input', function () { clearTimeout(tunda); tunda = setTimeout(simpanDraf, 600); });
  form.addEventListener('change', function (e) { if (e.target.name) bersihkanGalat(e.target.name === 'setuju' ? 'setuju' : (/^RQ/.test(e.target.name) ? 'RQ1' : e.target.name)); });

  // --- galat per kolom ---
  var PESAN = {
    tahunLulus: 'Pilih tahun lulus.',
    regional: 'Pilih regional tempat Anda tinggal sekarang.',
    RQ1: 'Jawab minimal satu pertanyaan dengan satu-dua kalimat (paling sedikit 15 huruf).',
    setuju: 'Centang persetujuan supaya jawaban bisa dipakai.'
  };
  var FOKUS = { tahunLulus: 'tahunLulus', regional: 'regional-0', RQ1: 'RQ1', setuju: 'setuju' };
  function tandai(kolom, pesan) {
    var e = $('e-' + kolom);
    e.textContent = pesan || PESAN[kolom]; e.hidden = false;
    $('k-' + kolom).classList.add('salah');
    var f = $(FOKUS[kolom]); if (f) f.setAttribute('aria-invalid', 'true');
  }
  function bersihkanGalat(kolom) {
    var e = $('e-' + kolom); if (!e) return;
    e.hidden = true; e.textContent = '';
    $('k-' + kolom).classList.remove('salah');
    var f = $(FOKUS[kolom]); if (f) f.removeAttribute('aria-invalid');
  }
  function periksa(d) {
    var salah = [];
    if (!d.tahunLulus) salah.push('tahunLulus');
    if (!d.regional) salah.push('regional');
    var ada = Object.keys(d.jawaban).some(function (k) { return d.jawaban[k].trim().length >= 15; });
    if (!ada) salah.push('RQ1');
    if (!d.setuju) salah.push('setuju');
    return salah;
  }
  // RQ1 di sini mewakili seluruh blok enam pertanyaan; fokus ke kotak pertama yang kosong
  function fokusPertama(salah) {
    var k = salah[0], id = FOKUS[k];
    if (k === 'RQ1') { for (var i = 1; i <= 6; i++) { if ($('RQ' + i).value.trim().length < 15) { id = 'RQ' + i; break; } } }
    var el = $(id); if (el) { el.focus(); }
  }

  var galatUmum = $('hasil-galat');
  function tampilGalatUmum(p) { galatUmum.textContent = p; galatUmum.hidden = false; }

  // Cek server: Apps Script lama (tanpa doPost) membalas halaman HTML, bukan JSON
  var siap = null;
  var PESAN_TUTUP = 'Formulir belum bisa menerima jawaban. Isian Anda tetap tersimpan sebagai draf di peramban ini; coba lagi nanti atau hubungi narahubung di halaman Studi.';
  function tutup(p) { var t = $('tutup'); t.textContent = p || PESAN_TUTUP; t.hidden = false; }
  if (!CFG.endpoint) { siap = false; tutup(); }
  else {
    fetch(CFG.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: '{"ping":true}', redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        siap = !!(res && res.ok && res.aktif);
        if (!siap) tutup(res && res.ok && res.aktif === false ? 'Formulir sedang ditutup oleh tim studi. Hubungi narahubung di halaman Studi untuk ikut bersuara.' : null);
      })
      .catch(function () { siap = false; tutup(); });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    galatUmum.hidden = true;
    ['tahunLulus', 'regional', 'RQ1', 'setuju'].forEach(bersihkanGalat);
    var d = kumpul();
    var salah = periksa(d);
    if (salah.length) { salah.forEach(function (k) { tandai(k); }); fokusPertama(salah); return; }
    if (siap === false) { tampilGalatUmum(PESAN_TUTUP); return; }

    d.durasiIsi = Date.now() - mulai;
    var btn = $('tombol');
    btn.disabled = true; btn.textContent = 'Mengirim…';
    fetch(CFG.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d), redirect: 'follow' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json().catch(function () { return { ok: false, pesan: PESAN_TUTUP }; });
      })
      .then(function (res) {
        if (!res.ok) {
          (res.kolom || []).forEach(function (k) { if ($('e-' + k)) tandai(k); });
          tampilGalatUmum(res.pesan || 'Jawaban belum tersimpan. Periksa isian lalu kirim lagi.');
          if (res.kolom && res.kolom.length) fokusPertama(res.kolom); else { galatUmum.setAttribute('tabindex', '-1'); galatUmum.focus(); }
          return;
        }
        try { localStorage.removeItem(DRAF); } catch (e) { }
        var p = $('terima-p');
        if (res.status === 'tampil' && res.kode) {
          p.innerHTML = 'Jawaban Anda tercatat sebagai lembar <code></code> dan sudah tampil di dashboard. Kode ini tidak memuat nama; simpan kalau ingin mencari kutipan Anda nanti.';
          p.querySelector('code').textContent = res.kode;
        } else if (res.status === 'menunggu') {
          p.textContent = 'Jawaban Anda tersimpan dan akan tampil di dashboard setelah ditinjau tim studi, biasanya dalam satu-dua hari.';
        } else {
          p.textContent = 'Jawaban Anda tersimpan dan akan tampil di dashboard dalam 15–20 menit.';
        }
        form.hidden = true;
        var s = $('terima'); s.hidden = false; s.focus();
        window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      })
      .catch(function () {
        tampilGalatUmum('Jawaban belum terkirim. Periksa koneksi internet lalu tekan Kirim lagi; isian Anda tetap tersimpan di peramban ini.');
      })
      .then(function () { btn.disabled = false; btn.textContent = 'Kirim jawaban'; });
  });
})();
