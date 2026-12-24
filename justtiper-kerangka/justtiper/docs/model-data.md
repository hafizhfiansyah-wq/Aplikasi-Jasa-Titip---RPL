# Model Data — JustTIPer (Kelompok 8)

- **Dasar:** `docs/srs_justtiper_v1_0.md` (SRS v1.0). Tidak memakai sumber lain.
- **Status:** Draf usulan. Belum ada kode.
- **Tanggal:** 17 Desember 2026
- **Asumsi:** Kode A-xx merujuk ke `docs/asumsi-ai.md`.

---

## 1. Cara membaca dokumen

- Model ini hanya memuat data yang dibutuhkan kebutuhan di SRS. Data yang tidak diminta SRS tidak dimasukkan.
- Kolom **Dasar** berisi ID kebutuhan (UC, FR, NFR, AC), istilah glosarium (Bab 1.3), atau kode asumsi A-xx. Kolom bertanda *Teknis* hanya berisi kunci unik dan cap waktu pembuatan, yang tidak diminta SRS secara langsung.
- Tipe data ditulis secara konseptual: teks, angka bulat, tanggal, waktu, pilihan tetap, referensi, dan berkas. Tipe fisik dipilih saat implementasi.

---

## 2. Entitas

| No | Entitas | Mewakili | Prioritas | Dasar |
| :--- | :--- | :--- | :--- | :--- |
| E1 | Pengguna | Penyedia Jasa (Jastiper) dan Pemesan | Must | FR-01, UC-01; glosarium Jastiper, Pemesan |
| E2 | Pendaftaran Sementara | Data registrasi sebelum OTP valid | Must | FR-01, UC-01 |
| E3 | Slot Perjalanan | Penawaran jasa titip | Must | FR-02, UC-02; glosarium Slot Perjalanan |
| E4 | Pesanan Titipan | Permintaan barang oleh Pemesan | Must | FR-03, UC-04 |
| E5 | Riwayat Status | Setiap perubahan status pesanan | Must | FR-05, AC-05.1 |
| E6 | Ulasan | Bintang dan teks setelah pesanan selesai | Should | FR-08, UC-06 |
| E7 | Perangkat Pengguna | Token push tiap perangkat | Must | FR-06, Bab 5.2 |
| E8 | Notifikasi Terkirim | Catatan setiap notifikasi push | Must | FR-06, NFR-03 |
| E9 | Kode Masuk | Kode OTP untuk masuk ke aplikasi | Must | A-01, A-35; UC-02 (kondisi awal) |
| E10 | Sesi Masuk | Sesi masuk per browser (token hash) | Must | A-35, A-36; UC-02 (kondisi awal) |
| E11 | Permintaan Ubah COD | Permintaan perubahan titik COD yang menunggu persetujuan | Must | FR-07, UC-06 Alt-1; A-72 |

Prioritas mengikuti FR yang menjadi dasarnya. E9 dan E10 bukan entitas dari SRS; keduanya diperlukan agar masuk (kondisi awal UC-02) bisa dijalankan. Lihat A-35.

Nama tabel dan kolom di database sama dengan model ini. Skema lengkapnya ada di `db/schema.sql` (kerangka proyek).

---

## 3. Atribut per entitas

### E1 Pengguna

Tidak ada kolom peran (Penyedia atau Pemesan) dan tidak ada kolom status verifikasi. Peran ditentukan dari transaksi (A-05), dan hanya akun terverifikasi yang disimpan (A-03).

| Atribut | Tipe | Wajib | Dasar | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| id | angka unik | ya | Teknis | Kunci utama |
| nim | teks | ya | FR-01, AC-01.1, NFR-01 | Unik (A-02). Format NIM belum dirinci SRS |
| email_kampus | teks | ya | FR-01, AC-01.1, AC-01.2 | Unik (A-02). Harus berdomain kampus |
| nama_lengkap | teks | ya | UC-01 (Skenario Normal 1, langkah 1) | Tidak disebut FR-01 (A-04) |
| nomor_ponsel | teks | ya | UC-01 (Skenario Normal 1, langkah 1), NFR-01 | Termasuk data kontak (A-04) |
| dibuat_pada | waktu | ya | Teknis | |

