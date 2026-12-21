import type Database from "better-sqlite3";
import { waktuWib } from "./waktu";

/**
 * Pencatatan notifikasi push (FR-06, NFR-03, A-15).
 * FCM (Bab 5.2) belum disambungkan, jadi pengiriman hanya ditulis ke konsol server (A-45).
 * Jangan dipakai di produksi.
 */

export type JenisNotifikasi =
  | "Konfirmasi stok"
  | "Penyesuaian harga"
  | "Pembatalan stok habis"
  | "Pesanan baru"
  | "Perubahan status"
  | "Pengingat jadwal"
  | "Permintaan ubah COD";

/**
 * Mengirim push ke semua perangkat penerima dan mencatatnya satu baris per notifikasi.
 * Penerima tanpa perangkat tidak dikirimi apa pun dan tidak dicatat (A-45); statusnya
 * tetap terlihat di aplikasi. Dipanggil di dalam transaksi pemanggil agar perubahan status
 * dan catatan notifikasi tersimpan bersama. Mengembalikan true jika notifikasi dikirim.
 */
export function kirimNotifikasi(
  db: Database.Database,
  notif: { penerimaId: number; jenis: JenisNotifikasi; pesananId: number; isi: string },
  sekarang: Date = new Date(),
): boolean {
  const perangkat = db
    .prepare("SELECT token_push FROM perangkat_pengguna WHERE pengguna_id = ?")
    .all(notif.penerimaId) as { token_push: string }[];

  if (perangkat.length === 0) {
    console.log(`[PUSH] Pengguna ${notif.penerimaId} tidak punya perangkat; "${notif.jenis}" tidak dikirim.`);
    return false;
  }

  db.prepare(
    `INSERT INTO notifikasi_terkirim (penerima_id, jenis, pesanan_id, slot_id, isi, waktu_kirim)
     VALUES (@penerima, @jenis, @pesanan, NULL, @isi, @waktu)`,
  ).run({ penerima: notif.penerimaId, jenis: notif.jenis, pesanan: notif.pesananId, isi: notif.isi, waktu: waktuWib(sekarang) });

  console.log(`[PUSH] ${notif.jenis} ke pengguna ${notif.penerimaId} (${perangkat.length} perangkat): ${notif.isi}`);
  return true;
}
