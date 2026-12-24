# Spesifikasi Kebutuhan Perangkat Lunak (SRS) — JustTIPer

## Identitas Dokumen

| Atribut | Nilai |
| :--- | :--- |
| **Nama sistem** | JustTIPer |
| **Kelompok** | 8 |
| **Anggota dan peran** | Rubens Cleosa Rivera, 105225009, Requirements Lead<br>Rasya Aldiansyah Putra, 105225013, Analis dan penulis SRS<br>M. Hafizh Putra Fiansyah, 105225006, Validator dan AI engineer |
| **Versi** | 1.0 |
| **Tanggal** | 1 Desember 2026 |

---

## Kode Penomoran

| Kode | Artinya | Contoh |
| :--- | :--- | :--- |
| **UR-nn** | Kebutuhan pengguna dari hasil elisitasi M2 | UR-01 |
| **FR-nn** | Kebutuhan fungsional (apa yang dilakukan sistem) | FR-03 |
| **NFR-nn** | Kebutuhan non-fungsional (seberapa baik sistem bekerja) | NFR-02 |
| **AC-nn.m** | Acceptance criteria ke-m dari FR-nn | AC-03.1 |
| **AC-Nnn.m** | Acceptance criteria ke-m dari NFR-nn | AC-N02.1 |
| **UC-nn** | Use case | UC-02 |

---

## Bab 1 Pendahuluan

### 1.1 Tujuan dokumen
Dokumen Spesifikasi Kebutuhan Perangkat Lunak (SRS) ini menjelaskan secara rinci seluruh kebutuhan fungsional dan non-fungsional untuk sistem Aplikasi Jastip Kampus, yaitu platform layanan jasa titip terpadu antar mahasiswa di lingkungan Universitas Pertamina. Dokumen ini disusun sebagai acuan resmi bagi dosen pengampu mata kuliah Rekayasa Perangkat Lunak (RPL 52338) untuk evaluasi spesifikasi proyek, bagi tim pengembang (Kelompok 8) sebagai pedoman perancangan dan implementasi sistem MVP, serta bagi AI coding assistant pada tahap konstruksi (M4) agar dapat menghasilkan kode aplikasi yang akurat sesuai kebutuhan hasil elisitasi tanpa ambiguitas.

### 1.2 Lingkup sistem
- **Termasuk:** autentikasi dan verifikasi akun civitas akademika kampus menggunakan NIM dan email institusi, pembukaan slot perjalanan jastip beserta destinasi dan kuota titipan oleh penyedia jasa, pengajuan formulir pemesanan barang oleh pemesan (deskripsi, estimasi harga, foto referensi, dan catatan khusus), konfirmasi ketersediaan stok barang secara langsung oleh penyedia jasa, pelacakan status barang secara real-time (Dipesan, Dibeli, Dalam Pengiriman, Siap Ambil / COD Kampus), penetapan titik temu serah terima barang (COD) di area kampus, pemberian rating dan ulasan jastiper, serta notifikasi pengingat status dan perubahan jadwal.
- **Tidak termasuk:** integrasi payment gateway atau rekening bersama otomatis di dalam aplikasi, layanan kurir ekspedisi komersial pihak ketiga di luar area kampus, pengurusan kepabeanan dan pajak bea cukai lintas negara secara otomatis, serta penggunaan aplikasi oleh masyarakat umum di luar civitas akademika kampus.

### 1.3 Glosarium

| Istilah | Arti dalam dokumen ini |
| :--- | :--- |
| Jastiper | Penyedia jasa titip (mahasiswa aktif) yang membuka slot perjalanan dan membelikan barang titipan. |
| Pemesan | Klien jastip (mahasiswa aktif) yang mengajukan permintaan titipan barang pada slot perjalanan aktif. |
| Slot Perjalanan | Penawaran jasa titip yang dibuka oleh jastiper berisi destinasi, batas waktu penutupan, estimasi tanggal tiba, dan kuota titipan. |
| COD Kampus | Cash on Delivery / titik temu serah terima barang resmi di area kampus (Perpustakaan Pusat, Kantin Utama, Gerbang Utama, atau Gedung Kuliah). |

### 1.4 Referensi
- Laporan elisitasi M2 Kelompok 8
- ISO/IEC/IEEE 29148:2018, *Requirements engineering*

---

## Bab 2 Deskripsi Umum

### 2.1 Latar belakang masalah
Mahasiswa di lingkungan kampus sering membutuhkan barang khusus dari luar kota maupun luar negeri—seperti makanan ringan, pakaian, sepatu, atau produk tertentu yang belum tersedia di pasar lokal atau memiliki selisih harga jauh lebih tinggi jika dibeli melalui distributor dalam negeri akibat potongan pajak dan biaya ritel (berdasarkan wawancara dengan M. Rifat Fathi Raihan, harga barang di luar negeri sebesar Rp1.000.000 dapat mencapai Rp1.500.000 hingga Rp2.500.000 di dalam negeri). Saat ini, praktik jasa titip antar mahasiswa dilakukan secara manual dan terpisah-pisah melalui pesan instan WhatsApp serta unggahan cerita di media sosial seperti Instagram dan Facebook.

