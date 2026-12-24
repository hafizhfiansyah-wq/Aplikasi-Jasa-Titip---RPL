# JustTIPer

Aplikasi jasa titip antar mahasiswa di lingkungan Universitas Pertamina. Proyek mata kuliah Rekayasa Perangkat Lunak (RPL 52338), Kelompok 8.

> **Status: kerangka proyek dengan UC-01 sampai UC-06.** Semua use case utama sudah bisa dijalankan sebagai kerangka lokal. Penjadwal pengingat H-1 berjalan sebagai proses terpisah. Pengiriman SMTP dan FCM belum disambungkan.

## Dokumen acuan

Kebutuhan dan keputusan proyek ada di folder `docs/`:

- `srs_justtiper_v1_0.md`: spesifikasi kebutuhan. Ini sumber kebutuhan tunggal.
- `teknologi.md`: platform dan teknologi yang dipakai.
- `model-data.md`: entitas, atribut, dan relasi data.
- `asumsi-ai.md`: asumsi yang diambil ketika SRS tidak mengatur sesuatu, beserta ID kebutuhan terkait.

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

Buka http://localhost:3000 di peramban. Beranda menampilkan slot perjalanan aktif. Pengguna yang belum masuk melihat tombol Masuk dan Daftar Akun Baru.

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
| `npm run penjadwal` | Penjadwal Notifikasi: pengingat H-1, berjalan terus setiap 60 detik |
| `npm run penjadwal:sekali` | Satu putaran penjadwal, lalu berhenti (untuk uji) |
| `npm test` | Menjalankan seluruh pengujian otomatis (127 kasus) |

Jalankan `npm run db:reset` hanya setelah server dihentikan, karena berkas database sedang dipakai ketika server berjalan.

### Lokasi database

Database disimpan di `data/justtiper.db`. Untuk mengubah lokasinya, salin `.env.example` menjadi `.env.local`, lalu ubah nilai `DATABASE_PATH`.

## Data uji

`npm run db:reset` mengisi database dengan data berikut:

| Tabel | Jumlah | Isi |
| :--- | :---: | :--- |
| pengguna | 3 | Satu Penyedia Jasa dan dua Pemesan, semuanya sudah terverifikasi |
| pendaftaran_sementara | 0 | Kosong. Pendaftaran dibuat saat UC-01 dijalankan |
| slot_perjalanan | 3 | Tiga slot: dua ke Tokyo dan satu ke Seoul |
| pesanan_titipan | 10 | ORD-101 sampai ORD-111 dengan berbagai status |
| riwayat_status | 29 | Riwayat perubahan status setiap pesanan |
| ulasan | 1 | Satu ulasan bintang 4 untuk ORD-108 |
| perangkat_pengguna | 2 | Token push untuk Penyedia dan satu Pemesan |
| notifikasi_terkirim | 0 | Kosong di awal; terisi saat UC-03 atau fitur notifikasi lain berjalan |

Semua tanggal dalam data uji dihitung dari hari saat `npm run db:reset` dijalankan.

### Akun uji

| NIM | Peran | Keterangan |
| :--- | :--- | :--- |
| 105225201 | Penyedia Jasa | Dewi Anggraini (fiktif). Pemilik ketiga slot. |
| 105225202 | Pemesan | Rizky Pratama (fiktif). Pemesan ORD-101 sampai ORD-105. |
| 105225203 | Pemesan | Salsa Maharani (fiktif). Pemesan ORD-106 sampai ORD-108. |
| 105225009 | Calon pengguna | Belum terdaftar. Dipakai untuk menguji UC-01 dari formulir kosong. |

### Pemetaan AC ke data uji

