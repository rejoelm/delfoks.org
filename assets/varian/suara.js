/* HARNESS VARIAN (sementara) — "Ringkasan setiap suara" di dashboard.
   Dimuat hanya bila alamat memuat ?__variant=…  Dihapus setelah satu susunan dipilih.
   dashboard.js menyiapkan <div id="suara-slot"> dan mengirim data lewat window.__DF_LAST + event df:render. */
(function () {
  'use strict';

  var GROUP = 'Susunan';
  var VARIANTS = [
    { id: 'kartu', nama: 'Kartu per suara' },
    { id: 'pertanyaan', nama: 'Per pertanyaan' },
    { id: 'tabel', nama: 'Tabel ringkas' }
  ];
  var RQS = ['RQ1', 'RQ2', 'RQ3', 'RQ4', 'RQ5', 'RQ6'];
  var CHEV = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 3.5 4.5 4.5L6 12.5"/></svg>';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (n) { return new Intl.NumberFormat('id-ID').format(n); };
  var bersih = function (s) { s = String(s == null ? '' : s).trim(); return /^[.\-–—\s]*$/.test(s) ? '' : s; };

  var P = null, SUARA = [], stage = null, page = null;
  var sempit = function () { return window.matchMedia('(max-width: 760px)').matches; };

  // ---------- pemilih ----------
  function aktif() {
    var m = /[?&]__variant=([^&#]*)/.exec(location.search), id = m ? decodeURIComponent(m[1]) : '';
    return VARIANTS.some(function (v) { return v.id === id; }) ? id : VARIANTS[0].id;
  }
  function setAktif(id) {
    if (id === aktif()) return;
    var u = new URL(location.href); u.searchParams.set('__variant', id);
    history.replaceState(null, '', u.pathname + u.search + u.hash);
    sinkron(); gambar();
  }
  function sinkron() {
    if (!page) return;
    var a = aktif(), list = page.querySelector('.variant-picker');
    Array.prototype.forEach.call(list.querySelectorAll('button'), function (b) {
      var on = b.getAttribute('data-variant') === a;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) { // gulir di dalam daftar saja, posisi halaman tidak berubah
        if (b.offsetTop < list.scrollTop) list.scrollTop = b.offsetTop - 6;
        else if (b.offsetTop + b.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = b.offsetTop + b.offsetHeight - list.clientHeight + 6;
      }
    });
    page.querySelector('.variant-picker-select select').value = a;
  }
  function pasang(slot) {
    var a = aktif();
    slot.innerHTML =
      '<div class="variant-page"><div class="variant-layout">' +
      '<nav class="variant-picker" aria-label="Varian">' +
        '<div class="variant-picker-group" role="group" aria-labelledby="variants-susunan">' +
          '<span class="variant-picker-heading" id="variants-susunan"><svg aria-hidden="true" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v4a3 3 0 0 0 3 3h7"/><path d="m10 7 3 3-3 3"/></svg>' + GROUP + '</span>' +
          VARIANTS.map(function (v) { return '<button type="button" data-variant="' + v.id + '" aria-pressed="' + (v.id === a) + '">' + esc(v.nama) + '</button>'; }).join('') +
        '</div></nav>' +
      '<div class="variant-picker-select"><select aria-label="Varian"><optgroup label="' + GROUP + '">' +
        VARIANTS.map(function (v) { return '<option value="' + v.id + '"' + (v.id === a ? ' selected' : '') + '>' + esc(v.nama) + '</option>'; }).join('') +
      '</optgroup></select><svg aria-hidden="true" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 4 4 4-4"/></svg></div>' +
      '<div class="variant-stage"></div></div></div>';
    page = slot.querySelector('.variant-page');
    stage = slot.querySelector('.variant-stage');
    page.querySelector('.variant-picker').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-variant]'); if (b) setAktif(b.getAttribute('data-variant'));
    });
    page.querySelector('select').addEventListener('change', function (e) { setAktif(e.target.value); });
    stage.addEventListener('click', klik);
    if (document.documentElement.getAttribute('data-picker-off')) page.classList.add('picker-off');
  }
  document.addEventListener('keydown', function (e) {
    if (!page || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    var i = VARIANTS.map(function (v) { return v.id; }).indexOf(aktif());
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); setAktif(VARIANTS[(i + 1) % VARIANTS.length].id); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); setAktif(VARIANTS[(i - 1 + VARIANTS.length) % VARIANTS.length].id); }
    else if (e.key === 'h' || e.key === 'H') {
      var off = page.classList.toggle('picker-off');
      if (off) document.documentElement.setAttribute('data-picker-off', '1'); else document.documentElement.removeAttribute('data-picker-off');
    }
  });

  // ---------- data ----------
  function siapkan() {
    var per = {};
    P.temuan.forEach(function (t) { if (bersih(t.kutipan) || bersih(t.makna) || bersih(t.tema)) (per[t.kode] = per[t.kode] || []).push(t); });
    SUARA = P.dokumen.slice().reverse().map(function (d) {
      var t = per[d.kode] || [], rq = {}, urut = [];
      t.forEach(function (x) { var k = x.rq || 'Lainnya'; if (!rq[k]) { rq[k] = []; urut.push(k); } rq[k].push(x); });
      urut.sort(function (a, b) { return (RQS.indexOf(a) + 1 || 99) - (RQS.indexOf(b) + 1 || 99); });
      return { d: d, t: t, rq: rq, urut: urut, mandiri: d.jenis === 'Isian mandiri' };
    });
  }
  function sumber(j) {
    var c = j === 'Isian mandiri' ? 'm' : j === 'Wawancara' ? 'w' : 't';
    return '<span class="sv-src ' + c + '">' + esc(j || 'Tanpa jenis') + '</span>';
  }
  function angk(a) { return a ? 'Angkatan ' + String(a).replace(/-/g, '–') : ''; }
  function siapa(d) { return [angk(d.angkatan), d.regional, d.keterlibatan].filter(Boolean).join(' · '); }
  function rqLabel(k) { return '<span class="tag">' + esc(k) + '</span>' + esc(P.RQ_LABEL[k] || ''); }
  function hint() {
    var n = { 'Isian mandiri': 0, 'Wawancara': 0, 'Del Talks': 0 };
    SUARA.forEach(function (v) { n[v.d.jenis] = (n[v.d.jenis] || 0) + 1; });
    if (!SUARA.length) return '0 lembar';
    return fmt(SUARA.length) + ' lembar · ' + Object.keys(n).filter(function (k) { return n[k]; }).map(function (k) { return fmt(n[k]) + ' ' + (k === 'Del Talks' ? k : k.toLowerCase()); }).join(' · ');
  }
  function kepala(intro) {
    return '<header><h2>Ringkasan setiap suara</h2><span class="hint">' + esc(hint()) + '</span></header>' +
      '<p class="sv-intro">' + intro + '</p>';
  }
  function kosong() { return '<div class="empty">Belum ada data untuk pilihan ini.</div>'; }

  function sikap(d) {
    if (!d.kesediaan && !d.struktur && !d.iuran) return '';
    var sel = function (l, v) { return '<div><dt>' + l + '</dt><dd' + (v ? '' : ' class="nil"') + '>' + esc(v || 'tidak diisi') + '</dd></div>'; };
    return '<dl class="sv-sikap">' + sel('Peran', d.kesediaan) + sel('Struktur', d.struktur) + sel('Iuran', d.iuran) + '</dl>';
  }
  function ubah(d, klem) {
    var u = bersih(d.harus_diubah); if (!u) return '';
    return '<p class="sv-ubah"><span class="sv-lbl">Yang harus diubah</span><span' + (klem ? ' class="klem"' : '') + '>' + esc(u) + '</span></p>';
  }
  // satu temuan, lengkap
  function temuanLengkap(x, mandiri) {
    var h = '';
    if (!mandiri && bersih(x.tema)) h += '<p class="sv-tema">' + esc(x.tema) + '</p>';
    if (bersih(x.kutipan)) h += '<p class="sv-q">' + esc(bersih(x.kutipan)) + '</p>';
    if (bersih(x.makna)) h += '<p class="sv-makna">' + esc(x.makna) + '</p>';
    return h;
  }
  function jawabanLengkap(v) {
    if (!v.t.length) return '<p class="sv-kosong">Lembar ini belum berisi temuan.</p>';
    return '<dl class="sv-jawab">' + v.urut.map(function (k) {
      return '<div><dt>' + rqLabel(k) + '</dt>' + v.rq[k].map(function (x) { return '<dd>' + temuanLengkap(x, v.mandiri) + '</dd>'; }).join('') + '</div>';
    }).join('') + '</dl>';
  }
  // ringkas: isian mandiri → jawaban dipotong 3 baris; wawancara/Del Talks → daftar tema
  function jawabanRingkas(v) {
    if (!v.t.length) return '<p class="sv-kosong">Lembar ini belum berisi temuan.</p>';
    return '<dl class="sv-jawab">' + v.urut.map(function (k) {
      var isi;
      if (v.mandiri) isi = v.rq[k].map(function (x) { return '<dd><p class="sv-q klem">' + esc(bersih(x.kutipan) || bersih(x.tema)) + '</p></dd>'; }).join('');
      else {
        var tema = v.rq[k].map(function (x) { return bersih(x.tema) || bersih(x.kutipan); }), lain = tema.length - 2;
        isi = '<dd><ul class="sv-temalist">' + tema.slice(0, 2).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') +
          (lain > 0 ? '<li class="lain">+' + lain + ' tema lain</li>' : '') + '</ul></dd>';
      }
      return '<div><dt>' + rqLabel(k) + '</dt>' + isi + '</div>';
    }).join('') + '</dl>';
  }
  // Tombol buka hanya tampil bila memang ada teks yang terpotong (diukur setelah digambar),
  // kecuali bertanda data-selalu: isinya memang lebih banyak dari ringkasannya.
  function tandaiKlem() {
    if (!stage) return;
    Array.prototype.forEach.call(stage.querySelectorAll('[data-klemwrap]'), function (w) {
      var btn = w.querySelector('[data-klembtn]');
      if (!btn || btn.hasAttribute('data-selalu') || btn.getAttribute('aria-expanded') === 'true') return;
      btn.hidden = !Array.prototype.some.call(w.querySelectorAll('.klem'), function (el) { return el.scrollHeight > el.clientHeight + 1; });
    });
  }

  // ---------- Varian 1: kartu per suara ----------
  var K = { tampil: 6, buka: {} };
  function kartu(v, i) {
    var d = v.d, buka = !!K.buka[i], id = 'sv-k-' + i;
    return '<li class="sv-card' + (buka ? ' buka' : '') + '" data-i="' + i + '" data-klemwrap tabindex="-1">' +
      '<h3 class="sv-h">' + sumber(d.jenis) + '<span class="sv-kode">' + esc(d.kode) + '</span></h3>' +
      '<p class="sv-who">' + esc(siapa(d)) + '</p>' + sikap(d) + ubah(d, !buka) +
      '<div id="' + id + '">' + (buka ? jawabanLengkap(v) : jawabanRingkas(v)) + '</div>' +
      (v.t.length ? '<button type="button" class="sv-buka" data-aksi="kartu" data-klembtn' + (v.mandiri ? (buka ? '' : ' hidden') : ' data-selalu') + ' data-i="' + i + '" aria-expanded="' + buka + '" aria-controls="' + id + '">' + CHEV + '<span>' + (v.mandiri ? 'Jawaban lengkap' : 'Semua temuan (' + v.t.length + ')') + '</span></button>' : '') +
      '</li>';
  }
  function renderKartu() {
    var h = '<section class="panel sv" aria-label="Ringkasan setiap suara">' + kepala('Satu kartu untuk satu lembar: siapa yang bersuara, sikapnya, dan isi jawabannya per pertanyaan. Lembar terbaru di depan.');
    if (!SUARA.length) return h + kosong() + '</section>';
    h += '<ul class="sv-cards" role="list">' + SUARA.slice(0, K.tampil).map(kartu).join('') + '</ul>';
    if (SUARA.length > K.tampil) h += '<div class="more"><button type="button" class="btn ghost" data-aksi="kartu-lagi">Tampilkan ' + Math.min(6, SUARA.length - K.tampil) + ' lembar berikutnya</button></div>';
    return h + '</section>';
  }

  // ---------- Varian 2: per pertanyaan ----------
  var Q = { tampil: {}, awal: 3 };
  function butirKolom(k, sisi) {
    var items = [];
    SUARA.forEach(function (v) {
      if ((sisi === 'm') !== v.mandiri) return;
      (v.rq[k] || []).forEach(function (x) { items.push({ x: x, v: v }); });
    });
    return items;
  }
  function butir(it, sisi, j) {
    var x = it.x, h = '';
    if (sisi !== 'm' && bersih(x.tema)) h += '<p class="sv-tema">' + esc(x.tema) + '</p>';
    if (bersih(x.kutipan)) h += '<p class="sv-q klem k5">' + esc(bersih(x.kutipan)) + '</p>';
    else if (sisi === 'm' && bersih(x.tema)) h += '<p class="sv-q klem k5">' + esc(x.tema) + '</p>';
    if (bersih(x.makna)) h += '<p class="sv-makna">' + esc(x.makna) + '</p>';
    return '<li tabindex="-1" data-j="' + j + '" data-klemwrap>' + h +
      '<button type="button" class="sv-buka kecil" data-aksi="butir" data-klembtn aria-expanded="false" hidden>' + CHEV + '<span>Baca selengkapnya</span></button>' +
      '<p class="sv-who">' + esc([angk(it.v.d.angkatan), it.v.d.regional].filter(Boolean).join(' · ')) + ' · <span class="sv-kode">' + esc(it.v.d.kode) + '</span></p></li>';
  }
  function labelLagi(sisa) { return 'Tampilkan ' + Math.min(10, sisa) + ' berikutnya (' + fmt(sisa) + ' tersisa)'; }
  function kolom(k, sisi) {
    var kunci = k + sisi, items = butirKolom(k, sisi), n = Q.tampil[kunci] || Q.awal;
    var judul = sisi === 'm' ? sumber('Isian mandiri') + fmt(items.length) + ' jawaban dari situs' : sumber('Wawancara') + sumber('Del Talks') + fmt(items.length) + ' temuan';
    var h = '<div class="sv-kol"><h4>' + judul + '</h4>';
    if (!items.length) return h + '<p class="sv-kosong">Belum ada untuk pilihan ini.</p></div>';
    h += '<ul class="sv-ans" role="list">' + items.slice(0, n).map(function (it, j) { return butir(it, sisi, j); }).join('') + '</ul>';
    if (items.length > n) h += '<button type="button" class="sv-buka" data-aksi="kolom-lagi" data-rq="' + k + '" data-sisi="' + sisi + '">' + CHEV + '<span>' + labelLagi(items.length - n) + '</span></button>';
    return h + '</div>';
  }
  function renderPertanyaan() {
    var h = '<section class="panel sv" aria-label="Ringkasan setiap suara">' + kepala('Setiap pertanyaan studi, dengan jawaban dari situs di kiri dan temuan wawancara di kanan, supaya keduanya bisa dibandingkan.');
    if (!SUARA.length) return h + kosong() + '</section>';
    var rqs = RQS.filter(function (k) { return !P.state.rq || P.state.rq === k; });
    h += rqs.map(function (k) {
      return '<div class="sv-rqblok"><h3>' + rqLabel(k) + '</h3><p class="sv-tanya">' + esc(P.RQ_FULL[k] || '') + '</p>' +
        '<div class="sv-dua">' + kolom(k, 'm') + kolom(k, 'w') + '</div></div>';
    }).join('');
    return h + '</section>';
  }

  // ---------- Varian 3: tabel ringkas ----------
  var T = { tampil: 10 };
  function baris(v, i) {
    var d = v.d, td = function (x, cls) { return '<td class="' + (cls || '') + (x ? '' : ' nil') + '">' + esc(x || '—') + '</td>'; };
    return '<tr data-i="' + i + '"><th scope="row"><button type="button" class="sv-rowbtn" data-aksi="baris" data-i="' + i + '" aria-expanded="false" aria-controls="sv-d-' + i + '">' + CHEV + '<span class="sv-kode">' + esc(d.kode) + '</span></button><span class="sv-n">' + sumber(d.jenis) + '</span></th>' +
      '<td class="sv-x">' + sumber(d.jenis) + '</td>' + td(String(d.angkatan || '').replace(/-/g, '–'), 'sv-x sv-nw') + td(d.regional, 'sv-x') + td(d.kesediaan) + td(d.struktur, 'sv-x') + td(d.iuran, 'sv-x') +
      '<td class="sv-x sv-ubahsel' + (bersih(d.harus_diubah) ? '' : ' nil') + '"><span class="klem">' + esc(bersih(d.harus_diubah) || '—') + '</span></td></tr>' +
      '<tr class="sv-detail" id="sv-d-' + i + '" hidden><td colspan="8"></td></tr>';
  }
  function detail(v) {
    var d = v.d, m = function (l, x) { return x ? '<div><dt>' + l + '</dt><dd>' + esc(x) + '</dd></div>' : ''; };
    return '<dl class="sv-meta">' + m('Angkatan', String(d.angkatan || '').replace(/-/g, '–')) + m('Regional', d.regional) + m('Keterlibatan', d.keterlibatan) + m('Peran', d.kesediaan) + m('Struktur', d.struktur) + m('Iuran', d.iuran) + m('Perasaan', d.perasaan) + '</dl>' +
      ubah(d, false) + jawabanLengkap(v);
  }
  function renderTabel() {
    var h = '<section class="panel sv" aria-label="Ringkasan setiap suara">' + kepala('Satu baris untuk satu lembar, supaya sikap antarsuara mudah dibandingkan. Buka kode lembar untuk membaca jawabannya.');
    if (!SUARA.length) return h + kosong() + '</section>';
    h += '<div class="scroll-x"><table class="sv-t"><thead><tr><th scope="col">Lembar</th><th scope="col" class="sv-x">Sumber</th><th scope="col" class="sv-x">Angkatan</th><th scope="col" class="sv-x">Regional</th><th scope="col">Peran</th><th scope="col" class="sv-x">Struktur</th><th scope="col" class="sv-x">Iuran</th><th scope="col" class="sv-x">Yang harus diubah</th></tr></thead><tbody>' +
      SUARA.slice(0, T.tampil).map(baris).join('') + '</tbody></table></div>' +
      '<div class="swipe"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M14 6l6 6-6 6"/></svg>Geser ke samping untuk melihat semua kolom</div>';
    if (SUARA.length > T.tampil) h += '<div class="more"><button type="button" class="btn ghost" data-aksi="baris-lagi">Tampilkan ' + Math.min(20, SUARA.length - T.tampil) + ' lembar berikutnya</button></div>';
    return h + '</section>';
  }

  // ---------- interaksi ----------
  function klik(e) {
    var b = e.target.closest('[data-aksi]'); if (!b) return;
    var aksi = b.getAttribute('data-aksi'), i = +b.getAttribute('data-i');
    if (aksi === 'kartu') {
      K.buka[i] = !K.buka[i];
      var li = b.closest('.sv-card'), tmp = document.createElement('ul');
      tmp.innerHTML = kartu(SUARA[i], i);
      var baru = tmp.firstChild; li.parentNode.replaceChild(baru, li);
      tandaiKlem();
      var nb = baru.querySelector('.sv-buka'); if (nb && !nb.hidden) nb.focus({ preventScroll: true }); else baru.focus({ preventScroll: true });
      baru.scrollIntoView({ block: 'nearest' });
    } else if (aksi === 'kartu-lagi') {
      var dari = K.tampil; K.tampil += 6;
      var ul = stage.querySelector('.sv-cards');
      ul.insertAdjacentHTML('beforeend', SUARA.slice(dari, K.tampil).map(function (v, j) { return kartu(v, dari + j); }).join(''));
      if (K.tampil >= SUARA.length) b.parentNode.remove(); else b.textContent = 'Tampilkan ' + Math.min(6, SUARA.length - K.tampil) + ' lembar berikutnya';
      var first = ul.querySelector('[data-i="' + dari + '"]'); if (first) first.focus({ preventScroll: true });
    } else if (aksi === 'kolom-lagi') {
      var rq = b.getAttribute('data-rq'), sisi = b.getAttribute('data-sisi'), kunci = rq + sisi;
      var lama = Q.tampil[kunci] || Q.awal, items = butirKolom(rq, sisi), kol = b.closest('.sv-kol');
      Q.tampil[kunci] = lama + 10;
      kol.querySelector('.sv-ans').insertAdjacentHTML('beforeend', items.slice(lama, lama + 10).map(function (it, j) { return butir(it, sisi, lama + j); }).join(''));
      if (lama + 10 >= items.length) b.remove(); else b.lastChild.textContent = labelLagi(items.length - lama - 10);
      var f = kol.querySelector('li[data-j="' + lama + '"]'); if (f) f.focus({ preventScroll: true });
    } else if (aksi === 'butir') {
      var q = b.parentNode.querySelector('.sv-q'), buka2 = b.getAttribute('aria-expanded') !== 'true';
      q.classList.toggle('klem', !buka2); b.setAttribute('aria-expanded', buka2 ? 'true' : 'false');
      b.lastChild.textContent = buka2 ? 'Ringkas' : 'Baca selengkapnya';
    } else if (aksi === 'baris') {
      var row = document.getElementById('sv-d-' + i), buka = b.getAttribute('aria-expanded') !== 'true';
      if (buka && !row.firstChild.firstChild) row.firstChild.innerHTML = detail(SUARA[i]);
      row.hidden = !buka; b.setAttribute('aria-expanded', buka ? 'true' : 'false');
    } else if (aksi === 'baris-lagi') {
      var d0 = T.tampil; T.tampil += 20;
      stage.querySelector('.sv-t tbody').insertAdjacentHTML('beforeend', SUARA.slice(d0, T.tampil).map(function (v, j) { return baris(v, d0 + j); }).join(''));
      if (T.tampil >= SUARA.length) b.parentNode.remove(); else b.textContent = 'Tampilkan ' + Math.min(20, SUARA.length - T.tampil) + ' lembar berikutnya';
      var fb = stage.querySelector('.sv-rowbtn[data-i="' + d0 + '"]'); if (fb) fb.focus({ preventScroll: true });
    }
    tandaiKlem();
  }
  function tandaiGulir() {
    Array.prototype.forEach.call(stage.querySelectorAll('.scroll-x'), function (el) {
      var upd = function () {
        var can = el.scrollWidth > el.clientWidth + 2;
        el.classList.toggle('can-scroll', can);
        el.classList.toggle('at-end', can && el.scrollLeft + el.clientWidth >= el.scrollWidth - 2);
      };
      upd(); el.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd);
    });
  }
  function gambar() {
    if (!stage || !P) return;
    K = { tampil: sempit() ? 4 : 6, buka: {} }; Q = { tampil: {}, awal: sempit() ? 2 : 3 }; T = { tampil: 10 };
    var a = aktif();
    stage.innerHTML = a === 'pertanyaan' ? renderPertanyaan() : a === 'tabel' ? renderTabel() : renderKartu();
    tandaiGulir(); tandaiKlem();
  }
  var tunda = 0;
  window.addEventListener('resize', function () { cancelAnimationFrame(tunda); tunda = requestAnimationFrame(tandaiKlem); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(tandaiKlem);
  function mulai() {
    var slot = document.getElementById('suara-slot');
    if (!slot || !window.__DF_LAST) return;
    P = window.__DF_LAST; siapkan(); pasang(slot); gambar();
  }
  document.addEventListener('df:render', mulai);
  mulai();
})();
