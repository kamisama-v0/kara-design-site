# Kara Design by Muhammad Zein Akbar

Studio portofolio berbahasa Inggris: Kara UI, Norzein Akbar, KLS Bali Estate, dan lima kategori kemampuan.

## Jalankan di Windows

Dari folder ini (Bun dan Node.js 22.12+):

```powershell
bun install
bun run dev
```

Buka **http://127.0.0.1:5180/**. Mode pengembangan menjalankan NestJS dengan Vite middleware/HMR. Untuk versi produksi lokal:

```powershell
bun run build
bun start
```

Gunakan satu server pada satu waktu. Port dapat diganti: `$env:PORT='5181'; bun start`. Untuk smoke test di server yang sedang berjalan, jalankan `bun run test:browser`. Skrip memakai Chrome atau Edge lokal; override dengan `CHROME_PATH` dan `TEST_ORIGIN` bila diperlukan. Gambar hasil pengujian disimpan di `.qa/`. Endpoint diagnosis: `GET /healthz`.

## Tema dan navigasi

Tombol tema di header berpindah antara mode terang dan gelap. Jika belum dipilih, situs mengikuti pengaturan sistem; pilihan manual disimpan di browser. Setelah melewati hero, tombol Back to top menunjukkan progres scroll di bingkainya. Bagian Capabilities memakai jarak antarbaris dan kolom yang lebih rapat tanpa mengubah grid bagian lain.

## Gerakan & arsip

GSAP ScrollTrigger menghubungkan scroll native ke sapuan blueprint pada objek K, susunan tile registry, garis registrasi dan reveal judul tiap bagian, serta showcase kemampuan. Pilih **Auto** untuk mengikuti scroll atau **01 / 02** untuk mengunci gambar. Tanpa gerakan (pengaturan reduced motion), pengunjung tetap bisa membandingkan kedua gambar secara manual. Di desktop visual kemampuan berganti sesuai kategori yang sedang dibaca; pada ponsel dan reduced motion setiap gambar terpasang pada entrinya sendiri. Tidak ada scroll hijacking atau library smooth scroll.

Jalankan `bun run test:motion` untuk mengecek scroll maju/mundur, setiap proyek, ukuran ponsel, mode manual dan reduced motion; hasil visual disimpan di `.qa/`.

KLS memakai arsip visual dari repositori portofolio sebagai tautan, bukan domain klien yang belum terverifikasi aktif. Visual kemampuan menempatkan tangkapan layar aplikasi dan demo di frame kaca yang melayang di latar gelap. Referensi eksternal tidak ditampilkan sebagai proyek klien. Gambar kerja K di src/RegisteredWire.tsx digambar pada koordinat gambar hero asli supaya tepinya tersambung saat digeser.

Perpindahan bagian memakai satu motif seperti lembar cetak: Karya membuka bidang gambar, Layanan masuk berurutan, Studio mengunci monogram, dan Kontak menyapu bidang limau. Jalankan tes transisi dengan **bun run test:chapters**.

Accordion layanan membuka satu panel otomatis di sekitar 0%, 33%, dan 67% dari lintasan scroll lokal Services. Klik manual tetap bisa dan tidak langsung ditimpa oleh scroll di rentang yang sama. Buka-tutup mengikuti tinggi isi; pada reduced motion, kontrol tetap manual tanpa animasi. Jalankan **bun run test:accordion** untuk mengecek tinggi tengah animasi, keyboard, dan perubahan preferensi gerakan.

## Visual kemampuan

Frame kaca dan latar void memakai CSS, tanpa gambar latar atau viewer WebGL tambahan. Aset miniatur Blender lama tetap tersedia di public/art/cap-*.webp dan models/ tetapi tidak dimuat galeri.

Screenshot lokal (public/art/screen-*.webp) berasal dari:
- Web: [Kara UI Dashboard Shell, demo](https://karaui.kamisama-v0.my.id/preview/blocks/dashboard-shell)
- Mobile: Pocket Ledger (public/demos/pocket-ledger.html), prototipe keuangan berlayout mobile dengan data fiktif, tanpa koneksi ke rekening atau pembayaran
- API: [iPaymu API Docs, referensi eksternal](https://docs.ipaymu.com/en)
- IoT: [Home Assistant, demo publik](https://demo.home-assistant.io/#/lovelace/0)
- Bot: [Kara UI Chat App, demo](https://karaui.kamisama-v0.my.id/preview/agents/chat-app)

Skrip perekaman: scripts/capture-capability-screens.mjs, scripts/capture-iot-reference.mjs, dan scripts/capture-pocket-ledger.mjs. Konten dan atribusi kategori: src/capabilities-content.ts.

## Model K interaktif

Pilih **3D** pada gambar hero untuk memutar model. Di desktop, model mengikuti kursor dengan goyangan lembut, lalu kembali ke sudut sebelumnya saat kursor keluar. Efek hover nonaktif pada layar sentuh dan reduced motion. Tampilan asli tetap menjadi poster dan fallback; mode **Auto / 01 / 02** mempertahankan pemindaian dan blueprint. Model dan renderer dimuat saat mode 3D dibuka. Jalankan bun run test:model untuk memeriksa render, rotasi dengan mouse/sentuh/keyboard, navigasi scroll, dan fallback.

- **Aset web:** public/art/kara-k.glb
- **Sumber yang bisa diedit di Blender:** models/kara-k.blend
- **Skrip pembuat model:** models/build_kara_k.py

## Struktur dan pengubahan

- `server/main.ts`: server NestJS. Produksi menyajikan berkas `dist/` melalui Nest Express, tanpa CDN atau database.
- `src/main.tsx`: konten, tautan publik, studi bentuk dengan mode 3D, salin perintah registry, navigasi, layanan, dan CTA email.
- `src/tailwind.css`, `src/style.css`: Tailwind CSS v4 dan tipografi/tata letak editorial, font self-hosted Manrope dan Newsreader (OFL). Lihat file LICENSE paket font di node_modules.
- `public/art/hero.webp`: ilustrasi generatif asli berupa studi objek identitas Kara. `public/art/norzein-yard.jpg`: cuplikan foto dari situs/proyek asli Norzein Akbar. Diagram mode kedua dan ilustrasi Kara UI merupakan komposisi SVG/CSS lokal, bukan gambar salinan dari situs referensi.
- `public/mark.svg`: monogram studi khusus situs Kara Design, bukan logo pengganti Kara UI.

Kontak membuka aplikasi email pengunjung dengan subjek brief proyek. Tidak menyimpan data atau mengirim email otomatis. URL katalog, GitHub registry, demo dan proyek Norzein mengarah ke sumber publik masing-masing. Tidak ada publikasi, analytics atau integrasi berbayar.

## From Ground Up

Buka **http://127.0.0.1:5180/from-ground-up/** untuk studi rumah tropis 3D yang terpisah dari homepage. Scroll maju atau mundur, atau lompat lewat navigasi empat tahap. Jika WebGL tidak tersedia atau reduced motion menyala, halaman menampilkan render statis per tahap.

- Model Blender: models/ground-up.blend
- Model dan gambar web: public/art/ground-up/
- Tes di preview lokal: node scripts/test-ground-up.mjs