| AC | Kondisi awal yang disiapkan | Data uji |
| :--- | :--- | :--- |
| AC-01.1 | NIM dan email 105225009 belum terdaftar | Tidak ada data. Mulai dari formulir kosong (lihat "Menguji UC-01"). |
| AC-01.2 | Tidak perlu data. Gunakan email non-kampus, misalnya `pengguna@gmail.com` | - |
| AC-02.1 | Penyedia Jasa sudah masuk (NIM 105225201). Formulir slot kosong. | Tidak ada data khusus. Gunakan tanggal yang belum lewat (A-17). |
| AC-02.2 | Penyedia Jasa sudah masuk (NIM 105225201) | Tidak ada data khusus. Gunakan kuota 0 atau tanggal kemarin. |
| AC-03.1 | Pesanan ORD-101 berstatus Dipesan pada slot milik Penyedia | ORD-101 (Pemesan NIM 105225202). Setelah diuji, statusnya Stok Tersedia. |
| AC-03.2 | Pesanan ORD-102 berstatus Dipesan yang akan dibatalkan | ORD-102 (Pemesan NIM 105225202). Pembatalan mengembalikan 1 kuota slot 1 (dari 3 menjadi 4). |
| UC-03 Alt-1 | Pesanan ORD-109 berstatus Dipesan untuk uji harga aktual | ORD-109 (Pemesan NIM 105225203). |
| AC-04.1 | Slot Tokyo aktif dengan sisa kuota 3 (slot 1). Pemesan NIM 105225202. | Tidak ada pesanan uji. Formulir diisi sendiri. Sisa kuota menjadi 2. |
| AC-04.2 | Slot Tokyo dengan sisa kuota 0 (slot 3) | Gunakan slot 3, bukan slot 1. |
| AC-03.1 | Pesanan Dipesan pada slot milik Penyedia | ORD-101 |
| AC-03.2 | Pesanan Dipesan yang akan dibatalkan | ORD-102. Pembatalan mengembalikan 1 kuota slot 1 (dari 3 menjadi 4). |
| AC-04.1 | Slot Tokyo dengan sisa kuota 3 | Slot 1 (sisa 3 dari 5) |
| AC-04.2 | Slot Tokyo dengan sisa kuota 0 | Slot 3 (sisa 0 dari 2). Gunakan slot ini, bukan slot 1. |
| AC-05.1 | Pesanan berstatus Stok Tersedia | ORD-103 |
| AC-05.2 | Pesanan Dalam Pengiriman, pemesan punya perangkat push | ORD-104 |
| AC-06.1 | Slot aktif dengan sisa kuota | Slot 1 atau slot 2, dengan pemesan NIM 105225202 |
| AC-06.2 | Pesanan ORD-105 berstatus Selesai tanpa ulasan. Penyedia sudah punya rata-rata 4,0 dari ORD-108. | ORD-105 (pemesan NIM 105225202). Setelah ulasan bintang 5, rata-rata menjadi 4,5. |
| UC-06 Normal 1 | Pesanan ORD-110 berstatus Siap Ambil / COD Kampus | ORD-110 (pemesan NIM 105225202). |
| AC-05.1 | Pesanan ORD-103 berstatus Stok Tersedia (slot 2, pemesan NIM 105225202) | ORD-103. Setelah diuji, statusnya Siap Ambil / COD Kampus. |
| AC-05.2 | Pesanan ORD-104 berstatus Dalam Pengiriman, pemesan punya perangkat push | ORD-104 (slot 2, pemesan NIM 105225202). |
| AC-06.2 | Pesanan Selesai tanpa ulasan. Penyedia sudah punya rata-rata rating 4,0. | ORD-105. Setelah ulasan bintang 5, rata-rata menjadi 4,5. |

AC-03.1, AC-03.2, AC-05.1, AC-05.2, dan AC-06.2 semuanya menyebut ORD-101, sehingga data uji memakai kode berbeda untuk setiap kondisi. AC-04.1 dan AC-04.2 sama-sama menyebut "Tokyo, Jepang"; bedakan keduanya dengan sisa kuota (slot 1 atau slot 3).

Jalankan `npm run db:cek` untuk memastikan semua kondisi terpenuhi. Hasil yang benar berakhir dengan baris `17 dari 17 pemeriksaan lolos.`

Catatan:

- Tanggal contoh di AC (10 dan 15 Desember 2026) sudah lewat, jadi data uji memakai tanggal relatif. Lihat asumsi A-17.
- Tidak ada kode OTP di data uji. Kode dibuat saat UC-01 dijalankan dan dicetak di terminal server (A-19).
- `npm run db:cek` memeriksa data, bukan perilaku aplikasi. Perilaku AC diuji setelah fiturnya dibangun.

## UC-01: Memverifikasi Akun Mahasiswa

Pendaftaran akun dengan NIM dan email kampus (UC-01, FR-01). Halaman yang tersedia:

- `/daftar`: formulir pendaftaran (nama lengkap, NIM, nomor ponsel, email kampus).
- `/daftar/verifikasi`: memasukkan kode OTP, dengan tombol Kirim Ulang Kode OTP.
- Setelah kode benar, pengguna diarahkan ke beranda `/`.

Pengiriman email belum disambungkan ke SMTP kampus. Karena itu kode OTP dicetak di terminal server, dengan format:

```
[OTP] Kode verifikasi untuk 105225009@student.universitaspertamina.ac.id: 931692
```

### Menguji otomatis

```bash
npm test
```

Perintah ini menjalankan 127 kasus: 17 untuk UC-01 (`tests/verifikasi-akun.test.ts`), 11 untuk masuk (`tests/masuk.test.ts`), 17 untuk UC-02 (`tests/slot.test.ts`), 16 untuk UC-03 (`tests/pesanan.test.ts`), 23 untuk UC-04 (`tests/pengajuan.test.ts`), 14 untuk UC-05 (`tests/pelacakan.test.ts`), 8 untuk pengingat H-1 (`tests/penjadwal.test.ts`), dan 21 untuk UC-06 (`tests/serah-terima.test.ts`). Setiap kasus diberi label AC atau skenario.

### Menguji manual lewat browser

Siapkan dulu:

```bash
npm run db:reset
npm run dev
```

Lalu buka http://localhost:3000/daftar. Setiap AC diuji dengan langkah berikut.

**AC-01.1 (skenario normal)**