### E2 Pendaftaran Sementara

Dibuat saat UC-01 langkah 1. Baris ini dihapus saat OTP valid dan E1 dibuat. Jika OTP salah, E1 tidak dibuat (UC-01 Skenario Tidak Normal-1, A-03).

| Atribut | Tipe | Wajib | Dasar | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| id | angka unik | ya | Teknis | Kunci utama |
| nim | teks | ya | FR-01, UC-01 | |
| email_kampus | teks | ya | AC-01.1, AC-01.2 | |
| nama_lengkap | teks | ya | UC-01 | A-04 |
| nomor_ponsel | teks | ya | UC-01 | A-04 |
| kode_otp | teks | ya | UC-01 (langkah 2 sampai 4), NFR-01 | Disimpan dalam bentuk hash (A-04). Diganti saat Kirim Ulang (UC-01 Alt-1) |
| kedaluwarsa_pada | waktu | ya | UC-01 Alt-1 | Masa berlaku 10 menit sebagai nilai awal (A-04) |
| dibuat_pada | waktu | ya | Teknis | |

### E3 Slot Perjalanan

| Atribut | Tipe | Wajib | Dasar | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| id | angka unik | ya | Teknis | Kunci utama |
| penyedia_id | referensi ke E1 | ya | FR-02, UC-02; glosarium Jastiper | |
| tujuan | teks | ya | FR-02, AC-02.1 | Kota atau negara tujuan |
| batas_tutup | tanggal | ya | FR-02, AC-02.1, AC-02.2 | Tanpa jam (A-06) |
| estimasi_tiba | tanggal | ya | FR-02, AC-02.1, UC-02 Alt-1 | Sama dengan "tanggal kepulangan" (A-06) |
| kuota_maks | angka bulat, minimal 1 | ya | FR-02, AC-02.2 | |
| sisa_kuota | angka bulat, 0 sampai kuota_maks | ya | FR-03, AC-03.2, AC-04.1, AC-04.2, NFR-04 | Diubah secara atomik (A-07) |
| status | pilihan: Aktif | ya | UC-02 (Kondisi Akhir), UC-04 (Kondisi Awal) | Tidak ada status tutup terpisah (A-07) |
| dibuat_pada | waktu | ya | Teknis | |

### E4 Pesanan Titipan

| Atribut | Tipe | Wajib | Dasar | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| id | angka unik | ya | Teknis | Kunci utama |
| kode_pesanan | teks, unik | ya | AC-03.1 (contoh "ORD-101") | Ditampilkan kepada pengguna |
| slot_id | referensi ke E3 | ya | FR-03, UC-04 | |
| pemesan_id | referensi ke E1 | ya | UC-04; glosarium Pemesan | |
| nama_barang | teks | ya | FR-03, AC-04.1 | |
| deskripsi | teks | ya | FR-03, UC-04 langkah 3 | |
| estimasi_harga | angka bulat (rupiah) | ya | FR-03, AC-04.1 | Contoh Rp350.000 |
| foto_referensi | berkas gambar | perlu keputusan | FR-03, AC-04.1 | Disimpan sebagai berkas (A-09) |
| catatan_khusus | teks | tidak | FR-03, UC-04 Alt-1, AC-04.1 | Boleh diubah Pemesan sebelum stok dikonfirmasi |
| titik_cod | pilihan: 4 lokasi | ya | FR-07, AC-06.1; glosarium COD Kampus | Daftar di Bagian 6 |
| jadwal_serah_terima | waktu | tidak | FR-07, Bab 5.1 (Layar 3) | Sumber dan pengisi belum diatur (A-12) |
| status | pilihan: 7 nilai | ya | FR-04, FR-05, AC-03.1, AC-03.2, UC-05, UC-06 | Daftar di Bagian 6 (A-10) |
| catatan_konfirmasi | teks | tidak | UC-03 Alt-1 | Menyimpan harga aktual (A-11) |
| alasan_pembatalan | teks | tidak | AC-03.2, UC-03 Skenario Tidak Normal-1 | Diisi saat status Dibatalkan (A-11) |
| dibuat_pada | waktu | ya | FR-03, AC-04.1 | Pesanan "tercatat" |

