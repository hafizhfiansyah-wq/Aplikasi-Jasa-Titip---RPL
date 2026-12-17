# JustTIPer

Aplikasi jasa titip antar mahasiswa di lingkungan Universitas Pertamina. Proyek mata kuliah Rekayasa Perangkat Lunak (RPL 52338), Kelompok 8.

> **Status: kerangka proyek.** Fitur sesuai SRS belum dibangun. Saat ini aplikasi hanya menampilkan halaman beranda, tetapi database dan data uji sudah bisa disiapkan dan diperiksa.

## Dokumen acuan

Kebutuhan dan keputusan proyek ada di folder `docs/`:

- `srs_justtiper_v1_0.md`: spesifikasi kebutuhan. Ini sumber kebutuhan tunggal.
- `teknologi.md`: platform dan teknologi yang dipakai.
- `model-data.md`: entitas, atribut, dan relasi data.
- `asumsi.md`: asumsi yang diambil ketika SRS tidak mengatur sesuatu, beserta ID kebutuhan terkait.

## Prasyarat

- **Node.js 22 atau lebih baru.** Cek dengan `node -v`. Unduh di https://nodejs.org.
- **npm**, yang ikut terpasang bersama Node.js.
- **Build tools untuk better-sqlite3.** Paket ini dikompilasi saat `npm install`, karena tidak tersedia binary siap pakai. Karena itu perlu:
  - Python 3, compiler C++, dan make.
  - Windows: pasang *Visual Studio Build Tools* dengan komponen "Desktop development with C++".
  - macOS: jalankan `xcode-select --install`.
  - Linux: pasang paket `build-essential` dan `python3`.
  - Koneksi internet untuk mengunduh header Node.js dari nodejs.org. Ini dilakukan otomatis oleh node-gyp.

## Pemasangan

```bash
git clone https://github.com/hafizhfiansyah-wq/Aplikasi-Jasa-Titip---RPL.git
cd Aplikasi-Jasa-Titip---RPL
npm install
```

## Menjalankan secara lokal

Perintah berikut menyiapkan database beserta data uji, lalu menjalankan server pengembangan:

```bash
npm run db:reset
npm run dev
```

Buka http://localhost:3000 di peramban. Halaman beranda menampilkan judul JustTIPer.

Untuk menjalankan versi produksi di komputer sendiri:

```bash
npm run build
npm start
```

Lalu buka http://localhost:3000 seperti sebelumnya. Hentikan server dengan `Ctrl+C`.

### Perintah yang tersedia

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Server pengembangan dengan muat ulang otomatis |
| `npm run build` | Build produksi |
| `npm start` | Menjalankan hasil `npm run build` |
| `npm run typecheck` | Memeriksa tipe TypeScript tanpa membuat berkas |
| `npm run db:reset` | Membuat ulang database dari skema dan data uji. **Menghapus data lama.** |
| `npm run db:cek` | Memeriksa data uji terhadap kondisi awal setiap AC |

Jalankan `npm run db:reset` hanya setelah server dihentikan, karena berkas database sedang dipakai ketika server berjalan.

### Lokasi database

Database disimpan di `data/justtiper.db`. Untuk mengubah lokasinya, salin `.env.example` menjadi `.env.local`, lalu ubah nilai `DATABASE_PATH`.

## Data uji

`npm run db:reset` mengisi database dengan data berikut:

| Tabel | Jumlah | Isi |
| :--- | :---: | :--- |
| pengguna | 3 | Satu Penyedia Jasa dan dua Pemesan, semuanya sudah terverifikasi |
| pendaftaran_sementara | 1 | Satu calon pengguna yang menunggu OTP |
| slot_perjalanan | 3 | Tiga slot: dua ke Tokyo dan satu ke Seoul |
| pesanan_titipan | 8 | ORD-101 sampai ORD-108 dengan berbagai status |
| riwayat_status | 23 | Riwayat perubahan status setiap pesanan |
| ulasan | 1 | Satu ulasan bintang 4 untuk ORD-108 |
| perangkat_pengguna | 2 | Token push untuk Penyedia dan satu Pemesan |
| notifikasi_terkirim | 0 | Kosong; akan terisi saat fitur notifikasi berjalan |

Semua tanggal dalam data uji dihitung dari hari saat `npm run db:reset` dijalankan.

### Akun uji

| NIM | Peran | Keterangan |
| :--- | :--- | :--- |
| 105225201 | Penyedia Jasa | Dewi Anggraini (fiktif). Pemilik ketiga slot. |
| 105225202 | Pemesan | Rizky Pratama (fiktif). Pemesan ORD-101 sampai ORD-105. |
| 105225203 | Pemesan | Salsa Maharani (fiktif). Pemesan ORD-106 sampai ORD-108. |
| 105225009 | Calon pengguna | Belum terverifikasi. Hanya ada di pendaftaran, dengan kode OTP `123456`. |

### Pemetaan AC ke data uji

