import type Database from "better-sqlite3";
import type { Galat } from "./verifikasi-akun";
import { tanggalValid, tanggalWib, waktuWib } from "./waktu";

/**
 * UC-02 "Membuka Slot Perjalanan Jastip" (FR-02, AC-02.1, AC-02.2).
 * Angka dan tanggal masuk sebagai teks dari formulir, lalu divalidasi di sini.
 */

export type MasukanSlot = { tujuan: string; batasTutup: string; estimasiTiba: string; kuotaMaks: string };
export type DataSlot = { tujuan: string; batasTutup: string; estimasiTiba: string; kuotaMaks: number };
export type GalatSlot = Partial<Record<keyof MasukanSlot | "umum", string>>;

export type HasilSlot<T> =
  | { ok: true; data: T }
  | { ok: false; galat: GalatSlot; tidakDitemukan?: true };

export type SlotAktif = {
  id: number;
  penyediaId: number;
  tujuan: string;
  batasTutup: string;
  estimasiTiba: string;
  kuotaMaks: number;
  sisaKuota: number;
  namaPenyedia: string;
  nimPenyedia: string;
  status: string;
};

/** Memeriksa jumlah kuota: harus bilangan bulat, minimal 1 (AC-02.2). */
function periksaKuota(nilai: string): { kuota?: number; galat?: string } {
  const t = nilai.trim();
  if (!t) return { galat: "Jumlah kuota wajib diisi." };
  if (!/^-?\d+$/.test(t)) return { galat: "Jumlah kuota harus berupa angka bulat." };
  const n = Number(t);
  if (n < 1) return { galat: "Jumlah kuota minimal 1." };
  return { kuota: n };
}

/** Validasi formulir slot. Batas tutup boleh hari ini, tetapi tidak boleh sebelumnya (AC-02.2). */
export function validasiSlot(masukan: MasukanSlot, sekarang: Date): HasilSlot<DataSlot> {
  const galat: GalatSlot = {};
  const hariIni = tanggalWib(sekarang);

  const tujuan = masukan.tujuan.trim();
  if (!tujuan) galat.tujuan = "Kota atau negara tujuan wajib diisi.";

  const batas = masukan.batasTutup.trim();
  if (!batas) galat.batasTutup = "Tanggal tutup slot wajib diisi.";
  else if (!tanggalValid(batas)) galat.batasTutup = "Tanggal tidak valid.";
  else if (batas < hariIni) galat.batasTutup = "Tanggal tutup slot sudah terlewat.";

  const tiba = masukan.estimasiTiba.trim();
  if (!tiba) galat.estimasiTiba = "Estimasi tanggal tiba wajib diisi.";
  else if (!tanggalValid(tiba)) galat.estimasiTiba = "Tanggal tidak valid.";

  const kuota = periksaKuota(masukan.kuotaMaks);
  if (kuota.galat) galat.kuotaMaks = kuota.galat;

  if (Object.keys(galat).length > 0 || kuota.kuota === undefined) {
    return { ok: false, galat };
  }
  return { ok: true, data: { tujuan, batasTutup: batas, estimasiTiba: tiba, kuotaMaks: kuota.kuota } };
}

/** Menyimpan slot baru dengan status Aktif dan sisa kuota sama dengan kuota maksimal (AC-02.1). */
export function bukaSlot(
  db: Database.Database,
  masukan: MasukanSlot,
  penyediaId: number,
  sekarang: Date = new Date(),
): HasilSlot<{ slotId: number }> {
  const valid = validasiSlot(masukan, sekarang);
  if (!valid.ok) return valid;
  const d = valid.data;

  const hasil = db
    .prepare(`INSERT INTO slot_perjalanan (penyedia_id, tujuan, batas_tutup, estimasi_tiba, kuota_maks, sisa_kuota, status, dibuat_pada)
              VALUES (?, ?, ?, ?, ?, ?, 'Aktif', ?)`)
    .run(penyediaId, d.tujuan, d.batasTutup, d.estimasiTiba, d.kuotaMaks, d.kuotaMaks, waktuWib(sekarang));
  return { ok: true, data: { slotId: Number(hasil.lastInsertRowid) } };
}

const SQL_SLOT = `
  SELECT s.id, s.penyedia_id, s.tujuan, s.batas_tutup, s.estimasi_tiba, s.kuota_maks, s.sisa_kuota,
         s.status, p.nama_lengkap AS nama_penyedia, p.nim AS nim_penyedia
  FROM slot_perjalanan s JOIN pengguna p ON p.id = s.penyedia_id`;

type BarisSlot = {
  id: number;
  penyedia_id: number;
  tujuan: string;
  batas_tutup: string;
  estimasi_tiba: string;
  kuota_maks: number;
  sisa_kuota: number;
  nama_penyedia: string;
  nim_penyedia: string;
  status: string;
};

function keSlot(b: BarisSlot): SlotAktif {
  return {
    id: b.id,
    penyediaId: b.penyedia_id,
    tujuan: b.tujuan,
    batasTutup: b.batas_tutup,
    estimasiTiba: b.estimasi_tiba,
    kuotaMaks: b.kuota_maks,
    sisaKuota: b.sisa_kuota,
    namaPenyedia: b.nama_penyedia,
    nimPenyedia: b.nim_penyedia,
    status: b.status,
  };
}

