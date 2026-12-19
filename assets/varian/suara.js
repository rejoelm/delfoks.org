/* HARNESS VARIAN (sementara) — "Ringkasan setiap suara" di dashboard.
   Dimuat hanya bila alamat memuat ?__variant=…  Dihapus setelah satu susunan dipilih.
   dashboard.js menyiapkan <div id="suara-slot"> dan mengirim data lewat window.__DF_LAST + event df:render. */
(function () {
  'use strict';

  var GROUP = 'Susunan';
  var VARIANTS = [
    { id: 'jaringan', nama: 'Peta jaringan' },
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
    stage.addEventListener('pointerover', arah); stage.addEventListener('pointermove', function (e) { var t = stage.querySelector('.jr-tip'); if (t && !t.hidden) arah(e); }); stage.addEventListener('pointerout', arah);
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
      '<h3 class="sv-h">' + sumber(d.jenis) + '<span class="sv-kode">' + esc(d.kode) + '</span>' + lencanaNada(d) + '</h3>' +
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


  // ================= Varian: peta jaringan (SNA) =================
  // Simpul = satu lembar (suara). Kelompok = nada (kolom "perasaan"). Kaitan = dua suara memakai
  // kata kunci yang sama (kemiripan kosinus berbobot idf; tiap suara menyimpan 3 kaitan terkuatnya).
  // Warna nada sudah diuji dengan dataviz/validate_palette.js (--pairs all, permukaan #fff): lolos semua.
  var NADA = [
    { id: 'antusias', nama: 'Antusias', warna: '#007cc2' },
    { id: 'campur', nama: 'Campur', warna: '#6c2993' },
    { id: 'hati-hati', nama: 'Hati-hati', warna: '#b07416' },
    { id: 'masa bodoh', nama: 'Masa bodoh', warna: '#00a08a' },
    { id: 'kecewa', nama: 'Kecewa', warna: '#a8342a' },
    { id: '', nama: 'Belum dicatat', warna: '#7b8698', kosong: true }
  ];
  var NADA_ID = {}; NADA.forEach(function (g) { NADA_ID[g.id] = g; });
  function nadaDari(p) { return NADA_ID[String(p || '').toLowerCase()] || NADA_ID['']; }
  function titik(g) { return '<i class="jr-dot' + (g.kosong ? ' kosong' : '') + '" style="--c:' + g.warna + '"></i>'; }
  function lencanaNada(d) { if (!d.perasaan) return ''; var g = nadaDari(d.perasaan); return '<span class="jr-nada">' + titik(g) + esc(g.id ? g.nama : d.perasaan) + '</span>'; }

  var STOP = {}, PETA = {};
  'yang dan di ke dari untuk dengan pada adalah itu ini atau juga tidak bisa dapat akan saya kita kami mereka anda aku ada lebih sudah belum karena agar supaya jadi kalau jika seperti dalam oleh para setiap tiap semua serta namun tapi tetapi masih harus perlu sangat saja hanya bagi antar antara hal cara saat ketika sebagai secara maupun ataupun yaitu yakni pun lagi iya sih aja gitu kayak banget mungkin menurut menurutku menurutmu satu dua tiga banyak beberapa lain lainnya sama tersebut tentang terhadap sehingga bahwa apa siapa bagaimana kenapa mengapa mana kapan sendiri masing pernah telah sedang kali tau tahu kurang baik buat biar udah gak nggak tak bukan tanpa selain hingga sampai lalu kemudian setelah sebelum selama makin semakin cukup terlalu paling agak memang tentu pasti bila dgn utk dll dsb del folks delfolks alumni the and for with melalui bersama menjadi adanya merupakan kalian orang teman sesama saling sekali misalnya contohnya sebenarnya terutama apabila dimana mulai baru lama besar kecil hari tahun bulan nanti ingin mau membuat memberi memberikan mendapat mendapatkan memiliki punya jelas sesuai berbagai bentuk tetap terus kepada sebuah suatu sesuatu kamu dia kalo gimana begitu begini demikian maka pula justru bahkan malah padahal walaupun meskipun meski walau sedangkan sementara yaa yah oke deh dong kok nih tuh loh lho kan sang rasa merasa harapannya harapan berharap semoga kiranya sebaiknya seharusnya diharapkan wajar selalu sering kadang jarang biasa biasanya umumnya khususnya tinggal ikut kedepannya depan terkait mengenai soal tanya bilang kata katanya artinya berarti nantinya akhirnya pertama kedua ketiga lanjut masuk keluar atas bawah luar tengah sisi pihak bagian jenis macam tingkat level tempat syarat awal misal sebaik benar dilakukan dibuat kembali sekarang melakukan mampu dulu kebanyakan seluruh arah penting masa dunia unggul tata kelola bersedia menghambat membangun lintas hubungan berjalan peran bidang diri khusus sejak jangan berada sekedar sekadar sebenar melihat umum lewat terlebih utama cenderung berdasarkan berbeda belakang dahulu nama bagus setidak harap mengambil terjadi langsung panjang mudah melainkan sekaligus tertentu berbasis bersifat luas salah jumlah hasil terdapat minimal kondisi diluar boleh sifat memungkinkan tinggi dikarenakan sebatas akhir butuh membutuhkan dipakai mengingat sekitar terbaik mempertimbangkan diberikan cepat mending ngikut asalkan apalagi detail terpikirkan dilaksanakan menarik sebagian main sikap pola catatan sejauh alasan latar kedepan dibentuk jalan kepikiran mengetahui pikiran jangka jawab tanggung fase setuju bareng dekat jauh hidup kehidupan siap sulit'.split(' ').forEach(function (w) { STOP[w] = 1; });
  'transparansi=transparan keterbukaan=terbuka mentor=mentoring mentorship=mentoring reunian=reuni jaringan=jejaring networking=jejaring network=jejaring relasi=jejaring karir=karier loker=lowongan kesibukan=sibuk kepengurusan=pengurus pelaporan=laporan akuntabilitas=akuntabel kekompakan=kompak kepedulian=peduli kekeluargaan=keluarga info=informasi berkontribusi=kontribusi berkolaborasi=kolaborasi sharing=berbagi bergerak=gerak pekerjaan=kerja bekerja=kerja acara=kegiatan event=kegiatan komunikatif=komunikasi berkomunikasi=komunikasi dipilih=pemilihan memilih=pemilihan eksklusivisme=eksklusif ekslusif=eksklusif berorganisasi=organisasi dukungan=dukung mendukung=dukung pendukung=dukung support=dukung membantu=bantu bantuan=bantu dibantu=bantu terlibat=libat keterlibatan=libat melibatkan=libat dilibatkan=libat kepercayaan=percaya dipercaya=percaya finansial=keuangan uang=keuangan kas=dana edukasi=pendidikan akademik=pendidikan perkuliahan=kuliah kampus=kuliah wilayah=daerah lokasi=daerah domisili=daerah keaktifan=aktif berkumpul=kumpul ngumpul=kumpul pertemuan=kumpul bertemu=kumpul gathering=kumpul career=karier ketemu=kumpul region=regional channel=kanal benefit=manfaat bermanfaat=manfaat berdampak=dampak bertumbuh=tumbuh berkembang=tumbuh mengenal=kenal koneksi=terhubung menghubungkan=terhubung tukar=bertukar obrolan=ngobrol birokratis=birokrasi kandidat=calon penghambat=hambatan'.split(' ').forEach(function (p) { var q = p.split('='); PETA[q[0]] = q[1]; });
  var RE_KATA = /[a-zà-ÿ]+(?:-[a-zà-ÿ]+)?/g;
  function normal(w) {
    var h = w.indexOf('-'); if (h > 0 && w.slice(0, h) === w.slice(h + 1)) w = w.slice(0, h);
    if (w.length > 5 && w.slice(-3) === 'nya') w = w.slice(0, -3);
    w = PETA[w] || w;
    return (w.length < 4 || STOP[w]) ? '' : w;
  }
  function kumpulKata(s, o) { var t = String(s == null ? '' : s).toLowerCase(), m; RE_KATA.lastIndex = 0; while ((m = RE_KATA.exec(t))) { var w = normal(m[0]); if (w) o[w] = 1; } }
  // teks dengan kata terpilih ditandai <mark>
  function tandai(s, kata) {
    var t = String(s == null ? '' : s), out = '', pos = 0, m, re = /[A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)?/g;
    while ((m = re.exec(t))) { if (normal(m[0].toLowerCase()) === kata) { out += esc(t.slice(pos, m.index)) + '<mark>' + esc(m[0]) + '</mark>'; pos = m.index + m[0].length; } }
    return out + esc(t.slice(pos));
  }

  var J = { net: null, pilih: null, tampil: 6, lebar: 0 };

  function bangunJaringan() {
    var n = SUARA.length, docs = SUARA.map(function (v) { var o = {}; v.t.forEach(function (x) { kumpulKata(x.kutipan, o); kumpulKata(x.tema, o); }); kumpulKata(v.d.harus_diubah, o); return o; });
    var df = {}; docs.forEach(function (o) { for (var w in o) df[w] = (df[w] || 0) + 1; });
    var minDf = n >= 30 ? 3 : 2, kunci = {};
    for (var w in df) if (df[w] >= minDf && (n < 8 || df[w] <= 0.6 * n)) kunci[w] = Math.log(n / df[w]);
    var vec = docs.map(function (o) { var v = {}, s = 0; for (var w in o) if (kunci[w] != null) { v[w] = kunci[w]; s += kunci[w] * kunci[w]; } return { v: v, n: Math.sqrt(s) }; });
    // 3 kaitan terkuat per suara, minimal dua kata kunci bersama
    var ikat = {}, calon = SUARA.map(function () { return []; });
    for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) {
      if (!vec[a].n || !vec[b].n) continue;
      var sama = [], s = 0; for (var k in vec[a].v) if (vec[b].v[k] != null) { sama.push(k); s += kunci[k] * kunci[k]; }
      if (sama.length < 2) continue;
      var c = s / (vec[a].n * vec[b].n); if (c < 0.08) continue;
      sama.sort(function (x, y) { return kunci[y] - kunci[x]; });
      calon[a].push({ o: b, c: c, sama: sama }); calon[b].push({ o: a, c: c, sama: sama });
    }
    calon.forEach(function (l, i) { l.sort(function (x, y) { return y.c - x.c; }); l.slice(0, 3).forEach(function (e) { var a = Math.min(i, e.o), b = Math.max(i, e.o); ikat[a + '|' + b] = { a: a, b: b, c: e.c, sama: e.sama }; }); });
    var edges = Object.keys(ikat).map(function (k) { return ikat[k]; });
    var nodes = SUARA.map(function (v, i) { return { i: i, g: nadaDari(v.d.perasaan).id, kata: docs[i], deg: 0, tet: [] }; });
    edges.forEach(function (e) { nodes[e.a].deg++; nodes[e.b].deg++; nodes[e.a].tet.push({ o: e.b, sama: e.sama }); nodes[e.b].tet.push({ o: e.a, sama: e.sama }); });
    var groups = NADA.map(function (g) { return { id: g.id, nama: g.nama, warna: g.warna, kosong: !!g.kosong, anggota: [], dalam: 0, antar: {} }; }), gi = {};
    groups.forEach(function (g, i) { gi[g.id] = i; });
    nodes.forEach(function (nd) { groups[gi[nd.g]].anggota.push(nd.i); });
    edges.forEach(function (e) { var x = nodes[e.a].g, y = nodes[e.b].g; if (x === y) groups[gi[x]].dalam++; else { groups[gi[x]].antar[y] = (groups[gi[x]].antar[y] || 0) + 1; groups[gi[y]].antar[x] = (groups[gi[y]].antar[x] || 0) + 1; } });
    groups = groups.filter(function (g) { return g.anggota.length; });
    var net0 = groups.length < 2; // satu kelompok saja: tidak ada pembanding, pakai kata tersering
    groups.forEach(function (g) {
      var ng = g.anggota.length, c = {}; g.anggota.forEach(function (i) { for (var w in docs[i]) if (kunci[w] != null) c[w] = (c[w] || 0) + 1; });
      var ambang = Math.max(2, Math.round(ng * 0.12));
      // "khas" = disebut lebih sering daripada yang diperkirakan dari seluruh suara (teramati − harapan)
      g.kata = Object.keys(c).filter(function (w) { return c[w] >= ambang; }).map(function (w) { return { w: w, n: c[w], skor: c[w] - ng * df[w] / n }; })
        .filter(function (x) { return x.skor > 0 || net0; })
        .sort(function (x, y) { return y.skor - x.skor || (x.w < y.w ? -1 : 1); }).slice(0, 14)
        .sort(function (x, y) { return y.n - x.n || y.skor - x.skor || (x.w < y.w ? -1 : 1); }); // urutan tampil: paling banyak disebut dulu
      if (ng < 3) g.kata = []; // satu-dua suara bukan kelompok: kosakatanya tidak dirangkum
      g.n = ng;
    });
    var atas = Object.keys(kunci).sort(function (x, y) { return df[y] - df[x] || (x < y ? -1 : 1); });
    return { n: n, nodes: nodes, edges: edges, groups: groups, df: df, atas: atas, gi: function (id) { for (var i = 0; i < groups.length; i++) if (groups[i].id === id) return groups[i]; return null; } };
  }

  // ---- tata letak: lingkaran kelompok dipadatkan, simpul di tepi, awan kata di tengah
  var kanvasUkur = null;
  function lebarTeks(t, fs) { if (!kanvasUkur) kanvasUkur = document.createElement('canvas').getContext('2d'); kanvasUkur.font = '600 ' + fs + 'px "Plus Jakarta Sans", system-ui, sans-serif'; return kanvasUkur.measureText(t).width; }
  function tataLetak(net, W) {
    var kecil = W < 560, pad = kecil ? 4 : 10, gap = kecil ? 14 : 26, label = 22;
    var G = net.groups.slice().sort(function (a, b) { return b.n - a.n; }), m = G.length, minY, maxY;
    var sedang = !kecil && W < 900;
    var gx = kecil ? 0.09 : sedang ? 0.03 : 0.008, gy = kecil ? 0.012 : sedang ? 0.03 : 0.09, Hmaks = kecil ? 2.6 * W : sedang ? 0.85 * W : Math.max(420, 0.5 * W);
    function tolak() {
      for (var i = 0; i < m; i++) for (var j = i + 1; j < m; j++) {
        var a = G[i], b = G[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 0.01, min = a.R + b.R + gap + label * Math.abs(dy) / d;
        if (d < min) { var p = (min - d) / d, wa = b.R / (a.R + b.R), wb = 1 - wa; a.x -= dx * p * wa; a.y -= dy * p * wa; b.x += dx * p * wb; b.y += dy * p * wb; }
      }
      G.forEach(function (g) { g.x = Math.max(g.R + pad, Math.min(W - g.R - pad, g.x)); });
    }
    // padatkan dengan beberapa skala; ambil lingkaran terbesar yang masih muat tanpa bertumpuk
    function padat(k) {
      G.forEach(function (g, i) {
        g.R = Math.min(Math.round(k * (40 + 14 * Math.sqrt(g.n))), (W - 2 * pad) / 2);
        if (i === 0) { g.x = W / 2; g.y = 0; } else { var th = -Math.PI / 2 + 2 * Math.PI * (i - 0.5) / Math.max(1, m - 1); g.x = W / 2 + Math.cos(th) * W * 0.6; g.y = Math.sin(th) * W * 0.6; }
      });
      for (var it = 0; it < 500; it++) { G.forEach(function (g) { g.x += (W / 2 - g.x) * gx; g.y += -g.y * gy; }); tolak(); }
      for (it = 0; it < 120; it++) tolak();
      minY = Infinity; maxY = -Infinity; var ok = true;
      G.forEach(function (g) { minY = Math.min(minY, g.y - g.R); maxY = Math.max(maxY, g.y + g.R + label); });
      for (var i = 0; i < m; i++) for (var j = i + 1; j < m; j++) { var dx = G[i].x - G[j].x, dy = G[i].y - G[j].y; if (Math.sqrt(dx * dx + dy * dy) < G[i].R + G[j].R + gap * 0.6) ok = false; }
      return ok && (maxY - minY + 2 * pad) <= Hmaks;
    }
    for (var k = 1.5; k > 0.45; k -= 0.05) if (padat(k)) break;
    G.forEach(function (g) { g.y += pad - minY; });
    var H = Math.ceil(maxY - minY + 2 * pad), rmin = kecil ? 3 : 4, rmax = kecil ? 4.5 : 9;
    // simpul di tepi lingkaran, menghadap kelompok tempat kaitannya berada
    net.groups.forEach(function (g) {
      var rr = g.R - rmax - 2, k = g.anggota.length, pref = g.anggota.map(function (i, idx) {
        var nd = net.nodes[i], vx = 0, vy = 0;
        nd.tet.forEach(function (t) { var o = net.gi(net.nodes[t.o].g); if (o !== g) { var dx = o.x - g.x, dy = o.y - g.y, d = Math.sqrt(dx * dx + dy * dy) || 1; vx += dx / d; vy += dy / d; } });
        return { i: i, a: (vx || vy) ? Math.atan2(vy, vx) : -Math.PI + 2 * Math.PI * (idx + 0.5) / k };
      }).sort(function (x, y) { return x.a - y.a || x.i - y.i; });
      var th0 = 0, best = Infinity;
      for (var r = 0; r < k; r++) { var off = -Math.PI + 2 * Math.PI * r / k / 4, tot = 0; pref.forEach(function (p, j) { var d = Math.abs(p.a - (off + 2 * Math.PI * j / k)); tot += Math.min(d, 2 * Math.PI - d); }); if (tot < best) { best = tot; th0 = off; } }
      pref.forEach(function (p, j) { var nd = net.nodes[p.i], th = th0 + 2 * Math.PI * j / k; nd.x = g.x + Math.cos(th) * rr; nd.y = g.y + Math.sin(th) * rr; nd.r = Math.max(rmin, Math.min(rmax, rmin - 1 + 1.9 * Math.sqrt(nd.deg))); });
      // awan kata: spiral dari tengah, tanpa tumpang-tindih, tetap di dalam lingkaran
      var Rin = rr - rmax - 4, fmin = kecil ? 9.5 : 11, fmax = Math.max(fmin + 2, Math.min(22, Rin * 0.22)), cmax = g.kata.length ? g.kata[0].n : 1, cmin = cmax, kotak = [];
      g.kata.forEach(function (x) { cmax = Math.max(cmax, x.n); cmin = Math.min(cmin, x.n); });
      g.awan = [];
      g.kata.forEach(function (x) {
        var fs = Math.round((fmin + (fmax - fmin) * Math.sqrt((x.n - cmin) / ((cmax - cmin) || 1))) * 2) / 2, w = lebarTeks(x.w, fs) + 6, h = fs * 1.2;
        for (var t = 0; t < 900; t++) {
          var an = t * 0.31, ra = 0.55 * an, px = g.x + Math.cos(an) * ra * 1.35, py = g.y + Math.sin(an) * ra;
          var x0 = px - w / 2, x1 = px + w / 2, y0 = py - h / 2, y1 = py + h / 2, dxm = Math.max(Math.abs(x0 - g.x), Math.abs(x1 - g.x)), dym = Math.max(Math.abs(y0 - g.y), Math.abs(y1 - g.y));
          if (dxm * dxm + dym * dym > Rin * Rin) { if (ra > Rin) break; continue; }
          if (kotak.some(function (b) { return x0 < b[2] + 2 && x1 > b[0] - 2 && y0 < b[3] + 1 && y1 > b[1] - 1; })) continue;
          kotak.push([x0, y0, x1, y1]); g.awan.push({ w: x.w, n: x.n, fs: fs, x: px, y: py }); break;
        }
      });
    });
    return H;
  }

  function svgPeta(net, W, H) {
    var p = J.pilih, N = net.nodes, kecil = W < 560, h = '';
    var nyala = function (nd) { // apakah simpul ini bagian dari pilihan
      if (!p) return true;
      if (p.t === 'nada') return nd.g === p.id;
      if (p.t === 'kata') return !!nd.kata[p.w];
      return nd.i === p.i || nd.tet.some(function (t) { return t.o === p.i; });
    };
    // kaitan
    h += '<g class="je-g">' + net.edges.map(function (e) {
      var a = N[e.a], b = N[e.b], ga = net.gi(a.g), gb = net.gi(b.g), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, cx, cy;
      if (ga === gb) { cx = mx * 0.45 + ga.x * 0.55; cy = my * 0.45 + ga.y * 0.55; }
      else { var dx = b.x - a.x, dy = b.y - a.y, sgn = ((W / 2 - mx) * -dy + (H / 2 - my) * dx) > 0 ? 1 : -1; cx = mx - dy * 0.14 * sgn; cy = my + dx * 0.14 * sgn; }
      var on = false, warna = '';
      if (p) {
        if (p.t === 'nada') { on = a.g === p.id || b.g === p.id; warna = net.gi(p.id).warna; }
        else if (p.t === 'kata') on = e.sama.indexOf(p.w) > -1;
        else on = e.a === p.i || e.b === p.i;
      }
      return '<path class="je' + (ga === gb ? ' dlm' : '') + (p ? (on ? ' on' : ' dim') : '') + '" data-a="' + e.a + '" data-b="' + e.b + '"' + (on && warna ? ' style="stroke:' + warna + '"' : '') + ' d="M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + 'Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1) + '"/>';
    }).join('') + '</g>';
    // lingkaran kelompok + label (di bawah lingkaran; teks memakai tinta, identitas dari titik warna)
    net.groups.forEach(function (g) {
      var redup = p && p.t === 'nada' && p.id !== g.id, lab = g.nama + ' · ' + g.n, fs = kecil ? 11.5 : 12.5, lw = lebarTeks(lab, fs) * 1.06 + 14;
      h += '<g class="jg' + (redup ? ' dim' : '') + '">' +
        '<circle class="jc' + (g.kosong ? ' kosong' : '') + '" data-aksi="j-nada" data-id="' + esc(g.id) + '" cx="' + g.x.toFixed(1) + '" cy="' + g.y.toFixed(1) + '" r="' + g.R + '" style="--c:' + g.warna + '"/>' +
        '<circle class="jk' + (g.kosong ? ' kosong' : '') + '" cx="' + (g.x - lw / 2 + 4).toFixed(1) + '" cy="' + (g.y + g.R + 12).toFixed(1) + '" r="4" style="--c:' + g.warna + '"/>' +
        '<text class="jl" x="' + (g.x - lw / 2 + 14).toFixed(1) + '" y="' + (g.y + g.R + 12).toFixed(1) + '" font-size="' + fs + '">' + esc(lab) + '</text></g>';
    });
    // awan kata
    net.groups.forEach(function (g) {
      var redup = p && p.t === 'nada' && p.id !== g.id;
      h += '<g class="jw-g' + (redup ? ' dim' : '') + '">' + g.awan.map(function (x) {
        var cls = 'jw';
        if (p && p.t === 'kata') cls += x.w === p.w ? ' on' : ' dim';
        else if (p && p.t === 'suara') cls += N[p.i].kata[x.w] ? ' on' : ' dim';
        return '<text class="' + cls + '" data-aksi="j-kata" data-w="' + esc(x.w) + '" data-g="' + esc(g.id) + '" x="' + x.x.toFixed(1) + '" y="' + x.y.toFixed(1) + '" font-size="' + x.fs + '">' + esc(x.w) + '</text>';
      }).join('') + '</g>';
    });
    // simpul
    h += '<g class="jn-g">' + N.map(function (nd) {
      var g = net.gi(nd.g), cls = 'jn' + (p ? (nyala(nd) ? '' : ' dim') : '') + (p && p.t === 'suara' && p.i === nd.i ? ' sel' : '');
      return '<g class="' + cls + '" data-aksi="j-suara" data-i="' + nd.i + '"><circle class="hit" cx="' + nd.x.toFixed(1) + '" cy="' + nd.y.toFixed(1) + '" r="' + Math.max(nd.r + 3, kecil ? 0 : 10) + '"/>' +
        '<circle class="dot' + (g.kosong ? ' kosong' : '') + '" cx="' + nd.x.toFixed(1) + '" cy="' + nd.y.toFixed(1) + '" r="' + nd.r.toFixed(1) + '" style="--c:' + g.warna + '"/></g>';
    }).join('') + '</g>';
    return h;
  }

  function daftarAntar(g, net, maks) {
    return Object.keys(g.antar).sort(function (a, b) { return g.antar[b] - g.antar[a]; }).slice(0, maks).map(function (id) { var o = net.gi(id); return { g: o, n: g.antar[id] }; });
  }
  function kembali() { return '<button type="button" class="sv-buka jr-kembali" data-aksi="j-tutup"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg><span>Kembali ke ringkasan per nada</span></button>'; }
  function lagi(sisa, apa) { return sisa > 0 ? '<div class="more"><button type="button" class="btn ghost" data-aksi="j-lagi">Tampilkan ' + Math.min(6, sisa) + ' ' + apa + ' berikutnya</button></div>' : ''; }

  function detailJaringan() {
    var net = J.net, p = J.pilih, h = '';
    if (!p) { // ringkasan per nada = tampilan tabel dari peta
      h += '<h3 class="jr-h">Ringkasan per nada</h3><div class="scroll-x"><table class="jr-t"><thead><tr><th scope="col">Nada</th><th scope="col">Suara</th><th scope="col">Kata yang paling khas</th><th scope="col">Paling terhubung dengan</th></tr></thead><tbody>' +
        net.groups.map(function (g) {
          var an = daftarAntar(g, net, 1)[0];
          return '<tr><th scope="row"><span class="jr-nada">' + titik(g) + esc(g.nama) + '</span></th><td class="jr-num">' + fmt(g.n) + ' <span class="jr-pct">' + Math.round(100 * g.n / net.n) + '%</span></td>' +
            '<td>' + (g.kata.length ? esc(g.kata.slice(0, 6).map(function (x) { return x.w; }).join(', ')) : '<span class="nil">belum cukup suara untuk dirangkum</span>') + '</td>' +
            '<td>' + (an ? esc(an.g.nama) + ' <span class="jr-pct">' + fmt(an.n) + ' kaitan</span>' : '<span class="nil">—</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div><div class="swipe"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M14 6l6 6-6 6"/></svg>Geser ke samping untuk melihat semua kolom</div>';
      return h;
    }
    if (p.t === 'nada') {
      var g = net.gi(p.id), an = daftarAntar(g, net, 3);
      h += '<div class="jr-dh"><h3 class="jr-h" tabindex="-1"><span class="jr-nada">' + titik(g) + esc(g.nama) + '</span> · ' + fmt(g.n) + ' suara</h3>' + kembali() + '</div>';
      if (g.kata.length) h += '<p class="jr-sub">Kata yang paling khas di kelompok ini. Angka = jumlah suara yang menyebutnya.</p><div class="jr-chips">' + g.kata.slice(0, 12).map(function (x) { return '<button type="button" class="jr-chip" data-aksi="j-kata" data-w="' + esc(x.w) + '">' + esc(x.w) + '<b>' + x.n + '</b></button>'; }).join('') + '</div>';
      h += '<p class="jr-sub">' + (an.length ? 'Paling terhubung dengan ' + an.map(function (x) { return esc(x.g.nama) + ' (' + fmt(x.n) + ' kaitan)'; }).join(', ') + '. ' : '') + 'Kaitan di dalam kelompok sendiri: ' + fmt(g.dalam) + '.</p>';
      h += '<ul class="sv-cards" role="list">' + g.anggota.slice(0, J.tampil).map(function (i) { return kartu(SUARA[i], i); }).join('') + '</ul>' + lagi(g.anggota.length - J.tampil, 'lembar');
      return h;
    }
    if (p.t === 'kata') {
      var punya = net.nodes.filter(function (nd) { return nd.kata[p.w]; }), items = [];
      punya.forEach(function (nd) { var v = SUARA[nd.i]; v.t.forEach(function (x) { var o = {}; kumpulKata(x.kutipan, o); if (o[p.w]) items.push({ x: x, v: v }); }); });
      h += '<div class="jr-dh"><h3 class="jr-h" tabindex="-1">“' + esc(p.w) + '” · disebut ' + fmt(punya.length) + ' dari ' + fmt(net.n) + ' suara</h3>' + kembali() + '</div>';
      h += '<p class="jr-sub jr-per">' + net.groups.map(function (g) { var c = punya.filter(function (nd) { return nd.g === g.id; }).length; return c ? '<span class="jr-nada">' + titik(g) + esc(g.nama) + ' ' + c + ' dari ' + g.n + '</span>' : ''; }).join('') + '</p>';
      h += items.length ? '<ul class="sv-ans jr-kutip" role="list">' + items.slice(0, J.tampil).map(function (it, j) {
        return '<li tabindex="-1" data-j="' + j + '" data-klemwrap><p class="sv-q klem k5">' + tandai(bersih(it.x.kutipan), p.w) + '</p>' +
          '<button type="button" class="sv-buka kecil" data-aksi="butir" data-klembtn aria-expanded="false" hidden>' + CHEV + '<span>Baca selengkapnya</span></button>' +
          '<p class="sv-who">' + lencanaNada(it.v.d) + esc([P.RQ_LABEL[it.x.rq] || it.x.rq, angk(it.v.d.angkatan), it.v.d.regional].filter(Boolean).join(' · ')) + ' · <button type="button" class="jr-link" data-aksi="j-suara" data-i="' + SUARA.indexOf(it.v) + '">' + esc(it.v.d.kode) + '</button></p></li>';
      }).join('') + '</ul>' + lagi(items.length - J.tampil, 'kutipan') : '<p class="sv-kosong">Kata ini muncul di ringkasan tema, bukan di kutipan.</p>';
      return h;
    }
    var v = SUARA[p.i], nd = net.nodes[p.i], d = v.d;
    h += '<div class="jr-dh"><h3 class="jr-h sv-h" tabindex="-1">' + sumber(d.jenis) + '<span class="sv-kode">' + esc(d.kode) + '</span>' + lencanaNada(d) + '</h3>' + kembali() + '</div>';
    h += '<p class="sv-who">' + esc(siapa(d)) + '</p>' + sikap(d) + ubah(d, false);
    h += '<p class="jr-sub">' + (nd.tet.length ? 'Terhubung dengan ' + nd.tet.length + ' suara lain lewat kata yang sama:' : 'Belum terhubung dengan suara lain: kata kuncinya belum dipakai suara lain.') + '</p>';
    if (nd.tet.length) h += '<ul class="jr-tet" role="list">' + nd.tet.map(function (t) { var o = SUARA[t.o].d, g = nadaDari(o.perasaan); return '<li><button type="button" class="jr-link" data-aksi="j-suara" data-i="' + t.o + '">' + titik(g) + esc(o.kode) + '</button><span>' + esc(t.sama.slice(0, 5).join(', ')) + '</span></li>'; }).join('') + '</ul>';
    return h + jawabanLengkap(v);
  }

  function renderJaringan() {
    var net = J.net = bangunJaringan();
    var tercatat = net.groups.filter(function (g) { return !g.kosong; }), tot = tercatat.reduce(function (s, g) { return s + g.n; }, 0), top = tercatat.slice().sort(function (a, b) { return b.n - a.n; })[0];
    var kalimat = top ? 'Dari ' + fmt(tot) + ' suara yang nadanya tercatat, ' + fmt(top.n) + ' (' + Math.round(100 * top.n / tot) + '%) bernada ' + top.nama.toLowerCase() + '.' : '';
    var h = '<section class="panel sv jr" aria-label="Ringkasan setiap suara"><header><h2>Ringkasan setiap suara</h2><span class="hint">' + fmt(net.n) + ' suara · ' + fmt(net.edges.length) + ' kaitan · ' + net.groups.length + ' kelompok nada</span></header>';
    if (!SUARA.length) return h + kosong() + '</section>';
    h += (kalimat ? '<p class="sv-intro jr-utama">' + esc(kalimat) + '</p>' : '') +
      (net.atas.length ? '<div class="jr-hub"><span class="jr-hublbl">Kata yang paling banyak dipakai bersama</span><div class="jr-chips">' + net.atas.slice(0, 8).map(function (w) { return '<button type="button" class="jr-chip" data-aksi="j-kata" data-w="' + esc(w) + '">' + esc(w) + '<b>' + net.df[w] + '</b></button>'; }).join('') + '</div></div>' : '') +
      '<div class="jr-legenda" role="group" aria-label="Kelompok nada">' + net.groups.map(function (g) { return '<button type="button" class="jr-pil" data-aksi="j-nada" data-id="' + esc(g.id) + '" aria-pressed="false"><svg class="cek" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 8.5 3.2 3L13 4.5"/></svg>' + titik(g) + esc(g.nama) + '<b>' + fmt(g.n) + '</b></button>'; }).join('') + '</div>' +
      '<div class="jr-peta"><svg class="jr-svg" role="img" aria-label="Peta jaringan: ' + fmt(net.n) + ' suara dalam ' + net.groups.length + ' kelompok nada dengan ' + fmt(net.edges.length) + ' kaitan. Isinya dijabarkan pada Ringkasan per nada di bawah peta."></svg><div class="jr-tip" hidden></div></div>' +
      '<p class="note jr-baca">Satu titik = satu suara, dikelompokkan menurut nadanya. Garis = dua suara memakai kata kunci yang sama; titik lebih besar = lebih banyak kaitan. Kata di dalam lingkaran paling khas di kelompok itu, makin besar makin banyak yang menyebut. Kaitan menandai kemiripan kata, bukan kesamaan pendapat. Pilih kelompok, kata, atau titik untuk membaca isinya.</p>' +
      '<div class="jr-detail"></div></section>';
    return h;
  }
  function gambarPeta() {
    var wrap = stage && stage.querySelector('.jr-peta'); if (!wrap || !J.net) return;
    var W = Math.floor(wrap.clientWidth); if (!W) return;
    if (W !== J.lebar || !J.H) { J.lebar = W; J.H = tataLetak(J.net, W); }
    var svg = wrap.querySelector('svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + J.H); svg.setAttribute('width', W); svg.setAttribute('height', J.H);
    svg.innerHTML = svgPeta(J.net, W, J.H);
  }
  function segarkanJaringan(fokus) {
    gambarPeta();
    var p = J.pilih;
    Array.prototype.forEach.call(stage.querySelectorAll('.jr-pil'), function (b) { b.setAttribute('aria-pressed', p && p.t === 'nada' && p.id === b.getAttribute('data-id') ? 'true' : 'false'); });
    var det = stage.querySelector('.jr-detail'); det.innerHTML = detailJaringan();
    tandaiGulir(); tandaiKlem();
    if (fokus) { var hd = det.querySelector('.jr-h'); if (hd && p) { hd.focus({ preventScroll: true }); hd.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }
  }
  function tip(el, e) {
    var t = stage.querySelector('.jr-tip'), wrap = stage.querySelector('.jr-peta'); if (!t) return;
    if (!el) { t.hidden = true; return; }
    var net = J.net, teks = '';
    if (el.classList.contains('jn')) { var i = +el.getAttribute('data-i'), d = SUARA[i].d, g = nadaDari(d.perasaan); teks = d.kode + ' · ' + (g.id ? g.nama : 'nada belum dicatat') + ' · ' + net.nodes[i].deg + ' kaitan'; }
    else if (el.classList.contains('jw')) { var w = el.getAttribute('data-w'), gg = net.gi(el.getAttribute('data-g')), x = gg.kata.filter(function (k) { return k.w === w; })[0]; teks = '“' + w + '” · ' + (x ? x.n : 0) + ' dari ' + gg.n + ' suara ' + gg.nama.toLowerCase(); }
    else if (el.classList.contains('jc')) { var g2 = net.gi(el.getAttribute('data-id')); teks = g2.nama + ' · ' + g2.n + ' suara'; }
    if (!teks) { t.hidden = true; return; }
    t.textContent = teks; t.hidden = false;
    var r = wrap.getBoundingClientRect(), x0 = e.clientX - r.left, y0 = e.clientY - r.top;
    t.style.left = Math.max(4, Math.min(r.width - t.offsetWidth - 4, x0 + 12)) + 'px'; t.style.top = Math.max(4, y0 - t.offsetHeight - 10) + 'px';
  }
  function arah(e) {
    if (!stage || !J.net) return;
    var svg = stage.querySelector('.jr-svg'); if (!svg) return;
    var el = e.type === 'pointerout' ? null : e.target.closest && e.target.closest('.jn, .jw, .jc');
    Array.prototype.forEach.call(svg.querySelectorAll('.h'), function (x) { x.classList.remove('h'); }); svg.classList.remove('hov');
    if (el && el.classList.contains('jn')) {
      var i = el.getAttribute('data-i'); svg.classList.add('hov'); el.classList.add('h');
      Array.prototype.forEach.call(svg.querySelectorAll('.je[data-a="' + i + '"], .je[data-b="' + i + '"]'), function (x) { x.classList.add('h'); var o = x.getAttribute('data-a') === i ? x.getAttribute('data-b') : x.getAttribute('data-a'), n2 = svg.querySelector('.jn[data-i="' + o + '"]'); if (n2) n2.classList.add('h'); });
    }
    tip(el, e);
  }

  // ---------- interaksi ----------
  function klik(e) {
    var b = e.target.closest('[data-aksi]'); if (!b) return;
    var aksi = b.getAttribute('data-aksi'), i = +b.getAttribute('data-i');
    if (aksi.slice(0, 2) === 'j-') {
      if (aksi === 'j-lagi') { J.tampil += 6; segarkanJaringan(false); return; }
      var lama = J.pilih;
      if (aksi === 'j-tutup') J.pilih = null;
      else if (aksi === 'j-nada') { var id = b.getAttribute('data-id'); J.pilih = lama && lama.t === 'nada' && lama.id === id ? null : { t: 'nada', id: id }; }
      else if (aksi === 'j-kata') J.pilih = { t: 'kata', w: b.getAttribute('data-w') };
      else if (aksi === 'j-suara') J.pilih = { t: 'suara', i: i };
      J.tampil = 6; K.buka = {};
      segarkanJaringan(true);
      if (!J.pilih) { var pil = lama && lama.t === 'nada' ? stage.querySelector('.jr-pil[data-id="' + lama.id + '"]') : stage.querySelector('.jr-pil'); if (pil && aksi === 'j-tutup') pil.focus({ preventScroll: true }); }
      return;
    }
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
    J = { net: null, pilih: null, tampil: 6, lebar: 0 };
    var a = aktif();
    stage.innerHTML = a === 'pertanyaan' ? renderPertanyaan() : a === 'tabel' ? renderTabel() : a === 'kartu' ? renderKartu() : renderJaringan();
    if (a === 'jaringan' && SUARA.length) segarkanJaringan(false);
    tandaiGulir(); tandaiKlem();
  }
  var tunda = 0;
  window.addEventListener('resize', function () { cancelAnimationFrame(tunda); tunda = requestAnimationFrame(function () { if (J.net && stage && stage.querySelector('.jr-peta')) gambarPeta(); tandaiKlem(); }); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (J.net && stage && stage.querySelector('.jr-peta')) { J.lebar = 0; gambarPeta(); } tandaiKlem(); });
  function mulai() {
    var slot = document.getElementById('suara-slot');
    if (!slot || !window.__DF_LAST) return;
    P = window.__DF_LAST; siapkan(); pasang(slot); gambar();
  }
  document.addEventListener('df:render', mulai);
  mulai();
})();