1. Isi formulir: nama lengkap `Calon Pengguna Uji`, NIM `105225009`, nomor ponsel `081200000009`, email kampus `105225009@student.universitaspertamina.ac.id`.
2. Klik **Daftar**. Diharapkan halaman berpindah ke `/daftar/verifikasi`.
3. Lihat terminal server dan catat kode dari baris `[OTP] ...`.
4. Masukkan kode tersebut, lalu klik **Verifikasi**. Diharapkan halaman berpindah ke beranda `/`.
5. Untuk memastikan akun tersimpan, isi ulang formulir dengan NIM `105225009`. Diharapkan muncul pesan "NIM ini sudah terdaftar."

**AC-01.2 (email publik ditolak)**

1. Isi formulir dengan data valid, tetapi email `pengguna@gmail.com`.
2. Klik **Daftar**. Diharapkan muncul pesan "Wajib menggunakan email resmi civitas akademika kampus" di bawah kolom email. Halaman tetap di `/daftar`.
3. Diharapkan tidak ada baris `[OTP]` baru di terminal.

**Skenario Alternatif-1 (kirim ulang kode)**

1. Dalam AC-01.1, setelah langkah 2, klik **Kirim Ulang Kode OTP**. Diharapkan muncul pesan "Kode OTP baru telah dikirim ke email kampus Anda" dan baris `[OTP]` baru tampil di terminal.
2. Masukkan kode yang lama. Diharapkan muncul "Kode OTP tidak valid."
3. Masukkan kode yang baru. Diharapkan verifikasi berhasil.

**Skenario Tidak Normal-1 (kode salah)**

1. Pada halaman verifikasi, masukkan `000000` (atau kode lain yang bukan kode yang benar).
2. Diharapkan muncul "Kode OTP tidak valid." dan halaman tetap di `/daftar/verifikasi`.
3. Akun belum dibuat. Buktinya, NIM tersebut masih bisa dipakai untuk mendaftar, dan halaman verifikasi masih menerima kode yang benar.

**Kode kedaluwarsa (Skenario Alternatif-1)**

1. Mulai pendaftaran, lalu tunggu lebih dari 10 menit tanpa memasukkan kode.
2. Masukkan kode yang benar. Diharapkan muncul "Kode OTP sudah kedaluwarsa."
3. Klik **Kirim Ulang Kode OTP**, lalu masukkan kode yang baru. Diharapkan verifikasi berhasil.

**FR-01 (validasi dan duplikasi)**

- NIM `10522500A` ditolak dengan pesan "NIM harus terdiri dari 9 digit angka."
- NIM `105225201` (akun uji Penyedia Jasa) ditolak dengan pesan "NIM ini sudah terdaftar."
- Email `105225201@student.universitaspertamina.ac.id` ditolak dengan pesan "Email ini sudah terdaftar."

Setelah langkah AC-01.1 dijalankan, akun 105225009 sudah tersimpan. Untuk mengulang dari awal, jalankan `npm run db:reset`.

## Masuk

Masuk memakai kode OTP ke email kampus (A-01, A-35). Akun harus sudah terdaftar lewat UC-01.

1. Buka `/masuk`, masukkan email kampus, lalu klik **Kirim Kode Masuk**.
2. Kode dicetak di terminal server. Masukkan kode di halaman berikutnya, lalu klik **Masuk**.
3. Beranda menampilkan nama dan NIM Anda. Sesi berlaku 24 jam (A-36).

Akun uji untuk masuk: `105225201` (Penyedia Jasa, pemilik slot) dan `105225202` atau `105225203` (Pemesan). Belum ada fitur keluar. Untuk berpindah akun, hapus cookie `sesi` di peramban atau gunakan jendela penyamaran.

## UC-02: Membuka Slot Perjalanan Jastip

Fitur: membuka slot baru (`/slot/baru`), mengubah kuota atau batas tutup slot milik sendiri (`/slot/[id]/ubah`), dan daftar slot aktif di beranda. Tombol **+ Buka Slot** hanya tampil setelah masuk.

### Menguji otomatis

```bash
npm test
```

Kasus UC-02 ada di `tests/slot.test.ts`. Kasus masuk ada di `tests/masuk.test.ts`.

### Menguji manual lewat browser

Siapkan dulu, lalu masuk sebagai Penyedia Jasa (NIM `105225201`):

```bash
npm run db:reset
npm run dev
```

**AC-02.1 (publikasi slot)**

1. Di beranda, klik **+ Buka Slot**.
2. Isi kota atau negara tujuan `Tokyo, Jepang`, batas waktu pemesanan 7 hari dari hari ini, estimasi tanggal tiba 12 hari dari hari ini, dan jumlah kuota maksimal `5`.
   AC-02.1 menyebut 10 dan 15 Desember 2026, tetapi tanggal itu sudah lewat. Gunakan tanggal yang belum lewat (A-17).
3. Klik **Publikasikan Slot**. Diharapkan kembali ke beranda dan kartu "Tokyo, Jepang" tampil dengan "Sisa kuota: 5/5".
4. Buka jendela penyamaran, lalu masuk sebagai Pemesan (NIM `105225202`). Diharapkan slot yang sama tampil di beranda dengan "Sisa kuota: 5/5".

**AC-02.2 (formulir ditolak)**