/** Slot yang ditampilkan di beranda: status Aktif dan batas tutup belum lewat, urut batas terdekat. */
export function daftarSlotAktif(db: Database.Database, sekarang: Date = new Date()): SlotAktif[] {
  const baris = db
    .prepare(`${SQL_SLOT} WHERE s.status = 'Aktif' AND s.batas_tutup >= ? ORDER BY s.batas_tutup, s.id`)
    .all(tanggalWib(sekarang)) as BarisSlot[];
  return baris.map(keSlot);
}

/** Slot milik penyedia tertentu. Slot milik orang lain dianggap tidak ditemukan. */
export function ambilSlotMilik(db: Database.Database, slotId: number, penyediaId: number): SlotAktif | null {
  const baris = db.prepare(`${SQL_SLOT} WHERE s.id = ? AND s.penyedia_id = ?`).get(slotId, penyediaId) as
    | BarisSlot
    | undefined;
  return baris ? keSlot(baris) : null;
}

export type MasukanUbah = { kuotaMaks: string; batasTutup: string };

/** Slot masih aktif jika batas tutupnya belum lewat, dan hari ini belum melewati estimasi tiba (Alt-1, A-40). */
export function bisaDiubah(slot: SlotAktif, sekarang: Date): { bisa: boolean; alasan?: string } {
  const hariIni = tanggalWib(sekarang);
  if (slot.batasTutup < hariIni) return { bisa: false, alasan: "Slot sudah tidak aktif dan tidak dapat diubah." };
  if (hariIni > slot.estimasiTiba) {
    return { bisa: false, alasan: "Slot tidak dapat diubah setelah tanggal kepulangan." };
  }
  return { bisa: true };
}

/**
 * Skenario Alternatif-1: menambah kuota atau memperpanjang batas tutup.
 * Kuota tidak boleh dikurangi dan batas tutup tidak boleh dipersingkat (A-40).
 */
export function ubahSlot(
  db: Database.Database,
  slotId: number,
  penyediaId: number,
  masukan: MasukanUbah,
  sekarang: Date = new Date(),
): HasilSlot<{ slotId: number }> {
  const slot = ambilSlotMilik(db, slotId, penyediaId);
  if (!slot) return { ok: false, galat: { umum: "Slot tidak ditemukan." }, tidakDitemukan: true };

  const boleh = bisaDiubah(slot, sekarang);
  if (!boleh.bisa) return { ok: false, galat: { umum: boleh.alasan } };

  const galat: GalatSlot = {};
  const kuota = periksaKuota(masukan.kuotaMaks);
  let kuotaBaru = kuota.kuota;
  if (kuota.galat) galat.kuotaMaks = kuota.galat;
  else if (kuotaBaru !== undefined && kuotaBaru < slot.kuotaMaks) {
    galat.kuotaMaks = `Kuota hanya bisa ditambah. Kuota saat ini ${slot.kuotaMaks}.`;
  }

  const batas = masukan.batasTutup.trim();
  if (!batas) galat.batasTutup = "Tanggal tutup slot wajib diisi.";
  else if (!tanggalValid(batas)) galat.batasTutup = "Tanggal tidak valid.";
  else if (batas < tanggalWib(sekarang)) galat.batasTutup = "Tanggal tutup slot sudah terlewat.";
  else if (batas < slot.batasTutup) galat.batasTutup = "Batas tutup hanya bisa diperpanjang.";

  if (Object.keys(galat).length > 0 || kuotaBaru === undefined) return { ok: false, galat };

  // Sisa kuota ikut bertambah sebesar selisih kuota. Dilakukan dalam satu pernyataan UPDATE (NFR-04).
  db.prepare(`UPDATE slot_perjalanan
              SET kuota_maks = ?, sisa_kuota = sisa_kuota + ?, batas_tutup = ?
              WHERE id = ? AND penyedia_id = ?`)
    .run(kuotaBaru, kuotaBaru - slot.kuotaMaks, batas, slotId, penyediaId);
  return { ok: true, data: { slotId } };
}


/** Detail slot untuk siapa pun yang sudah masuk (UC-04, AC-04.2). */
export function ambilSlotDetail(db: Database.Database, slotId: number): SlotAktif | null {
  const baris = db.prepare(`${SQL_SLOT} WHERE s.id = ?`).get(slotId) as BarisSlot | undefined;
  return baris ? keSlot(baris) : null;
}

/**
 * Apakah Pemesan boleh menitip barang di slot ini (UC-04 Kondisi Awal).
 * Slot harus Aktif, belum melewati batas tutup, dan masih punya sisa kuota.
 */
export function bisaDititipi(slot: SlotAktif, sekarang: Date): { bisa: boolean; label?: string } {
  if (slot.status !== "Aktif" || slot.batasTutup < tanggalWib(sekarang)) return { bisa: false, label: "Sudah tutup" };
  if (slot.sisaKuota <= 0) return { bisa: false, label: "Kuota Penuh" };
  return { bisa: true };
}
