/* Meja Rapat: akar masalah menurut alumni (peta sebab-akibat).
   Data: /assets/data/sebab-tautan.json dan sebab-temuan.json, salinan tab Kode Sebab-Akibat di Sheet 09. */
(function () {
  'use strict';
  var AKAR = document.getElementById('akar-masalah');
  if (!AKAR) return;

  // [kode, nama, nama pendek untuk peta, jenis (M masalah, S syarat), kelompok, yang termasuk]
  var FAKTOR = [
    ['SENDIRI','Bergerak sendiri-sendiri','Bergerak sendiri-sendiri','M','Masalah inti','Alumni belum kompak dan belum bergerak bersama. Rumusan ini berasal dari pertanyaan kedua.'],
    ['SEKAT','Terkotak per angkatan dan lingkaran','Terkotak per angkatan','M','Hubungan antaralumni','Akrab hanya dalam angkatan, kampus, atau lingkaran sendiri; sungkan dan berjarak dengan angkatan lain.'],
    ['INTERAKSI','Jarang berinteraksi, kurang saling kenal','Jarang berinteraksi','M','Hubungan antaralumni','Jarang bertemu atau berkomunikasi, tidak tahu kabar angkatan lain, hubungan merenggang.'],
    ['MEMILIKI','Rasa memiliki lemah','Rasa memiliki lemah','M','Hubungan antaralumni','Rasa memiliki belum tumbuh, Del Folks belum terasa bermakna, merasa tidak wajib terikat.'],
    ['INDIV','Sikap individualis','Sikap individualis','M','Hubungan antaralumni','Ego, gengsi, acuh, apatis, tertutup, mendahulukan kepentingan pribadi.'],
    ['TAKCOCOK','Sentimen antarkelompok','Sentimen antarkelompok','M','Hubungan antaralumni','Tidak cocok satu sama lain, ego kelompok, lingkaran lama sejak sekolah, merasa tidak semua diterima.'],
    ['LINGKAR','Sudah punya lingkaran baru','Punya lingkaran baru','M','Situasi hidup','Teman baru di kampus, jurusan, kota, atau tempat kerja.'],
    ['PASIF','Keterlibatan rendah','Keterlibatan rendah','M','Keterlibatan','Enggan berkumpul, pasif, saling menunggu, belum bersedia mengambil peran.'],
    ['MANFAAT','Manfaat belum terasa','Manfaat belum terasa','M','Keterlibatan','Belum ada urgensi, alasan, atau hasil yang terlihat dari kebersamaan.'],
    ['WADAH','Belum ada wadah dan kegiatan bersama','Belum ada wadah','M','Organisasi','Tidak ada wadah, program, atau kegiatan rutin yang mempertemukan lintas angkatan; kegiatan hanya sesekali.'],
    ['PENGGERAK','Belum ada pengurus atau penggerak','Belum ada pengurus','M','Organisasi','Kepengurusan belum jelas; tidak ada ketua, inisiator, atau orang yang menggerakkan.'],
    ['ARAH','Tujuan dan arah belum jelas','Arah belum jelas','M','Organisasi','Tidak tahu Del Folks mengerjakan apa atau harus mulai dari mana.'],
    ['DATA','Belum ada data sebaran alumni','Belum ada data alumni','M','Organisasi','Tidak tahu siapa berada di mana dan menekuni bidang apa.'],
    ['INFO','Informasi tidak sampai merata','Informasi tidak merata','M','Organisasi','Saluran antarangkatan terputus, grup tidak aktif, sebagian alumni tidak menerima kabar.'],
    ['HIATUS','Upaya sebelumnya terhenti','Upaya dulu terhenti','M','Organisasi','Momentum pembentukan lewat, Del Folks sempat vakum.'],
    ['SIBUK','Kesibukan dan prioritas masing-masing','Kesibukan','M','Situasi hidup','Kuliah, kerja, keluarga, fase hidup, kebutuhan sendiri.'],
    ['JARAK','Domisili berjauhan','Domisili berjauhan','M','Situasi hidup','Jarak, lokasi, alumni tersebar di banyak kota.'],
    ['BIAYA','Keterbatasan biaya','Keterbatasan biaya','M','Situasi hidup','Kondisi ekonomi, kegiatan yang perlu uang, iuran yang menghalangi ikut.'],
    ['SEDIKIT','Alumni di satu kota sedikit','Alumni sekota sedikit','M','Situasi hidup','Jumlah alumni di kota itu terlalu kecil untuk menjalankan kegiatan.'],
    ['TRANSISI','Peralihan dijalani sendirian','Peralihan sendirian','M','Situasi hidup','Mahasiswa baru atau lulusan baru tanpa pegangan di perantauan dan dunia kerja.'],
    ['KOMPETISI','Kebiasaan bersaing sejak sekolah','Bersaing sejak sekolah','M','Pengalaman di sekolah','Terbiasa sendiri, iklim kompetisi, budaya kerja sama kurang terbentuk.'],
    ['SENIOR','Senioritas dan sekat angkatan di sekolah','Senioritas di sekolah','M','Pengalaman di sekolah','Pola senioritas, rivalitas antarangkatan, pengkotakan angkatan sejak awal.'],
    ['PILIHKASIH','Perlakuan tidak setara di sekolah','Perlakuan tidak setara','M','Pengalaman di sekolah','Ada anak emas, pilih kasih, sebagian siswa tidak dianggap.'],
    ['KECEWA','Kekecewaan pada sekolah','Kecewa pada sekolah','M','Pengalaman di sekolah','Sakit hati, kebencian, atau sentimen terhadap sekolah.'],
    ['SEKOLAH','Sekolah belum menyiapkan wadah alumni','Sekolah belum siap','M','Pengalaman di sekolah','Sekolah tidak acuh, belum siap, atau kurang memberi panduan soal alumni.'],
    ['COVID','Pandemi mengubah pola asrama','Pandemi','M','Pengalaman di sekolah','Skema asrama dan sekolah berubah saat Covid.'],
    ['PERCAYA','Percaya pada pengurus','Percaya pada pengurus','S','Hasil yang diharapkan','Rumusan ini berasal dari pertanyaan kelima.'],
    ['BERSEDIA','Bersedia terlibat','Bersedia terlibat','S','Hasil yang diharapkan','Mau ikut, aktif, atau mengambil peran. Rumusan ini berasal dari pertanyaan keenam.'],
    ['KOMPAK','Alumni lebih dekat dan kompak','Lebih dekat dan kompak','S','Hasil yang diharapkan','Saling kenal, akrab, ikatan lebih kuat.'],
    ['IURAN','Iuran diterima anggota','Iuran diterima','S','Hasil yang diharapkan','Anggota mau membayar dan tidak keberatan.'],
    ['JALAN','Organisasi berjalan','Organisasi berjalan','S','Hasil yang diharapkan','Program terlaksana, cepat, terarah, dan berlanjut.'],
    ['TRANSPARAN','Laporan keuangan dan program terbuka','Laporan terbuka','S','Tata kelola','Transparan, akuntabel, laporan berkala yang bisa diperiksa.'],
    ['KONSISTEN','Pengurus aktif dan menepati rencana','Pengurus aktif','S','Tata kelola','Konsisten, ada tindakan dan hasil yang terlihat, bukan hanya aktif di awal.'],
    ['KOMUNIKASI','Komunikasi dua arah','Komunikasi dua arah','S','Tata kelola','Rutin memberi kabar, mendengar masukan dan kritik, ada saluran aspirasi, keputusan dibicarakan bersama.'],
    ['MERANGKUL','Merangkul dan mewakili semua angkatan','Merangkul semua angkatan','S','Tata kelola','Tidak pilih-pilih, bukan milik satu lingkaran, ada perwakilan tiap angkatan.'],
    ['INDEPENDEN','Bebas dari intervensi dan kepentingan pribadi','Bebas intervensi','S','Tata kelola','Tidak diintervensi sekolah, tidak dipakai untuk kepentingan segelintir orang.'],
    ['JELAS','Tujuan, aturan, dan pembagian tugas jelas','Tujuan dan tugas jelas','S','Tata kelola','AD/ART, visi, tupoksi, target, lingkup kerja, dan arahan yang jelas sejak awal.'],
    ['INTEGRITAS','Rekam jejak dan integritas pengurus','Rekam jejak pengurus','S','Tata kelola','Jujur, amanah, punya rekam jejak dan kemampuan memimpin.'],
    ['PENGAWAS','Ada pengawasan','Ada pengawasan','S','Tata kelola','Dewan pengawas, audit, mekanisme saling mengawasi.'],
    ['WAKTU','Beban waktu ringan dan luwes','Beban waktu ringan','S','Cara terlibat','Tidak mengganggu kuliah atau kerja, porsi waktu masuk akal.'],
    ['SESUAI','Peran sesuai kemampuan dan dihargai','Peran sesuai kemampuan','S','Cara terlibat','Sesuai bidang, bisa di belakang layar, kontribusi dianggap.'],
    ['TIM','Tim yang akrab dan mau bekerja sama','Tim yang akrab','S','Cara terlibat','Ada teman, komunikasi enak, tanpa drama.'],
    ['NYATA','Program yang terasa manfaatnya','Program bermanfaat','S','Program','Ada yang didapat anggota: koneksi, peluang, dampak.'],
    ['RUTIN','Kegiatan bersama yang rutin','Kegiatan rutin','S','Program','Olahraga, kumpul, obrolan lintas angkatan, agenda tetap.'],
    ['REGIONAL','Koordinator dan kegiatan per kota','Kegiatan per kota','S','Struktur','Pengurus atau penggerak regional, tatap muka di kota yang sama.'],
    ['DATABASE','Database alumni tersedia','Database alumni','S','Program','Data alumni yang bisa dipakai sebagai modal program berikutnya.'],
    ['RAMPING','Struktur ramping','Struktur ramping','S','Struktur','Sedikit jenjang, berbasis fungsi atau proyek.'],
    ['RINGAN','Iuran ringan dan sesuai kemampuan','Iuran ringan','S','Struktur','Nominal kecil, berjenjang menurut status, tidak memberatkan mahasiswa.'],
    ['LEGAL','Badan hukum dan AD/ART resmi','Badan hukum resmi','S','Struktur','Organisasi sah secara hukum sehingga bisa bergerak resmi.'],
    ['DUKUNGSEKOLAH','Dukungan sekolah dan yayasan','Dukungan sekolah','S','Struktur','Sekolah membantu, memberi dana atau jejaring, dengan batas peran yang jelas.']
  ];
  var F = {};
  FAKTOR.forEach(function (r) { F[r[0]] = { k: r[0], nama: r[1], pendek: r[2], jenis: r[3], kelompok: r[4], arti: r[5] }; });

  var DASAR = { Q: 'Dari pertanyaan', E: 'Penanda sebab di kutipan', T: 'Tersirat' };
  var PERAN = { akar: 'akar', antara: 'perantara', akhir: 'akibat akhir' };
  var KET = {
    M: 'Masalah: keadaan yang dikeluhkan alumni dan apa yang menurut mereka menyebabkannya.',
    S: 'Syarat: keadaan yang menurut alumni membuat mereka percaya, mau terlibat, atau mau membayar iuran.'
  };
  var AWAL = { M: 'WADAH', S: 'TRANSPARAN' };

  var TAUTAN = [], TEMUAN = {};
  var S = { jenis: 'M', min2: false, sendiri: false, pilih: { tipe: 'faktor', k: 'WADAH' }, nKutipan: 6, peranSemua: false, tautanSemua: false };
  var G = null;

  var $ = function (id) { return document.getElementById(id); };
  var NS = 'http://www.w3.org/2000/svg';
  function pasang(e, attrs, anak) {
    if (attrs) Object.keys(attrs).forEach(function (a) {
      if (a === 'text') e.textContent = attrs[a];
      else if (attrs[a] !== null && attrs[a] !== undefined) e.setAttribute(a, attrs[a]);
    });
    (anak || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function h(tag, attrs, anak) { return pasang(document.createElement(tag), attrs, anak); }
  function sv(tag, attrs, anak) { return pasang(document.createElementNS(NS, tag), attrs, anak); }
  function kosongkan(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function jumlah(arr, f) { var t = 0; arr.forEach(function (x) { t += f(x); }); return t; }
  function hitungKunci(o) { return Object.keys(o).length; }

  // ---- data yang sedang ditampilkan ----
  function susunData() {
    var baris = TAUTAN.filter(function (t) { return F[t.s].jenis === S.jenis && (!S.sendiri || t.d !== 'Q'); });
    var peta = {};
    baris.forEach(function (t) {
      var k = t.s + '>' + t.a;
      var o = peta[k] || (peta[k] = { k: k, s: t.s, a: t.a, lembar: {}, baris: [] });
      o.lembar[t.lembar] = 1; o.baris.push(t);
    });
    var links = Object.keys(peta).map(function (k) { peta[k].n = hitungKunci(peta[k].lembar); return peta[k]; });
    if (S.min2) links = links.filter(function (l) { return l.n >= 2; });
    links.sort(function (p, q) { return q.n - p.n || F[p.s].nama.localeCompare(F[q.s].nama); });
    var nodes = {};
    links.forEach(function (l) {
      [l.s, l.a].forEach(function (k) { if (!nodes[k]) nodes[k] = { k: k, f: F[k], keluar: [], masuk: [], ls: {}, la: {} }; });
      nodes[l.s].keluar.push(l); nodes[l.a].masuk.push(l);
      Object.keys(l.lembar).forEach(function (x) { nodes[l.s].ls[x] = 1; nodes[l.a].la[x] = 1; });
    });
    var list = Object.keys(nodes).map(function (k) {
      var n = nodes[k];
      n.sebab = hitungKunci(n.ls); n.akibat = hitungKunci(n.la);
      n.peran = !n.masuk.length ? 'akar' : (!n.keluar.length ? 'akhir' : 'antara');
      return n;
    });
    var linkMap = {}; links.forEach(function (l) { linkMap[l.k] = l; });
    return { links: links, nodes: nodes, list: list, linkMap: linkMap };
  }

  // ---- tata letak berlapis ----
  var U = 2.6, NW = 12, ATAS = 30, BAWAH = 14;
  function tata(W) {
    var list = G.list, memo = {}, sedang = {};
    function lapis(n) {
      if (memo[n.k] !== undefined) return memo[n.k];
      if (sedang[n.k]) return 0;
      sedang[n.k] = 1;
      var m = 0;
      n.masuk.forEach(function (l) { m = Math.max(m, lapis(G.nodes[l.s]) + 1); });
      sedang[n.k] = 0;
      return (memo[n.k] = m);
    }
    var maks = 1;
    list.forEach(function (n) { n.lapis = lapis(n); maks = Math.max(maks, n.lapis); });
    list.forEach(function (n) {
      if (!n.keluar.length) n.lapis = maks;
      n.out = jumlah(n.keluar, function (l) { return l.n; });
      n.inn = jumlah(n.masuk, function (l) { return l.n; });
      n.besar = Math.max(n.out, n.inn);
      n.t = Math.max(3, n.besar * U);
    });
    var kolom = [];
    for (var i = 0; i <= maks; i++) kolom.push([]);
    list.forEach(function (n) { kolom[n.lapis].push(n); });
    kolom.forEach(function (c) { c.sort(function (a, b) { return b.besar - a.besar; }); });
    function jarak(i) { return (i > 0 && i < maks) ? 38 : 14; }
    function tinggiKolom(c, i) { return jumlah(c, function (n) { return n.t; }) + Math.max(0, c.length - 1) * jarak(i); }
    var tinggi = 0;
    kolom.forEach(function (c, i) { tinggi = Math.max(tinggi, tinggiKolom(c, i)); });
    function susun() {
      kolom.forEach(function (c, i) {
        var y = ATAS + (tinggi - tinggiKolom(c, i)) / 2;
        c.forEach(function (n) { n.y = y; n.cy = y + n.t / 2; y += n.t + jarak(i); });
      });
    }
    function urut(c, arah, ujung) {
      c.forEach(function (n) {
        var w = 0, ss = 0;
        n[arah].forEach(function (l) { var o = G.nodes[l[ujung]]; ss += o.cy * l.n; w += l.n; });
        n.bary = w ? ss / w : n.cy;
      });
      c.sort(function (a, b) { return (a.bary - b.bary) || (b.besar - a.besar); });
    }
    susun();
    for (var it = 0; it < 6; it++) {
      for (i = 1; i <= maks; i++) { urut(kolom[i], 'masuk', 's'); susun(); }
      for (i = maks - 1; i >= 0; i--) { urut(kolom[i], 'keluar', 'a'); susun(); }
    }
    var ML = 200, MR = 216;
    var langkah = (W - ML - MR - NW) / maks;
    list.forEach(function (n) { n.x = ML + n.lapis * langkah; });
    list.forEach(function (n) {
      n.keluar.sort(function (p, q) { return G.nodes[p.a].cy - G.nodes[q.a].cy; });
      n.masuk.sort(function (p, q) { return G.nodes[p.s].cy - G.nodes[q.s].cy; });
      var y = n.y + (n.t - n.out * U) / 2;
      n.keluar.forEach(function (l) { l.y0 = y + l.n * U / 2; y += l.n * U; });
      y = n.y + (n.t - n.inn * U) / 2;
      n.masuk.forEach(function (l) { l.y1 = y + l.n * U / 2; y += l.n * U; });
    });
    return { W: W, H: ATAS + tinggi + BAWAH, maks: maks };
  }

  // ---- gambar peta ----
  function gambarPeta() {
    var svg = $('sa-peta-svg'), kosong = $('sa-peta-kosong');
    kosongkan(svg);
    if (!G.links.length) {
      svg.style.display = 'none'; kosong.hidden = false;
      kosong.textContent = 'Tidak ada tautan dengan pilihan ini. Hapus salah satu centang di atas.';
      return;
    }
    kosong.hidden = true; svg.style.display = '';
    var W = Math.max($('sa-peta-gulir').clientWidth - 2, 860);
    var L = tata(W);
    pasang(svg, { viewBox: '0 0 ' + L.W + ' ' + L.H, width: L.W, height: L.H });
    var gl = sv('g'), gn = sv('g');
    G.links.forEach(function (l) {
      var a = G.nodes[l.s], b = G.nodes[l.a];
      var x0 = a.x + NW, x1 = b.x, xm = (x0 + x1) / 2;
      var d = 'M' + x0 + ',' + l.y0.toFixed(1) + 'C' + xm + ',' + l.y0.toFixed(1) + ' ' + xm + ',' + l.y1.toFixed(1) + ' ' + x1 + ',' + l.y1.toFixed(1);
      var w = Math.max(1.5, l.n * U);
      var g = sv('g', { 'class': 'sa-lk', 'data-l': l.k }, [
        sv('path', { 'class': 'sa-pita', d: d, 'stroke-width': w.toFixed(1) }),
        sv('path', { 'class': 'sa-kena', d: d, 'stroke-width': Math.max(14, w).toFixed(1) })
      ]);
      l.el = g; gl.appendChild(g);
    });
    G.list.forEach(function (n) {
      var angka = n.peran === 'akhir' ? n.akibat : n.sebab;
      var tx, ty, jangkar;
      if (n.lapis === 0) { tx = n.x - 8; ty = n.cy; jangkar = 'end'; }
      else if (n.lapis === L.maks) { tx = n.x + NW + 8; ty = n.cy; jangkar = 'start'; }
      else { tx = n.x; ty = n.y - 9; jangkar = 'start'; }
      var teks = sv('text', { x: tx, y: ty, 'text-anchor': jangkar, 'dominant-baseline': 'central' }, [
        n.f.pendek + ' ', sv('tspan', { 'class': 'sa-ct', text: String(angka) })
      ]);
      var lebarKena = n.lapis === 0 ? 206 : (n.lapis === L.maks ? 222 : 150);
      var xKena = n.lapis === 0 ? n.x - 194 : n.x;
      var yKena = (n.lapis > 0 && n.lapis < L.maks) ? n.y - 18 : Math.min(n.y, n.cy - 9);
      var tKena = (n.lapis > 0 && n.lapis < L.maks) ? n.t + 18 : Math.max(n.t, 18);
      var g = sv('g', { 'class': 'sa-nd sa-' + n.peran, 'data-f': n.k }, [
        sv('rect', { 'class': 'sa-kena', x: xKena, y: yKena, width: lebarKena, height: tKena }),
        sv('rect', { 'class': 'sa-b', x: n.x, y: n.y.toFixed(1), width: NW, height: n.t.toFixed(1), rx: 1.5 }),
        teks
      ]);
      n.el = g; gn.appendChild(g);
    });
    svg.appendChild(gl); svg.appendChild(gn);
    // label faktor perantara berada di atas pita, jadi diberi alas putih agar tetap terbaca
    G.list.forEach(function (n) {
      if (n.lapis === 0 || n.lapis === L.maks) return;
      var t = n.el.querySelector('text'), bb;
      try { bb = t.getBBox(); } catch (e) { return; }
      n.el.insertBefore(sv('rect', { 'class': 'sa-alas', x: (bb.x - 4).toFixed(1), y: (bb.y - 1).toFixed(1), width: (bb.width + 8).toFixed(1), height: (bb.height + 2).toFixed(1), rx: 4 }), t);
    });
    tandaiPilihan();
  }

  function tandaiPilihan() {
    var svg = $('sa-peta-svg'), p = S.pilih, aktif = {}, terkait = {};
    if (p && p.tipe === 'faktor' && G.nodes[p.k]) {
      var n = G.nodes[p.k]; terkait[p.k] = 1;
      n.keluar.concat(n.masuk).forEach(function (l) { aktif[l.k] = 1; terkait[l.s] = 1; terkait[l.a] = 1; });
    } else if (p && p.tipe === 'tautan' && G.linkMap[p.k]) {
      var l = G.linkMap[p.k]; aktif[l.k] = 1; terkait[l.s] = 1; terkait[l.a] = 1;
    }
    var ada = Object.keys(aktif).length > 0;
    svg.classList.toggle('sa-ada-aktif', ada);
    G.links.forEach(function (l) { if (l.el) l.el.classList.toggle('sa-aktif', !!aktif[l.k]); });
    G.list.forEach(function (n) {
      if (!n.el) return;
      n.el.classList.toggle('sa-terkait', !!terkait[n.k]);
      n.el.classList.toggle('sa-pilih', !!(p && p.tipe === 'faktor' && p.k === n.k));
    });
  }

  // ---- rincian dan kutipan ----
  function kepingTautan(l, arah) {
    var lain = arah === 'keluar' ? F[l.a] : F[l.s];
    return h('button', { type: 'button', 'data-l': l.k, 'aria-label': 'Buka tautan ' + F[l.s].nama + ' ke ' + F[l.a].nama + ', ' + l.n + ' lembar' }, [
      (arah === 'keluar' ? '→ ' : '← ') + lain.pendek, h('b', { text: String(l.n) })
    ]);
  }
  function daftarKutipan(baris, denganAkibat) {
    var urutId = [], per = {};
    baris.forEach(function (t) { if (!per[t.id]) { per[t.id] = []; urutId.push(t.id); } per[t.id].push(t); });
    var ul = h('ul', { 'class': 'sa-kutipan' });
    urutId.slice(0, S.nKutipan).forEach(function (id) {
      var tm = TEMUAN[id] || { kutipan: '', lembar: per[id][0].lembar, sumber: '', rq: '' };
      var meta = h('div', { 'class': 'sa-meta' }, [
        h('span', { 'class': 'sa-kode', text: tm.lembar }),
        h('span', { text: tm.sumber }),
        h('span', { text: tm.rq.replace('RQ', 'Pertanyaan ') })
      ]);
      var sudah = {};
      per[id].forEach(function (t) {
        if (denganAkibat) meta.appendChild(h('span', { text: '→ ' + F[t.a].pendek }));
        if (!sudah[t.d]) { sudah[t.d] = 1; meta.appendChild(h('span', { 'class': 'sa-dasar' + (t.d === 'T' ? ' sa-t' : ''), text: DASAR[t.d] })); }
      });
      ul.appendChild(h('li', null, [h('q', { text: tm.kutipan }), meta]));
    });
    var wadah = [ul];
    if (urutId.length > S.nKutipan) {
      wadah.push(h('button', { type: 'button', 'class': 'sa-lagi', id: 'sa-kutipan-lagi', text: 'Tampilkan ' + Math.min(8, urutId.length - S.nKutipan) + ' kutipan berikutnya' }));
    }
    return { isi: wadah, n: urutId.length };
  }
  function gambarRinci() {
    var el = $('sa-rinci'), p = S.pilih;
    kosongkan(el);
    if (!p || (p.tipe === 'faktor' && !G.nodes[p.k]) || (p.tipe === 'tautan' && !G.linkMap[p.k])) {
      el.appendChild(h('p', { 'class': 'sa-arti', text: 'Pilih satu faktor atau satu pita pada peta untuk membaca kutipannya.' }));
      return;
    }
    if (p.tipe === 'faktor') {
      var n = G.nodes[p.k];
      el.appendChild(h('h4', { id: 'sa-rinci-j', tabindex: '-1' }, [n.f.nama, h('span', { 'class': 'sa-label-kecil', text: PERAN[n.peran] })]));
      el.appendChild(h('p', { 'class': 'sa-arti', text: n.f.arti }));
      el.appendChild(h('p', { 'class': 'sa-angka' }, [
        'Disebut sebagai sebab di ', h('b', { text: n.sebab + ' lembar' }), ' dan sebagai akibat di ', h('b', { text: n.akibat + ' lembar' }), '.'
      ]));
      if (n.keluar.length) {
        el.appendChild(h('div', { 'class': 'sa-cabang' }, [
          h('h5', { text: 'Menurut alumni, faktor ini menyebabkan' }),
          h('div', { 'class': 'sa-keping' }, n.keluar.slice().sort(function (a, b) { return b.n - a.n; }).map(function (l) { return kepingTautan(l, 'keluar'); }))
        ]));
      }
      if (n.masuk.length) {
        el.appendChild(h('div', { 'class': 'sa-cabang' }, [
          h('h5', { text: 'Menurut alumni, faktor ini disebabkan oleh' }),
          h('div', { 'class': 'sa-keping' }, n.masuk.slice().sort(function (a, b) { return b.n - a.n; }).map(function (l) { return kepingTautan(l, 'masuk'); }))
        ]));
      }
      var sumber = (n.keluar.length ? n.keluar : n.masuk).slice().sort(function (a, b) { return b.n - a.n; }), baris = [];
      sumber.forEach(function (l) { baris = baris.concat(l.baris); });
      var dk = daftarKutipan(baris, n.keluar.length > 0);
      el.appendChild(h('div', { 'class': 'sa-cabang' }, [
        h('h5', { text: (n.keluar.length ? 'Kutipan yang menyebutnya sebagai sebab' : 'Kutipan yang menyebut penyebabnya') + ' (' + dk.n + ' temuan)' })
      ].concat(dk.isi)));
    } else {
      var l = G.linkMap[p.k], hit = { Q: 0, E: 0, T: 0 };
      l.baris.forEach(function (t) { hit[t.d]++; });
      el.appendChild(h('h4', { id: 'sa-rinci-j', tabindex: '-1' }, [F[l.s].nama, h('span', { 'class': 'sa-panah', text: '→' }), F[l.a].nama]));
      el.appendChild(h('p', { 'class': 'sa-angka' }, [
        'Disebut di ', h('b', { text: l.n + ' lembar' }), '. Dasar pengodean: ',
        ['Q', 'E', 'T'].filter(function (d) { return hit[d]; }).map(function (d) { return DASAR[d].toLowerCase() + ' ' + hit[d]; }).join(', '), '.'
      ]));
      el.appendChild(h('div', { 'class': 'sa-keping' }, [
        h('button', { type: 'button', 'data-f': l.s, text: 'Lihat faktor ' + F[l.s].pendek }),
        h('button', { type: 'button', 'data-f': l.a, text: 'Lihat faktor ' + F[l.a].pendek })
      ]));
      var dk2 = daftarKutipan(l.baris, false);
      el.appendChild(h('div', { 'class': 'sa-cabang' }, [h('h5', { text: 'Kutipan (' + dk2.n + ' temuan)' })].concat(dk2.isi)));
    }
  }

  // ---- daftar akar atau perantara ----
  function gambarPeran() {
    var ul = $('sa-peran-daftar'); kosongkan(ul);
    var list = G.list.slice().sort(function (a, b) { return b.sebab - a.sebab || b.akibat - a.akibat || a.f.nama.localeCompare(b.f.nama); });
    var maks = 1; list.forEach(function (n) { maks = Math.max(maks, n.sebab, n.akibat); });
    var tampil = S.peranSemua ? list : list.slice(0, 12);
    tampil.forEach(function (n) {
      ul.appendChild(h('li', { 'class': 'sa-pr' }, [
        h('button', { type: 'button', 'class': 'sa-pr-nama', 'data-f': n.k }, [n.f.nama, h('small', { text: PERAN[n.peran] + ' · ' + n.f.kelompok.toLowerCase() })]),
        h('span', { 'class': 'sa-pr-bar sa-kiri' }, [h('i', { style: 'width:' + (n.akibat / maks * 100).toFixed(1) + '%' }), h('b', { text: String(n.akibat) }), h('span', { 'class': 'sa-sr', text: ' lembar menyebutnya sebagai akibat' })]),
        h('span', { 'class': 'sa-pr-bar sa-kanan' }, [h('i', { style: 'width:' + (n.sebab / maks * 100).toFixed(1) + '%' }), h('b', { text: String(n.sebab) }), h('span', { 'class': 'sa-sr', text: ' lembar menyebutnya sebagai sebab' })])
      ]));
    });
    var tombol = $('sa-peran-lagi');
    tombol.hidden = list.length <= 12;
    tombol.textContent = S.peranSemua ? 'Tampilkan 12 teratas saja' : 'Tampilkan semua ' + list.length + ' faktor';
  }

  // ---- tabel tautan ----
  function gambarTabel() {
    var tb = $('sa-tautan-isi'); kosongkan(tb);
    var tampil = S.tautanSemua ? G.links : G.links.slice(0, 10);
    tampil.forEach(function (l) {
      tb.appendChild(h('tr', null, [
        h('td', { text: F[l.s].nama }), h('td', { text: F[l.a].nama }), h('td', { 'class': 'sa-num', text: String(l.n) }),
        h('td', null, [h('button', { type: 'button', 'data-l': l.k, 'aria-label': 'Buka kutipan untuk ' + F[l.s].nama + ' ke ' + F[l.a].nama, text: 'Kutipan' })])
      ]));
    });
    var tombol = $('sa-tautan-lagi');
    tombol.hidden = G.links.length <= 10;
    tombol.textContent = S.tautanSemua ? 'Tampilkan 10 teratas saja' : 'Tampilkan semua ' + G.links.length + ' tautan';
  }

  function gambarSemua() {
    G = susunData();
    var p = S.pilih;
    if (!p || (p.tipe === 'faktor' && !G.nodes[p.k]) || (p.tipe === 'tautan' && !G.linkMap[p.k])) {
      S.pilih = G.nodes[AWAL[S.jenis]] ? { tipe: 'faktor', k: AWAL[S.jenis] } : (G.links[0] ? { tipe: 'tautan', k: G.links[0].k } : null);
    }
    $('sa-jenis-ket').textContent = KET[S.jenis];
    $('sa-peta-hint').textContent = G.links.length + ' tautan · ' + G.list.length + ' faktor';
    gambarPeta(); gambarRinci(); gambarPeran(); gambarTabel();
  }

  // asal: 'peta' (penunjuk di peta), 'rinci' (tombol di rincian), 'bawah' (daftar atau tabel di bawah)
  function pilih(tipe, k, asal) {
    S.pilih = { tipe: tipe, k: k }; S.nKutipan = 6;
    tandaiPilihan(); gambarRinci();
    var j = $('sa-rinci-j');
    if (!j || asal === 'peta') return;
    if (asal === 'bawah') {
      var tenang = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      $('sa-rinci').scrollIntoView({ block: 'start', behavior: tenang ? 'auto' : 'smooth' });
    }
    j.focus({ preventScroll: true });
  }

  // ---- peristiwa ----
  function pasangPeristiwa() {
    $('sa-kendali').addEventListener('submit', function (e) { e.preventDefault(); });
    $('sa-kendali').addEventListener('change', function () {
      var jenis = $('sa-jenis-s').checked ? 'S' : 'M';
      if (jenis !== S.jenis) { S.jenis = jenis; S.pilih = null; S.peranSemua = false; S.tautanSemua = false; }
      S.min2 = $('sa-min2').checked; S.sendiri = $('sa-sendiri').checked; S.nKutipan = 6;
      gambarSemua();
    });
    $('sa-peta-svg').addEventListener('click', function (e) {
      var nd = e.target.closest('.sa-nd'), lk = e.target.closest('.sa-lk');
      if (nd) pilih('faktor', nd.getAttribute('data-f'), 'peta');
      else if (lk) pilih('tautan', lk.getAttribute('data-l'), 'peta');
    });
    AKAR.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || b.closest('#sa-peta-svg')) return;
      if (b.id === 'sa-kutipan-lagi') { S.nKutipan += 8; gambarRinci(); ($('sa-kutipan-lagi') || $('sa-rinci-j')).focus({ preventScroll: true }); return; }
      if (b.id === 'sa-peran-lagi') { S.peranSemua = !S.peranSemua; gambarPeran(); return; }
      if (b.id === 'sa-tautan-lagi') { S.tautanSemua = !S.tautanSemua; gambarTabel(); return; }
      if (b.id === 'sa-muat-ulang') { muat(); return; }
      var asal = b.closest('#sa-rinci') ? 'rinci' : 'bawah';
      if (b.hasAttribute('data-f')) pilih('faktor', b.getAttribute('data-f'), asal);
      else if (b.hasAttribute('data-l')) pilih('tautan', b.getAttribute('data-l'), asal);
    });
    var tip = $('sa-tip');
    if (window.matchMedia && window.matchMedia('(hover:hover)').matches) {
      $('sa-peta-svg').addEventListener('pointermove', function (e) {
        var nd = e.target.closest('.sa-nd'), lk = e.target.closest('.sa-lk'), teks = '';
        if (nd && G.nodes[nd.getAttribute('data-f')]) {
          var n = G.nodes[nd.getAttribute('data-f')];
          teks = n.f.nama + ': sebab di ' + n.sebab + ' lembar, akibat di ' + n.akibat + ' lembar';
        } else if (lk && G.linkMap[lk.getAttribute('data-l')]) {
          var l = G.linkMap[lk.getAttribute('data-l')];
          teks = F[l.s].nama + ' → ' + F[l.a].nama + ': ' + l.n + ' lembar';
        }
        if (!teks) { tip.classList.remove('sa-tampil'); return; }
        tip.textContent = teks;
        var x = Math.min(e.clientX + 14, window.innerWidth - 276), y = e.clientY + 16;
        if (y > window.innerHeight - 70) y = e.clientY - 48;
        tip.style.left = Math.max(8, x) + 'px'; tip.style.top = y + 'px';
        tip.classList.add('sa-tampil');
      });
      $('sa-peta-svg').addEventListener('pointerleave', function () { tip.classList.remove('sa-tampil'); });
    }
    var tunda = null, lebarLama = 0;
    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        var w = $('sa-peta-gulir').clientWidth;
        if (!G || Math.abs(w - lebarLama) < 2) return;
        lebarLama = w; clearTimeout(tunda); tunda = setTimeout(gambarPeta, 120);
      }).observe($('sa-peta-gulir'));
    }
  }

  // ---- muat data ----
  function ambil(berkas) {
    return fetch(berkas).then(function (r) { if (!r.ok) throw new Error(berkas + ' ' + r.status); return r.json(); });
  }
  function muat() {
    var kosong = $('sa-peta-kosong');
    kosong.hidden = false; kosong.textContent = 'Memuat data…';
    Promise.all([ambil('/assets/data/sebab-tautan.json?v=20261220'), ambil('/assets/data/sebab-temuan.json?v=20261220')]).then(function (hasil) {
      TAUTAN = hasil[0]; TEMUAN = {};
      hasil[1].forEach(function (t) { TEMUAN[t.id] = t; });
      var lembar = {}; TAUTAN.forEach(function (t) { lembar[t.lembar] = 1; });
      $('sa-n-temuan').textContent = String(hasil[1].length);
      $('sa-n-tautan').textContent = String(TAUTAN.length);
      $('sa-n-lembar').textContent = String(hitungKunci(lembar));
      gambarSemua();
    }).catch(function () {
      kosongkan(kosong);
      kosong.appendChild(document.createTextNode('Data tidak bisa dimuat. Periksa sambungan, lalu coba lagi.'));
      kosong.appendChild(h('button', { type: 'button', id: 'sa-muat-ulang', text: 'Muat ulang data' }));
    });
  }

  pasangPeristiwa();
  muat();
  // lebar teks berubah setelah fon selesai dimuat, jadi peta digambar ulang sekali
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (G) gambarPeta(); });
})();