1. Buka **+ Buka Slot**. Biarkan tujuan dan kedua tanggal kosong, isi kuota `0`, lalu klik **Publikasikan Slot**. Diharapkan muncul pesan di setiap kolom yang salah: "Kota atau negara tujuan wajib diisi.", "Tanggal tutup slot wajib diisi.", "Estimasi tanggal tiba wajib diisi.", dan "Jumlah kuota minimal 1.". Tidak ada slot baru di beranda.
2. Isi tujuan dan estimasi tiba, batas waktu pemesanan dengan tanggal kemarin, dan kuota `5`. Diharapkan muncul "Tanggal tutup slot sudah terlewat.".
3. Isi kuota `-1`, lalu `2.5`. Diharapkan muncul "Jumlah kuota minimal 1." dan "Jumlah kuota harus berupa angka bulat.".

**Skenario Alternatif-1 (ubah slot)**

1. Sebagai Penyedia, klik **Ubah Slot** pada kartu milik sendiri, misalnya slot Tokyo dari langkah AC-02.1.
2. Isi kuota `3`. Diharapkan muncul "Kuota hanya bisa ditambah. Kuota saat ini 5.".
3. Isi kuota `7`, lalu batas waktu yang lebih awal dari sebelumnya. Diharapkan muncul "Batas tutup hanya bisa diperpanjang.".
4. Isi kuota `7` dan batas waktu yang lebih lama, lalu klik **Simpan Perubahan**. Diharapkan kembali ke beranda dengan "Sisa kuota: 7/7".
5. Sebagai Pemesan, tombol **Ubah Slot** tidak tampil. Membuka `/slot/{id}/ubah` akan dialihkan ke beranda.
6. Slot yang tanggal kepulangannya sudah lewat tidak dapat diubah. Ini diuji otomatis, karena membutuhkan tanggal yang sudah berlalu.

## UC-03: Mengonfirmasi Ketersediaan Barang

Penyedia Jasa membuka detail pesanan di `/pesanan`, lalu memilih salah satu aksi: **Konfirmasi Tersedia**, **Kirim Harga Aktual** (Alt-1), atau **Barang Habis / Tidak Tersedia**. Pemesan melihat status di halaman detail yang dimuat ulang setiap 5 detik (A-47). Jika ada harga aktual, Pemesan menyetujuinya dari halaman yang sama.

### Menguji otomatis

```bash
npm test
```

Kasus UC-03 ada di `tests/pesanan.test.ts` (16 kasus).

### Menguji manual lewat browser

Persiapan: `npm run db:reset`, lalu `npm run dev`. Akun uji: Penyedia Jasa `105225201`, Pemesan `105225202` (ORD-101 dan ORD-102), dan Pemesan `105225203` (ORD-109). Setiap aksi mengubah status pesanan, jadi jalankan ulang `npm run db:reset` sebelum mengulang uji.

**AC-03.1 (Konfirmasi Tersedia)**

1. Masuk sebagai Penyedia Jasa, buka **Pesanan**, lalu pilih ORD-101 yang berstatus Dipesan.
2. Klik **Konfirmasi Tersedia**. Diharapkan kembali ke halaman detail dengan "Status: Stok Tersedia", riwayat bertambah, dan tombol aksi hilang.
3. Buka jendela penyamaran, masuk sebagai Pemesan `105225202`, lalu buka ORD-101 dari **Pesanan**. Diharapkan "Status: Stok Tersedia" tampil. Halaman dimuat ulang setiap 5 detik, jadi status baru muncul tanpa muat ulang manual.
4. Lihat terminal server. Diharapkan ada baris `[PUSH] Untuk pengguna ...` yang menyebut barang tersedia.

**AC-03.2 (Barang Habis / Tidak Tersedia)**

1. Sebagai Penyedia Jasa, buka ORD-102. Biarkan kolom **Alasan singkat** kosong, lalu klik **Barang Habis / Tidak Tersedia**. Diharapkan muncul "Alasan singkat wajib diisi." dan status tetap Dipesan.
2. Isi alasan, misalnya "Stok kosong di rak", lalu klik **Barang Habis / Tidak Tersedia** lagi. Diharapkan status menjadi "Dibatalkan (Stok Habis)" dan alasannya tampil.
3. Di beranda, sisa kuota slot Tokyo naik dari 3/5 menjadi 4/5.
4. Sebagai Pemesan `105225202`, buka ORD-102. Diharapkan status dan alasan pembatalan tampil.

**UC-03 Alt-1 (harga aktual berbeda)**

1. Sebagai Penyedia Jasa, buka ORD-109. Biarkan **Harga aktual** kosong, lalu klik **Kirim Harga Aktual**. Diharapkan muncul "Harga aktual wajib diisi.".
2. Isi `Rp 155.000`, lalu klik **Kirim Harga Aktual**. Diharapkan status tetap Dipesan, dan catatan konfirmasi tampil.
3. Sebagai Pemesan `105225203`, buka ORD-109. Diharapkan usulan harga dan tombol **Setujui Harga** tampil.
4. Klik **Setujui Harga**. Diharapkan status menjadi "Stok Tersedia", dan harga yang disepakati tetap tercatat.