### E5 Riwayat Status

| Atribut | Tipe | Wajib | Dasar | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| id | angka unik | ya | Teknis | Kunci utama |
| pesanan_id | referensi ke E4 | ya | AC-05.1 | |
| status | pilihan: 7 nilai | ya | FR-05, AC-05.1 | Daftar di Bagian 6 |
| waktu | waktu | ya | AC-05.1, UC-05 langkah 2; NFR-03 | Stempel waktu. Dasar pengukuran NFR-03 |

Setiap perubahan status menambah satu baris. Pelaku perubahan tidak disimpan (A-14).

### E6 Ulasan

| Atribut | Tipe | Wajib | Dasar | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| id | angka unik | ya | Teknis | Kunci utama |
| pesanan_id | referensi ke E4, unik | ya | FR-08, UC-06 | Satu ulasan per pesanan (A-13) |
| bintang | angka bulat, 1 sampai 5 | ya | FR-08, AC-06.2 | |
| teks_ulasan | teks | ya | FR-08, AC-06.2 | Wajib bersama bintang (A-13) |
| dibuat_pada | waktu | ya | Teknis | |

Pemberi ulasan adalah Pemesan dari pesanan, dan penerimanya adalah Penyedia dari slot. Keduanya diambil dari relasi dan tidak disimpan ulang. Rata-rata rating dihitung dari ulasan (A-13).

### E7 Perangkat Pengguna

| Atribut | Tipe | Wajib | Dasar | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| id | angka unik | ya | Teknis | Kunci utama |
| pengguna_id | referensi ke E1 | ya | FR-06, UC-05 langkah 4 | |
| token_push | teks | ya | Bab 5.2 (FCM), FR-06 | Satu token per perangkat (A-15) |
| dibuat_pada | waktu | ya | Teknis | |

### E9 Kode Masuk

Dibuat saat pengguna meminta kode masuk. Satu baris per pengguna; kode baru menggantikan yang lama (A-35).

| Atribut | Tipe | Wajib | Dasar | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| id | angka unik | ya | Teknis | Kunci utama; disimpan di cookie `masuk_id` |
| pengguna_id | referensi ke E1, unik | ya | A-01 | Satu kode aktif per pengguna |
| kode_otp | teks | ya | A-35 | Disimpan dalam bentuk hash |
| kedaluwarsa_pada | waktu | ya | A-04, A-35 | 10 menit |
| dibuat_pada | waktu | ya | Teknis | |

### E10 Sesi Masuk

| Atribut | Tipe | Wajib | Dasar | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| token_hash | teks | ya | A-35 | Hash SHA-256 dari token di cookie `sesi`; kunci utama |
| pengguna_id | referensi ke E1 | ya | A-35 | |
| kedaluwarsa_pada | waktu | ya | A-36 | 24 jam sejak dibuat |
| dibuat_pada | waktu | ya | Teknis | |

### E8 Notifikasi Terkirim

| Atribut | Tipe | Wajib | Dasar | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| id | angka unik | ya | Teknis | Kunci utama |
| penerima_id | referensi ke E1 | ya | FR-06, UC-05 | |
| jenis | pilihan: 7 nilai | ya | FR-06, UC-03, UC-04 langkah 4, UC-05, UC-06 Alt-1 | Daftar di Bagian 6 |
| pesanan_id | referensi ke E4 | tidak | FR-04, FR-05, AC-05.2 | Diisi jika terkait pesanan |
| slot_id | referensi ke E3 | tidak | FR-06, UC-05 Alt-1 | Diisi untuk pengingat jadwal |
| isi | teks | ya | FR-06, AC-05.2 | |
| waktu_kirim | waktu | ya | NFR-03, AC-05.2 | Bukti batas 5 dan 10 detik. Mencegah pengingat berulang (A-15) |

Hanya notifikasi push yang dicatat di sini. Email OTP dan email aktivasi (Bab 5.2) tidak termasuk.

---

### E11 Permintaan Ubah COD

Dibuat saat Pemesan mengajukan perubahan titik COD (UC-06 Alt-1). Hanya satu permintaan berstatus Menunggu per pesanan (A-72).