Berdasarkan hasil elisitasi menggunakan kuesioner online dan wawancara mendalam terhadap mahasiswa yang rutin bertransaksi (dengan frekuensi 1 kali hingga lebih dari 4 kali), proses manual tersebut menimbulkan sejumlah kendala krusial. Responden mengeluhkan sering terjadinya kesalahan pencatatan rincian pesanan oleh jastiper, ketidakpastian ketersediaan stok barang di toko tujuan, lambatnya respons pesan saat konfirmasi, serta tidak adanya informasi status barang secara berkala sehingga pemesan harus menanyakan perkembangan pesanan secara manual.

Selain itu, pengiriman barang titipan ke alamat tempat tinggal sering mengalami kesalahan pengantaran ke alamat tetangga akibat tidak terstandarnya pencatatan titik serah terima (ditemukan pada kasus wawancara M. Rifat Fathi Raihan). Seluruh responden kuesioner (100%) menyatakan bahwa platform khusus jastip terpadu antar civitas akademika kampus dibutuhkan untuk menjamin transparansi status barang, keamanan transaksi berbasis verifikasi identitas mahasiswa, serta kemudahan serah terima barang melalui titik temu (COD) di area kampus.

### 2.2 Pemangku kepentingan dan karakteristik pengguna

| Pemangku kepentingan | Kepentingan utama | Karakteristik (kemampuan, perangkat, waktu pakai) | Jenis aktor |
| :--- | :--- | :--- | :--- |
| Penyedia Jasa (Jastiper) | Membuka slot perjalanan, mengelola daftar titipan tanpa salah catat, mengonfirmasi stok barang, dan memperbarui status pembelian. | Mahasiswa aktif yang sedang bepergian ke luar kota/negeri; terbiasa memakai ponsel pintar (Android/iOS) dengan koneksi internet seluler saat berbelanja di toko. | Manusia |
| Pemesan (Klien Jastip) | Menitipkan barang dengan rincian jelas, mengetahui kepastian stok dan status pengiriman barang secara real-time, serta menyepakati titik COD kampus. | Mahasiswa aktif di kampus yang terbiasa menggunakan aplikasi media sosial dan peramban/aplikasi mobile secara rutin untuk memantau pesanan. | Manusia |
| Sistem Validasi Identitas Kampus | Memvalidasi format NIM, domain email resmi kampus, dan kode OTP pendaftaran akun secara otomatis tanpa intervensi manual. | Layanan verifikasi otomatis berbasis server yang berjalan seketika saat calon pengguna mengirimkan formulir pendaftaran. | Sistem |
| Penjadwal Notifikasi | Mengirimkan pengingat otomatis terkait batas waktu penutupan slot perjalanan dan perubahan jadwal pembelian barang. | Layanan pemicu berbasis waktu (scheduler) yang berjalan di server secara terjadwal tanpa intervensi manual. | Waktu |

### 2.3 Batasan
Aplikasi harus berjalan pada perangkat mobile (Android/iOS) dan peramban web responsif; pengguna dibatasi khusus untuk mahasiswa aktif yang memiliki NIM dan alamat email resmi kampus yang valid; sistem tidak memproses pembayaran uang elektronik secara otomatis (tanpa payment gateway) karena penyelesaian pembayaran dilakukan secara langsung saat COD atau transfer mandiri antar pengguna; pengelolaan data pribadi (nama, NIM, kontak, dan titik COD) wajib mematuhi Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP); serta pengembangan versi pertama (MVP) dibatasi dalam waktu 1 hingga 2 bulan.

### 2.4 Asumsi dan ketergantungan
Setiap pengguna (Penyedia Jasa maupun Pemesan) memiliki perangkat ponsel pintar dengan koneksi internet yang memadai selama bertransaksi; format NIM dan domain email resmi kampus tersedia sebagai acuan validasi akun baru; kedua belah pihak mematuhi kesepakatan harga dan jadwal serah terima di titik temu kampus; serta sistem bergantung pada layanan notifikasi push atau email eksternal untuk mengirimkan pemberitahuan status pesanan secara tepat waktu.

---

## Bab 3 Kebutuhan Fungsional

### 3.1 Daftar kebutuhan fungsional

