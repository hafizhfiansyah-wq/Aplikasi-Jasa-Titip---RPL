# Catatan asumsi baru: UC-05 Memperbarui & Melacak Status Barang

Berkas ini berisi asumsi yang muncul saat membangun UC-05, dipisahkan dari folder kode.

## Cara memindahkan

Tambahkan baris A-61 sampai A-70 di bagian akhir tabel `docs/asumsi-ai.md`. Tidak ada baris lama yang perlu diganti.

## Asumsi baru (A-61 sampai A-70)

| No | Asumsi AI | Kebutuhan terkait | Penyebab di SRS | Tindak lanjut di M5 |
| :--- | :--- | :--- | :--- | :--- |
| A-61 | Penjadwal Notifikasi berjalan sebagai proses terpisah (`npm run penjadwal`) yang memeriksa setiap 60 detik. Penjadwal tidak tertanam di server web. | UC-05 Alt-1, FR-06 | Tidak diatur | Tetapkan cara deployment penjadwal di SRS v2.0 atau di `teknologi.md`. |
| A-62 | Pengingat H-1 dikirim saat tanggal WIB sama dengan batas tutup dikurangi 1 hari. Penyedia Jasa diingatkan sekali per slot. Pemesan diingatkan sekali per pesanan aktif (Dipesan atau tahap pelacakan). Pesanan Selesai atau Dibatalkan dilewati. Setiap pengingat dicatat di `notifikasi_terkirim` dan diperiksa agar tidak ganda. | UC-05 Alt-1, FR-06 | Ambigu | Tegaskan jam pengiriman pengingat H-1 dan penerimanya di UC-05 SRS v2.0. |
| A-63 | Pemicu kedua UC-05 ("Penjadwal Notifikasi mendeteksi perubahan jadwal") tidak memiliki skenario. Perpanjangan batas tutup oleh UC-02 Alt-1 tidak memicu notifikasi. | UC-05 (trigger), UC-02 Alt-1 | Tidak lengkap | Tambahkan skenario perubahan jadwal di UC-05 SRS v2.0, jika diperlukan. |
| A-64 | Penyedia Jasa memajukan status satu tahap per perubahan dalam urutan Stok Tersedia, Dibeli, Dalam Pengiriman, Siap Ambil / COD Kampus. Lompat tahap ditolak. Status Selesai dilakukan Pemesan lewat UC-06. | UC-05 Normal 1, FR-05, A-10 | Tidak lengkap | Samakan batas UC-05 dan UC-06, dan tegaskan urutan tahap di FR-05 SRS v2.0. |
| A-65 | Pembaruan status aman diulang. Permintaan yang sudah berhasil dilaporkan sebagai sudah diperbarui, tanpa riwayat atau notifikasi ganda. Status awal dalam permintaan harus cocok dengan status di server. Jika tidak cocok, permintaan ditolak dan pengguna diminta memuat ulang. | UC-05 Tidak Normal-1, NFR-04 | Tidak diatur | Tetapkan perilaku pembaruan ulang di UC-05 Tidak Normal-1 SRS v2.0. |
| A-66 | Formulir pembaruan status memakai pembungkus sisi klien agar galat koneksi dapat ditangani. Akibatnya pembaruan status membutuhkan JavaScript aktif. Tanpa JavaScript, formulir tidak dapat dikirim. | UC-05 Tidak Normal-1 | Tidak diatur | Pertimbangkan dukungan tanpa JavaScript untuk pembaruan status. |
| A-67 | Linimasa pelacakan memakai `riwayat_status` (status dan waktu WIB). Linimasa tampil di layar Pemesan dan Penyedia Jasa. | FR-05, AC-05.1, Layar 3 | Tidak lengkap | Tetapkan tampilan linimasa di Layar 3 SRS v2.0. |
| A-68 | Notifikasi perubahan status dicatat dalam transaksi yang sama dengan perubahan status, lalu didorong setelah transaksi selesai. Tenggat 10 detik dibuktikan dari selisih waktu catat dan waktu perubahan. | FR-06, AC-05.2 | Tidak diatur | Ukur tenggat 10 detik dengan FCM sungguhan saat push disambungkan (A-46). |
| A-69 | Koneksi terputus dideteksi di klien. Setiap kegagalan pemanggilan aksi tampil sebagai "Gagal memperbarui status, periksa koneksi internet Anda". Kegagalan di server dibatalkan seluruhnya dan menampilkan pesan generik. Perilaku offline di browser belum diuji langsung. | UC-05 Tidak Normal-1 | Tidak diatur | Uji perilaku offline di browser nyata sebelum demo. |
| A-70 | Tanggal pengingat dan pembaruan memakai tanggal WIB dari jam server. Pengujian dapat mensimulasikan tanggal lewat `--anggap-sekarang`. | UC-05 Alt-1 | Tidak diatur | Tetapkan zona waktu dan cara uji waktu di SRS v2.0 (NFR-04). |
