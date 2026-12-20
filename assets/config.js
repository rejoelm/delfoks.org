// Konfigurasi situs delfolks.org
// Setelah Apps Script di-deploy sebagai Web app, tempel URL /exec-nya di sini.
// Selama kosong, halaman dashboard menampilkan data contoh dan memberi tahu pengunjung.
window.DELFOLKS = {
  endpoint: "https://script.google.com/macros/s/AKfycbxOIPQlloDGiuUCYht_1GHYxUJDgaa1AoS9WG8CCgsnk_vZnefYIWV7MR1CfZn4JmI/exec",
  targetPublikasi: "",   // isi setelah tanggal pembagian hasil disepakati tim, contoh: "Maret 2027"
  kontakWA: "6282213482048", // narahubung WhatsApp (gabung grup alumni / tanya studi), format 62812xxxx
  kontakNama: "Rejoel Siagian (Angkatan IV, Dexamenus)",
  // Google Dokumen draft AD/ART (akses terbatas: pengunjung masuk dengan akun Google lalu "Minta akses"; permintaan masuk ke email pemilik dokumen)
  adart: "https://docs.google.com/document/d/1DXm5MdZYaVprasQ8DUK8SxwRNxiW-VWK27UO2_KEkQ4/edit?usp=sharing",
  // Me2Mentor (/mentor): proyek Apps Script terpisah milik akun Del Folks, lihat apps-script/me2mentor/README.md.
  // Selama endpoint atau googleClientId kosong, halaman menampilkan tanggal buka dan tautan ke mode contoh (/mentor?demo).
  me2mentor: {
    endpoint: "",        // URL /exec Web app Me2Mentor
    googleClientId: "",  // OAuth Client ID jenis "Web application", origin https://delfolks.org
    dibuka: "4 Januari 2027",
    pencocokan: "1 Februari 2027"
  }
};