| ID | Sumber | Prioritas | Pernyataan | Alasan | Use case | AC |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| FR-01 | UR-01 | Must | Ketika calon pengguna mendaftar menggunakan NIM dan email kampus, sistem harus memverifikasi format identitas kampus dan membuat akun tervalidasi sebelum pengguna mengakses fitur transaksi. | Memastikan seluruh pengguna adalah civitas akademika kampus untuk mencegah penipuan. | UC-01 | AC-01.1, AC-01.2 |
| FR-02 | UR-02 | Must | Ketika Penyedia Jasa mengisi dan mengirimkan formulir slot perjalanan (kota/negara tujuan, tanggal tutup slot, estimasi tanggal tiba, dan jumlah kuota), sistem harus memublikasikan slot tersebut pada daftar penawaran aktif. | Jastiper membutuhkan media terstruktur untuk menawarkan kuota bagasi dan destinasi perjalanan. | UC-02 | AC-02.1, AC-02.2 |
| FR-03 | UR-03 | Must | Ketika Pemesan mengirimkan formulir pemesanan pada slot aktif yang memuat nama barang, deskripsi, estimasi harga, foto referensi, dan catatan khusus, sistem harus mencatat pesanan dan mengurangi sisa kuota slot sebanyak 1 unit. | Mencegah kesalahan pencatatan rincian barang titipan yang sering terjadi pada chat manual. | UC-04 | AC-04.1, AC-04.2 |
| FR-04 | UR-04 | Must | Ketika Penyedia Jasa memilih status ketersediaan barang (Tersedia atau Habis/Tidak Tersedia) pada suatu pesanan, sistem harus menyimpan hasil konfirmasi tersebut dan menampilkan statusnya kepada Pemesan dalam 5 detik. | Pemesan sering mengalami ketidakpastian apakah barang tersedia di toko tujuan. | UC-03 | AC-03.1, AC-03.2 |
| FR-05 | UR-05 | Must | Ketika Penyedia Jasa mengubah tahapan status barang titipan (Dipesan, Dibeli, Dalam Pengiriman, atau Siap Ambil / COD Kampus), sistem harus memperbarui linimasa pelacakan pesanan secara real-time. | Pemesan memerlukan transparansi posisi dan kondisi barang tanpa harus bertanya manual berulang kali. | UC-05 | AC-05.1 |
| FR-06 | UR-06 | Must | Ketika status pesanan berubah atau mendekati batas waktu penutupan slot perjalanan, sistem harus mengirimkan notifikasi pengingat kepada pengguna terkait dalam 10 detik. | Mengatasi kelambatan respons dan menjaga ketepatan jadwal pembelian maupun serah terima. | UC-05 | AC-05.2 |
| FR-07 | UR-07 | Must | Selama pengajuan pesanan berlangsung, sistem harus menyediakan pilihan titik temu (COD) resmi di area kampus (Perpustakaan Pusat, Kantin Utama, Gerbang Utama, atau Gedung Kuliah) beserta jadwal serah terima. | Mencegah kesalahan alamat pengiriman paket seperti barang nyasar ke rumah tetangga. | UC-04, UC-06 | AC-06.1 |
| FR-08 | UR-08 | Should | Ketika pesanan berstatus selesai diterima oleh Pemesan, sistem harus mengizinkan Pemesan memberikan penilaian bintang (skala 1 hingga 5) dan ulasan teks untuk Penyedia Jasa. | Membangun tingkat kepercayaan antar mahasiswa berdasarkan rekam jejak jastiper. | UC-06 | AC-06.2 |

### 3.2 Acceptance criteria

| ID | Diberikan (keadaan awal) | Ketika (pemicu) | Maka (hasil yang bisa diamati) |
| :--- | :--- | :--- | :--- |
| AC-01.1 | Calon pengguna berada di halaman registrasi dengan NIM `105225009` dan email `105225009@student.universitaspertamina.ac.id` yang belum terdaftar. | Calon pengguna menekan tombol Daftar dan memasukkan kode verifikasi yang dikirim ke email kampus. | Akun berstatus Terverifikasi Civitas Akademika tersimpan dan pengguna diarahkan ke halaman beranda aplikasi. |
| AC-01.2 | Calon pengguna berada di halaman registrasi dan mengisi alamat email umum non-kampus (misalnya `pengguna@gmail.com`). | Calon pengguna menekan tombol Daftar. | Sistem menolak pendaftaran dan menampilkan pesan galat "Wajib menggunakan email resmi civitas akademika kampus". |
| AC-02.1 | Penyedia Jasa terverifikasi mengisi destinasi "Tokyo, Jepang", batas tutup slot "10 Desember 2026", estimasi tiba "15 Desember 2026", dan kuota "5". | Penyedia Jasa menekan tombol Publikasikan Slot. | Slot perjalanan baru tampil di halaman beranda Pemesan dengan sisa kuota 5/5. |
| AC-02.2 | Penyedia Jasa mengisi formulir slot perjalanan dengan jumlah kuota bernilai nol/kurang dari 1 atau tanggal tutup slot sudah terlewat. | Penyedia Jasa menekan tombol Publikasikan Slot. | Sistem menolak penyimpanan dan menampilkan pesan validasi pada kolom yang tidak sesuai. |
| AC-03.1 | Pesanan dengan kode `ORD-101` berstatus "Dipesan" dan Penyedia Jasa berada di halaman detail pesanan. | Penyedia Jasa memilih tombol "Konfirmasi Tersedia". | Status stok pesanan berubah menjadi "Stok Tersedia" di layar Pemesan dalam maksimal 5 detik. |
| AC-03.2 | Pesanan dengan kode `ORD-101` berstatus "Dipesan" dan barang habis di toko tujuan. | Penyedia Jasa memilih tombol "Barang Habis / Tidak Tersedia" dan mengisi alasan singkat. | Status pesanan berubah menjadi "Dibatalkan (Stok Habis)" dan sisa kuota slot perjalanan bertambah kembali sebanyak 1 unit. |
| AC-04.1 | Slot perjalanan ke "Tokyo, Jepang" berstatus Aktif dengan sisa kuota 3 slot, dan Pemesan mengisi nama barang, estimasi harga Rp350.000, foto JPG, serta catatan ukuran L. | Pemesan menekan tombol Kirim Pengajuan Titipan. | Pesanan baru tercatat pada daftar pesanan Penyedia Jasa dan sisa kuota slot berkurang menjadi 2 slot. |
| AC-04.2 | Slot perjalanan ke "Tokyo, Jepang" memiliki sisa kuota 0 (penuh). | Pemesan membuka halaman detail slot perjalanan tersebut. | Tombol "Titip Barang" dinonaktifkan dan sistem menampilkan label "Kuota Penuh". |
| AC-05.1 | Pesanan `ORD-101` memiliki status "Stok Tersedia". | Penyedia Jasa memperbarui status menjadi "Dibeli", lalu "Dalam Pengiriman", dan "Siap Ambil / COD Kampus". | Setiap perubahan status tercatat beserta waktu pembaruan pada linimasa pelacakan di layar Pemesan. |
| AC-05.2 | Pesanan `ORD-101` diperbarui statusnya menjadi "Siap Ambil / COD Kampus". | Sistem memproses perubahan status tersebut. | Notifikasi push/aplikasi diterima oleh perangkat Pemesan dalam waktu maksimal 10 detik. |
| AC-06.1 | Pemesan mengisi formulir pemesanan pada slot aktif. | Pemesan memilih lokasi titik temu "Perpustakaan Pusat" dari daftar titik COD kampus. | Lokasi COD "Perpustakaan Pusat" tersimpan pada detail transaksi dan terlihat oleh Penyedia Jasa. |
| AC-06.2 | Pesanan `ORD-101` berstatus "Selesai Diterima" setelah serah terima di kampus. | Pemesan memilih rating 5 bintang dan menulis ulasan "Barang sesuai pesanan dan tepat waktu", lalu menekan Kirim. | Ulasan tampil pada profil Penyedia Jasa dan skor rata-rata rating diperbarui. |

