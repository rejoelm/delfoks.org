/* Del Folks — "Peta suara menurut nada" dan "Suara per pertanyaan" di dashboard.
   dashboard.js menyiapkan #suara-peta dan #suara-rq, lalu memanggil DFSuara.render(data).

   Peta: satu titik = satu lembar (suara), dikelompokkan menurut nada (kolom "perasaan").
   Kaitan = dua suara memakai kata kunci yang sama (kemiripan kosinus berbobot idf; tiap suara
   menyimpan 3 kaitan terkuatnya). Pita antarkelompok = jumlah kaitan di antara dua kelompok.
   Frasa = 2–3 kata berurutan yang dipakai minimal dua suara. Semua dihitung di peramban dari
   data publik yang sama dengan panel lain; tidak ada data baru yang dikirim atau disimpan.
   Warna nada sudah diuji dengan dataviz/validate_palette.js (--pairs all, permukaan #fff). */
(function () {
  'use strict';

  var RQS = ['RQ1', 'RQ2', 'RQ3', 'RQ4', 'RQ5', 'RQ6'];
  var CHEV = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 3.5 4.5 4.5L6 12.5"/></svg>';
  var GESER = '<div class="swipe"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M14 6l6 6-6 6"/></svg>Geser ke samping untuk melihat semua kolom</div>';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (n) { return new Intl.NumberFormat('id-ID').format(n); };
  var bersih = function (s) { s = String(s == null ? '' : s).trim(); return /^[.\-–—\s]*$/.test(s) ? '' : s; };

  var P = null, SUARA = [], akar = null;
  var sempit = function () { return window.matchMedia('(max-width: 760px)').matches; };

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
    if (!akar) return;
    Array.prototype.forEach.call(akar.querySelectorAll('.sv [data-klemwrap]'), function (w) {
      var btn = w.querySelector('[data-klembtn]');
      if (!btn || btn.hasAttribute('data-selalu') || btn.getAttribute('aria-expanded') === 'true') return;
      btn.hidden = !Array.prototype.some.call(w.querySelectorAll('.klem'), function (el) { return el.scrollHeight > el.clientHeight + 1; });
    });
  }
  function tandaiGulir() {
    Array.prototype.forEach.call(akar.querySelectorAll('.sv .scroll-x'), function (el) {
      var upd = function () {
        var can = el.scrollWidth > el.clientWidth + 2;
        el.classList.toggle('can-scroll', can);
        el.classList.toggle('at-end', can && el.scrollLeft + el.clientWidth >= el.scrollWidth - 2);
      };
      upd(); el.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd);
    });
  }

  // ---------- kartu satu suara (dipakai di rincian peta) ----------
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

  // ---------- nada ----------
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

  // ---------- teks: kata kunci dan frasa ----------
  // STOP = kata umum yang tidak dihitung sebagai kata kunci. FUNG = kata fungsi yang tidak boleh
  // berada di tepi frasa (sangkalan boleh di depan: "belum ada wadah", "tidak tahu").
  var STOP = {}, PETA = {}, FUNG = {};
  'yang dan di ke dari untuk dengan pada adalah itu ini atau juga tidak bisa dapat akan saya kita kami mereka anda aku ada lebih sudah belum karena agar supaya jadi kalau jika seperti dalam oleh para setiap tiap semua serta namun tapi tetapi masih harus perlu sangat saja hanya bagi antar antara hal cara saat ketika sebagai secara maupun ataupun yaitu yakni pun lagi iya sih aja gitu kayak banget mungkin menurut menurutku menurutmu satu dua tiga banyak beberapa lain lainnya sama tersebut tentang terhadap sehingga bahwa apa siapa bagaimana kenapa mengapa mana kapan sendiri masing pernah telah sedang kali tau tahu kurang baik buat biar udah gak nggak tak bukan tanpa selain hingga sampai lalu kemudian setelah sebelum selama makin semakin cukup terlalu paling agak memang tentu pasti bila dgn utk dll dsb del folks delfolks alumni the and for with melalui bersama menjadi adanya merupakan kalian orang teman sesama saling sekali misalnya contohnya sebenarnya terutama apabila dimana mulai baru lama besar kecil hari tahun bulan nanti ingin mau membuat memberi memberikan mendapat mendapatkan memiliki punya jelas sesuai berbagai bentuk tetap terus kepada sebuah suatu sesuatu kamu dia kalo gimana begitu begini demikian maka pula justru bahkan malah padahal walaupun meskipun meski walau sedangkan sementara yaa yah oke deh dong kok nih tuh loh lho kan sang rasa merasa harapannya harapan berharap semoga kiranya sebaiknya seharusnya diharapkan wajar selalu sering kadang jarang biasa biasanya umumnya khususnya tinggal ikut kedepannya depan terkait mengenai soal tanya bilang kata katanya artinya berarti nantinya akhirnya pertama kedua ketiga lanjut masuk keluar atas bawah luar tengah sisi pihak bagian jenis macam tingkat level tempat syarat awal misal sebaik benar dilakukan dibuat kembali sekarang melakukan mampu dulu kebanyakan seluruh arah penting masa dunia unggul tata kelola bersedia menghambat membangun lintas hubungan berjalan peran bidang diri khusus sejak jangan berada sekedar sekadar sebenar melihat umum lewat terlebih utama cenderung berdasarkan berbeda belakang dahulu nama bagus setidak harap mengambil terjadi langsung panjang mudah melainkan sekaligus tertentu berbasis bersifat luas salah jumlah hasil terdapat minimal kondisi diluar boleh sifat memungkinkan tinggi dikarenakan sebatas akhir butuh membutuhkan dipakai mengingat sekitar terbaik mempertimbangkan diberikan cepat mending ngikut asalkan apalagi detail terpikirkan dilaksanakan menarik sebagian main sikap pola catatan sejauh alasan latar kedepan dibentuk jalan kepikiran mengetahui pikiran jangka jawab tanggung fase setuju bareng dekat jauh hidup kehidupan siap sulit terpikir'.split(' ').forEach(function (w) { STOP[w] = 1; });
  'transparansi=transparan keterbukaan=terbuka mentor=mentoring mentorship=mentoring reunian=reuni jaringan=jejaring networking=jejaring network=jejaring relasi=jejaring karir=karier loker=lowongan kesibukan=sibuk kepengurusan=pengurus pelaporan=laporan akuntabilitas=akuntabel kekompakan=kompak kepedulian=peduli kekeluargaan=keluarga info=informasi berkontribusi=kontribusi berkolaborasi=kolaborasi sharing=berbagi bergerak=gerak pekerjaan=kerja bekerja=kerja acara=kegiatan event=kegiatan komunikatif=komunikasi berkomunikasi=komunikasi dipilih=pemilihan memilih=pemilihan eksklusivisme=eksklusif ekslusif=eksklusif berorganisasi=organisasi dukungan=dukung mendukung=dukung pendukung=dukung support=dukung membantu=bantu bantuan=bantu dibantu=bantu terlibat=libat keterlibatan=libat melibatkan=libat dilibatkan=libat kepercayaan=percaya dipercaya=percaya finansial=keuangan uang=keuangan kas=dana edukasi=pendidikan akademik=pendidikan perkuliahan=kuliah kampus=kuliah wilayah=daerah lokasi=daerah domisili=daerah keaktifan=aktif berkumpul=kumpul ngumpul=kumpul pertemuan=kumpul bertemu=kumpul gathering=kumpul career=karier ketemu=kumpul region=regional channel=kanal benefit=manfaat bermanfaat=manfaat berdampak=dampak bertumbuh=tumbuh berkembang=tumbuh mengenal=kenal koneksi=terhubung menghubungkan=terhubung tukar=bertukar obrolan=ngobrol birokratis=birokrasi kandidat=calon penghambat=hambatan kepikiran=terpikir terpikirkan=terpikir'.split(' ').forEach(function (p) { var q = p.split('='); PETA[q[0]] = q[1]; });
  'yang dan di ke dari untuk dengan pada adalah itu ini atau juga bisa dapat akan saya kita kami mereka anda aku ada sudah karena agar supaya jadi kalau jika seperti dalam oleh para setiap tiap semua serta namun tapi tetapi masih harus perlu sangat saja hanya bagi antar antara hal cara saat ketika sebagai secara maupun ataupun yaitu yakni pun lagi iya sih aja gitu kayak banget mungkin menurut satu dua tiga banyak beberapa lain lainnya tersebut tentang terhadap sehingga bahwa apa siapa bagaimana kenapa mengapa mana kapan pernah telah sedang kali buat biar udah gak nggak hingga sampai lalu kemudian setelah sebelum selama makin semakin cukup terlalu paling agak memang tentu pasti bila dgn utk dll dsb the and for with melalui menjadi adanya merupakan kalian orang sekali misalnya contohnya sebenarnya terutama apabila dimana nanti ingin mau kepada sebuah suatu sesuatu kamu dia kalo gimana begitu begini demikian maka pula justru bahkan malah padahal walaupun meskipun meski walau sedangkan sementara yaa yah oke deh dong kok nih tuh loh lho kan sang rasa merasa semoga kiranya sebaiknya seharusnya selalu sering kadang biasa biasanya umumnya khususnya terkait mengenai soal bilang kata katanya artinya berarti nantinya akhirnya lebih punya memiliki membuat memberi memberikan mendapat mendapatkan tidak kurang belum bukan tanpa jangan tak del folks delfolks sma unggul'.split(' ').forEach(function (w) { FUNG[w] = 1; });
  var NEG = { tidak: 1, kurang: 1, belum: 1, bukan: 1, tanpa: 1, jangan: 1, tak: 1 };
  var UMUM = { alumni: 1, sekolah: 1, del: 1, sma: 1, unggul: 1, folks: 1 };
  var RE_KATA = /[a-zà-ÿ]+(?:-[a-zà-ÿ]+)?/g, RE_KLAUSA = /[.,;:!?()\n"“”\/|•]+|\s[-–—]\s/;
  var BENTUK = {}, LEMAH = {}; // bentuk asli tiap frasa; frasa tiga kata yang tengahnya kata fungsi
  // Frasa yang hanya mengulang kalimat pertanyaan ("pembagian regional", "bergerak sendiri-sendiri") tidak
  // dihitung sebagai frasa responden. Sumbernya: teks RQ di dashboard dan pertanyaan di halaman Isi Suara.
  var catat = false; // tulisan (BENTUK) hanya dicatat saat jaringan dibangun, supaya sama di semua panel
  var GEMA = {}, GEMA_RQ = {}, TANYA_ISIAN = [
    'Apa makna Del Folks bagi Anda, dan apa yang Anda harapkan darinya?',
    'Menurut Anda, apakah kebanyakan alumni sekarang bergerak sendiri-sendiri? Apa yang menghambat alumni untuk lebih kompak?',
    'Program apa yang paling Anda butuhkan dari Del Folks, sekarang dan nanti?',
    'Bagaimana harapan Anda soal struktur organisasi, iuran, pembagian regional, dan cara memilih ketua?',
    'Tata kelola seperti apa yang membuat Anda percaya pada pengurus?',
    'Peran apa yang bersedia Anda ambil, dan dengan syarat apa?'
  ];
  function dasar(w) {
    var h = w.indexOf('-'); if (h > 0 && w.slice(0, h) === w.slice(h + 1)) w = w.slice(0, h);
    if (w.length > 5 && w.slice(-3) === 'nya') w = w.slice(0, -3);
    return PETA[w] || w;
  }
  var isi = function (w) { return w.length >= 4 && !STOP[w]; };
  // kata kunci dan (bila frasaJuga) frasa 2–3 kata dalam satu klausa
  function ambilFitur(s, o, frasaJuga) {
    var t = String(s == null ? '' : s).toLowerCase(); if (!t) return;
    t.split(RE_KLAUSA).forEach(function (kl) {
      var ws = kl && kl.match(RE_KATA); if (!ws) return;
      var n = ws.map(dasar);
      for (var i = 0; i < ws.length; i++) {
        if (isi(n[i])) { o[n[i]] = 1; if (catat) { var bw = BENTUK[n[i]] || (BENTUK[n[i]] = {}); bw[ws[i]] = (bw[ws[i]] || 0) + 1; } }
        if (!frasaJuga) continue;
        for (var L = 2; L <= 3 && i + L <= ws.length; L++) {
          var a = n[i], b = n[i + L - 1];
          if (a.length < 3 || b.length < 3 || FUNG[b] || (FUNG[a] && !NEG[a])) continue;
          var nIsi = 0, nUmum = 0;
          for (var j = i; j < i + L; j++) { if (isi(n[j])) nIsi++; if (UMUM[n[j]]) nUmum++; }
          if (nUmum === L || (!nIsi && !(NEG[a] && b.length >= 4))) continue;
          var key = n.slice(i, i + L).join(' ');
          o[key] = 1; if (!catat) continue;
          var raw = ws.slice(i, i + L).join(' '), bk = BENTUK[key] || (BENTUK[key] = {}); bk[raw] = (bk[raw] || 0) + 1;
          if (L === 3 && FUNG[n[i + 1]]) LEMAH[key] = 1;
        }
      }
    });
  }
  var frasa = function (k) { return k.indexOf(' ') > 0; };
  var bagian = function (f) { var p = f.split(' '); return p.length === 3 ? [p[0] + ' ' + p[1], p[1] + ' ' + p[2]] : []; };
  // gema dan pecahannya: frasa tiga kata yang memuat gema, dan sisa dua katanya ("cenderung bergerak" dari "cenderung bergerak sendiri-sendiri")
  function gema(f, df) {
    if (GEMA[f]) return true;
    var b = bagian(f); if (b.length) return !!(GEMA[b[0]] || GEMA[b[1]]);
    for (var t in df) { b = bagian(t); if (b.length && (b[0] === f || b[1] === f) && (GEMA[b[0]] || GEMA[b[1]]) && df[f] <= df[t] + 1) return true; }
    return false;
  }
  // bentuk yang ditampilkan: tulisan yang paling sering dipakai responden
  function tampil(k) {
    var b = BENTUK[k]; if (!b) return k;
    return Object.keys(b).sort(function (x, y) { return b[y] - b[x] || x.length - y.length || (x < y ? -1 : 1); })[0];
  }
  // teks dengan kata atau frasa terpilih ditandai <mark>
  function tandai(s, kunci) {
    var t = String(s == null ? '' : s), toks = [], m, re = /[A-Za-zÀ-ÿ]+(?:-[A-Za-zÀ-ÿ]+)?/g, bag = kunci.split(' '), L = bag.length, out = '', pos = 0;
    while ((m = re.exec(t))) toks.push({ a: m.index, b: m.index + m[0].length, n: dasar(m[0].toLowerCase()) });
    for (var i = 0; i + L <= toks.length; i++) {
      var ok = true, j;
      for (j = 0; j < L; j++) if (toks[i + j].n !== bag[j]) { ok = false; break; }
      for (j = 0; ok && j < L - 1; j++) if (/\S/.test(t.slice(toks[i + j].b, toks[i + j + 1].a))) ok = false;
      if (!ok) continue;
      out += esc(t.slice(pos, toks[i].a)) + '<mark>' + esc(t.slice(toks[i].a, toks[i + L - 1].b)) + '</mark>'; pos = toks[i + L - 1].b; i += L - 1;
    }
    return out + esc(t.slice(pos));
  }
  // daftar "lewat apa": frasa dulu, lalu kata yang belum termuat di frasa itu
  function ringkasLewat(keys, maks) {
    var fr = keys.filter(frasa), dipakai = {}; fr.forEach(function (k) { k.split(' ').forEach(function (w) { dipakai[w] = 1; }); });
    return fr.concat(keys.filter(function (k) { return !frasa(k) && !dipakai[k]; })).slice(0, maks).map(tampil);
  }

  // ---------- jaringan ----------
  var J = { net: null, pilih: null, tampil: 6, lebar: 0 };

  function bangunJaringan() {
    BENTUK = {}; LEMAH = {}; GEMA = {};
    Object.keys(P.RQ_FULL || {}).forEach(function (q) { ambilFitur(P.RQ_FULL[q], GEMA, true); }); TANYA_ISIAN.forEach(function (q) { ambilFitur(q, GEMA, true); });
    GEMA_RQ = {}; RQS.forEach(function (q, i) { var o = GEMA_RQ[q] = {}; ambilFitur((P.RQ_FULL || {})[q], o, true); ambilFitur(TANYA_ISIAN[i], o, true); });
    BENTUK = {}; LEMAH = {}; catat = true; // tulisan kata dan frasa diambil dari responden, bukan dari pertanyaan
    var n = SUARA.length, k;
    // kata kunci dari kutipan, tema dan "yang harus diubah"; frasa hanya dari kata-kata responden sendiri
    var docs = SUARA.map(function (v) { var o = {}; v.t.forEach(function (x) { ambilFitur(x.kutipan, o, true); ambilFitur(x.tema, o, false); }); ambilFitur(v.d.harus_diubah, o, true); return o; });
    catat = false;
    var df = {}; docs.forEach(function (o) { for (var w in o) df[w] = (df[w] || 0) + 1; });
    var minDf = n >= 30 ? 3 : 2, kunci = {}, F = {};
    for (k in df) {
      if (frasa(k)) { if (df[k] >= (LEMAH[k] ? 3 : 2) && !gema(k, df)) F[k] = df[k]; }
      else if (df[k] >= minDf && (n < 8 || df[k] <= 0.6 * n)) kunci[k] = Math.log(n / df[k]);
    }
    // frasa yang saling memuat: simpan yang lebih panjang bila sama seringnya, yang lebih pendek bila jauh lebih sering
    Object.keys(F).forEach(function (f) { bagian(f).forEach(function (s) { if (F[f] && F[s] && F[s] <= F[f] + 1) delete F[s]; }); });
    Object.keys(F).forEach(function (f) { if (bagian(f).some(function (s) { return F[s] >= 2 * F[f]; })) delete F[f]; });

    var vec = docs.map(function (o) { var v = {}, s = 0; for (var w in o) if (kunci[w] != null) { v[w] = kunci[w]; s += kunci[w] * kunci[w]; } return { v: v, n: Math.sqrt(s) }; });
    // 3 kaitan terkuat per suara, minimal dua kata kunci bersama
    var ikat = {}, calon = SUARA.map(function () { return []; });
    for (var a = 0; a < n; a++) for (var b = a + 1; b < n; b++) {
      if (!vec[a].n || !vec[b].n) continue;
      var sama = [], s = 0; for (k in vec[a].v) if (vec[b].v[k] != null) { sama.push(k); s += kunci[k] * kunci[k]; }
      if (sama.length < 2) continue;
      var c = s / (vec[a].n * vec[b].n); if (c < 0.08) continue;
      sama.sort(function (x, y) { return kunci[y] - kunci[x] || (x < y ? -1 : 1); });
      var fr = []; for (k in docs[a]) if (F[k] && docs[b][k]) fr.push(k);
      fr.sort(function (x, y) { return F[x] - F[y] || (x < y ? -1 : 1); });
      var e = { c: c, sama: fr.concat(sama) };
      calon[a].push({ o: b, e: e }); calon[b].push({ o: a, e: e });
    }
    calon.forEach(function (l, i) { l.sort(function (x, y) { return y.e.c - x.e.c || x.o - y.o; }); l.slice(0, 3).forEach(function (t) { var a = Math.min(i, t.o), b = Math.max(i, t.o); ikat[a + '|' + b] = { a: a, b: b, c: t.e.c, sama: t.e.sama }; }); });
    var edges = Object.keys(ikat).map(function (x) { return ikat[x]; });
    var nodes = SUARA.map(function (v, i) { return { i: i, g: nadaDari(v.d.perasaan).id, fitur: docs[i], deg: 0, tet: [] }; });
    edges.forEach(function (e) { nodes[e.a].deg++; nodes[e.b].deg++; nodes[e.a].tet.push({ o: e.b, sama: e.sama }); nodes[e.b].tet.push({ o: e.a, sama: e.sama }); });

    var groups = NADA.map(function (g) { return { id: g.id, nama: g.nama, warna: g.warna, kosong: !!g.kosong, anggota: [], dalam: 0 }; }), gi = {};
    groups.forEach(function (g, i) { gi[g.id] = i; });
    nodes.forEach(function (nd) { groups[gi[nd.g]].anggota.push(nd.i); });
    // pita: kaitan antara dua kelompok, dan frasa/kata yang paling sering menjadi penghubungnya
    var pitaMap = {};
    edges.forEach(function (e) {
      var x = nodes[e.a].g, y = nodes[e.b].g;
      if (x === y) { groups[gi[x]].dalam++; return; }
      if (gi[x] > gi[y]) { var t = x; x = y; y = t; }
      var p = pitaMap[x + '|' + y] || (pitaMap[x + '|' + y] = { a: x, b: y, n: 0, hitung: {}, pasangan: [] });
      p.n++; p.pasangan.push(e); e.sama.forEach(function (w) { p.hitung[w] = (p.hitung[w] || 0) + 1; });
    });
    var pita = Object.keys(pitaMap).map(function (x) { return pitaMap[x]; }).sort(function (x, y) { return y.n - x.n || gi[x.a] - gi[y.a] || gi[x.b] - gi[y.b]; });
    pita.forEach(function (p) {
      p.lewat = Object.keys(p.hitung).sort(function (x, y) { return (frasa(y) - frasa(x)) || p.hitung[y] - p.hitung[x] || (x < y ? -1 : 1); }); // frasa dulu, lalu kata
      p.pasangan.sort(function (x, y) { return y.c - x.c; });
    });
    groups = groups.filter(function (g) { return g.anggota.length; });
    var satu = groups.length < 2; // satu kelompok saja: tidak ada pembanding, pakai yang tersering
    groups.forEach(function (g) {
      var ng = g.n = g.anggota.length, c = {};
      g.anggota.forEach(function (i) { for (var w in docs[i]) if (F[w] || kunci[w] != null) c[w] = (c[w] || 0) + 1; });
      // "khas" = dipakai lebih sering daripada yang diperkirakan dari seluruh suara (teramati − harapan)
      var khas = function (keys, ambang, maks) {
        return keys.filter(function (w) { return c[w] >= ambang; }).map(function (w) { return { k: w, n: c[w], skor: c[w] - ng * df[w] / n }; })
          .filter(function (x) { return x.skor > 0 || satu; })
          .sort(function (x, y) { return y.skor - x.skor || (x.k < y.k ? -1 : 1); }).slice(0, maks)
          .sort(function (x, y) { return y.n - x.n || y.skor - x.skor || (x.k < y.k ? -1 : 1); }); // tampil: paling banyak dipakai dulu
      };
      var ks = Object.keys(c), dipakai = {};
      g.frasa = khas(ks.filter(frasa), Math.max(2, Math.round(ng * 0.08)), 10);
      g.frasa.forEach(function (x) { x.k.split(' ').forEach(function (w) { dipakai[w] = 1; }); });
      g.kata = khas(ks.filter(function (w) { return !frasa(w) && !dipakai[w]; }), Math.max(2, Math.round(ng * 0.12)), 8);
      if (ng < 3) { g.frasa = []; g.kata = []; } // satu-dua lembar bukan kelompok: tidak dirangkum
    });
    var urut = function (o) { return Object.keys(o).sort(function (x, y) { return df[y] - df[x] || (x < y ? -1 : 1); }); };
    return { n: n, nodes: nodes, edges: edges, groups: groups, pita: pita, df: df, atasFrasa: urut(F), atasKata: urut(kunci),
      gi: function (id) { for (var i = 0; i < groups.length; i++) if (groups[i].id === id) return groups[i]; return null; },
      pitaDari: function (a, b) { for (var i = 0; i < pita.length; i++) if ((pita[i].a === a && pita[i].b === b) || (pita[i].a === b && pita[i].b === a)) return pita[i]; return null; } };
  }

  // ---- tata letak: lingkaran kelompok dipadatkan, simpul di tepi, frasa dan kata di tengah
  var kanvasUkur = null;
  function lebarTeks(t, fs, bobot) { if (!kanvasUkur) kanvasUkur = document.createElement('canvas').getContext('2d'); kanvasUkur.font = (bobot || 600) + ' ' + fs + 'px "Plus Jakarta Sans", system-ui, sans-serif'; return kanvasUkur.measureText(t).width; }
  function tataLetak(net, W) {
    var kecil = W < 560, sedang = !kecil && W < 900, pad = kecil ? 4 : 10, gap = kecil ? 20 : 40, label = 22;
    var G = net.groups.slice().sort(function (a, b) { return b.n - a.n; }), m = G.length, minY, maxY;
    var gx = kecil ? 0.09 : sedang ? 0.03 : 0.008, gy = kecil ? 0.012 : sedang ? 0.03 : 0.09, Hmaks = kecil ? 2.8 * W : sedang ? 0.9 * W : Math.max(440, 0.52 * W);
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
    net.groups.forEach(function (g) {
      // simpul di tepi lingkaran, menghadap kelompok tempat kaitannya berada
      var rr = g.R - rmax - 2, k = g.anggota.length, pref = g.anggota.map(function (i, idx) {
        var nd = net.nodes[i], vx = 0, vy = 0;
        nd.tet.forEach(function (t) { var o = net.gi(net.nodes[t.o].g); if (o !== g) { var dx = o.x - g.x, dy = o.y - g.y, d = Math.sqrt(dx * dx + dy * dy) || 1; vx += dx / d; vy += dy / d; } });
        return { i: i, a: (vx || vy) ? Math.atan2(vy, vx) : -Math.PI + 2 * Math.PI * (idx + 0.5) / k };
      }).sort(function (x, y) { return x.a - y.a || x.i - y.i; });
      var th0 = 0, best = Infinity;
      for (var r = 0; r < k; r++) { var off = -Math.PI + 2 * Math.PI * r / k / 4, tot = 0; pref.forEach(function (p, j) { var d = Math.abs(p.a - (off + 2 * Math.PI * j / k)); tot += Math.min(d, 2 * Math.PI - d); }); if (tot < best) { best = tot; th0 = off; } }
      pref.forEach(function (p, j) { var nd = net.nodes[p.i], th = th0 + 2 * Math.PI * j / k; nd.x = g.x + Math.cos(th) * rr; nd.y = g.y + Math.sin(th) * rr; nd.r = Math.max(rmin, Math.min(rmax, rmin - 1 + 1.9 * Math.sqrt(nd.deg))); });
      // frasa lalu kata: spiral dari tengah, tanpa tumpang-tindih, tetap di dalam lingkaran
      var Rin = rr - rmax - 4, fK = kecil ? 9.5 : 11, f0 = kecil ? 10.5 : 12, f1 = Math.max(f0 + 1.5, Math.min(18, Rin * 0.15)), kotak = [];
      function taruh(lines, fs, bobot) {
        var w = 0; lines.forEach(function (l) { w = Math.max(w, lebarTeks(l, fs, bobot)); }); w += 8; var h = fs * 1.22 * lines.length;
        for (var t = 0; t < 900; t++) {
          var an = t * 0.31, ra = 0.55 * an, px = g.x + Math.cos(an) * ra * 1.3, py = g.y + Math.sin(an) * ra;
          var x0 = px - w / 2, x1 = px + w / 2, y0 = py - h / 2, y1 = py + h / 2, dxm = Math.max(Math.abs(x0 - g.x), Math.abs(x1 - g.x)), dym = Math.max(Math.abs(y0 - g.y), Math.abs(y1 - g.y));
          if (dxm * dxm + dym * dym > Rin * Rin) { if (ra > Rin) break; continue; }
          if (kotak.some(function (b) { return x0 < b[2] + 2 && x1 > b[0] - 2 && y0 < b[3] + 1 && y1 > b[1] - 1; })) continue;
          kotak.push([x0, y0, x1, y1]); return { x: px, y: py };
        }
        return null;
      }
      var fr = g.frasa.slice(0, kecil ? 6 : 10), cmax = 1, cmin = Infinity;
      fr.forEach(function (x) { cmax = Math.max(cmax, x.n); cmin = Math.min(cmin, x.n); });
      g.awan = [];
      fr.forEach(function (x) {
        var teks = tampil(x.k), fs = Math.round((f0 + (f1 - f0) * Math.sqrt((x.n - cmin) / ((cmax - cmin) || 1))) * 2) / 2, lines = [teks], pos = taruh(lines, fs, 700);
        if (!pos) { // tidak muat sebaris: pecah jadi dua baris
          var bag = teks.split(' '), cut = bag.length === 2 ? 1 : (lebarTeks(bag[0], fs, 700) > lebarTeks(bag[2], fs, 700) ? 1 : 2);
          lines = [bag.slice(0, cut).join(' '), bag.slice(cut).join(' ')]; pos = taruh(lines, fs, 700);
        }
        if (pos) g.awan.push({ k: x.k, n: x.n, fs: fs, x: pos.x, y: pos.y, lines: lines, f: 1 });
      });
      g.kata.slice(0, kecil ? 4 : 8).forEach(function (x) { var teks = tampil(x.k), pos = taruh([teks], fK, 500); if (pos) g.awan.push({ k: x.k, n: x.n, fs: fK, x: pos.x, y: pos.y, lines: [teks], f: 0 }); });
    });
    return H;
  }

  function svgPeta(net, W, H) {
    var p = J.pilih, N = net.nodes, kecil = W < 560, h = '', defs = '', f1 = function (x) { return x.toFixed(1); };
    var nyala = function (nd) { // apakah simpul ini bagian dari pilihan
      if (!p) return true;
      if (p.t === 'nada') return nd.g === p.id;
      if (p.t === 'pita') return nd.g === p.a || nd.g === p.b;
      if (p.t === 'kata') return !!nd.fitur[p.k];
      return nd.i === p.i || nd.tet.some(function (t) { return t.o === p.i; });
    };
    var redupG = function (g) { return p && ((p.t === 'nada' && p.id !== g.id) || (p.t === 'pita' && p.a !== g.id && p.b !== g.id)); };
    // pita antarkelompok: tebal = banyaknya kaitan; warna berpindah dari kelompok satu ke kelompok lain
    var nmax = 1; net.pita.forEach(function (b) { nmax = Math.max(nmax, b.n); });
    var wmin = kecil ? 1.5 : 2, wmax = kecil ? 11 : 22, pita = '', lencana = '', terpasang = [], jarak = kecil ? 22 : 28;
    // label kelompok (di bawah lingkaran) ikut dihindari oleh angka pita
    var fsL = kecil ? 11.5 : 12.5, labels = net.groups.map(function (g) { var lw = lebarTeks(g.nama + ' · ' + g.n, fsL, 700) * 1.04 + 14; return { g: g, w: lw, x: Math.max(8, Math.min(W - lw - 8, g.x - lw / 2)), y: g.y + g.R + 12 }; });
    net.pita.forEach(function (b, idx) {
      var A = net.gi(b.a), B = net.gi(b.b), dx = B.x - A.x, dy = B.y - A.y, d = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / d, uy = dy / d;
      var x1 = A.x + ux * A.R, y1 = A.y + uy * A.R, x2 = B.x - ux * B.R, y2 = B.y - uy * B.R, w = wmin + (wmax - wmin) * b.n / nmax, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      var on = p && ((p.t === 'nada' && (b.a === p.id || b.b === p.id)) || (p.t === 'pita' && net.pitaDari(p.a, p.b) === b)), cls = p ? (on ? ' on' : ' dim') : '';
      var garis = 'M' + f1(x1) + ' ' + f1(y1) + 'L' + f1(x2) + ' ' + f1(y2);
      defs += '<linearGradient id="jp' + idx + '" gradientUnits="userSpaceOnUse" x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '"><stop offset="0" stop-color="' + A.warna + '"/><stop offset="1" stop-color="' + B.warna + '"/></linearGradient>';
      pita += '<g class="jp' + cls + '" data-aksi="j-pita" data-a="' + esc(b.a) + '" data-b="' + esc(b.b) + '"><path class="hit" d="' + garis + '" stroke-width="' + Math.max(w + 8, 24) + '"/><path class="isi" d="' + garis + '" stroke="url(#jp' + idx + ')" stroke-width="' + f1(w) + '"/></g>';
      // angka kaitan di atas pita: di tengah bila bisa; digeser bila bertabrakan dengan angka lain atau tertutup lingkaran
      if (b.n < 3 && idx >= 6) return;
      var pjg = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)), pos = null;
      [0.5, 0.36, 0.64, 0.24, 0.76].some(function (t) {
        var px = x1 + (x2 - x1) * t, py = y1 + (y2 - y1) * t;
        if (Math.min(t, 1 - t) * pjg < 13) return false;
        if (net.groups.some(function (g) { return g !== A && g !== B && Math.sqrt((g.x - px) * (g.x - px) + (g.y - py) * (g.y - py)) < g.R + 11; })) return false;
        if (terpasang.some(function (q) { return Math.sqrt((q[0] - px) * (q[0] - px) + (q[1] - py) * (q[1] - py)) < jarak; })) return false;
        if (labels.some(function (l) { return px > l.x - 16 && px < l.x + l.w + 16 && Math.abs(py - l.y) < 21; })) return false;
        pos = [px, py]; return true;
      });
      if (!pos) return;
      terpasang.push(pos);
      var fs = kecil ? 10 : 11, rh = kecil ? 8 : 9.5, rw = Math.max(rh, lebarTeks(String(b.n), fs, 700) / 2 + 5);
      lencana += '<g class="jb' + cls + '"><rect x="' + f1(pos[0] - rw) + '" y="' + f1(pos[1] - rh) + '" width="' + f1(rw * 2) + '" height="' + rh * 2 + '" rx="' + rh + '"/><text x="' + f1(pos[0]) + '" y="' + f1(pos[1] + fs * 0.36) + '" font-size="' + fs + '">' + b.n + '</text></g>';
    });
    h += '<defs>' + defs + '</defs><g class="jp-g">' + pita + '</g>';
    // lingkaran kelompok (alas putih menutup pita yang lewat di belakangnya) + label di bawahnya
    labels.forEach(function (l) {
      var g = l.g;
      h += '<g class="jg' + (redupG(g) ? ' dim' : '') + '">' +
        '<circle class="jalas" cx="' + f1(g.x) + '" cy="' + f1(g.y) + '" r="' + g.R + '"/>' +
        '<circle class="jc' + (g.kosong ? ' kosong' : '') + '" data-aksi="j-nada" data-id="' + esc(g.id) + '" cx="' + f1(g.x) + '" cy="' + f1(g.y) + '" r="' + g.R + '" style="--c:' + g.warna + '"/>' +
        '<rect class="jalas" x="' + f1(l.x - 6) + '" y="' + f1(l.y - 9) + '" width="' + f1(l.w + 12) + '" height="18" rx="9"/>' +
        '<circle class="jk' + (g.kosong ? ' kosong' : '') + '" cx="' + f1(l.x + 4) + '" cy="' + f1(l.y) + '" r="4" style="--c:' + g.warna + '"/>' +
        '<text class="jl" x="' + f1(l.x + 14) + '" y="' + f1(l.y + fsL * 0.36) + '" font-size="' + fsL + '">' + esc(g.nama + ' · ' + g.n) + '</text></g>';
    });
    h += '<g class="jb-g">' + lencana + '</g>';
    // kaitan antarsuara: hanya tampil untuk suara, frasa atau pita yang sedang dipilih atau disorot
    h += '<g class="je-g">' + net.edges.map(function (e) {
      var a = N[e.a], b = N[e.b], ga = net.gi(a.g), gb = net.gi(b.g), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, cx, cy, on = false;
      if (ga === gb) { cx = mx * 0.45 + ga.x * 0.55; cy = my * 0.45 + ga.y * 0.55; }
      else { var dx = b.x - a.x, dy = b.y - a.y, sgn = ((W / 2 - mx) * -dy + (H / 2 - my) * dx) > 0 ? 1 : -1; cx = mx - dy * 0.12 * sgn; cy = my + dx * 0.12 * sgn; }
      if (p) {
        if (p.t === 'pita') on = (a.g === p.a && b.g === p.b) || (a.g === p.b && b.g === p.a);
        else if (p.t === 'kata') on = e.sama.indexOf(p.k) > -1;
        else if (p.t === 'suara') on = e.a === p.i || e.b === p.i;
      }
      return '<path class="je' + (on ? ' on' : '') + '" data-a="' + e.a + '" data-b="' + e.b + '" d="M' + f1(a.x) + ' ' + f1(a.y) + 'Q' + f1(cx) + ' ' + f1(cy) + ' ' + f1(b.x) + ' ' + f1(b.y) + '"/>';
    }).join('') + '</g>';
    // frasa dan kata di dalam lingkaran
    net.groups.forEach(function (g) {
      h += '<g class="jw-g' + (redupG(g) ? ' dim' : '') + '">' + g.awan.map(function (x) {
        var cls = 'jw' + (x.f ? ' f' : '');
        if (p && p.t === 'kata') cls += x.k === p.k ? ' on' : ' dim';
        else if (p && p.t === 'suara') cls += N[p.i].fitur[x.k] ? ' on' : ' dim';
        var L = x.lines.length;
        return '<text class="' + cls + '" data-aksi="j-kata" data-k="' + esc(x.k) + '" data-g="' + esc(g.id) + '" font-size="' + x.fs + '">' + x.lines.map(function (l, i) {
          return '<tspan x="' + f1(x.x) + '" y="' + f1(x.y + (i - (L - 1) / 2) * x.fs * 1.22 + x.fs * 0.36) + '">' + esc(l) + '</tspan>'; }).join('') + '</text>';
      }).join('') + '</g>';
    });
    // simpul
    h += '<g class="jn-g">' + N.map(function (nd) {
      var g = net.gi(nd.g), cls = 'jn' + (p ? (nyala(nd) ? '' : ' dim') : '') + (p && p.t === 'suara' && p.i === nd.i ? ' sel' : '');
      return '<g class="' + cls + '" data-aksi="j-suara" data-i="' + nd.i + '"><circle class="hit" cx="' + f1(nd.x) + '" cy="' + f1(nd.y) + '" r="' + Math.max(nd.r + 3, kecil ? 0 : 10) + '"/>' +
        '<circle class="dot' + (g.kosong ? ' kosong' : '') + '" cx="' + f1(nd.x) + '" cy="' + f1(nd.y) + '" r="' + f1(nd.r) + '" style="--c:' + g.warna + '"/></g>';
    }).join('') + '</g>';
    return h;
  }

  // ---- rincian di bawah peta
  function pitaKelompok(g, net) { return net.pita.filter(function (b) { return b.a === g.id || b.b === g.id; }); }
  function lawan(b, g, net) { return net.gi(b.a === g.id ? b.b : b.a); }
  function kembali() { return '<button type="button" class="sv-buka jr-kembali" data-aksi="j-tutup"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg><span>Kembali ke ringkasan per nada</span></button>'; }
  function lagi(sisa, apa) { return sisa > 0 ? '<div class="more"><button type="button" class="btn ghost" data-aksi="j-lagi">Tampilkan ' + Math.min(6, sisa) + ' ' + apa + ' berikutnya</button></div>' : ''; }
  function chipKata(k, n) { return '<button type="button" class="jr-chip' + (frasa(k) ? ' f' : '') + '" data-aksi="j-kata" data-k="' + esc(k) + '">' + esc(tampil(k)) + '<b>' + n + '</b></button>'; }
  function tombolSuara(i) { var d = SUARA[i].d; return '<button type="button" class="jr-link" data-aksi="j-suara" data-i="' + i + '">' + titik(nadaDari(d.perasaan)) + esc(d.kode) + '</button>'; }

  function detailJaringan() {
    var net = J.net, p = J.pilih, h = '', g, an;
    if (!p) { // ringkasan per nada = isi peta dalam bentuk tabel
      h += '<h3 class="jr-h">Ringkasan per nada</h3><div class="scroll-x"><table class="jr-t"><thead><tr><th scope="col">Nada</th><th scope="col">Lembar</th><th scope="col">Frasa dan kata paling khas</th><th scope="col">Paling terkait dengan</th></tr></thead><tbody>' +
        net.groups.map(function (g) {
          var b = pitaKelompok(g, net)[0], isi = g.frasa.slice(0, 4).map(function (x) { return '<b>' + esc(tampil(x.k)) + '</b>'; }).concat(g.kata.slice(0, 3).map(function (x) { return esc(tampil(x.k)); }));
          return '<tr><th scope="row"><span class="jr-nada">' + titik(g) + esc(g.nama) + '</span></th><td class="jr-num">' + fmt(g.n) + ' <span class="jr-pct">' + Math.round(100 * g.n / net.n) + '%</span></td>' +
            '<td>' + (isi.length ? isi.join(' · ') : '<span class="nil">belum cukup lembar untuk dirangkum</span>') + '</td>' +
            '<td>' + (b ? esc(lawan(b, g, net).nama) + ' <span class="jr-pct">' + fmt(b.n) + ' kaitan' + (b.lewat.length ? ', lewat ' + esc(ringkasLewat(b.lewat, 3).join(', ')) : '') + '</span>' : '<span class="nil">belum ada kaitan</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div>' + GESER;
      return h;
    }
    if (p.t === 'nada') {
      g = net.gi(p.id); an = pitaKelompok(g, net);
      h += '<div class="jr-dh"><h3 class="jr-h" tabindex="-1"><span class="jr-nada">' + titik(g) + esc(g.nama) + '</span> · ' + fmt(g.n) + ' lembar</h3>' + kembali() + '</div>';
      if (g.frasa.length || g.kata.length) h += '<p class="jr-sub">Frasa dan kata yang paling khas di kelompok ini. Angka = jumlah lembar yang memakainya.</p><div class="jr-chips">' + g.frasa.map(function (x) { return chipKata(x.k, x.n); }).join('') + g.kata.map(function (x) { return chipKata(x.k, x.n); }).join('') + '</div>';
      if (an.length) h += '<p class="jr-sub">Terkait dengan kelompok lain. Angka = jumlah kaitan.</p><div class="jr-chips">' + an.map(function (b) { var o = lawan(b, g, net); return '<button type="button" class="jr-chip" data-aksi="j-pita" data-a="' + esc(b.a) + '" data-b="' + esc(b.b) + '">' + titik(o) + esc(o.nama) + '<b>' + fmt(b.n) + '</b></button>'; }).join('') + '</div>';
      h += '<p class="jr-sub">Kaitan di dalam kelompok sendiri: ' + fmt(g.dalam) + '.</p>';
      h += '<ul class="sv-cards" role="list">' + g.anggota.slice(0, J.tampil).map(function (i) { return kartu(SUARA[i], i); }).join('') + '</ul>' + lagi(g.anggota.length - J.tampil, 'lembar');
      return h;
    }
    if (p.t === 'pita') {
      var b = net.pitaDari(p.a, p.b), A = net.gi(b.a), B = net.gi(b.b);
      h += '<div class="jr-dh"><h3 class="jr-h" tabindex="-1"><span class="jr-nada">' + titik(A) + esc(A.nama) + '</span> ↔ <span class="jr-nada">' + titik(B) + esc(B.nama) + '</span> · ' + fmt(b.n) + ' kaitan</h3>' + kembali() + '</div>';
      h += '<p class="jr-sub">' + fmt(b.n) + ' pasang lembar dari dua kelompok ini memakai frasa atau kata kunci yang sama. Yang paling sering menjadi penghubung (angka = jumlah pasangan):</p>' +
        '<div class="jr-chips">' + b.lewat.slice(0, 10).map(function (k) { return chipKata(k, b.hitung[k]); }).join('') + '</div>';
      h += '<ul class="jr-tet jr-pas" role="list">' + b.pasangan.slice(0, J.tampil).map(function (e) {
        var x = net.nodes[e.a].g === b.a ? e.a : e.b, y = x === e.a ? e.b : e.a;
        return '<li>' + tombolSuara(x) + '<span aria-hidden="true">↔</span>' + tombolSuara(y) + '<span>lewat ' + esc(ringkasLewat(e.sama, 4).join(', ')) + '</span></li>'; }).join('') + '</ul>' + lagi(b.pasangan.length - J.tampil, 'pasangan');
      return h;
    }
    if (p.t === 'kata') {
      var punya = net.nodes.filter(function (nd) { return nd.fitur[p.k]; }), items = [];
      punya.forEach(function (nd) { var v = SUARA[nd.i]; v.t.forEach(function (x) { var o = {}; ambilFitur(x.kutipan, o, true); if (o[p.k]) items.push({ x: x, v: v }); }); });
      h += '<div class="jr-dh"><h3 class="jr-h" tabindex="-1">“' + esc(tampil(p.k)) + '” · dipakai ' + fmt(punya.length) + ' dari ' + fmt(net.n) + ' lembar</h3>' + kembali() + '</div>';
      h += '<p class="jr-sub jr-per">' + net.groups.map(function (g) { var c = punya.filter(function (nd) { return nd.g === g.id; }).length; return c ? '<span class="jr-nada">' + titik(g) + esc(g.nama) + ' ' + c + ' dari ' + g.n + '</span>' : ''; }).join('') + '</p>';
      h += items.length ? '<ul class="sv-ans jr-kutip" role="list">' + items.slice(0, J.tampil).map(function (it, j) {
        return '<li tabindex="-1" data-j="' + j + '" data-klemwrap><p class="sv-q klem k5">' + tandai(bersih(it.x.kutipan), p.k) + '</p>' +
          '<button type="button" class="sv-buka kecil" data-aksi="butir" data-klembtn aria-expanded="false" hidden>' + CHEV + '<span>Baca selengkapnya</span></button>' +
          '<p class="sv-who">' + esc([P.RQ_LABEL[it.x.rq] || it.x.rq, angk(it.v.d.angkatan), it.v.d.regional].filter(Boolean).join(' · ')) + ' · ' + tombolSuara(SUARA.indexOf(it.v)) + '</p></li>';
      }).join('') + '</ul>' + lagi(items.length - J.tampil, 'kutipan') : '<p class="sv-kosong">Kata ini muncul di ringkasan tema, bukan di kutipan.</p>';
      return h;
    }
    var v = SUARA[p.i], nd = net.nodes[p.i], d = v.d;
    h += '<div class="jr-dh"><h3 class="jr-h sv-h" tabindex="-1">' + sumber(d.jenis) + '<span class="sv-kode">' + esc(d.kode) + '</span>' + lencanaNada(d) + '</h3>' + kembali() + '</div>';
    h += '<p class="sv-who">' + esc(siapa(d)) + '</p>' + sikap(d) + ubah(d, false);
    h += '<p class="jr-sub">' + (nd.tet.length ? 'Terkait dengan ' + nd.tet.length + ' lembar lain lewat frasa atau kata yang sama:' : 'Belum terkait dengan lembar lain: kata kuncinya belum dipakai lembar lain.') + '</p>';
    if (nd.tet.length) h += '<ul class="jr-tet" role="list">' + nd.tet.map(function (t) { return '<li>' + tombolSuara(t.o) + '<span>lewat ' + esc(ringkasLewat(t.sama, 4).join(', ')) + '</span></li>'; }).join('') + '</ul>';
    return h + jawabanLengkap(v);
  }

  function renderPeta() {
    var net = J.net = bangunJaringan();
    var tercatat = net.groups.filter(function (g) { return !g.kosong; }), tot = tercatat.reduce(function (s, g) { return s + g.n; }, 0), top = tercatat.slice().sort(function (a, b) { return b.n - a.n; })[0];
    var kalimat = top ? 'Dari ' + fmt(tot) + ' lembar yang nadanya tercatat, ' + fmt(top.n) + ' (' + Math.round(100 * top.n / tot) + '%) bernada ' + top.nama.toLowerCase() + '.' : '';
    var hub = net.atasFrasa.slice(0, sempit() ? 3 : 5).concat(net.atasKata.slice(0, sempit() ? 2 : 4));
    var h = '<section class="panel sv jr enter" aria-label="Peta suara menurut nada"><header><h2>Peta suara menurut nada</h2><span class="hint">' + fmt(net.n) + ' lembar · ' + fmt(net.edges.length) + ' kaitan · ' + net.groups.length + ' kelompok nada</span></header>';
    if (!SUARA.length) return h + kosong() + '</section>';
    h += (kalimat ? '<p class="sv-intro jr-utama">' + esc(kalimat) + '</p>' : '') +
      (hub.length ? '<div class="jr-hub"><span class="jr-hublbl">Paling banyak dipakai bersama</span><div class="jr-chips">' + hub.map(function (k) { return chipKata(k, net.df[k]); }).join('') + '</div></div>' : '') +
      '<div class="jr-legenda" role="group" aria-label="Kelompok nada">' + net.groups.map(function (g) { return '<button type="button" class="jr-pil" data-aksi="j-nada" data-id="' + esc(g.id) + '" aria-pressed="false"><svg class="cek" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 8.5 3.2 3L13 4.5"/></svg>' + titik(g) + esc(g.nama) + '<b>' + fmt(g.n) + '</b></button>'; }).join('') + '</div>' +
      '<div class="jr-peta"><svg class="jr-svg" role="img" aria-label="Peta jaringan: ' + fmt(net.n) + ' lembar dalam ' + net.groups.length + ' kelompok nada dengan ' + fmt(net.edges.length) + ' kaitan. Isinya dijabarkan pada Ringkasan per nada di bawah peta."></svg><div class="jr-tip" hidden></div></div>' +
      '<ul class="jr-kunci" aria-label="Cara membaca peta">' +
        '<li><svg viewBox="0 0 34 16" width="34" height="16" aria-hidden="true"><circle cx="7" cy="8" r="3.5" fill="#5f6a7e"/><circle cx="24" cy="8" r="7" fill="#5f6a7e"/></svg><span><b>Titik</b> = satu lembar (satu orang; Del Talks dua orang). Makin besar, makin banyak kaitannya dengan lembar lain.</span></li>' +
        '<li><svg viewBox="0 0 34 16" width="34" height="16" aria-hidden="true"><path d="M2 4h30" stroke="#5f6a7e" stroke-width="2" stroke-linecap="round"/><path d="M5 11h24" stroke="#5f6a7e" stroke-width="8" stroke-linecap="round"/></svg><span><b>Pita</b> antara dua kelompok. Makin tebal, makin banyak pasangan lembar yang memakai frasa atau kata yang sama; angkanya jumlah kaitan.</span></li>' +
        '<li><svg viewBox="0 0 34 16" width="34" height="16" aria-hidden="true"><path d="M3 13Q17 -2 31 13" fill="none" stroke="#16213a" stroke-width="1.4"/><circle cx="3" cy="13" r="2.5" fill="#16213a"/><circle cx="31" cy="13" r="2.5" fill="#16213a"/></svg><span><b>Garis tipis</b> muncul saat satu titik, frasa atau pita dipilih: kaitan dari satu lembar ke lembar lain.</span></li>' +
        '<li><span class="jr-contoh" aria-hidden="true">frasa</span><span><b>Frasa tebal</b> di dalam lingkaran paling khas di kelompok itu, makin besar makin banyak yang memakai. Kata kecil melengkapi.</span></li>' +
      '</ul>' +
      '<p class="note jr-baca">Kaitan menandai kemiripan kata, bukan kesamaan pendapat. Frasa yang hanya mengulang kalimat pertanyaan tidak dihitung. Pilih kelompok, pita, frasa atau titik untuk membaca isinya; filter RQ di atas membatasi peta pada satu pertanyaan.</p>' +
      '<div class="jr-detail"></div></section>';
    return h;
  }
  function gambarPeta() {
    var wrap = akar && akar.querySelector('.jr-peta'); if (!wrap || !J.net) return;
    var W = Math.floor(wrap.clientWidth); if (!W) return;
    if (W !== J.lebar || !J.H) { J.lebar = W; J.H = tataLetak(J.net, W); }
    var svg = wrap.querySelector('svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + J.H); svg.setAttribute('width', W); svg.setAttribute('height', J.H);
    svg.innerHTML = svgPeta(J.net, W, J.H);
  }
  function segarkanPeta(fokus) {
    gambarPeta();
    var p = J.pilih;
    Array.prototype.forEach.call(akar.querySelectorAll('.jr-pil'), function (b) { b.setAttribute('aria-pressed', p && p.t === 'nada' && p.id === b.getAttribute('data-id') ? 'true' : 'false'); });
    var det = akar.querySelector('.jr-detail'); det.innerHTML = detailJaringan();
    tandaiGulir(); tandaiKlem();
    if (fokus) { var hd = det.querySelector('.jr-h'); if (hd && p) { hd.focus({ preventScroll: true }); hd.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }
  }
  function tip(el, e) {
    var t = akar.querySelector('.jr-tip'), wrap = akar.querySelector('.jr-peta'); if (!t) return;
    if (!el) { t.hidden = true; return; }
    var net = J.net, teks = '', g;
    if (el.classList.contains('jn')) { var i = +el.getAttribute('data-i'), d = SUARA[i].d; g = nadaDari(d.perasaan); teks = d.kode + ' · ' + (g.id ? g.nama : 'nada belum dicatat') + ' · ' + net.nodes[i].deg + ' kaitan'; }
    else if (el.classList.contains('jw')) { var k = el.getAttribute('data-k'); g = net.gi(el.getAttribute('data-g')); var x = g.frasa.concat(g.kata).filter(function (y) { return y.k === k; })[0]; teks = '“' + tampil(k) + '” · ' + (x ? x.n : 0) + ' dari ' + g.n + ' lembar bernada ' + g.nama.toLowerCase(); }
    else if (el.classList.contains('jp')) { var b = net.pitaDari(el.getAttribute('data-a'), el.getAttribute('data-b')); teks = net.gi(b.a).nama + ' ↔ ' + net.gi(b.b).nama + ' · ' + b.n + ' kaitan' + (b.lewat.length ? ' · sama-sama memakai: ' + ringkasLewat(b.lewat, 3).join(', ') : ''); }
    else if (el.classList.contains('jc')) { g = net.gi(el.getAttribute('data-id')); teks = g.nama + ' · ' + g.n + ' lembar'; }
    if (!teks) { t.hidden = true; return; }
    t.textContent = teks; t.hidden = false;
    var r = wrap.getBoundingClientRect(), x0 = e.clientX - r.left, y0 = e.clientY - r.top;
    t.style.left = Math.max(4, Math.min(r.width - t.offsetWidth - 4, x0 + 12)) + 'px'; t.style.top = Math.max(4, y0 - t.offsetHeight - 10) + 'px';
  }
  function arah(e) {
    if (!akar || !J.net) return;
    var svg = akar.querySelector('.jr-svg'); if (!svg) return;
    var el = e.type === 'pointerout' ? null : e.target.closest && e.target.closest('.jn, .jw, .jp, .jc');
    if (el && !svg.contains(el)) el = null;
    Array.prototype.forEach.call(svg.querySelectorAll('.h'), function (x) { x.classList.remove('h'); }); svg.classList.remove('hov');
    if (el && el.classList.contains('jn')) { // sorot kaitan milik titik ini
      var i = el.getAttribute('data-i'); svg.classList.add('hov'); el.classList.add('h');
      Array.prototype.forEach.call(svg.querySelectorAll('.je[data-a="' + i + '"], .je[data-b="' + i + '"]'), function (x) { x.classList.add('h'); var o = x.getAttribute('data-a') === i ? x.getAttribute('data-b') : x.getAttribute('data-a'), n2 = svg.querySelector('.jn[data-i="' + o + '"]'); if (n2) n2.classList.add('h'); });
    }
    tip(el, e);
  }

  // ---------- suara per pertanyaan ----------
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
    var x = it.x, d = it.v.d, h = '';
    if (sisi !== 'm' && bersih(x.tema)) h += '<p class="sv-tema">' + esc(x.tema) + '</p>';
    if (bersih(x.kutipan)) h += '<p class="sv-q klem k5">' + esc(bersih(x.kutipan)) + '</p>';
    else if (sisi === 'm' && bersih(x.tema)) h += '<p class="sv-q klem k5">' + esc(x.tema) + '</p>';
    if (bersih(x.makna)) h += '<p class="sv-makna">' + esc(x.makna) + '</p>';
    return '<li tabindex="-1" data-j="' + j + '" data-klemwrap>' + h +
      '<button type="button" class="sv-buka kecil" data-aksi="butir" data-klembtn aria-expanded="false" hidden>' + CHEV + '<span>Baca selengkapnya</span></button>' +
      '<p class="sv-who">' + lencanaNada(d) + (sisi !== 'm' && x.kode_induk ? '<span class="tag k">' + esc(x.kode_induk) + '</span>' : '') + esc([angk(d.angkatan), d.regional].filter(Boolean).join(' · ')) + ' · <span class="sv-kode">' + esc(d.kode) + '</span></p></li>';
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
  // frasa dan kata yang paling banyak dipakai untuk satu pertanyaan (dihitung per suara)
  function seringRQ(k) {
    var df = {}, n = 0;
    SUARA.forEach(function (v) { var xs = v.rq[k]; if (!xs) return; n++; var o = {}; xs.forEach(function (x) { ambilFitur(x.kutipan, o, true); }); for (var f in o) df[f] = (df[f] || 0) + 1; });
    var min = n >= 30 ? 3 : 2, urut = function (x, y) { return df[y] - df[x] || (x < y ? -1 : 1); }, fr = [], dipakai = {};
    Object.keys(df).filter(function (f) { return frasa(f) && df[f] >= (LEMAH[f] ? 3 : min) && !gema(f, df); }).sort(urut).forEach(function (f) {
      if (fr.length < 4 && !fr.some(function (p) { return p.indexOf(f) > -1 || f.indexOf(p) > -1; })) fr.push(f); });
    fr.forEach(function (f) { f.split(' ').forEach(function (w) { dipakai[w] = 1; }); });
    var tanya = GEMA_RQ[k] || {}; // kata yang sudah ada di kalimat pertanyaannya sendiri tidak dihitung
    return fr.concat(Object.keys(df).filter(function (f) { return !frasa(f) && !dipakai[f] && !tanya[f] && df[f] >= min; }).sort(urut).slice(0, 4)).map(function (f) { return { k: f, n: df[f] }; });
  }
  function renderRQ() {
    var h = '<section class="panel sv enter" aria-label="Suara per pertanyaan"><header><h2>Suara per pertanyaan</h2><span class="hint">' + fmt(P.temuan.length) + ' temuan dari ' + fmt(SUARA.length) + ' lembar</span></header>' +
      '<p class="sv-intro">Setiap pertanyaan studi: yang paling sering disebut, lalu jawaban dari situs di kiri dan temuan wawancara di kanan. Yang terbaru di atas.</p>';
    if (!SUARA.length) return h + kosong() + '</section>';
    h += RQS.filter(function (k) { return !P.state.rq || P.state.rq === k; }).map(function (k) {
      var sering = seringRQ(k);
      return '<div class="sv-rqblok"><h3>' + rqLabel(k) + '</h3><p class="sv-tanya">' + esc(P.RQ_FULL[k] || '') + '</p>' +
        (sering.length ? '<div class="sv-sering"><span class="jr-hublbl">Paling sering disebut</span><div class="chips">' + sering.map(function (x) { return '<span class="chip">' + esc(tampil(x.k)) + '<b>' + x.n + '</b></span>'; }).join('') + '</div></div>' : '') +
        '<div class="sv-dua">' + kolom(k, 'm') + kolom(k, 'w') + '</div></div>';
    }).join('');
    return h + '</section>';
  }

  // ---------- interaksi ----------
  function klik(e) {
    var b = e.target.closest && e.target.closest('[data-aksi]'); if (!b || !b.closest('.sv')) return;
    var aksi = b.getAttribute('data-aksi'), i = +b.getAttribute('data-i');
    if (aksi.slice(0, 2) === 'j-') {
      if (aksi === 'j-lagi') { J.tampil += 6; segarkanPeta(false); return; }
      var lama = J.pilih;
      if (aksi === 'j-tutup') J.pilih = null;
      else if (aksi === 'j-nada') { var id = b.getAttribute('data-id'); J.pilih = lama && lama.t === 'nada' && lama.id === id ? null : { t: 'nada', id: id }; }
      else if (aksi === 'j-pita') J.pilih = { t: 'pita', a: b.getAttribute('data-a'), b: b.getAttribute('data-b') };
      else if (aksi === 'j-kata') J.pilih = { t: 'kata', k: b.getAttribute('data-k') };
      else if (aksi === 'j-suara') J.pilih = { t: 'suara', i: i };
      J.tampil = 6; K.buka = {};
      segarkanPeta(true);
      if (aksi === 'j-tutup') { var pil = lama && lama.t === 'nada' ? akar.querySelector('.jr-pil[data-id="' + lama.id + '"]') : akar.querySelector('.jr-pil'); if (pil) pil.focus({ preventScroll: true }); }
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
    } else if (aksi === 'kolom-lagi') {
      var rq = b.getAttribute('data-rq'), sisi = b.getAttribute('data-sisi'), kunci = rq + sisi;
      var dulu = Q.tampil[kunci] || Q.awal, items = butirKolom(rq, sisi), kol = b.closest('.sv-kol');
      Q.tampil[kunci] = dulu + 10;
      kol.querySelector('.sv-ans').insertAdjacentHTML('beforeend', items.slice(dulu, dulu + 10).map(function (it, j) { return butir(it, sisi, dulu + j); }).join(''));
      if (dulu + 10 >= items.length) b.remove(); else b.lastChild.textContent = labelLagi(items.length - dulu - 10);
      var f = kol.querySelector('li[data-j="' + dulu + '"]'); if (f) f.focus({ preventScroll: true });
    } else if (aksi === 'butir') {
      var q = b.parentNode.querySelector('.sv-q'), buka = b.getAttribute('aria-expanded') !== 'true';
      q.classList.toggle('klem', !buka); b.setAttribute('aria-expanded', buka ? 'true' : 'false');
      b.lastChild.textContent = buka ? 'Ringkas' : 'Baca selengkapnya';
    }
    tandaiKlem();
  }
  var tunda = 0, terpasang = false;
  function pasang() {
    if (terpasang) return; terpasang = true;
    akar.addEventListener('click', klik);
    akar.addEventListener('pointerover', arah); akar.addEventListener('pointerout', arah);
    akar.addEventListener('pointermove', function (e) { var t = akar.querySelector('.jr-tip'); if (t && !t.hidden) tip(e.target.closest && e.target.closest('.jn, .jw, .jp, .jc'), e); });
    window.addEventListener('resize', function () { cancelAnimationFrame(tunda); tunda = requestAnimationFrame(function () { if (J.net) gambarPeta(); tandaiKlem(); }); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (J.net) { J.lebar = 0; gambarPeta(); } tandaiKlem(); });
  }

  // Teks pertanyaan, sama dengan RQ_FULL di dashboard.js; dipakai bila pemanggil tidak mengirimkannya (beranda).
  var RQ_FULL_BAWAAN = {
    RQ1: 'Apa makna Del Folks bagi alumni, dan apa yang Anda harapkan darinya?',
    RQ2: 'Menurutmu apakah mayoritas alumni saat ini bergerak sendiri-sendiri? Apa yang menghambat untuk alumni lebih kompak?',
    RQ3: 'Program apa yang dianggap paling bernilai dan dibutuhkan saat ini dan ke depan?',
    RQ4: 'Bagaimana harapan Anda terhadap struktur, iuran, pembagian regional, dan pemilihan ketua?',
    RQ5: 'Tata kelola seperti apa yang membuat alumni percaya?',
    RQ6: 'Menurutmu peran apa yang bersedia diambil alumni, dengan syarat apa?'
  };

  // Frasa 2–3 kata yang dipakai bersama oleh paling banyak lembar, dengan aturan yang sama seperti
  // "Paling banyak dipakai bersama" di peta suara. Tanpa DOM: dipakai beranda dan tools/data-beranda.js.
  // data = { dokumen, temuan, RQ_FULL? }; hasil = [{ teks, lembar }]
  function frasaTeratas(data, maks) {
    var rqFull = (data && data.RQ_FULL) || RQ_FULL_BAWAAN, per = {}, df = {}, F = {}, k;
    GEMA = {}; Object.keys(rqFull).forEach(function (q) { ambilFitur(rqFull[q], GEMA, true); }); TANYA_ISIAN.forEach(function (q) { ambilFitur(q, GEMA, true); });
    BENTUK = {}; LEMAH = {}; catat = true;
    ((data && data.temuan) || []).forEach(function (t) { ambilFitur(t.kutipan, per[t.kode] || (per[t.kode] = {}), true); });
    ((data && data.dokumen) || []).forEach(function (d) { if (d.harus_diubah) ambilFitur(d.harus_diubah, per[d.kode] || (per[d.kode] = {}), true); });
    catat = false;
    Object.keys(per).forEach(function (kd) { for (var w in per[kd]) df[w] = (df[w] || 0) + 1; });
    for (k in df) if (frasa(k) && df[k] >= (LEMAH[k] ? 3 : 2) && !gema(k, df)) F[k] = df[k];
    Object.keys(F).forEach(function (f) { bagian(f).forEach(function (s) { if (F[f] && F[s] && F[s] <= F[f] + 1) delete F[s]; }); });
    Object.keys(F).forEach(function (f) { if (bagian(f).some(function (s) { return F[s] >= 2 * F[f]; })) delete F[f]; });
    // jawaban kosong seperti "belum terpikirkan" atau "tidak tahu" bukan tema: frasa harus memuat satu kata isi
    Object.keys(F).forEach(function (f) { if (!f.split(' ').some(isi)) delete F[f]; });
    return Object.keys(F).sort(function (x, y) { return F[y] - F[x] || (x < y ? -1 : 1); }).slice(0, maks || 6)
      .map(function (f) { return { teks: tampil(f), lembar: F[f] }; });
  }

  window.DFSuara = {
    frasaTeratas: frasaTeratas,
    // data = { dokumen, temuan, state, RQ_LABEL, RQ_FULL }, sudah difilter oleh dashboard.js
    render: function (data) {
      akar = document.getElementById('app');
      var peta = document.getElementById('suara-peta'), rq = document.getElementById('suara-rq');
      if (!akar || !peta || !rq) return;
      P = data; siapkan(); pasang();
      K = { tampil: 6, buka: {} }; Q = { tampil: {}, awal: sempit() ? 2 : 3 }; J = { net: null, pilih: null, tampil: 6, lebar: 0 };
      peta.innerHTML = renderPeta(); rq.innerHTML = renderRQ();
      if (SUARA.length) segarkanPeta(false);
      tandaiGulir(); tandaiKlem();
    }
  };
})();