**UC-03 Tidak Normal-1 (barang habis)** sama dengan langkah AC-03.2 di atas.

Pemesan yang bukan pemilik pesanan dialihkan ke **Pesanan** jika mencoba membuka detailnya. Ini diuji otomatis.

## UC-04: Mengajukan Pesanan Titipan

Pemesan memilih slot aktif, menekan **Titip Barang**, lalu mengisi formulir: nama barang, deskripsi, estimasi harga, foto JPG (opsional), catatan khusus (opsional), dan titik COD kampus. Setelah dikirim, pesanan berstatus Dipesan, sisa kuota slot berkurang 1, dan Penyedia Jasa mendapat notifikasi. Selama pesanan masih Dipesan, Pemesan dapat mengubah catatan khusus.

### Menguji otomatis

```bash
npm test
```

Kasus UC-04 ada di `tests/pengajuan.test.ts` (23 kasus), termasuk pengujian atomik: jika penyimpanan foto gagal, pengurangan kuota ikut dibatalkan.

### Menguji manual lewat browser

Persiapan: `npm run db:reset`, lalu `npm run dev`. Akun uji: Pemesan `105225202`, dan Penyedia Jasa `105225201`. Data uji menyediakan slot Tokyo dengan sisa 3/5 (slot 1), slot Tokyo penuh 0/2 (slot 3), dan slot Seoul dengan sisa 1/7 (slot 2).

**AC-04.1 (pengajuan berhasil)**

1. Masuk sebagai Pemesan `105225202`. Di beranda, klik **Titip Barang** pada kartu Tokyo dengan sisa 3/5.
2. Isi nama barang `Keripik rumput laut`, deskripsi `Varian pedas, ukuran besar`, estimasi harga `350000`, catatan khusus `Ukuran L`, dan titik COD `Perpustakaan Pusat`. Pilih foto JPG kecil (maksimal 5 MB), lalu klik **Kirim Pengajuan Titipan**.
3. Diharapkan muncul halaman detail pesanan `ORD-111` dengan status Dipesan dan foto. Di beranda, sisa kuota Tokyo menjadi 2/5.
4. Masuk sebagai Penyedia Jasa `105225201`, lalu buka **Pesanan**. `ORD-111` harus muncul di daftar pesanan masuk. Terminal server menampilkan `[PUSH] ...` untuk pesanan baru.

**AC-04.2 (kuota penuh)**

1. Di beranda, klik **Titip Barang** pada kartu Tokyo dengan sisa 0/2.
2. Diharapkan halaman detail slot menampilkan label **Kuota Penuh**, dan tombol **Titip Barang** tidak aktif.
3. Membuka `/slot/3/titip` langsung akan dialihkan kembali ke halaman detail slot.

**AC-06.1 (lokasi COD)**

1. Pada formulir, pilih titik COD `Perpustakaan Pusat`, lalu kirim (seperti langkah AC-04.1).
2. Diharapkan detail pesanan Pemesan menampilkan "Titik COD: Perpustakaan Pusat". Penyedia Jasa melihat lokasi yang sama di halaman detail pesanan.

**Skenario Alternatif-1 (ubah catatan)**

1. Buka pesanan berstatus Dipesan milik Anda. Klik **Ubah Catatan**, ubah teks, lalu klik **Simpan Catatan**.
2. Diharapkan catatan khusus berubah. Setelah Penyedia Jasa mengonfirmasi tersedia (UC-03), tombol **Ubah Catatan** tidak lagi tampil.

**Skenario Tidak Normal-1 (kuota habis saat pengajuan)**

1. Buka formulir **Titip Barang** untuk slot Seoul (sisa 1/6), lalu biarkan halaman itu terbuka.
2. Di jendela lain, kirim pengajuan untuk slot Seoul. Kuota terakhir kini habis.
3. Kembali ke formulir pertama dan kirim. Diharapkan kembali ke beranda dengan pesan "Maaf, kuota slot perjalanan ini baru saja penuh", dan tidak ada pesanan baru.

**Validasi formulir**

- Kosongkan nama barang, lalu kirim. Diharapkan muncul pesan di kolom yang kosong.
- Pilih berkas PNG sebagai foto. Diharapkan muncul "Foto harus berformat JPG.". Pilih ulang foto JPG setelah itu.
- Isi estimasi harga dengan `0` atau `abc`. Diharapkan muncul pesan validasi estimasi.

## UC-05: Memperbarui & Melacak Status Barang

Penyedia Jasa memajukan status pesanan satu tahap: Stok Tersedia, Dibeli, Dalam Pengiriman, lalu Siap Ambil / COD Kampus. Setiap perubahan tersimpan dengan waktu WIB di linimasa pelacakan dan memicu notifikasi ke Pemesan. Penjadwal Notifikasi mengirim pengingat H-1 sebelum batas tutup slot kepada Penyedia Jasa dan Pemesan.

### Menguji otomatis

```bash
npm test
```

