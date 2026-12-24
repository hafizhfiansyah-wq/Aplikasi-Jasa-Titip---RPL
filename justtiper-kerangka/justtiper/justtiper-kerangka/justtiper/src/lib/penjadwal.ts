import type Database from "better-sqlite3";
import { catatNotifikasi, kirimPushLokal, type KirimPush, type NotifikasiTerkirim } from "./notifikasi";
import { STATUS_DIBATALKAN, STATUS_SELESAI } from "./konstanta";
import { tanggalWib } from "./waktu";

/**
 * Penjadwal Notifikasi, Alternatif-1 UC-05: pengingat H-1 sebelum batas tutup slot.
 * Penyedia Jasa diingatkan sekali per slot. Pemesan diingatkan sekali per pesanan aktif (A-62).
 * Pesanan yang sudah Selesai atau Dibatalkan tidak diingatkan.
 */

export type HasilPenjadwal = { pengingatDikirim: number; dilewati: number };

function sudahDiingatkan(db: Database.Database, penerimaId: number, slotId: number, pesananId: number | null): boolean {
  return !!db
    .prepare("SELECT 1 FROM notifikasi_terkirim WHERE jenis = 'Pengingat jadwal' AND penerima_id = ? AND slot_id = ? AND pesanan_id IS ?")
    .get(penerimaId, slotId, pesananId);
}

/** Menjalankan satu putaran penjadwal untuk tanggal WIB `sekarang`. Slot yang batas tutupnya besok diproses. */
export function jalankanPengingatH1(
  db: Database.Database,
  sekarang: Date = new Date(),
  opsi: { kirimPush?: KirimPush } = {},
): HasilPenjadwal {
  const besok = tanggalWib(sekarang, 1);
  const slotH1 = db
    .prepare("SELECT id, penyedia_id, tujuan, batas_tutup FROM slot_perjalanan WHERE status = 'Aktif' AND batas_tutup = ? ORDER BY id")
    .all(besok) as { id: number; penyedia_id: number; tujuan: string; batas_tutup: string }[];

  const terkirim: NotifikasiTerkirim[] = [];
  const keadaan = { dilewati: 0 };

  db.transaction(() => {
    for (const slot of slotH1) {
      if (sudahDiingatkan(db, slot.penyedia_id, slot.id, null)) {
        keadaan.dilewati++;
      } else {
        terkirim.push(
          catatNotifikasi(db, {
            penerimaId: slot.penyedia_id,
            jenis: "Pengingat jadwal",
            slotId: slot.id,
            isi: `Batas pemesanan slot ${slot.tujuan} besok (${slot.batas_tutup}).`,
            sekarang,
          }),
        );
      }

      const pesanan = db
        .prepare("SELECT id, pemesan_id, kode_pesanan FROM pesanan_titipan WHERE slot_id = ? AND status NOT IN (?, ?) ORDER BY id")
        .all(slot.id, STATUS_SELESAI, STATUS_DIBATALKAN) as { id: number; pemesan_id: number; kode_pesanan: string }[];
      for (const p of pesanan) {
        if (sudahDiingatkan(db, p.pemesan_id, slot.id, p.id)) {
          keadaan.dilewati++;
          continue;
        }
        terkirim.push(
          catatNotifikasi(db, {
            penerimaId: p.pemesan_id,
            jenis: "Pengingat jadwal",
            pesananId: p.id,
            slotId: slot.id,
            isi: `Batas pemesanan slot ${slot.tujuan} besok. Pesanan ${p.kode_pesanan} masih aktif.`,
            sekarang,
          }),
        );
      }
    }
  })();

  // Push dikirim setelah transaksi berhasil, agar tidak ada pengingat yang terkirim tetapi tidak tercatat.
  for (const n of terkirim) (opsi.kirimPush ?? kirimPushLokal)(n.penerimaId, n.isi);
  return { pengingatDikirim: terkirim.length, dilewati: keadaan.dilewati };
}
