# Asumsi AI — JustTIPer (Kelompok 8)

Repositori: `hafizhfiansyah-wq/Aplikasi-Jasa-Titip---RPL`
Diperbarui: 17 Desember 2026, dari tahap model data (`docs/model-data.md`).

| No | Asumsi AI | Kebutuhan terkait | Penyebab di SRS | Tindak lanjut di M5 |
| :--- | :--- | :--- | :--- | :--- |
| A-01 | Cara masuk setelah akun dibuat memakai kode OTP ke email kampus, tanpa kata sandi. Sesi masuk tidak dimodelkan. | UC-01, FR-01 | Tidak diatur | Tetapkan cara masuk di UC-01 atau di FR baru. |
| A-02 | Satu NIM dan satu email kampus hanya boleh dipakai satu akun. | FR-01, AC-01.1 | Tidak diatur | Tambahkan aturan keunikan NIM dan email di FR-01. |
| A-03 | Akun hanya dibuat setelah OTP valid. Data pendaftaran disimpan sementara dan dihapus setelah berhasil. | UC-01, AC-01.1 | Tidak lengkap | Tambahkan catatan di UC-01 bahwa data sementara tidak menjadi akun. |
| A-04 | Nama lengkap dan nomor ponsel disimpan sebagai data pendaftaran, meski FR-01 tidak menyebutnya. Kode OTP disimpan dalam bentuk hash dan berlaku 10 menit sebagai nilai awal. | UC-01, FR-01, NFR-01 | Tidak lengkap | Masukkan nama dan nomor ponsel ke FR-01. Tetapkan masa berlaku OTP. |
| A-05 | Penyedia dan Pemesan adalah peran menurut transaksi, bukan atribut akun. Satu akun boleh menjadi keduanya, dan tidak ada larangan memesan di slot sendiri. | UC-02, UC-04, Bab 1.3 | Tidak diatur | Tegaskan di Bab 2.2 apakah satu akun boleh memiliki dua peran. |
| A-06 | "Tanggal kepulangan" di UC-02 Alt-1 sama dengan estimasi tanggal tiba di FR-02. Batas tutup berlaku sampai akhir hari, dan semua waktu dicatat dalam WIB. | FR-02, UC-02, NFR-04 | Bertentangan | Samakan istilah di UC-02. Tetapkan jam batas tutup di FR-02. |
| A-07 | Slot berstatus Aktif sejak dibuat. Slot tidak bisa dipesan jika sisa kuota 0 atau batas tutup sudah lewat, tanpa status tutup terpisah. Sisa kuota disimpan dan diubah secara atomik. | FR-02, FR-03, AC-02.2, AC-04.2, NFR-04 | Tidak diatur | Tambahkan aturan penutupan otomatis di FR-02. Tambahkan kriteria anti-duplikasi kuota di AC-N04.1. |
| A-08 | Satu pesanan (satu formulir, satu barang) mengurangi kuota 1 unit. | FR-03, AC-04.1 | Ambigu | Tegaskan satuan kuota di FR-03. |
| A-09 | Setiap pesanan menyimpan satu foto referensi berformat JPG, disimpan sebagai berkas. Wajib atau opsional belum diputuskan. | FR-03, AC-04.1 | Tidak lengkap | Putuskan wajib atau opsional, dan tetapkan batas ukuran foto. |
| A-10 | Status pesanan berurutan: Dipesan, Stok Tersedia, Dibeli, Dalam Pengiriman, Siap Ambil / COD Kampus, Selesai. Dari Dipesan, status bisa langsung menjadi Dibatalkan (Stok Habis). Nama yang dipakai: "Stok Tersedia" dan "Selesai". | FR-04, FR-05, UC-03, UC-06, AC-03.1, AC-06.2 | Bertentangan | Seragamkan nama status di FR-04, FR-05, UC-03, dan AC-06.2. |
| A-11 | Harga aktual (UC-03 Alt-1) disimpan sebagai teks di catatan konfirmasi. Persetujuan Pemesan tercatat sebagai perubahan status ke Stok Tersedia. Alasan pembatalan disimpan sebagai teks pada pesanan. | UC-03, AC-03.2 | Tidak lengkap | Tambahkan FR untuk persetujuan harga oleh Pemesan. |
| A-12 | Jadwal serah terima COD disimpan sebagai satu kolom opsional. Sumber nilainya dan pihak yang mengisinya belum diatur. | FR-07, Bab 5.1 (Layar 3) | Ambigu | Tetapkan siapa mengisi jadwal dan kapan. |
| A-13 | Ulasan hanya untuk pesanan Selesai, satu per pesanan, dengan bintang dan teks wajib. Rata-rata rating dihitung, tidak disimpan. | FR-08, UC-06, AC-06.2 | Tidak diatur | Tetapkan jumlah ulasan dan apakah ulasan boleh diubah di FR-08. |
| A-14 | Riwayat status menyimpan status dan waktu tiap perubahan. Pelaku perubahan tidak disimpan. | AC-05.1, UC-05 | Tidak diatur | Tidak perlu diubah, kecuali kelompok membutuhkan jejak audit. |
| A-15 | Satu pengguna boleh punya banyak perangkat push. Setiap notifikasi push dicatat dengan jenis, penerima, dan waktu kirim, untuk membuktikan NFR-03 dan AC-05.2 serta mencegah pengingat berulang. Tidak ada kotak masuk notifikasi di aplikasi. | FR-06, NFR-03, AC-05.2, Bab 5.2 | Tidak diatur | Tambahkan aturan satu pengingat per slot per penerima, dan cara mengukur waktu, di AC-N03.1. |
