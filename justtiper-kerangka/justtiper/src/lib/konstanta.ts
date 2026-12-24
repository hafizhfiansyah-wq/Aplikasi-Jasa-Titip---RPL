/** Konstanta yang dipakai server dan klien. Tidak boleh mengimpor modul server (crypto, fs, db). */

/** Titik COD resmi di area kampus (FR-07). */
export const TITIK_COD = ["Perpustakaan Pusat", "Kantin Utama", "Gerbang Utama", "Gedung Kuliah"] as const;

/** Ukuran maksimal foto referensi: 5 MB (A-50). */
export const MAKS_FOTO_BYTE = 5 * 1024 * 1024;

/** Status pesanan yang dipakai di server dan klien. */
export const STATUS_DIPESAN = "Dipesan";
export const STATUS_SELESAI = "Selesai";
export const STATUS_DIBATALKAN = "Dibatalkan (Stok Habis)";

/**
 * Tahap yang diperbarui Penyedia Jasa di UC-05, berurutan (A-64).
 * "Selesai" dilakukan Pemesan lewat UC-06, jadi tidak termasuk di sini.
 */
export const URUTAN_TAHAP_PELACAKAN = ["Stok Tersedia", "Dibeli", "Dalam Pengiriman", "Siap Ambil / COD Kampus"] as const;

/** Tahap berikutnya setelah status ini, atau null jika tidak ada tahap berikutnya di UC-05. */
export function statusBerikutnya(status: string): string | null {
  const i = URUTAN_TAHAP_PELACAKAN.indexOf(status as (typeof URUTAN_TAHAP_PELACAKAN)[number]);
  if (i < 0 || i >= URUTAN_TAHAP_PELACAKAN.length - 1) return null;
  return URUTAN_TAHAP_PELACAKAN[i + 1];
}

/** Tahap terakhir sebelum konfirmasi penerimaan oleh Pemesan (UC-06). */
export const STATUS_SIAP_AMBIL = "Siap Ambil / COD Kampus";