| Atribut | Tipe | Wajib | Dasar | Catatan |
| :--- | :--- | :--- | :--- | :--- |
| id | angka unik | ya | Teknis | Kunci utama |
| pesanan_id | referensi ke E4 | ya | UC-06 Alt-1 | |
| titik_cod_lama | pilihan: 4 lokasi | ya | FR-07 | Titik saat permintaan dibuat |
| titik_cod_baru | pilihan: 4 lokasi | ya | FR-07, UC-06 Alt-1 | Titik yang diminta |
| status | pilihan: Menunggu, Disetujui, Ditolak | ya | UC-06 Alt-1 | |
| dibuat_pada | waktu | ya | Teknis | |
| diputuskan_pada | waktu | tidak | Teknis | Diisi saat Penyedia Jasa memutuskan |

## 4. Relasi

| No | Relasi | Kardinalitas | Dasar |
| :--- | :--- | :--- | :--- |
| R1 | E1 (penyedia) membuka E3 | 1 : 0..banyak | FR-02, UC-02; Jastiper |
| R2 | E1 (pemesan) mengajukan E4 | 1 : 0..banyak | FR-03, UC-04; Pemesan |
| R3 | E3 menampung E4 | 1 : 0..banyak | FR-03, UC-04 Skenario Tidak Normal-1 |
| R4 | E4 memiliki E5 | 1 : 1..banyak | AC-05.1 |
| R5 | E4 memiliki E6 | 1 : 0..1 | FR-08, A-13 |
| R6 | E1 memiliki E7 | 1 : 0..banyak | FR-06, A-15 |
| R7 | E1 menerima E8 | 1 : 0..banyak | FR-06 |
| R8 | E3 atau E4 dirujuk oleh E8 | 0..1 : 0..banyak | FR-06, UC-05 Alt-1 |
| R9 | E2 menjadi E1 | 1 : 0..1, sekali | UC-01, AC-01.1, A-03 |

Ringkasan dalam bentuk pohon:

```
Pengguna (E1)
├── membuka ────────────> Slot Perjalanan (E3)
│                           └── menampung ──> Pesanan Titipan (E4)
├── mengajukan ─────────────────────────────> Pesanan Titipan (E4)
│                                              ├── memiliki ──> Riwayat Status (E5)
│                                              └── memiliki ──> Ulasan (E6), 0..1
├── memiliki ───────────> Perangkat Pengguna (E7)
└── menerima ───────────> Notifikasi Terkirim (E8)

Pendaftaran Sementara (E2) ··> Pengguna (E1), sekali, setelah OTP valid
```

---

## 5. Aturan data dari SRS

- `sisa_kuota` tidak boleh di bawah 0 atau melebihi `kuota_maks`. Setiap pesanan baru mengurangi 1 unit (A-08), dan pembatalan karena stok habis mengembalikan 1 unit. Kedua perubahan harus atomik agar dua pemesan tidak mengurangi kuota ganda (FR-03, AC-03.2, NFR-04).
- Pesanan hanya dibuat jika slot berstatus Aktif, `sisa_kuota` lebih dari 0, dan tanggal hari ini belum melewati `batas_tutup` (UC-04 Kondisi Awal, AC-02.2, AC-04.2).
- Slot hanya dipublikasikan jika `kuota_maks` minimal 1 dan `batas_tutup` belum lewat (AC-02.2).
- Saat slot diubah, kuota hanya boleh ditambah dan batas tutup hanya boleh diperpanjang, selama belum melewati `estimasi_tiba` (UC-02 Alt-1).
- Status pesanan berpindah maju satu tahap setiap kali. Status Dibatalkan hanya bisa datang dari Dipesan (AC-03.2, AC-05.1, A-10).
- Setiap perubahan status menambah satu baris E5 (AC-05.1).
- Ulasan hanya dibuat untuk pesanan berstatus Selesai (FR-08, UC-06 Skenario Tidak Normal-1).
- `bintang` berupa bilangan bulat 1 sampai 5 (FR-08).
- `email_kampus` harus berdomain kampus dan belum dipakai akun lain (AC-01.1, AC-01.2).
- Tidak ada E1 yang dibuat tanpa OTP valid (UC-01 Skenario Tidak Normal-1).
- Semua waktu dicatat dalam WIB (A-06).

