# Catatan asumsi baru: UC-03 Mengonfirmasi Ketersediaan Barang

Berkas ini berisi asumsi yang muncul saat membangun UC-03, dipisahkan agar mudah dipindahkan ke `docs/asumsi-ai.md`.

## Cara memindahkan

1. Ganti baris **A-18** di `docs/asumsi-ai.md` dengan baris A-18 di bawah ini. Isinya diperbarui untuk mencakup ORD-109.
2. Tambahkan baris **A-42** sampai **A-49** di bagian akhir tabel `docs/asumsi-ai.md`.

## Baris pembaruan

| No | Asumsi AI | Kebutuhan terkait | Penyebab di SRS | Tindak lanjut di M5 |
| :--- | :--- | :--- | :--- | :--- |
| A-18 | AC memakai kode ORD-101 untuk kondisi yang berbeda (Dipesan, Stok Tersedia, Siap Ambil, Selesai). Data uji memakai ORD-101 sampai ORD-109, dengan satu kode untuk setiap kondisi. | AC-03.1, AC-03.2, AC-05.1, AC-05.2, AC-06.2, UC-03 Alt-1 | Ambigu | Beri kode uji terpisah untuk setiap AC di SRS v2.0. |

## Asumsi baru (A-42 sampai A-49)

| No | Asumsi AI | Kebutuhan terkait | Penyebab di SRS | Tindak lanjut di M5 |
| :--- | :--- | :--- | :--- | :--- |
| A-42 | Daftar pesanan berada di `/pesanan` dengan dua bagian: pesanan masuk untuk Penyedia Jasa dan pesanan saya untuk Pemesan. SRS tidak menyebut cara Penyedia dan Pemesan sampai ke detail pesanan. | UC-03 (trigger), Layar 3 | Tidak lengkap | Tetapkan pintu masuk ke detail pesanan di Layar 3 SRS v2.0. |
| A-43 | Penyedia Jasa mengonfirmasi dari halaman detail pesanan dengan tiga tombol: Konfirmasi Tersedia, Kirim Harga Aktual, dan Barang Habis / Tidak Tersedia. Tombol Kirim Harga Aktual ditambahkan karena SRS tidak menyebut cara mengirim harga aktual pada Alt-1. | UC-03, AC-03.1, AC-03.2 | Tidak lengkap | Tambahkan langkah pengiriman harga aktual di UC-03 Alt-1. |
| A-44 | Pesanan Dipesan yang sudah berisi catatan konfirmasi berarti menunggu persetujuan Pemesan. Tidak ada status baru untuk kondisi itu. Persetujuan tidak mengirim notifikasi kepada Penyedia, karena SRS tidak menyebutnya. Penolakan harga oleh Pemesan tidak diatur. | UC-03 Alt-1 | Tidak diatur | Tetapkan status untuk menunggu persetujuan dan aksi penolakan harga di SRS v2.0. |
| A-45 | Alasan barang habis berupa teks bebas, sesuai AC-03.2 ("alasan singkat"). UC-03 menulis "memilih alasan stok kosong", yang menyiratkan daftar pilihan. | UC-03 Tidak Normal-1, AC-03.2 | Bertentangan | Samakan menjadi teks bebas atau daftar pilihan di UC-03. |
| A-46 | Notifikasi push dicatat di `notifikasi_terkirim` beserta waktu kirim, lalu dicetak ke konsol. FCM belum disambungkan. Waktu kirim dicatat sebagai bukti batas 10 detik di FR-06. | FR-06, UC-03, NFR-03 | Tidak diatur | Sambungkan FCM dan ukur waktu kirim terhadap batas yang diputuskan (5 atau 10 detik). |
| A-47 | Halaman detail pesanan memuat ulang data setiap 5 detik (`router.refresh`), agar status tampil di layar Pemesan dalam batas 5 detik. Ini hanya perkiraan; pengujian waktu nyata di browser belum dilakukan. | FR-04, AC-03.1 | Tidak diatur | Tetapkan mekanisme pembaruan real-time (polling atau push) di NFR-03. |
| A-48 | Data uji UC-03 memakai pesanan terpisah untuk setiap kondisi: ORD-101 untuk AC-03.1, ORD-102 untuk AC-03.2, dan ORD-109 untuk Alt-1. Kuota slot Seoul dinaikkan menjadi 6 agar sisa kuotanya tetap 1 setelah ORD-109 ditambahkan. | AC-03.1, AC-03.2, UC-03 Alt-1 | Ambigu | Beri setiap AC pesanan uji sendiri di SRS v2.0. |
| A-49 | Pemesan tidak dapat membatalkan pesanannya sendiri. SRS tidak mengatur pembatalan oleh Pemesan, dan UC-03 hanya mengatur pembatalan oleh Penyedia karena barang habis. | UC-03, UC-04 | Tidak diatur | Tetapkan apakah dan kapan Pemesan boleh membatalkan pesanan. |