### 3.3 Diagram use case
Diagram use case: lihat `docs/gambar/usecase.png`.

Daftar Use Case:
- `UC-01` Memverifikasi Akun Mahasiswa (Aktor: Penyedia Jasa, Pemesan, Sistem Validasi Identitas Kampus)
- `UC-02` Membuka Slot Perjalanan Jastip (Aktor: Penyedia Jasa)
- `UC-03` Mengonfirmasi Ketersediaan Barang (Aktor: Penyedia Jasa)
- `UC-04` Mengajukan Pesanan Titipan (Aktor: Pemesan)
- `UC-05` Memperbarui & Melacak Status Barang (Aktor: Penyedia Jasa, Pemesan, Penjadwal Notifikasi)
- `UC-06` Menetapkan Titik Temu (COD) & Ulasan (Aktor: Pemesan)

### 3.4 Skenario use case

#### UC-01: Memverifikasi Akun Mahasiswa
- **No. Use Case:** UC-01
- **Aktor:** Penyedia Jasa, Pemesan, Sistem Validasi Identitas Kampus
- **Tujuan:** Memvalidasi identitas civitas akademika kampus agar pengguna dapat bertransaksi di dalam aplikasi.
- **Deskripsi:** Pengguna mendaftarkan akun menggunakan NIM dan email kampus yang divalidasi secara otomatis oleh Sistem Validasi Identitas Kampus melalui pengiriman dan pengecekan kode OTP.
- **Kondisi Awal:** Calon pengguna memiliki NIM aktif dan akses ke email resmi kampus.
- **Trigger:** Pengguna memilih menu 'Daftar Akun Baru' pada layar masuk.
- **Kebutuhan Terkait:** FR-01
- **Skenario Normal 1 ("Registrasi dan Verifikasi Email Kampus Berhasil"):**
  1. Aktor: Pengguna memasukkan nama lengkap, NIM, nomor ponsel, dan email resmi kampus.
  2. Sistem: Memeriksa kesesuaian format NIM dan domain email kampus, lalu mengirimkan kode OTP ke email tersebut.
  3. Aktor: Pengguna memasukkan kode OTP yang diterima.
  4. Sistem: Memvalidasi kode OTP dan mengaktifkan status akun sebagai Civitas Akademika Terverifikasi.
  - *Kondisi akhir:* Akun pengguna terdaftar otomatis dengan status terverifikasi dan dapat mengakses seluruh fitur utama.
- **Skenario Alternatif-1 ("Kirim Ulang Kode OTP Verifikasi"):**
  1. Aktor: Pengguna menekan tombol 'Kirim Ulang Kode OTP' karena batas waktu kode sebelumnya habis.
  2. Sistem: Sistem Validasi Identitas Kampus membangkitkan kode OTP baru dan mengirimkannya ke email kampus pengguna.
  - *Kondisi akhir:* Pengguna menerima kode OTP baru untuk menyelesaikan aktivasi otomatis.
- **Skenario Tidak Normal-1 ("Email Non-Kampus atau Kode OTP Tidak Valid"):**
  1. Aktor: Pengguna memasukkan alamat email publik non-kampus atau kode OTP yang salah.
  2. Sistem: Menolak proses pendaftaran dan menampilkan pesan peringatan agar menggunakan email kampus yang sah.
  - *Kondisi akhir:* Akun tidak dibuat dan pengguna tetap berada pada halaman pendaftaran.