---

## 6. Daftar nilai tetap

- **Status pesanan (7):** Dipesan, Stok Tersedia, Dibeli, Dalam Pengiriman, Siap Ambil / COD Kampus, Selesai, Dibatalkan (Stok Habis). Urutannya: Dipesan lalu Stok Tersedia, Dibeli, Dalam Pengiriman, Siap Ambil / COD Kampus, dan Selesai. Dari Dipesan, status bisa langsung menjadi Dibatalkan (Stok Habis). Dasar: AC-03.1, AC-05.1, UC-06; A-10.
- **Titik COD (4):** Perpustakaan Pusat, Kantin Utama, Gerbang Utama, Gedung Kuliah. Dasar: FR-07, Bab 1.3.
- **Jenis notifikasi (7):** Konfirmasi stok (UC-03 langkah 4); Penyesuaian harga (UC-03 Alt-1); Pembatalan stok habis (UC-03 Skenario Tidak Normal-1); Pesanan baru (UC-04 langkah 4); Perubahan status (UC-05 langkah 4); Pengingat jadwal (FR-06, UC-05 Alt-1); Permintaan ubah COD (UC-06 Alt-1).
- **Status slot (1):** Aktif. Dasar: UC-02, UC-04. SRS tidak menyebut status lain (A-07).

---

## 7. Data yang sengaja tidak disimpan

- **Rata-rata rating:** dihitung dari E6 (AC-06.2, Bab 5.1 Layar 1).
- **Label "Kuota Penuh":** dihitung dari `sisa_kuota` = 0 (AC-04.2).
- **Status tutup slot:** dihitung dari `batas_tutup` dan `sisa_kuota` (A-07).
- **Harga aktual sebagai kolom terpisah:** disimpan di `catatan_konfirmasi` (UC-03 Alt-1, A-11).
- **Kata sandi:** tidak ada, karena SRS tidak mengatur dan masuk memakai kode OTP (A-01). Token sesi hanya disimpan dalam bentuk hash (E10, A-35).
- **Kotak masuk notifikasi di dalam aplikasi:** tidak disebut SRS (A-15).
- **Pembayaran, rekening bersama, dan kepabeanan:** di luar lingkup (Bab 1.2).
- **Pelaku perubahan status dan riwayat ubah slot:** tidak diminta SRS (A-14).

---

## 8. Data pribadi

Kolom yang termasuk data pribadi dan perlu dilindungi: `nim`, `email_kampus`, `nama_lengkap`, `nomor_ponsel`, `kode_otp` (dalam bentuk hash), dan `token_push`. Nama dan NIM penyedia juga tampil di kartu slot (Bab 5.1, Layar 1). Dasar: NFR-01 dan Bab 2.3 (UU PDP). SRS belum menetapkan metode enkripsi.

---

## 9. Hal yang perlu diputuskan kelompok

1. Cara masuk final (A-01). Mekanisme OTP sudah dibangun sementara (A-35), dan fitur keluar belum ada (A-36).
2. Format NIM belum dirinci. Contoh di AC-01.1 memakai 9 digit (FR-01).
3. Nama status: model ini memakai "Stok Tersedia" dan "Selesai" (A-10). Alternatifnya "Tersedia" dan "Selesai Diterima".
4. Foto referensi wajib atau opsional (A-09).
5. Sumber dan pengisi jadwal serah terima (A-12).
6. Nama dan NIM penyedia tampil ke semua pengguna. Perlu persetujuan atau tidak (NFR-01, UU PDP).
7. Batas notifikasi: 5 detik (NFR-03) atau 10 detik (FR-06, AC-05.2). Keputusan ini memengaruhi cara membuktikan waktu lewat E8. AC-N01.1 sampai AC-N05.1 juga belum ditulis.
8. Platform: web yang dijalankan lokal (`teknologi.md`) atau mobile (Bab 2.3). Ini memengaruhi E7.
9. Berapa lama data pribadi disimpan setelah transaksi selesai. SRS tidak mengaturnya.
