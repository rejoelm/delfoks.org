/* Penampil foto galeri: buka foto besar di <dialog>, geser antarfoto dalam satu pertemuan.
   Tanpa skrip, setiap foto tetap tautan biasa ke berkas besarnya. */
(function () {
  // di layar sempit menu bisa digeser: tampilkan butir "Galeri" yang aktif
  var nav = document.querySelector('.nav'), kini = nav && nav.querySelector('[aria-current]');
  if (kini && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = kini.offsetLeft - (nav.clientWidth - kini.offsetWidth) / 2;

  var dlg = document.getElementById('g-lihat');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  var img = document.getElementById('g-lihat-img');
  var ket = document.getElementById('g-lihat-ket');
  var judul = document.getElementById('g-lihat-j');
  var tutup = document.getElementById('g-tutup');
  var sebelum = document.getElementById('g-sebelum');
  var sesudah = document.getElementById('g-sesudah');
  var grup = [], idx = 0, pemicu = null, judulGrup = '';

  document.querySelectorAll('.g-grid').forEach(function (g) {
    g.setAttribute('data-n', g.querySelectorAll('.g-foto').length);
  });

  function tampil(i) {
    idx = (i + grup.length) % grup.length;
    var a = grup[idx], kecil = a.querySelector('img');
    img.src = a.getAttribute('href');
    img.width = +a.dataset.w; img.height = +a.dataset.h;
    img.alt = kecil.alt;
    ket.textContent = kecil.alt;
    judul.textContent = judulGrup + (grup.length > 1 ? ' · foto ' + (idx + 1) + ' dari ' + grup.length : '');
    // muat foto tetangga lebih dulu supaya geser terasa cepat
    if (grup.length > 1) [idx + 1, idx - 1].forEach(function (k) {
      var t = grup[(k + grup.length) % grup.length]; (new Image()).src = t.getAttribute('href');
    });
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.g-foto');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    var g = a.closest('.g-grid');
    grup = Array.prototype.slice.call(g.querySelectorAll('a.g-foto'));
    judulGrup = g.dataset.judul || '';
    pemicu = a;
    var satu = grup.length < 2;
    sebelum.hidden = satu; sesudah.hidden = satu;
    tampil(grup.indexOf(a));
    dlg.showModal();
    tutup.focus();
  });

  sebelum.addEventListener('click', function () { tampil(idx - 1); });
  sesudah.addEventListener('click', function () { tampil(idx + 1); });
  tutup.addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('keydown', function (e) {
    if (grup.length < 2) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); tampil(idx - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); tampil(idx + 1); }
  });
  // klik di luar foto dan tombol menutup penampil
  dlg.addEventListener('click', function (e) {
    if (e.target === dlg || e.target.classList.contains('g-lihat-fig')) dlg.close();
  });
  // geser jari di layar sentuh
  var x0 = null;
  dlg.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  dlg.addEventListener('touchend', function (e) {
    if (x0 === null || grup.length < 2) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) tampil(idx + (dx < 0 ? 1 : -1));
  });
  dlg.addEventListener('close', function () {
    img.removeAttribute('src');
    if (pemicu) pemicu.focus();
  });
})();