#### UC-02: Membuka Slot Perjalanan Jastip
- **No. Use Case:** UC-02
- **Aktor:** Penyedia Jasa (Jastiper)
- **Tujuan:** Memublikasikan penawaran jasa titip beserta tujuan perjalanan dan batas kuota barang.
- **Deskripsi:** Penyedia Jasa membuat jadwal perjalanan baru agar Pemesan dapat mengajukan titipan barang.
- **Kondisi Awal:** Penyedia Jasa telah masuk ke aplikasi dengan akun terverifikasi.
- **Trigger:** Penyedia Jasa menekan tombol '+ Buka Slot' pada halaman beranda.
- **Kebutuhan Terkait:** FR-02
- **Skenario Normal 1 ("Publikasi Slot Perjalanan Baru"):**
  1. Aktor: Penyedia Jasa menekan tombol '+ Buka Slot'.
  2. Sistem: Menampilkan formulir pembukaan slot perjalanan.
  3. Aktor: Penyedia Jasa mengisi negara atau kota tujuan, batas waktu pemesanan, estimasi tanggal tiba di kampus, dan jumlah kuota maksimal.
  4. Sistem: Memvalidasi kelengkapan data, menyimpan jadwal slot, dan menampilkannya pada daftar slot aktif di beranda.
  - *Kondisi akhir:* Slot perjalanan berstatus Aktif dan dapat dilihat oleh seluruh Pemesan.
- **Skenario Alternatif-1 ("Mengubah Kuota atau Memperpanjang Batas Waktu Slot"):**
  1. Aktor: Penyedia Jasa membuka slot miliknya yang masih aktif dan menekan 'Ubah Slot'.
  2. Sistem: Menampilkan data slot saat ini.
  3. Aktor: Penyedia Jasa menambah kuota atau memperpanjang tanggal tutup selama belum melewati tanggal kepulangan.
  4. Sistem: Memperbarui informasi slot secara langsung.
  - *Kondisi akhir:* Informasi kuota dan jadwal pada slot perjalanan diperbarui.
- **Skenario Tidak Normal-1 ("Data Formulir Tidak Lengkap atau Kuota Nol"):**
  1. Aktor: Penyedia Jasa mengirimkan formulir dengan kolom tujuan kosong atau jumlah kuota kurang dari 1.
  2. Sistem: Membatalkan penyimpanan dan menyoroti kolom yang wajib diperbaiki.
  - *Kondisi akhir:* Slot perjalanan tidak dipublikasikan.

#### UC-03: Mengonfirmasi Ketersediaan Barang
- **No. Use Case:** UC-03
- **Aktor:** Penyedia Jasa (Jastiper)
- **Tujuan:** Memberikan kepastian kepada Pemesan apakah barang yang dititipkan tersedia di toko tujuan.
- **Deskripsi:** Penyedia Jasa memeriksa barang di lokasi tujuan dan memperbarui status ketersediaan stok.
- **Kondisi Awal:** Terdapat pesanan titipan berstatus 'Dipesan' pada slot milik Penyedia Jasa.
- **Trigger:** Penyedia Jasa membuka detail pesanan masuk saat berada di lokasi perbelanjaan.
- **Kebutuhan Terkait:** FR-04, FR-06
- **Skenario Normal 1 ("Konfirmasi Barang Tersedia"):**
  1. Aktor: Penyedia Jasa membuka rincian pesanan dan memeriksa kesesuaian barang serta harga di toko.
  2. Sistem: Menampilkan tombol aksi 'Konfirmasi Tersedia' dan 'Barang Habis'.
  3. Aktor: Penyedia Jasa menekan tombol 'Konfirmasi Tersedia'.
  4. Sistem: Memperbarui status stok menjadi 'Tersedia' dan mengirimkan notifikasi kepada Pemesan.
  - *Kondisi akhir:* Pesanan berstatus 'Stok Tersedia' dan siap dibeli oleh Penyedia Jasa.
- **Skenario Alternatif-1 ("Konfirmasi Harga Berbeda Sebelum Pembelian"):**
  1. Aktor: Penyedia Jasa menemukan harga toko sedikit berbeda dari estimasi awal dan mencantumkan harga aktual pada kolom catatan konfirmasi.
  2. Sistem: Mengirimkan pemberitahuan penyesuaian harga kepada Pemesan.
  3. Aktor: Pemesan menyetujui harga aktual melalui tombol konfirmasi.
  4. Sistem: Mengunci status pesanan sebagai 'Stok Tersedia'.
  - *Kondisi akhir:* Pesanan dilanjutkan dengan kesepakatan harga yang telah diperbarui.
- **Skenario Tidak Normal-1 ("Barang Habis (Out of Stock) di Toko"):**
  1. Aktor: Penyedia Jasa menekan tombol 'Barang Habis / Tidak Tersedia' dan memilih alasan stok kosong.
  2. Sistem: Membatalkan item pesanan tersebut, mengembalikan 1 kuota ke slot perjalanan, dan mengirim notifikasi ke Pemesan.
  - *Kondisi akhir:* Pesanan dibatalkan karena stok habis dan kuota slot kembali tersedia.

