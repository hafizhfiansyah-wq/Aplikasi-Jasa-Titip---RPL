import type Database from "better-sqlite3";
import { waktuWib } from "./waktu";

/**
 * Notifikasi (FR-06, A-15). Setiap notifikasi yang dikirim dicatat di notifikasi_terkirim
 * beserta waktu kirim, agar waktu pengiriman bisa dibuktikan.
 */

export type JenisNotifikasi =
  | "Konfirmasi stok"
  | "Penyesuaian harga"
  | "Pembatalan stok habis"
  | "Pesanan baru"
  | "Perubahan status"
  | "Pengingat jadwal"
  | "Permintaan ubah COD";

export type KirimPush = (penerimaId: number, isi: string) => void;

/** Pengiriman push untuk kerangka lokal: dicetak ke konsol. FCM belum disambungkan (A-46). */
export const kirimPushLokal: KirimPush = (penerimaId, isi) => {
  console.log(`[PUSH] Untuk pengguna ${penerimaId}: ${isi}`);
};

export type NotifikasiTerkirim = { penerimaId: number; isi: string };

/** Mencatat satu notifikasi. Dipanggil di dalam transaksi perubahan status. */
export function catatNotifikasi(
  db: Database.Database,
  opsi: {
    penerimaId: number;
    jenis: JenisNotifikasi;
    pesananId?: number;
    slotId?: number;
    isi: string;
    sekarang: Date;
  },
): NotifikasiTerkirim {
  db.prepare(`INSERT INTO notifikasi_terkirim (penerima_id, jenis, pesanan_id, slot_id, isi, waktu_kirim)
              VALUES (?, ?, ?, ?, ?, ?)`)
    .run(opsi.penerimaId, opsi.jenis, opsi.pesananId ?? null, opsi.slotId ?? null, opsi.isi, waktuWib(opsi.sekarang));
  return { penerimaId: opsi.penerimaId, isi: opsi.isi };
}
