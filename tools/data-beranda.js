#!/usr/bin/env node
// Memperbarui salinan data tersimpan di index.html (blok <script id="site-data">) dari endpoint Apps Script.
// Salinan ini tampil bila pengunjung tidak bisa menjangkau Google. Dijalankan setiap hari oleh
// .github/workflows/data-beranda.yml; bisa juga dijalankan manual: node tools/data-beranda.js
// Untuk uji tanpa jaringan: SUMBER_JSON=/jalur/ke/data.json node tools/data-beranda.js
//
// Yang disimpan hanya kolom yang dibaca beranda. Kutipan tidak ikut; yang ikut hanya frasa yang
// sudah dihitung (tema), supaya isi jawaban alumni tidak tertinggal di riwayat repo.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const INDEX = path.join(ROOT, 'index.html');
const REG = ['Sumut', 'Sumsel-Jabodetabek', 'Bandung', 'Jateng-DIY', 'Jatim-Indonesia Timur', 'Luar Negeri'];
const RE_BLOK = /(<script id="site-data" type="application\/json">)([\s\S]*?)(<\/script>)/;

const teks = (v) => (v == null ? '' : String(v)).trim();

async function ambilData() {
  if (process.env.SUMBER_JSON) return JSON.parse(fs.readFileSync(process.env.SUMBER_JSON, 'utf8'));
  const cfg = fs.readFileSync(path.join(ROOT, 'assets/config.js'), 'utf8');
  const ep = (cfg.match(/endpoint:\s*"([^"]+)"/) || [])[1];
  if (!ep) throw new Error('endpoint tidak ditemukan di assets/config.js');
  let galat;
  for (let coba = 1; coba <= 3; coba++) {
    try {
      const r = await fetch(ep + (ep.includes('?') ? '&' : '?') + 'format=json&_=' + Date.now(), { redirect: 'follow', signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) {
      galat = e;
      console.log('Percobaan ' + coba + ' gagal: ' + e.message);
      await new Promise((ok) => setTimeout(ok, 15000));
    }
  }
  throw galat;
}

function muatFrasa() {
  const ctx = { window: { matchMedia: () => ({ matches: false }) }, document: { getElementById: () => null }, console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/suara.js'), 'utf8'), ctx);
  const f = ctx.window.DFSuara && ctx.window.DFSuara.frasaTeratas;
  if (typeof f !== 'function') throw new Error('DFSuara.frasaTeratas tidak ada di assets/suara.js');
  return f;
}

async function main() {
  const j = await ambilData();
  if (!j || !Array.isArray(j.dokumen) || !Array.isArray(j.temuan) || !j.dokumen.length) throw new Error('bentuk data tidak dikenal atau kosong');

  const html = fs.readFileSync(INDEX, 'utf8');
  const m = html.match(RE_BLOK);
  if (!m) throw new Error('blok site-data tidak ditemukan di index.html');
  const lama = JSON.parse(m[2].replace(/<\\\//g, '</'));

  // pengaman: endpoint yang tiba-tiba mengirim jauh lebih sedikit lembar (data contoh, galat sementara) tidak menimpa salinan
  if (lama.dokumen && j.dokumen.length < 0.8 * lama.dokumen.length) {
    throw new Error('jumlah lembar turun dari ' + lama.dokumen.length + ' menjadi ' + j.dokumen.length + '; salinan tidak diganti');
  }

  const frasaTeratas = muatFrasa();
  const dokumen = j.dokumen.map((d) => ({
    kode: teks(d.kode), jenis: teks(d.jenis), tanggal: teks(d.tanggal), angkatan: teks(d.angkatan), regional: teks(d.regional),
    keterlibatan: teks(d.keterlibatan), sikap_awal: teks(d.sikap_awal), perasaan: teks(d.perasaan),
    kesediaan: teks(d.kesediaan), struktur: teks(d.struktur), iuran: teks(d.iuran),
  }));
  const temuan = j.temuan.map((t) => ({ kode: teks(t.kode), regional: teks(t.regional), rq: teks(t.rq) }));
  const frasa = { semua: frasaTeratas(j, 6), regional: {} };
  REG.forEach((r) => {
    frasa.regional[r] = frasaTeratas({ dokumen: j.dokumen.filter((d) => d.regional === r), temuan: j.temuan.filter((t) => t.regional === r) }, 3);
  });

  const sama = JSON.stringify({ dokumen: lama.dokumen, temuan: lama.temuan, frasa: lama.frasa }) === JSON.stringify({ dokumen, temuan, frasa });
  if (sama) { console.log('Data beranda tidak berubah (' + dokumen.length + ' lembar).'); return; }

  const baru = {
    schema: lama.schema || 'delfolks-landing-1',
    diperbarui: new Date().toISOString(),
    config: { tanggalPublikasi: teks(j.config && j.config.tanggalPublikasi), target: (j.config && j.config.target) || (lama.config && lama.config.target) || {} },
    dokumen, temuan, frasa,
    peta: lama.peta, // dari Peta Alumni, tidak ada di endpoint
  };
  const isi = JSON.stringify(baru).replace(/<\//g, '<\\/').replace(/<!--/g, '<\\!--');
  fs.writeFileSync(INDEX, html.replace(RE_BLOK, (_, a, __, c) => a + isi + c));
  const suara = dokumen.reduce((s, d) => s + (d.jenis === 'Del Talks' ? 2 : 1), 0);
  console.log('Data beranda diperbarui: ' + dokumen.length + ' lembar, ' + suara + ' suara, ' + temuan.length + ' temuan.');
}

main().catch((e) => { console.error('Gagal memperbarui data beranda: ' + e.message); process.exit(1); });