#### UC-04: Mengajukan Pesanan Titipan
- **No. Use Case:** UC-04
- **Aktor:** Pemesan (Klien Jastip)
- **Tujuan:** Mendaftarkan permintaan titipan barang secara terperinci pada slot perjalanan yang tersedia.
- **Deskripsi:** Pemesan memilih slot perjalanan aktif dan mengisi formulir rincian barang yang ingin dititipkan.
- **Kondisi Awal:** Pemesan telah masuk ke akun terverifikasi dan terdapat slot perjalanan berstatus Aktif dengan sisa kuota lebih dari 0.
- **Trigger:** Pemesan menekan tombol 'Titip Barang' pada salah satu kartu slot perjalanan.
- **Kebutuhan Terkait:** FR-03, FR-07
- **Skenario Normal 1 ("Pengajuan Pesanan Titipan Berhasil"):**
  1. Aktor: Pemesan memilih slot perjalanan yang diinginkan dan menekan 'Titip Barang'.
  2. Sistem: Menampilkan formulir pemesanan barang.
  3. Aktor: Pemesan mengisi nama barang, deskripsi, estimasi harga, mengunggah foto referensi, catatan khusus, dan memilih titik COD kampus.
  4. Sistem: Memvalidasi data, menyimpan pesanan dengan status 'Dipesan', mengurangi sisa kuota slot sebanyak 1, dan memberi notifikasi ke Penyedia Jasa.
  - *Kondisi akhir:* Pesanan tercatat di sistem dan muncul pada daftar pesanan masuk Penyedia Jasa.
- **Skenario Alternatif-1 ("Mengubah Catatan Pesanan Sebelum Stok Dikonfirmasi"):**
  1. Aktor: Pemesan membuka pesanan yang masih berstatus 'Dipesan' dan menekan 'Ubah Catatan'.
  2. Sistem: Membuka kolom catatan khusus untuk disunting.
  3. Aktor: Pemesan menyimpan perubahan catatan.
  4. Sistem: Memperbarui rincian catatan pada pesanan.
  - *Kondisi akhir:* Catatan khusus pesanan berhasil diperbarui sebelum proses pembelian.
- **Skenario Tidak Normal-1 ("Kuota Slot Habis Saat Pengajuan"):**
  1. Aktor: Pemesan menekan 'Kirim Pengajuan' tepat setelah sisa kuota terakhir diambil pengguna lain.
  2. Sistem: Menolak pengajuan dan menampilkan pesan 'Maaf, kuota slot perjalanan ini baru saja penuh'.
  - *Kondisi akhir:* Pesanan tidak dibuat dan Pemesan diarahkan kembali ke daftar slot aktif.

#### UC-05: Memperbarui & Melacak Status Barang
- **No. Use Case:** UC-05
- **Aktor:** Penyedia Jasa, Pemesan, Penjadwal Notifikasi
- **Tujuan:** Memantau perkembangan posisi dan status pembelian barang secara real-time hingga siap serah terima.
- **Deskripsi:** Penyedia Jasa memperbarui tahapan status barang dan sistem mengirimkan notifikasi otomatis kepada Pemesan.
- **Kondisi Awal:** Pesanan telah berstatus 'Stok Tersedia'.
- **Trigger:** Penyedia Jasa memperbarui status pesanan atau Penjadwal Notifikasi mendeteksi perubahan jadwal.
- **Kebutuhan Terkait:** FR-05, FR-06
- **Skenario Normal 1 ("Pembaruan Status Pelacakan Real-Time"):**
  1. Aktor: Penyedia Jasa membuka pesanan dan memilih status berikutnya ('Dibeli', 'Dalam Pengiriman', atau 'Siap Ambil / COD Kampus').
  2. Sistem: Menyimpan perubahan status beserta stempel waktu (timestamp).
  3. Aktor: Pemesan membuka halaman detail pesanan.
  4. Sistem: Menampilkan linimasa status terbaru dan mengirimkan notifikasi push ke perangkat Pemesan.
  - *Kondisi akhir:* Status pesanan terbaru tampil secara real-time di layar Pemesan dan notifikasi terkirim.
- **Skenario Alternatif-1 ("Pengingat Otomatis Jadwal Pembelian oleh Penjadwal"):**
  1. Aktor: Penjadwal Notifikasi mendeteksi waktu H-1 sebelum penutupan slot perjalanan.
  2. Sistem: Mengirimkan notifikasi pengingat otomatis kepada Penyedia Jasa dan Pemesan.
  - *Kondisi akhir:* Pengguna menerima pengingat jadwal tepat waktu.
- **Skenario Tidak Normal-1 ("Koneksi Internet Terputus Saat Memperbarui Status"):**
  1. Aktor: Penyedia Jasa menekan tombol pembaruan status saat jaringan seluler terputus.
  2. Sistem: Menampilkan pesan 'Gagal memperbarui status, periksa koneksi internet Anda' dan mempertahankan status sebelumnya.
  - *Kondisi akhir:* Status pesanan tidak berubah hingga koneksi pulih dan aksi diulang.