Kasus UC-05 ada di `tests/pelacakan.test.ts` (14 kasus, termasuk Tidak Normal-1 di server dan klien). Pengingat H-1 diuji di `tests/penjadwal.test.ts` (8 kasus).

### Menyiapkan penjadwal

Penjadwal berjalan sebagai proses terpisah dari server web (A-61). Di terminal lain:

```bash
npm run penjadwal
```

Penjadwal memeriksa setiap 60 detik. Hentikan dengan `Ctrl+C`. Untuk satu putaran saja, gunakan `npm run penjadwal:sekali`.

### Menguji manual lewat browser

Persiapan: `npm run db:reset`, lalu `npm run dev`. Akun uji: Penyedia Jasa `105225201`, dan Pemesan `105225202`. Data uji sudah memiliki ORD-103 berstatus Stok Tersedia dan ORD-104 berstatus Dalam Pengiriman, keduanya pada slot 2.

**AC-05.1 (pembaruan status dan linimasa)**

1. Masuk sebagai Penyedia Jasa, lalu buka **Pesanan** dan pilih ORD-103.
2. Klik **Perbarui ke Dibeli**. Diharapkan muncul "Status diperbarui menjadi Dibeli." dan status berubah.
3. Klik **Perbarui ke Dalam Pengiriman**, lalu **Perbarui ke Siap Ambil / COD Kampus**. Setiap tahap muncul di **Linimasa pelacakan** beserta waktunya.
4. Di jendela penyamaran, masuk sebagai Pemesan `105225202`, lalu buka ORD-103. Diharapkan status terbaru dan linimasa lengkap tampil. Halaman dimuat ulang setiap 5 detik. Pemesan tidak melihat tombol pembaruan.
5. Pada ORD-103 yang masih Dibeli, hanya ada tombol untuk tahap berikutnya. Tidak ada tombol untuk melompat langsung ke Siap Ambil.

**AC-05.2 (notifikasi dalam 10 detik)**

1. Sebagai Penyedia Jasa, buka ORD-104 (Dalam Pengiriman), lalu klik **Perbarui ke Siap Ambil / COD Kampus**.
2. Terminal server menampilkan `[PUSH] Untuk pengguna ...` yang menyebut status Siap Ambil / COD Kampus. Notifikasi dicatat di tabel `notifikasi_terkirim`. Selisih `waktu_kirim` dan `waktu` pada `riwayat_status` harus tidak lebih dari 10 detik.

**UC-05 Alternatif-1 (pengingat H-1 oleh penjadwal)**

1. Lihat batas tutup slot Tokyo di beranda (slot 1 dan slot 3 dihitung dari data uji, 7 hari dari tanggal seed). Tanggal H-1 adalah batas tutup dikurangi 1 hari.
2. Jalankan `npm run penjadwal:sekali -- --anggap-sekarang YYYY-MM-DD` dengan tanggal H-1 tersebut. Diharapkan `pengingat dikirim: 6`: 2 untuk Penyedia Jasa (satu per slot) dan 4 untuk Pemesan (satu per pesanan aktif di kedua slot). Setiap pengingat tampil sebagai `[PUSH]`.
3. Jalankan perintah yang sama sekali lagi. Diharapkan `pengingat dikirim: 0, dilewati ... 6`. Tidak ada pengingat ganda.

**UC-05 Tidak Normal-1 (koneksi terputus saat memperbarui status)**

1. Di peramban, aktifkan mode offline. Di Chrome, buka DevTools, lalu tab Network, dan pilih Offline.
2. Klik **Perbarui ke ...** pada ORD-103. Diharapkan muncul "Gagal memperbarui status, periksa koneksi internet Anda", dan status tetap seperti sebelumnya.
3. Matikan mode offline, lalu klik lagi. Diharapkan status berhasil diperbarui.

Pembaruan status membutuhkan JavaScript aktif, karena pesan galat koneksi ditangani di sisi klien (A-66).

## UC-06: Menetapkan Titik Temu (COD) & Ulasan

Titik COD resmi di area kampus ada empat: **Perpustakaan Pusat**, **Kantin Utama**, **Gerbang Utama**, dan **Gedung Kuliah**. Pemesan memilih titik COD saat mengajukan titipan (UC-04). Selama barang belum siap diambil, Pemesan dapat mengajukan perubahan titik COD, dan Penyedia Jasa menyetujui atau menolaknya (Alternatif-1). Setelah barang diterima, Pemesan mengonfirmasi penerimaan, lalu memberi rating 1 sampai 5 bintang beserta ulasan singkat.

### Menguji otomatis

```bash
npm test
```

Kasus UC-06 ada di `tests/serah-terima.test.ts` (21 kasus), termasuk perlindungan di basis data agar hanya satu permintaan perubahan COD yang menunggu per pesanan.

### Menguji manual lewat browser

Persiapan: `npm run db:reset`, lalu `npm run dev`. Akun uji: Pemesan `105225202` (ORD-101 Dipesan, ORD-102 Dipesan, ORD-105 Selesai tanpa ulasan, ORD-110 Siap Ambil / COD Kampus), dan Penyedia Jasa `105225201`.

**Tidak Normal-1 (ulasan ditahan sebelum konfirmasi)**

