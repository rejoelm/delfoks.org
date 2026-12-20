/* Me2Mentor — delfolks.org/mentor (Tahap 1: pendaftaran mentor)
   Masuk dengan Google Identity Services, lalu memanggil Apps Script Me2Mentor (apps-script/me2mentor/Me2Mentor.gs)
   dengan ID token. Tanpa endpoint atau client ID, halaman memberi tahu tanggal buka dan menawarkan mode contoh.
   Mode contoh (?demo) memakai backend tiruan di peramban; tidak ada yang dikirim ke mana pun. */
(function () {
  'use strict';
  var CFG = window.DELFOLKS || {};
  var K = CFG.me2mentor || {};
  var CONTOH = /(^|&)demo(=|&|$)/.test(location.search.slice(1));
  var SIAP = !!(K.endpoint && K.googleClientId);
  var $ = function (id) { return document.getElementById(id); };

  var BIDANG = [
    'Kuliah S1 di dalam negeri',
    'Studi lanjut dan beasiswa luar negeri',
    'Karier pertama (CV dan wawancara)',
    'Pindah karier',
    'Kedokteran dan kesehatan',
    'Teknik dan teknologi',
    'Pemerintahan, ASN, dan BUMN',
    'Wirausaha dan startup',
    'Riset dan akademik',
    'Merantau dan hidup di kota atau negara baru'
  ];
  var HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  var HARI_PENDEK = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  var ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
  var NEGARA = ['Indonesia', 'Singapura', 'Malaysia', 'Jepang', 'Korea Selatan', 'Tiongkok', 'Taiwan', 'Australia', 'Selandia Baru',
    'Belanda', 'Jerman', 'Prancis', 'Inggris', 'Swedia', 'Amerika Serikat', 'Kanada', 'Uni Emirat Arab', 'Arab Saudi', 'Qatar'];
  var ZONA_ID = { 'Asia/Jakarta': 'WIB', 'Asia/Pontianak': 'WIB', 'Asia/Makassar': 'WITA', 'Asia/Jayapura': 'WIT' };
  var KUNCI_SESI = 'm2m-sesi';
  var KUNCI_CONTOH = 'm2m-contoh';
  var MAKS_BIDANG = 3, MAKS_SLOT = 14;

  var st = { token: '', profil: null, saya: null, ubah: false };

  // ---------- teks dari config ----------
  Array.prototype.forEach.call(document.querySelectorAll('.k-dibuka'), function (n) { if (K.dibuka) n.textContent = K.dibuka; });
  Array.prototype.forEach.call(document.querySelectorAll('.k-pencocokan'), function (n) { if (K.pencocokan) n.textContent = K.pencocokan; });
  if (CFG.kontakWA && CFG.kontakNama) {
    var a = document.createElement('a');
    a.href = 'https://wa.me/' + CFG.kontakWA; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = CFG.kontakNama + ' (WhatsApp)';
    $('mm-kontak').replaceChildren(a);
  }

  // ---------- util ----------
  function buat(tag, kelas, teks) {
    var n = document.createElement(tag);
    if (kelas) n.className = kelas;
    if (teks != null) n.textContent = teks;
    return n;
  }
  function angkatan(y) { return ROMAWI[Number(y) - 2015] || String(Number(y) - 2014); }
  function jamTampil(s) { return String(s || '').replace(':', '.'); }
  function zonaLabel(tz) { return ZONA_ID[tz] || String(tz || '').replace(/_/g, ' '); }
  function inisial(nama) {
    return String(nama || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join('') || '?';
  }
  function avatar(span, nama, foto) {
    span.replaceChildren();
    if (foto) {
      var img = document.createElement('img');
      img.src = foto; img.alt = ''; img.referrerPolicy = 'no-referrer'; img.loading = 'lazy';
      img.onerror = function () { span.replaceChildren(document.createTextNode(inisial(nama))); };
      span.appendChild(img);
    } else span.textContent = inisial(nama);
  }
  function tanggal(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function galat(pesan) { var g = $('mm-galat'); g.textContent = pesan; g.hidden = !pesan; if (pesan) info(''); }
  function info(pesan) { var g = $('mm-info'); g.textContent = pesan; g.hidden = !pesan; if (pesan) g.tabIndex = -1; }
  function tampil(ids) {
    ['v-masuk', 'v-memuat', 'v-status', 'v-form'].forEach(function (id) { $(id).hidden = ids.indexOf(id) < 0; });
  }
  var gerakHalus = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  function fokus(el) { if (!el) return; el.focus({ preventScroll: true }); el.scrollIntoView({ behavior: gerakHalus ? 'smooth' : 'auto', block: 'start' }); }

  // ---------- backend ----------
  function panggil(aksi, data) {
    if (CONTOH) return new Promise(function (ok) { setTimeout(function () { ok(contoh(aksi, data || {})); }, 250); });
    return fetch(K.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ aksi: aksi, token: st.token, data: data || {} }),
      redirect: 'follow'
    })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (res) {
        if (res && !res.ok && res.kode === 'login') { keluar(); galat(res.pesan); throw new Error('login'); }
        return res;
      });
  }
  function gagalJaringan(e) {
    if (e && e.message === 'login') return;
    galat('Me2Mentor belum bisa dihubungi. Periksa koneksi internet lalu coba lagi.');
  }

  // ---------- masuk dan keluar ----------
  function bacaJwt(jwt) {
    var b = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    while (b.length % 4) b += '=';
    var bytes = Uint8Array.from(atob(b), function (c) { return c.charCodeAt(0); });
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  function terimaToken(jwt) {
    var p;
    try { p = bacaJwt(jwt); } catch (e) { galat('Gagal membaca data masuk dari Google. Coba lagi.'); return; }
    mulaiSesi({ token: jwt, exp: Number(p.exp) * 1000, nama: p.name || '', email: p.email || '', foto: p.picture || '' });
  }
  function mulaiSesi(s) {
    st.token = s.token;
    st.profil = { nama: s.nama, email: s.email, foto: s.foto };
    try { sessionStorage.setItem(KUNCI_SESI, JSON.stringify(s)); } catch (e) { }
    galat('');
    muatSaya();
  }
  function keluar() {
    st.token = ''; st.profil = null; st.saya = null;
    try { sessionStorage.removeItem(KUNCI_SESI); } catch (e) { }
    if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect();
    $('mm-akun').hidden = true;
    $('v-antrean').hidden = true;
    tampilMasuk();
  }
  function tampilMasuk() {
    tampil(['v-masuk']);
    $('mm-masuk-contoh').hidden = !CONTOH;
    $('mm-tombol-google').hidden = CONTOH || !SIAP;
    $('mm-belum').hidden = CONTOH || SIAP;
  }
  function muatGoogle() {
    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = function () {
      google.accounts.id.initialize({
        client_id: K.googleClientId,
        callback: function (r) { terimaToken(r.credential); },
        auto_select: false,
        cancel_on_tap_outside: true,
        itp_support: true
      });
      google.accounts.id.renderButton($('mm-tombol-google'), {
        type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', locale: 'id', width: 300
      });
    };
    s.onerror = function () { galat('Tombol masuk Google tidak bisa dimuat. Periksa koneksi, lalu muat ulang halaman.'); };
    document.head.appendChild(s);
  }

  $('mm-keluar').addEventListener('click', keluar);
  $('mm-masuk-contoh').addEventListener('click', function () {
    mulaiSesi({ token: 'contoh', exp: Date.now() + 3600e3, nama: 'Alumni Contoh', email: 'alumni.contoh@gmail.com', foto: '' });
  });

  // ---------- memuat data diri ----------
  function muatSaya() {
    tampil(['v-memuat']);
    panggil('saya').then(function (res) {
      if (!res.ok) { galat(res.pesan || 'Data belum bisa dimuat.'); tampilMasuk(); return; }
      st.saya = res;
      gambar();
    }).catch(function (e) { gagalJaringan(e); if (st.token) tampilMasuk(); });
  }

  function gambar() {
    var s = st.saya, nama = (s.anggota && s.anggota.nama) || st.profil.nama;
    $('mm-akun').hidden = false;
    $('mm-akun-nama').textContent = nama || st.profil.email;
    $('mm-akun-email').textContent = s.email || st.profil.email;
    avatar($('mm-akun-foto'), nama, st.profil.foto);

    if (!s.anggota) {
      if (!s.aktif) { tampil(['v-masuk']); $('mm-tombol-google').hidden = true; $('mm-belum').hidden = true; $('mm-tutup').hidden = false; }
      else bukaForm(false);
    } else {
      gambarStatus();
    }
    var r = s.peran || {};
    if (r.admin || (r.angkatan && r.angkatan.length)) muatAntrean();
    else $('v-antrean').hidden = true;
  }

  function gambarStatus() {
    var a = st.saya.anggota, m = st.saya.mentor || {};
    var box = $('mm-status');
    box.setAttribute('data-status', a.status);
    var h = $('mm-status-h'), p = $('mm-status-p');
    var buka = K.pencocokan || '1 Februari 2027';
    if (a.status === 'terverifikasi') {
      h.textContent = 'Anda terdaftar sebagai mentor';
      p.textContent = 'Profil tersimpan dan sudah diverifikasi. Pencocokan dengan mentee dibuka ' + buka + '; sebelum itu Anda bisa memperbarui profil dan jadwal kapan saja.';
    } else if (a.status === 'ditolak') {
      h.textContent = 'Pendaftaran belum bisa diverifikasi';
      p.textContent = (a.alasanTolak ? 'Catatan verifikator: ' + a.alasanTolak + ' ' : '') + 'Perbaiki data lalu kirim ulang, atau hubungi narahubung Del Folks.';
    } else {
      h.textContent = 'Menunggu verifikasi';
      p.textContent = 'Perwakilan Angkatan ' + angkatan(a.tahunLulus) + ' akan memeriksa pendaftaran Anda paling lambat 3 hari. Anda akan menerima email setelah diputuskan.';
    }
    $('mm-ubah').textContent = a.status === 'ditolak' ? 'Perbaiki dan kirim ulang' : 'Ubah profil dan jadwal';
    gambarKartu($('mm-pratinjau'), a, m);
    $('mm-hapus-konfirmasi').hidden = true;
    tampil(['v-status']);
  }

  function gambarKartu(kartu, a, m) {
    kartu.replaceChildren();
    var kepala = buat('div', 'mm-kartu-kepala');
    var av = buat('span', 'mm-avatar');
    av.setAttribute('aria-hidden', 'true');
    avatar(av, a.nama, m.tampilFoto ? (m.foto || st.profil.foto) : '');
    var id = buat('div', 'mm-kartu-id');
    id.appendChild(buat('h3', '', a.nama));
    id.appendChild(buat('p', 'mm-meta', 'Angkatan ' + angkatan(a.tahunLulus) + ' · lulus ' + a.tahunLulus));
    id.appendChild(buat('p', 'mm-meta', [m.pekerjaan, m.institusi].filter(Boolean).join(' · ')));
    id.appendChild(buat('p', 'mm-meta', [m.kota, m.negara].filter(Boolean).join(', ')));
    kepala.appendChild(av); kepala.appendChild(id);
    kartu.appendChild(kepala);

    var chips = buat('ul', 'mm-chips');
    chips.setAttribute('aria-label', 'Bidang');
    (m.bidang || []).forEach(function (b) { chips.appendChild(buat('li', 'mm-chip', b)); });
    kartu.appendChild(chips);

    if (m.bisaBantu) kartu.appendChild(buat('p', 'mm-bantu', 'Saya bisa bantu soal ' + m.bisaBantu.replace(/^saya bisa bantu soal\s*/i, '').replace(/^[.…\s]+/, '')));
    var dl = buat('dl', 'mm-rinci');
    function baris(dt, dd) { if (!dd) return; dl.appendChild(buat('dt', '', dt)); dl.appendChild(buat('dd', '', dd)); }
    baris('Jalur', m.jalur);
    baris('Waktu kosong', (m.ketersediaan || []).map(function (s) {
      return HARI_PENDEK[s.hari - 1] + ' ' + jamTampil(s.mulai) + '–' + jamTampil(s.selesai);
    }).join(' · ') + (m.zonaWaktu ? ' (' + zonaLabel(m.zonaWaktu) + ')' : ''));
    baris('Kuota', m.kuota ? m.kuota + ' sesi Kopi 30 Menit per bulan' : '');
    kartu.appendChild(dl);
  }

  // ---------- formulir ----------
  var form = $('v-form');

  (function siapkanForm() {
    var sel = $('tahunLulus');
    for (var y = new Date().getFullYear(); y >= 2015; y--) {
      var o = document.createElement('option');
      o.value = String(y); o.textContent = y + ' · Angkatan ' + angkatan(y);
      sel.appendChild(o);
    }
    NEGARA.forEach(function (n) { var o = document.createElement('option'); o.value = n; $('daftar-negara').appendChild(o); });

    var zs = $('zonaWaktu');
    var gId = document.createElement('optgroup'); gId.label = 'Indonesia';
    [['Asia/Jakarta', 'WIB · Jakarta, Medan, Pontianak'], ['Asia/Makassar', 'WITA · Makassar, Bali, Balikpapan'], ['Asia/Jayapura', 'WIT · Jayapura, Ambon']]
      .forEach(function (z) { var o = document.createElement('option'); o.value = z[0]; o.textContent = z[1]; gId.appendChild(o); });
    zs.appendChild(gId);
    var semua = [];
    try { semua = Intl.supportedValuesOf('timeZone'); } catch (e) {
      semua = ['Asia/Singapore', 'Asia/Kuala_Lumpur', 'Asia/Tokyo', 'Asia/Seoul', 'Asia/Shanghai', 'Asia/Taipei', 'Asia/Dubai', 'Asia/Riyadh', 'Asia/Qatar',
        'Australia/Perth', 'Australia/Sydney', 'Pacific/Auckland', 'Europe/London', 'Europe/Amsterdam', 'Europe/Berlin', 'Europe/Paris', 'Europe/Stockholm',
        'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Toronto', 'UTC'];
    }
    var gLain = document.createElement('optgroup'); gLain.label = 'Negara lain';
    semua.filter(function (z) { return !ZONA_ID[z]; }).forEach(function (z) {
      var o = document.createElement('option'); o.value = z; o.textContent = z.replace(/_/g, ' '); gLain.appendChild(o);
    });
    zs.appendChild(gLain);
    zs.addEventListener('change', function () { $('mm-zona-label').textContent = zonaLabel(zs.value); });

    var bid = $('mm-bidang');
    BIDANG.forEach(function (b, i) {
      var lab = buat('label', 'pil');
      lab.setAttribute('for', 'bidang-' + i);
      var inp = document.createElement('input');
      inp.type = 'checkbox'; inp.name = 'bidang'; inp.id = 'bidang-' + i; inp.value = b;
      lab.appendChild(inp); lab.appendChild(buat('span', '', b));
      bid.appendChild(lab);
    });
    bid.addEventListener('change', hitungBidang);

    var kuo = $('mm-kuota');
    kuo.setAttribute('role', 'radiogroup');
    [1, 2, 3, 4].forEach(function (n) {
      var lab = buat('label', 'pil');
      lab.setAttribute('for', 'kuota-' + n);
      var inp = document.createElement('input');
      inp.type = 'radio'; inp.name = 'kuota'; inp.id = 'kuota-' + n; inp.value = String(n);
      lab.appendChild(inp); lab.appendChild(buat('span', '', n + ' sesi'));
      kuo.appendChild(lab);
    });

    $('mm-slot-tambah').addEventListener('click', function () {
      var ada = bacaSlot();
      var akhir = ada[ada.length - 1];
      tambahSlot(akhir ? { hari: akhir.hari % 7 + 1, mulai: akhir.mulai, selesai: akhir.selesai } : { hari: 1, mulai: '19:00', selesai: '20:00' }, true);
    });
  })();

  function hitungBidang() {
    var cek = form.querySelectorAll('input[name=bidang]:checked').length;
    Array.prototype.forEach.call(form.querySelectorAll('input[name=bidang]'), function (i) {
      i.disabled = !i.checked && cek >= MAKS_BIDANG;
      i.parentNode.classList.toggle('mati', i.disabled);
    });
    $('mm-bidang-hitung').textContent = cek ? cek + ' dari ' + MAKS_BIDANG + ' dipilih.' : '';
    if (cek) bersihkan('bidang');
  }

  function opsiJam(sel, dari, sampai, nilai) {
    for (var m = dari; m <= sampai; m += 30) {
      var h = Math.floor(m / 60), n = m % 60;
      var v = (h < 10 ? '0' : '') + h + ':' + (n ? '30' : '00');
      var o = document.createElement('option'); o.value = v; o.textContent = v.replace(':', '.');
      sel.appendChild(o);
    }
    sel.value = nilai;
  }
  function tambahSlot(s, beriFokus) {
    var daftar = $('mm-slot');
    if (daftar.children.length >= MAKS_SLOT) return;
    var li = buat('li', 'mm-slot');
    var hari = document.createElement('select'); hari.className = 'mm-hari';
    HARI.forEach(function (h, i) { var o = document.createElement('option'); o.value = String(i + 1); o.textContent = h; hari.appendChild(o); });
    hari.value = String(s.hari);
    var mulai = document.createElement('select'); mulai.className = 'mm-mulai';
    opsiJam(mulai, 0, 23 * 60 + 30, s.mulai);
    var selesai = document.createElement('select'); selesai.className = 'mm-selesai';
    opsiJam(selesai, 30, 24 * 60, s.selesai);
    var hapus = buat('button', 'mm-slot-hapus', 'Hapus');
    hapus.type = 'button';
    function label() {
      hari.setAttribute('aria-label', 'Hari');
      mulai.setAttribute('aria-label', 'Mulai');
      selesai.setAttribute('aria-label', 'Selesai');
      hapus.setAttribute('aria-label', 'Hapus waktu ' + HARI[hari.value - 1] + ' ' + jamTampil(mulai.value) + ' sampai ' + jamTampil(selesai.value));
    }
    [hari, mulai, selesai].forEach(function (x) { x.addEventListener('change', function () { label(); bersihkan('ketersediaan'); }); });
    hapus.addEventListener('click', function () {
      var berikut = li.nextElementSibling || li.previousElementSibling;
      li.remove();
      perbaruiSlot();
      fokus(berikut ? berikut.querySelector('select') : $('mm-slot-tambah'));
    });
    li.appendChild(hari); li.appendChild(mulai); li.appendChild(buat('span', 'mm-sampai', 'sampai')); li.appendChild(selesai); li.appendChild(hapus);
    daftar.appendChild(li);
    label(); perbaruiSlot();
    if (beriFokus) hari.focus();
  }
  function perbaruiSlot() { $('mm-slot-tambah').hidden = $('mm-slot').children.length >= MAKS_SLOT; }
  function bacaSlot() {
    return Array.prototype.map.call($('mm-slot').children, function (li) {
      return { hari: Number(li.querySelector('.mm-hari').value), mulai: li.querySelector('.mm-mulai').value, selesai: li.querySelector('.mm-selesai').value };
    });
  }

  function bukaForm(ubah) {
    st.ubah = ubah;
    var a = (st.saya && st.saya.anggota) || {}, m = (st.saya && st.saya.mentor) || {};
    form.reset();
    $('nama').value = a.nama || (st.profil && st.profil.nama) || '';
    $('tahunLulus').value = a.tahunLulus ? String(a.tahunLulus) : '';
    $('kota').value = m.kota || '';
    $('negara').value = m.negara || (ubah ? '' : 'Indonesia');
    var tz = m.zonaWaktu || (Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta');
    if (!$('zonaWaktu').querySelector('option[value="' + tz.replace(/"/g, '') + '"]')) tz = 'Asia/Jakarta';
    $('zonaWaktu').value = tz;
    $('mm-zona-label').textContent = zonaLabel(tz);
    $('pekerjaan').value = m.pekerjaan || '';
    $('institusi').value = m.institusi || '';
    $('jalur').value = m.jalur || '';
    $('bisaBantu').value = m.bisaBantu || '';
    Array.prototype.forEach.call(form.querySelectorAll('input[name=bidang]'), function (i) { i.checked = (m.bidang || []).indexOf(i.value) >= 0; });
    hitungBidang();
    if (m.kuota) $('kuota-' + m.kuota).checked = true;
    $('mm-slot').replaceChildren();
    (m.ketersediaan && m.ketersediaan.length ? m.ketersediaan : [{ hari: 1, mulai: '19:00', selesai: '20:00' }]).forEach(function (s) { tambahSlot(s); });
    $('tampilFoto').checked = ubah ? !!m.tampilFoto : true;
    $('setujuKodeEtik').checked = ubah;
    $('setujuPrivasi').checked = ubah;
    ['nama', 'tahunLulus', 'kota', 'negara', 'zonaWaktu', 'pekerjaan', 'jalur', 'bidang', 'bisaBantu', 'kuota', 'ketersediaan', 'setujuKodeEtik', 'setujuPrivasi'].forEach(bersihkan);
    $('mm-form-galat').hidden = true;

    var ditolak = a.status === 'ditolak';
    $('mm-form-h').textContent = ubah ? 'Ubah profil mentor' : 'Profil mentor';
    $('mm-simpan').textContent = !ubah ? 'Kirim pendaftaran' : (ditolak ? 'Kirim ulang' : 'Simpan perubahan');
    $('mm-batal').hidden = !ubah;
    tampil(['v-form']);
    if (ubah) fokus($('mm-form-h'));
  }
  $('mm-form-h').tabIndex = -1;
  $('mm-ubah').addEventListener('click', function () { bukaForm(true); });
  $('mm-batal').addEventListener('click', function () { gambarStatus(); fokus($('mm-status')); });

  function kumpul() {
    var k = form.querySelector('input[name=kuota]:checked');
    return {
      nama: $('nama').value, tahunLulus: Number($('tahunLulus').value) || 0, kota: $('kota').value, negara: $('negara').value,
      zonaWaktu: $('zonaWaktu').value, pekerjaan: $('pekerjaan').value, institusi: $('institusi').value, jalur: $('jalur').value,
      bidang: Array.prototype.map.call(form.querySelectorAll('input[name=bidang]:checked'), function (i) { return i.value; }),
      bisaBantu: $('bisaBantu').value, kuota: k ? Number(k.value) : 0, ketersediaan: bacaSlot(),
      tampilFoto: $('tampilFoto').checked, setujuKodeEtik: $('setujuKodeEtik').checked, setujuPrivasi: $('setujuPrivasi').checked
    };
  }

  var PESAN = {
    nama: 'Tulis nama lengkap Anda.',
    tahunLulus: 'Pilih tahun lulus.',
    kota: 'Tulis kota tempat Anda tinggal sekarang.',
    negara: 'Tulis negara tempat Anda tinggal sekarang.',
    zonaWaktu: 'Pilih zona waktu Anda.',
    pekerjaan: 'Tulis pekerjaan atau peran Anda sekarang.',
    jalur: 'Ceritakan jalur yang pernah Anda lalui dalam satu-dua kalimat (minimal 10 huruf).',
    bidang: 'Pilih 1 sampai 3 bidang.',
    bisaBantu: 'Lengkapi kalimat "Saya bisa bantu soal…" (minimal 15 huruf).',
    kuota: 'Pilih kuota sesi per bulan.',
    ketersediaan: 'Periksa jadwal: setiap waktu minimal 30 menit dan tidak saling tumpang tindih.',
    setujuKodeEtik: 'Centang persetujuan kode etik.',
    setujuPrivasi: 'Centang persetujuan pemberitahuan privasi.'
  };
  var FOKUS = { bidang: 'bidang-0', kuota: 'kuota-1', ketersediaan: null };
  function elFokus(k) {
    if (k === 'ketersediaan') { var s = $('mm-slot').querySelector('select'); return s || $('mm-slot-tambah'); }
    return $(FOKUS[k] || k);
  }
  function tandai(k, pesan) {
    var e = $('e-' + k); if (!e) return;
    e.textContent = pesan || PESAN[k]; e.hidden = false;
    $('k-' + k).classList.add('salah');
    var f = elFokus(k); if (f && k !== 'ketersediaan') f.setAttribute('aria-invalid', 'true');
  }
  function bersihkan(k) {
    var e = $('e-' + k); if (!e) return;
    e.hidden = true; e.textContent = '';
    $('k-' + k).classList.remove('salah');
    var f = elFokus(k); if (f) f.removeAttribute('aria-invalid');
  }
  form.addEventListener('input', function (ev) { if (ev.target.id && PESAN[ev.target.id]) bersihkan(ev.target.id); });
  form.addEventListener('change', function (ev) {
    var n = ev.target.name;
    if (n === 'kuota') bersihkan('kuota');
    else if (n && PESAN[n]) bersihkan(n);
  });

  function menit(s) { var p = String(s).split(':'); return Number(p[0]) * 60 + Number(p[1]); }
  function periksa(d) {
    var salah = [];
    var tahun = new Date().getFullYear();
    if (d.nama.trim().length < 3) salah.push('nama');
    if (!(d.tahunLulus >= 2015 && d.tahunLulus <= tahun)) salah.push('tahunLulus');
    if (d.kota.trim().length < 2) salah.push('kota');
    if (d.negara.trim().length < 2) salah.push('negara');
    if (!d.zonaWaktu) salah.push('zonaWaktu');
    if (d.pekerjaan.trim().length < 2) salah.push('pekerjaan');
    if (d.jalur.trim().length < 10) salah.push('jalur');
    if (d.bidang.length < 1 || d.bidang.length > MAKS_BIDANG) salah.push('bidang');
    if (d.bisaBantu.trim().length < 15) salah.push('bisaBantu');
    if (!d.kuota) salah.push('kuota');
    var s = d.ketersediaan.slice().sort(function (x, y) { return x.hari - y.hari || menit(x.mulai) - menit(y.mulai); });
    var sah = s.length > 0 && s.every(function (x) { return menit(x.selesai) - menit(x.mulai) >= 30; });
    for (var i = 1; sah && i < s.length; i++) if (s[i].hari === s[i - 1].hari && menit(s[i].mulai) < menit(s[i - 1].selesai)) sah = false;
    if (!sah) salah.push('ketersediaan');
    if (!d.setujuKodeEtik) salah.push('setujuKodeEtik');
    if (!d.setujuPrivasi) salah.push('setujuPrivasi');
    return salah;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    $('mm-form-galat').hidden = true;
    Object.keys(PESAN).forEach(bersihkan);
    var d = kumpul();
    var salah = periksa(d);
    if (d.ketersediaan.length === 0 && salah.indexOf('ketersediaan') >= 0) { tandai('ketersediaan', 'Tambahkan minimal satu waktu ketersediaan.'); salah = salah.filter(function (k) { return k !== 'ketersediaan'; }); if (!salah.length) { fokus($('mm-slot-tambah')); return; } }
    if (salah.length) { salah.forEach(function (k) { tandai(k); }); fokus(elFokus(salah[0])); return; }

    var btn = $('mm-simpan'), label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Menyimpan…';
    panggil('daftar', d).then(function (res) {
      if (!res.ok) {
        (res.kolom || []).forEach(function (k) { tandai(k); });
        var g = $('mm-form-galat');
        g.textContent = res.pesan || 'Profil belum tersimpan. Periksa isian lalu simpan lagi.';
        g.hidden = false;
        if (res.kolom && res.kolom.length) fokus(elFokus(res.kolom[0])); else { g.tabIndex = -1; fokus(g); }
        return;
      }
      st.saya = res;
      gambar();
      info(res.baru ? '' : 'Perubahan tersimpan.');
      fokus($('mm-status'));
    }).catch(function (e) {
      if (e && e.message === 'login') return;
      var g = $('mm-form-galat');
      g.textContent = 'Profil belum terkirim. Periksa koneksi internet lalu tekan simpan lagi.';
      g.hidden = false;
    }).then(function () { btn.disabled = false; btn.textContent = label; });
  });

  // ---------- hapus akun ----------
  $('mm-hapus').addEventListener('click', function () { $('mm-hapus-konfirmasi').hidden = false; $('mm-hapus-batal').focus(); });
  $('mm-hapus-batal').addEventListener('click', function () { $('mm-hapus-konfirmasi').hidden = true; $('mm-hapus').focus(); });
  $('mm-hapus-ya').addEventListener('click', function () {
    var b = $('mm-hapus-ya'); b.disabled = true; b.textContent = 'Menghapus…';
    panggil('hapus').then(function (res) {
      if (!res.ok) { galat(res.pesan || 'Akun belum terhapus.'); return; }
      st.saya = { ok: true, email: st.profil.email, aktif: true, anggota: null, mentor: null, peran: st.saya.peran };
      galat('');
      gambar();
      info('Akun Me2Mentor Anda sudah dihapus. Anda bisa mendaftar lagi kapan saja.');
      fokus($('mm-info'));
    }).catch(gagalJaringan).then(function () { b.disabled = false; b.textContent = 'Ya, hapus permanen'; });
  });

  // ---------- antrean verifikasi ----------
  function muatAntrean() {
    panggil('antrean').then(function (res) { if (res.ok) gambarAntrean(res); }).catch(gagalJaringan);
  }
  function gambarAntrean(res) {
    var r = res.peran || {};
    $('mm-antrean-cakupan').textContent = r.admin
      ? 'Anda admin Me2Mentor: semua angkatan. Mohon diputuskan paling lambat 3 hari sejak pendaftaran.'
      : 'Anda verifikator ' + r.angkatan.map(function (y) { return 'Angkatan ' + angkatan(y) + ' (lulus ' + y + ')'; }).join(', ') + '. Mohon diputuskan paling lambat 3 hari sejak pendaftaran.';
    var ul = $('mm-antrean');
    ul.replaceChildren();
    if (!res.daftar.length) ul.appendChild(buat('li', 'mm-kosong', 'Tidak ada pendaftar yang menunggu verifikasi.'));
    res.daftar.forEach(function (x) {
      var li = buat('li', 'mm-antre');
      var kiri = buat('div', 'mm-antre-id');
      kiri.appendChild(buat('b', '', x.nama));
      kiri.appendChild(buat('span', 'mm-meta', 'Angkatan ' + x.angkatan + ' · lulus ' + x.tahunLulus + ' · mendaftar ' + tanggal(x.dibuat)));
      kiri.appendChild(buat('span', 'mm-meta', [x.pekerjaan, x.institusi].filter(Boolean).join(' · ') + ' · ' + [x.kota, x.negara].filter(Boolean).join(', ')));
      kiri.appendChild(buat('span', 'mm-meta mm-email', x.email));
      li.appendChild(kiri);

      var aksi = buat('div', 'mm-antre-aksi');
      var setuju = buat('button', 'btn kecil', 'Setujui'); setuju.type = 'button';
      setuju.setAttribute('aria-label', 'Setujui ' + x.nama);
      var tolak = buat('button', 'btn ghost kecil', 'Tolak'); tolak.type = 'button';
      tolak.setAttribute('aria-label', 'Tolak ' + x.nama);
      aksi.appendChild(setuju); aksi.appendChild(tolak);
      li.appendChild(aksi);

      var formTolak = buat('div', 'mm-tolak'); formTolak.hidden = true;
      var idAlasan = 'alasan-' + Math.random().toString(36).slice(2, 8);
      var lab = buat('label', '', 'Alasan singkat (dikirim ke pendaftar)'); lab.setAttribute('for', idAlasan);
      var inp = document.createElement('input'); inp.type = 'text'; inp.id = idAlasan; inp.maxLength = 200;
      var kirim = buat('button', 'btn bahaya kecil', 'Kirim penolakan'); kirim.type = 'button';
      var batal = buat('button', 'btn ghost kecil', 'Batal'); batal.type = 'button';
      var gl = buat('p', 'galat'); gl.hidden = true;
      formTolak.appendChild(lab); formTolak.appendChild(inp); formTolak.appendChild(gl);
      var ak = buat('div', 'mm-antre-aksi'); ak.appendChild(kirim); ak.appendChild(batal); formTolak.appendChild(ak);
      li.appendChild(formTolak);

      function putuskan(keputusan, alasan, tombol) {
        tombol.disabled = true;
        panggil('verifikasi', { email: x.email, keputusan: keputusan, alasan: alasan || '' }).then(function (r2) {
          if (!r2.ok) { gl.textContent = r2.pesan; gl.hidden = false; formTolak.hidden = false; tombol.disabled = false; return; }
          gambarAntrean(r2);
          if (sama(x.email, st.saya.email)) muatSaya();
          $('mm-antrean-h').tabIndex = -1; $('mm-antrean-h').focus();
        }).catch(function (e) { tombol.disabled = false; gagalJaringan(e); });
      }
      setuju.addEventListener('click', function () { putuskan('setuju', '', setuju); });
      tolak.addEventListener('click', function () { formTolak.hidden = false; inp.focus(); });
      batal.addEventListener('click', function () { formTolak.hidden = true; gl.hidden = true; tolak.focus(); });
      kirim.addEventListener('click', function () {
        if (inp.value.trim().length < 5) { gl.textContent = 'Tulis alasan singkat (minimal 5 huruf).'; gl.hidden = false; inp.setAttribute('aria-invalid', 'true'); inp.focus(); return; }
        putuskan('tolak', inp.value.trim(), kirim);
      });
      ul.appendChild(li);
    });
    $('v-antrean').hidden = false;
  }
  function sama(x, y) { return String(x || '').toLowerCase() === String(y || '').toLowerCase(); }

  // ---------- mode contoh: backend tiruan di peramban ----------
  function contoh(aksi, d) {
    var db;
    try { db = JSON.parse(localStorage.getItem(KUNCI_CONTOH) || 'null'); } catch (e) { db = null; }
    if (!db) {
      db = {
        anggota: null, mentor: null,
        antre: [
          { email: 'contoh.rina@gmail.com', nama: 'Contoh: Rina S.', tahunLulus: 2019, angkatan: 'V', pekerjaan: 'Insinyur perangkat lunak', institusi: 'Perusahaan rintisan', kota: 'Bandung', negara: 'Indonesia', dibuat: new Date(Date.now() - 864e5).toISOString() },
          { email: 'contoh.tigor@gmail.com', nama: 'Contoh: Tigor P.', tahunLulus: 2017, angkatan: 'III', pekerjaan: 'Mahasiswa S2', institusi: 'TU Delft', kota: 'Delft', negara: 'Belanda', dibuat: new Date(Date.now() - 2 * 864e5).toISOString() }
        ]
      };
    }
    function simpan() { try { localStorage.setItem(KUNCI_CONTOH, JSON.stringify(db)); } catch (e) { } }
    function saya() {
      return { ok: true, email: st.profil.email, aktif: true, anggota: db.anggota, mentor: db.mentor, peran: { admin: true, angkatan: [] } };
    }
    function antrean() {
      var daftar = db.antre.slice();
      if (db.anggota && db.anggota.status === 'menunggu') {
        daftar.push({ email: st.profil.email, nama: db.anggota.nama, tahunLulus: db.anggota.tahunLulus, angkatan: angkatan(db.anggota.tahunLulus),
          pekerjaan: db.mentor.pekerjaan, institusi: db.mentor.institusi, kota: db.mentor.kota, negara: db.mentor.negara, dibuat: db.anggota.dibuat });
      }
      return { ok: true, peran: { admin: true, angkatan: [] }, daftar: daftar };
    }
    if (aksi === 'saya') return saya();
    if (aksi === 'daftar') {
      var kini = new Date().toISOString();
      var lama = db.anggota;
      var status = !lama || lama.status === 'ditolak' || lama.tahunLulus !== d.tahunLulus ? 'menunggu' : lama.status;
      db.anggota = { nama: d.nama.trim(), tahunLulus: d.tahunLulus, angkatan: angkatan(d.tahunLulus), status: status, dibuat: (lama && lama.dibuat) || kini, alasanTolak: '' };
      db.mentor = {
        kota: d.kota.trim(), negara: d.negara.trim(), zonaWaktu: d.zonaWaktu, pekerjaan: d.pekerjaan.trim(), institusi: d.institusi.trim(),
        jalur: d.jalur.trim(), bidang: d.bidang, bisaBantu: d.bisaBantu.trim(), kuota: d.kuota,
        ketersediaan: d.ketersediaan.slice().sort(function (x, y) { return x.hari - y.hari || menit(x.mulai) - menit(y.mulai); }),
        tampilFoto: d.tampilFoto, foto: '', diperbarui: kini
      };
      simpan();
      var r = saya(); r.baru = !lama; return r;
    }
    if (aksi === 'hapus') { db.anggota = null; db.mentor = null; simpan(); return { ok: true, dihapus: true }; }
    if (aksi === 'antrean') return antrean();
    if (aksi === 'verifikasi') {
      if (d.keputusan === 'tolak' && String(d.alasan || '').length < 5) return { ok: false, pesan: 'Tulis alasan singkat penolakan (minimal 5 huruf).', kolom: ['alasan'] };
      if (sama(d.email, st.profil.email) && db.anggota) {
        db.anggota.status = d.keputusan === 'setuju' ? 'terverifikasi' : 'ditolak';
        db.anggota.alasanTolak = d.keputusan === 'tolak' ? d.alasan : '';
      } else {
        db.antre = db.antre.filter(function (x) { return !sama(x.email, d.email); });
      }
      simpan();
      return antrean();
    }
    return { ok: false, pesan: 'Aksi tidak dikenal.' };
  }

  // ---------- mulai ----------
  if (CONTOH) $('mm-contoh').hidden = false;
  if (SIAP && !CONTOH) muatGoogle();
  var sesi = null;
  try { sesi = JSON.parse(sessionStorage.getItem(KUNCI_SESI) || 'null'); } catch (e) { sesi = null; }
  var cocok = sesi && (CONTOH ? sesi.token === 'contoh' : sesi.token !== 'contoh');
  if (cocok && sesi.exp > Date.now() + 60e3 && (SIAP || CONTOH)) mulaiSesi(sesi);
  else {
    tampilMasuk();
    if (SIAP && !CONTOH) {
      panggil('ping').then(function (r) {
        if (r && r.ok && !r.aktif) { $('mm-tutup').hidden = false; }
      }).catch(function () { });
    }
  }
})();
