/** Pesan yang tampil saat koneksi terputus saat memperbarui status (UC-05 Tidak Normal-1). */
export const PESAN_KONEKSI_TERPUTUS = "Gagal memperbarui status, periksa koneksi internet Anda";

/**
 * Menjalankan aksi server dan mengubah kegagalan (koneksi putus, respons tidak sampai) menjadi hasil galat.
 * Status di server tidak berubah jika transaksi belum selesai. Permintaan ulang aman karena pembaruan bersifat idempoten.
 */
export async function jalankanAksiJaringan<S>(aksi: () => Promise<S>, saatGagal: () => S): Promise<S> {
  try {
    return await aksi();
  } catch {
    return saatGagal();
  }
}