| AC | Kondisi awal yang disiapkan | Data uji |
| :--- | :--- | :--- |
| AC-01.1 | Email kampus NIM 105225009 belum terdaftar | Pendaftaran sementara id 1, kode OTP `123456` |
| AC-01.2 | Tidak perlu data. Gunakan email non-kampus, misalnya `pengguna@gmail.com` | - |
| AC-02.1 | Penyedia Jasa terverifikasi | NIM 105225201 |
| AC-02.2 | Penyedia Jasa terverifikasi | NIM 105225201 |
| AC-03.1 | Pesanan Dipesan pada slot milik Penyedia | ORD-101 |
| AC-03.2 | Pesanan Dipesan yang akan dibatalkan | ORD-102. Pembatalan mengembalikan 1 kuota slot 1 (dari 3 menjadi 4). |
| AC-04.1 | Slot Tokyo dengan sisa kuota 3 | Slot 1 (sisa 3 dari 5) |
| AC-04.2 | Slot Tokyo dengan sisa kuota 0 | Slot 3 (sisa 0 dari 2). Gunakan slot ini, bukan slot 1. |
| AC-05.1 | Pesanan berstatus Stok Tersedia | ORD-103 |
| AC-05.2 | Pesanan Dalam Pengiriman, pemesan punya perangkat push | ORD-104 |
| AC-06.1 | Slot aktif dengan sisa kuota | Slot 1 atau slot 2, dengan pemesan NIM 105225202 |
| AC-06.2 | Pesanan Selesai tanpa ulasan. Penyedia sudah punya rata-rata rating 4,0. | ORD-105. Setelah ulasan bintang 5, rata-rata menjadi 4,5. |

AC-03.1, AC-03.2, AC-05.1, AC-05.2, dan AC-06.2 semuanya menyebut ORD-101, sehingga data uji memakai kode berbeda untuk setiap kondisi. AC-04.1 dan AC-04.2 sama-sama menyebut "Tokyo, Jepang"; bedakan keduanya dengan sisa kuota (slot 1 atau slot 3).

Jalankan `npm run db:cek` untuk memastikan semua kondisi terpenuhi. Hasil yang benar berakhir dengan baris `17 dari 17 pemeriksaan lolos.`

Catatan:

- Tanggal contoh di AC (10 dan 15 Desember 2026) sudah lewat, jadi data uji memakai tanggal relatif. Lihat asumsi A-17.
- Kode OTP `123456` hanya untuk data uji. Kerangka lokal belum mengirim email. Lihat A-19.
- `npm run db:cek` memeriksa data, bukan perilaku aplikasi. Perilaku AC diuji setelah fiturnya dibangun.

## Struktur folder

```
.
├── README.md
├── AGENTS.md                catatan untuk asisten AI, dibuat otomatis oleh Next.js
├── docs/                    dokumen acuan (SRS, teknologi, model data, asumsi)
├── db/
│   ├── schema.sql           skema SQLite dari model data
│   └── seed.ts              data uji
├── scripts/
│   ├── reset-db.ts          npm run db:reset
│   └── cek-data-uji.ts      npm run db:cek
├── src/
│   ├── app/                 halaman Next.js (App Router)
│   └── lib/
│       ├── db.ts            koneksi dan penerapan skema
│       ├── waktu.ts         waktu dan tanggal dalam WIB
│       └── kode-otp.ts      hash kode OTP
├── next.config.ts
├── postcss.config.mjs       Tailwind CSS
└── tsconfig.json
```

## Batasan kerangka saat ini

- Fitur registrasi, slot, pesanan, status, ulasan, dan notifikasi belum dibangun.
- Acceptance criteria untuk NFR (AC-N01.1 sampai AC-N05.1) belum ditulis di SRS, sehingga belum ada data uji untuk NFR.
- Gambar di `docs/gambar/` (diagram use case dan wireframe) belum ada di repositori ini.
- Platform masih menunggu keputusan kelompok. Kerangka ini mengikuti `teknologi.md` (aplikasi web lokal). Lihat A-21.

## Keamanan dan data pribadi

- Jangan memakai data pribadi nyata di data uji. Lihat A-20.
- Hash OTP di kerangka ini (SHA-256 tanpa garam) belum memenuhi NFR-01 untuk produksi. Lihat A-19.
- Berkas `.env.local` dan folder `data/` tidak ikut ke repositori (lihat `.gitignore`).

## Pemecahan masalah

- **`better-sqlite3` gagal dipasang:** pastikan build tools sesuai prasyarat terpasang, lalu jalankan `npm install` lagi.
- **Error `ENOTFOUND` ke nodejs.org saat memasang better-sqlite3:** komputer tidak bisa mengunduh header Node.js. Arahkan `npm_config_nodedir` ke folder instalasi Node.js yang berisi `include/node`. Di Linux, biasanya `/usr`. Contoh: `npm_config_nodedir=/usr npm install`. Di Windows, gunakan folder instalasi Node.js (misalnya `C:\Program Files\nodejs`) dengan sintaks `set npm_config_nodedir=...`.
- **Pesan "Database belum ada":** jalankan `npm run db:reset`.
- **Port 3000 sudah dipakai:** jalankan `npm run dev -- -p 3001`.
- **Kode OTP `123456` tidak lagi berlaku:** masa berlakunya 24 jam. Jalankan `npm run db:reset` untuk membuatnya berlaku lagi.
- **npm memberi peringatan tentang versi Node.js:** pasang Node.js 22 atau lebih baru.