1. Masuk sebagai Pemesan, lalu buka ORD-110 (Siap Ambil / COD Kampus).
2. Di alamat peramban, buka `/pesanan/{id}/ulasan` dengan id ORD-110. Diharapkan muncul "Konfirmasi Terima Barang terlebih dahulu sebelum memberi ulasan." dan tidak ada formulir ulasan.

**AC-06.1 (titik COD tersimpan dan terlihat penyedia)**

1. Masuk sebagai Pemesan, klik **Titip Barang** pada slot Tokyo dengan sisa 3/5. Isi formulir, lalu pilih titik COD **Perpustakaan Pusat** dari daftar: Perpustakaan Pusat, Kantin Utama, Gerbang Utama, atau Gedung Kuliah. Kirim.
2. Diharapkan detail pesanan menampilkan "Titik COD: Perpustakaan Pusat".
3. Masuk sebagai Penyedia Jasa, lalu buka pesanan yang sama dari **Pesanan**. Titik COD yang sama harus tampil.

**UC-06 Alternatif-1 (perubahan titik COD sebelum barang tiba)**

1. Sebagai Pemesan, buka ORD-101 (Dipesan, titik Perpustakaan Pusat). Pada bagian **Ubah titik COD dari Perpustakaan Pusat**, pilih **Gedung Kuliah**, lalu klik **Ajukan Perubahan Titik COD**. Diharapkan muncul "sedang menunggu persetujuan Penyedia Jasa", dan titik COD belum berubah.
2. Sebagai Penyedia Jasa, buka ORD-101, lalu klik **Setujui Perubahan COD**. Diharapkan titik COD menjadi Gedung Kuliah, baik di layar Pemesan maupun Penyedia.
3. Sebagai Pemesan, buka ORD-102 (Dipesan, titik Kantin Utama). Ajukan perubahan ke **Gerbang Utama**. Sebagai Penyedia, buka ORD-102, lalu klik **Tolak Perubahan COD**. Diharapkan titik tetap Kantin Utama.
4. Setelah barang berstatus Siap Ambil (ORD-110), formulir ubah titik COD tidak lagi tampil.

**UC-06 Normal 1 dan AC-06.2 (konfirmasi penerimaan, rating, dan ulasan)**

1. Sebagai Pemesan, buka ORD-110 (Siap Ambil / COD Kampus). Periksa barang di titik COD, lalu klik **Konfirmasi Terima Barang**. Diharapkan status menjadi Selesai dan tombol **Beri Ulasan** tampil.
2. Klik **Beri Ulasan**. Pilih 5 bintang, tulis "Barang sesuai pesanan dan tepat waktu", lalu klik **Kirim Ulasan**. Diharapkan kembali ke detail pesanan, dan ulasan Anda tampil.
3. Klik **Lihat profil penyedia**. Diharapkan muncul "Rating: 4,5 dari 5 (2 ulasan)" jika hanya ORD-110 yang diulas. Ulasan tampil dengan bintang, tanpa nama Pemesan.
4. Di beranda, kartu slot Tokyo dan Seoul menampilkan rating yang sama.
5. Untuk AC-06.2 sesuai SRS, ulangi langkah 2 pada ORD-105 (sudah Selesai, tanpa ulasan). Rata-rata penyedia menjadi 4,5 dengan 2 ulasan, atau 4,7 dengan 3 ulasan jika ORD-110 juga sudah diulas.