#### UC-06: Menetapkan Titik Temu (COD) & Ulasan
- **No. Use Case:** UC-06
- **Aktor:** Pemesan (Klien Jastip)
- **Tujuan:** Menyelesaikan serah terima barang di titik temu kampus yang akurat serta memberikan penilaian layanan.
- **Deskripsi:** Pemesan memastikan titik COD kampus, mengonfirmasi penerimaan barang, dan memberikan rating kepada Penyedia Jasa.
- **Kondisi Awal:** Pesanan telah berstatus 'Siap Ambil / COD Kampus'.
- **Trigger:** Pemesan dan Penyedia Jasa melakukan serah terima barang di lokasi COD kampus.
- **Kebutuhan Terkait:** FR-07, FR-08
- **Skenario Normal 1 ("Konfirmasi Penerimaan COD dan Pemberian Rating"):**
  1. Aktor: Pemesan memeriksa fisik barang di titik COD kampus yang telah ditetapkan dan menekan tombol 'Konfirmasi Terima Barang'.
  2. Sistem: Mengubah status pesanan menjadi 'Selesai' dan menampilkan formulir penilaian.
  3. Aktor: Pemesan memilih skor bintang (1–5) dan menuliskan ulasan singkat, lalu menekan 'Kirim Ulasan'.
  4. Sistem: Menyimpan ulasan dan memperbarui rata-rata rating pada profil Penyedia Jasa.
  - *Kondisi akhir:* Transaksi selesai dan rating Penyedia Jasa diperbarui.
- **Skenario Alternatif-1 ("Perubahan Lokasi Titik COD di Area Kampus"):**
  1. Aktor: Pemesan mengajukan perubahan titik COD kampus (misalnya dari Kantin ke Perpustakaan Pusat) sebelum barang tiba.
  2. Sistem: Mengirimkan permintaan perubahan lokasi kepada Penyedia Jasa untuk disetujui.
  - *Kondisi akhir:* Titik COD kampus diperbarui sesuai kesepakatan baru.
- **Skenario Tidak Normal-1 ("Pemesan Belum Melakukan Konfirmasi Penerimaan"):**
  1. Aktor: Pemesan mencoba mengakses halaman ulasan sebelum menekan tombol 'Konfirmasi Terima Barang'.
  2. Sistem: Menahan akses ulasan dan meminta konfirmasi serah terima barang terlebih dahulu.
  - *Kondisi akhir:* Ulasan belum dapat dikirimkan hingga status pesanan menjadi 'Selesai'.

---

## Bab 4 Kebutuhan Non-Fungsional

| ID | Kategori | Pernyataan terukur | Prioritas | Sumber | AC |
| :--- | :--- | :--- | :--- | :--- | :--- |
| NFR-01 | Keamanan | Sistem harus membatasi akses pendaftaran dan transaksi hanya bagi pengguna yang memiliki NIM dan alamat email resmi kampus terverifikasi serta mengenkripsi data kontak sesuai UU No. 27 Tahun 2022. | Must | UR-01 | AC-N01.1 |
| NFR-02 | Kemudahan | Pemesan baru harus dapat menyelesaikan pengajuan pesanan titipan pertama dalam maksimal 3 langkah utama dan waktu tidak lebih dari 3 menit tanpa panduan manual. | Must | UR-03 | AC-N02.1 |
| NFR-03 | Kinerja | Sistem harus menampilkan pembaruan status barang titipan pada layar pelacakan dan mengirimkan notifikasi instan dalam waktu maksimal 5 detik setelah status diubah oleh Penyedia Jasa. | Must | UR-05, UR-06 | AC-N03.1 |
| NFR-04 | Keandalan | Sistem harus menjaga ketersediaan layanan minimal 99% selama jam operasional harian (07.00–22.00 WIB) dan mencegah duplikasi pengurangan kuota saat dua pemesan mengajukan titipan bersamaan. | Should | UR-02, UR-03 | AC-N04.1 |
| NFR-05 | Portabilitas | Antarmuka aplikasi harus tampil secara responsif tanpa terpotong pada layar ponsel pintar dengan lebar minimal 360 piksel maupun peramban desktop. | Should | UR-03 | AC-N05.1 |

---

## Bab 5 Antarmuka Eksternal

### 5.1 Antarmuka pengguna (wireframe)
Wireframe layar utama: lihat `docs/gambar/wireframe.png`.

| Layar | Use case | Isi utama |
| :--- | :--- | :--- |
| Layar 1: Beranda & Daftar Slot Jastip | UC-02, UC-04 | Bilah pencarian destinasi/barang, tombol "+ Buka Slot", daftar kartu slot perjalanan aktif (kota/negara tujuan, nama dan NIM terverifikasi jastiper, skor rating, sisa kuota, batas waktu), serta tombol "Titip Barang". |
| Layar 2: Formulir Pengajuan Titip Barang | UC-04, UC-06 | Kolom input nama & deskripsi barang, estimasi harga (Rp), unggah foto referensi barang, catatan khusus (varian/ukuran), pilihan dropdown titik temu COD kampus, dan tombol "Kirim Pengajuan Titipan". |
| Layar 3: Detail & Pelacakan Status Barang | UC-03, UC-05, UC-06 | Indikator konfirmasi ketersediaan stok dari jastiper, linimasa pelacakan status real-time (Dipesan hingga Siap Ambil / COD Kampus), detail lokasi serta jadwal COD kampus, tombol "Konfirmasi Terima", dan tombol "Beri Ulasan". |

