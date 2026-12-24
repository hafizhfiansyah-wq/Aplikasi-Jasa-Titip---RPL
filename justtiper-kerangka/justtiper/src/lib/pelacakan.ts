import type Database from "better-sqlite3";
import { catatNotifikasi, kirimPushLokal, type KirimPush, type NotifikasiTerkirim } from "./notifikasi";
import { statusBerikutnya } from "./konstanta";
import { waktuWib } from "./waktu";

/**
 * UC-05 "Memperbarui & Melacak Status Barang" (FR-05, FR-06, AC-05.1, AC-05.2).
 * Penyedia Jasa memajukan status satu tahap. Setiap perubahan tercatat di linimasa dan memicu notifikasi.
 */

export type HasilPelacakan =
  | { ok: true; data: { statusBaru: string; waktu: string; sudahDiperbarui: boolean } }
  | { ok: false; galat: string; tidakDitemukan?: true };

function ambilWaktuRiwayat(db: Database.Database, pesananId: number, status: string): string {
  const baris = db
    .prepare("SELECT waktu FROM riwayat_status WHERE pesanan_id = ? AND status = ? ORDER BY id DESC LIMIT 1")
    .get(pesananId, status) as { waktu: string } | undefined;
  return baris?.waktu ?? "";
}

/**
 * Memajukan status dari `dariStatus` ke `keStatus`.
 *
 * Aman untuk diulang (Tidak Normal-1, A-65): jika permintaan yang sama sudah pernah berhasil,
 * misalnya karena respons hilang saat koneksi putus, permintaan kedua hanya dilaporkan sebagai sudah diperbarui.
 * Pembaruan memakai syarat status awal, sehingga dua permintaan bersamaan tidak mengubah status dua kali.
 */
export function majukanStatus(
  db: Database.Database,
  pesananId: number,
  penyediaId: number,
  dariStatus: string,
  keStatus: string,
  opsi: { sekarang?: Date; kirimPush?: KirimPush } = {},
): HasilPelacakan {
  const baris = db
    .prepare(`SELECT p.status, p.kode_pesanan, p.nama_barang, p.pemesan_id
              FROM pesanan_titipan p JOIN slot_perjalanan s ON s.id = p.slot_id
              WHERE p.id = ? AND s.penyedia_id = ?`)
    .get(pesananId, penyediaId) as
    | { status: string; kode_pesanan: string; nama_barang: string; pemesan_id: number }
    | undefined;
  if (!baris) return { ok: false, galat: "Pesanan tidak ditemukan.", tidakDitemukan: true };

  if (baris.status === keStatus && dariStatus !== keStatus) {
    return {
      ok: true,
      data: { statusBaru: keStatus, waktu: ambilWaktuRiwayat(db, pesananId, keStatus), sudahDiperbarui: true },
    };
  }
  if (baris.status !== dariStatus) {
    return { ok: false, galat: `Status pesanan sudah berubah menjadi "${baris.status}". Muat ulang halaman.` };
  }
  if (statusBerikutnya(dariStatus) !== keStatus) {
    return { ok: false, galat: "Status hanya dapat diubah ke tahap berikutnya." };
  }

  const sekarang = opsi.sekarang ?? new Date();
  const waktu = waktuWib(sekarang);
  // Disimpan dalam objek agar TypeScript tidak menyempitkan nilainya di dalam callback transaksi.
  const keadaan: { notifikasi: NotifikasiTerkirim | null } = { notifikasi: null };

  const berhasil = db.transaction(() => {
    const ubah = db
      .prepare("UPDATE pesanan_titipan SET status = ? WHERE id = ? AND status = ?")
      .run(keStatus, pesananId, dariStatus);
    if (ubah.changes !== 1) return false;
    db.prepare("INSERT INTO riwayat_status (pesanan_id, status, waktu) VALUES (?, ?, ?)").run(pesananId, keStatus, waktu);
    keadaan.notifikasi = catatNotifikasi(db, {
      penerimaId: baris.pemesan_id,
      jenis: "Perubahan status",
      pesananId,
      isi: `Status "${baris.nama_barang}" (${baris.kode_pesanan}) sekarang: ${keStatus}.`,
      sekarang,
    });
    return true;
  })();

  if (!berhasil) return { ok: false, galat: "Status pesanan sudah berubah. Muat ulang halaman." };
  if (keadaan.notifikasi) {
    (opsi.kirimPush ?? kirimPushLokal)(keadaan.notifikasi.penerimaId, keadaan.notifikasi.isi);
  }
  return { ok: true, data: { statusBaru: keStatus, waktu, sudahDiperbarui: false } };
}