Ulasan kedua untuk pesanan yang sama ditolak. Pemesan lain yang membuka pesanan atau halaman ulasan dialihkan ke daftar pesanan. Keduanya diuji otomatis.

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
│   ├── cek-data-uji.ts      npm run db:cek
│   └── penjadwal.ts         npm run penjadwal (pengingat H-1)
├── src/
│   ├── app/
│   │   ├── page.tsx         beranda (daftar slot aktif)
│   │   ├── kolom.tsx        komponen kolom formulir bersama
│   │   ├── daftar/          UC-01: formulir, verifikasi OTP, server actions
│   │   ├── masuk/           masuk: kirim kode, verifikasi kode
│   │   ├── penyedia/        profil penyedia dan ulasan (UC-06)
│   │   ├── slot/            UC-02: buka slot, ubah slot
│   │   ├── pesanan/         UC-03 dan UC-04: daftar, detail, konfirmasi, ubah catatan
│   │   └── unggahan/        UC-04: rute foto referensi (dibatasi hak akses)
│   └── lib/
│       ├── db.ts            koneksi dan penerapan skema
│       ├── waktu.ts         waktu dan tanggal dalam WIB
│       ├── kode-otp.ts      hash kode OTP
│       ├── verifikasi-akun.ts   logika UC-01 (validasi, OTP, pembuatan akun)
│       ├── masuk.ts         logika masuk dan sesi
│       ├── slot.ts          logika UC-02 (buka, daftar aktif, ubah)
│       ├── pesanan.ts       logika UC-03 (konfirmasi, harga aktual, habis)
│       ├── notifikasi.ts    pencatatan dan pengiriman notifikasi (FR-06)
│       ├── format.ts        format rupiah
│       ├── pengajuan.ts     logika UC-04 (pengajuan, ubah catatan, akses foto)
│       ├── unggahan.ts      penyimpanan foto di data/unggahan
│       ├── konstanta.ts     konstanta bersama (titik COD, ukuran foto, tahap status)
│       ├── pelacakan.ts     logika UC-05 (maju status, aman diulang)
│       ├── penjadwal.ts     Penjadwal Notifikasi: pengingat H-1
│       ├── serah-terima.ts  logika UC-06 (COD, konfirmasi terima, ulasan, rating)
│       ├── aksi-jaringan.ts galat koneksi saat memperbarui status
│       ├── sesi-server.ts   pengguna yang sedang masuk (cookie)
│       └── kirim-otp.ts     pengiriman OTP lokal (konsol)
├── tests/
│   ├── verifikasi-akun.test.ts  pengujian UC-01
│   ├── masuk.test.ts            pengujian masuk
│   ├── slot.test.ts             pengujian UC-02
│   ├── pesanan.test.ts          pengujian UC-03
│   ├── pengajuan.test.ts        pengujian UC-04
│   ├── pelacakan.test.ts        pengujian UC-05
│   ├── penjadwal.test.ts        pengujian pengingat H-1
│   └── serah-terima.test.ts     pengujian UC-06
├── next.config.ts
├── postcss.config.mjs       Tailwind CSS
└── tsconfig.json
```

## Batasan kerangka saat ini

- Semua use case UC-01 sampai UC-06 sudah dibangun sebagai kerangka lokal.
- Pengiriman SMTP dan FCM belum disambungkan (A-19, A-46).
- Penjadwal pengingat H-1 harus dijalankan sebagai proses terpisah (A-61).
- Pembaruan status membutuhkan JavaScript aktif (A-66).
- Pembatalan pesanan oleh Pemesan belum diatur dan belum dibangun (A-49).
- Cara masuk final belum diputuskan (A-01). Masuk dengan kode OTP sudah dibangun sementara (A-35), tetapi belum ada fitur keluar (A-36).
- Acceptance criteria untuk NFR (AC-N01.1 sampai AC-N05.1) belum ditulis di SRS, sehingga belum ada data uji untuk NFR.
- Gambar di `docs/gambar/` (diagram use case dan wireframe) belum ada di repositori ini.
- Platform masih menunggu keputusan kelompok. Kerangka ini mengikuti `teknologi.md` (aplikasi web lokal). Lihat A-21.

## Keamanan dan data pribadi

- Jangan memakai data pribadi nyata di data uji. Lihat A-20.
- Hash OTP di kerangka ini (SHA-256 tanpa garam) belum memenuhi NFR-01 untuk produksi. Lihat A-19.
- Belum ada batas percobaan memasukkan kode OTP. Ini risiko keamanan yang perlu diputuskan sebelum produksi. Lihat A-31.
- Berkas `.env.local` dan folder `data/` tidak ikut ke repositori (lihat `.gitignore`).
- Sesi masuk disimpan di cookie tanpa flag `secure`, agar berjalan di http lokal. Aktifkan flag itu untuk produksi (A-36).

## Pemecahan masalah

- **`better-sqlite3` gagal dipasang:** pastikan build tools sesuai prasyarat terpasang, lalu jalankan `npm install` lagi.
- **Error `ENOTFOUND` ke nodejs.org saat memasang better-sqlite3:** komputer tidak bisa mengunduh header Node.js. Arahkan `npm_config_nodedir` ke folder instalasi Node.js yang berisi `include/node`. Di Linux, biasanya `/usr`. Contoh: `npm_config_nodedir=/usr npm install`. Di Windows, gunakan folder instalasi Node.js (misalnya `C:\Program Files\nodejs`) dengan sintaks `set npm_config_nodedir=...`.
- **Pesan "Database belum ada":** jalankan `npm run db:reset`.
- **Port 3000 sudah dipakai:** jalankan `npm run dev -- -p 3001`.
- **Foto tidak bisa diunggah:** pastikan berkas berformat JPG dan ukurannya tidak lebih dari 5 MB. Foto disimpan di `data/unggahan/`.
- **Pengingat H-1 tidak terkirim:** pastikan `npm run penjadwal` berjalan, dan batas tutup slot memang tepat besok menurut WIB.
- **Tombol pembaruan status tidak berfungsi:** pastikan JavaScript aktif di peramban.
- **Ulasan tidak bisa dikirim:** pastikan Anda sudah menekan Konfirmasi Terima Barang, sehingga status pesanan Selesai.
- **Status pesanan belum berubah di layar Pemesan:** tunggu hingga 5 detik, atau muat ulang halaman.
- **Kode OTP tidak muncul:** lihat terminal tempat `npm run dev` atau `npm start` berjalan. Kode dicetak di sana (A-19).
- **Ingin mengulang UC-01 dari awal:** jalankan `npm run db:reset`. Akun uji yang sudah dibuat akan hilang.
- **npm memberi peringatan tentang versi Node.js:** pasang Node.js 22 atau lebih baru.