### 5.2 Sistem lain yang terhubung

| Sistem | Data yang dipertukarkan | Arah |
| :--- | :--- | :--- |
| Layanan Email Institusi Kampus (SMTP) | Kode OTP verifikasi akun mahasiswa baru dan pemberitahuan aktivasi akun | Keluar |
| Layanan Push Notification (Firebase Cloud Messaging) | Notifikasi perubahan status barang, konfirmasi stok, dan pengingat jadwal slot perjalanan | Keluar |

---

## Bab 6 Lampiran

### 6.1 Ringkasan elisitasi

| Teknik | Narasumber | Tanggal | Temuan utama | Bukti (artefak) |
| :--- | :--- | :--- | :--- | :--- |
| Kuesioner Online (Google Form) | Mahasiswa pengguna dan penyedia jastip di lingkungan kampus | November 2026 | Mayoritas responden berperan sebagai pemesan dengan frekuensi 1–4 kali; kendala utama meliputi salah catat pesanan, ketidakjelasan status barang, dan lambat respons chat; 100% responden menyetujui perlunya aplikasi jastip kampus. | https://docs.google.com/spreadsheets/d/1G-xz0oug5_WNVYu_0QICOBX1aqmgbGempERLZDah9JA/edit?usp=sharing |
| Wawancara Langsung | Mahasiswa Program Studi Kimia (Azka) | November 2026 | Sering menitip snack/barang luar negeri; membutuhkan katalog terpusat, sistem rating untuk menilai kepercayaan jastiper, serta fitur pelacakan paket. | - |
| Wawancara Langsung | Mahasiswa Program Studi Ilmu Komputer (M. Rifat Fathi Raihan) | November 2026 | Memilih jastip karena selisih harga lebih murah dibanding ritel lokal kena pajak; pernah mengalami barang habis stok dan paket salah kirim ke alamat tetangga sehingga membutuhkan update stok real-time dan titik COD yang presisi. | - |

### 6.2 Matriks ketertelusuran

| Kebutuhan pengguna (M2) | Kebutuhan sistem | Use case | Acceptance criteria | Hasil uji (diisi di M4) |
| :--- | :--- | :--- | :--- | :--- |
| UR-01 Verifikasi identitas mahasiswa kampus & kepatuhan UU PDP | FR-01, NFR-01 | UC-01 | AC-01.1, AC-01.2, AC-N01.1 | |
| UR-02 Pembukaan slot perjalanan, destinasi, dan kuota jastip | FR-02, NFR-04 | UC-02 | AC-02.1, AC-02.2, AC-N04.1 | |
| UR-03 Formulir pemesanan barang terstruktur (deskripsi, harga, foto, catatan) | FR-03, NFR-02, NFR-05 | UC-04 | AC-04.1, AC-04.2, AC-N02.1, AC-N05.1 | |
| UR-04 Konfirmasi ketersediaan stok barang langsung oleh jastiper | FR-04 | UC-03 | AC-03.1, AC-03.2 | |
| UR-05 Pelacakan status barang titipan secara real-time | FR-05, NFR-03 | UC-05 | AC-05.1, AC-N03.1 | |
| UR-06 Notifikasi otomatis perubahan status dan pengingat jadwal | FR-06, NFR-03 | UC-05 | AC-05.2, AC-N03.1 | |
| UR-07 Penetapan titik temu serah terima (COD) di area kampus | FR-07 | UC-04, UC-06 | AC-06.1 | |
| UR-08 Penilaian (rating) dan ulasan kepercayaan jastiper | FR-08 | UC-06 | AC-06.2 | |

### 6.3 Riwayat revisi

| Versi | Tanggal | Perubahan | Alasan atau temuan penyebab | Oleh |
| :--- | :--- | :--- | :--- | :--- |
| 1.0 | 1 Desember 2026 | Versi pertama untuk M3 | - | Kelompok 8 (Rubens, Rasya, M. Hafizh) |

### 6.4 Pernyataan penggunaan AI
Dalam penyusunan dokumen Spesifikasi Kebutuhan Perangkat Lunak (SRS) ini, Kelompok 8 menggunakan asisten AI berbasis Large Language Model (Gemini) untuk membantu merapikan struktur kalimat kebutuhan pada Bab 3 dan Bab 4 agar sesuai dengan pola sintaksis EARS, memeriksa konsistensi penomoran antarbagian (UR, FR, NFR, UC, dan AC), serta membantu memvisualisasikan rancangan diagram use case pada Subbab 3.3 dan wireframe antarmuka pada Subbab 5.1 berdasarkan data hasil elisitasi kelompok. Seluruh fakta permasalahan, angka temuan kuesioner dan wawancara narasumber, serta ruang lingkup proyek berasal sepenuhnya dari kegiatan elisitasi lapangan yang dilakukan oleh Kelompok 8 tanpa rekayasa AI.