import type Database from "better-sqlite3";
import { tanggalWib, waktuWib } from "./waktu";

/**
 * Logika UC-02 "Membuka Slot Perjalanan Jastip" (FR-02, AC-02.1, AC-02.2).
 * Fungsi menerima database dan waktu sebagai parameter agar bisa diuji tanpa server.
 */

/** Batas atas kuota. SRS tidak menetapkannya; nilai ini mencegah masukan yang tidak masuk akal (A-39). */
export const KUOTA_MAKSIMUM = 99;

/** Panjang maksimum nama tujuan (A-39). */
export const PANJANG_TUJUAN_MAKSIMUM = 100;

export type DataSlot = {
  tujuan: string;
  batasTutup: string;
  estimasiTiba: string;
  kuota: string;
};

export type DataUbahSlot = {
  batasTutup: string;
  kuota: string;
};

export type GalatSlot = Partial<Record<keyof DataSlot | "umum", string>>;

export type HasilSlot<T> = { ok: true; data: T } | { ok: false; galat: GalatSlot };

export type Slot = {
  id: number;
  penyediaId: number;
  tujuan: string;
  batasTutup: string;
  estimasiTiba: string;
  kuotaMaks: number;
  sisaKuota: number;
  status: "Aktif";
};

export type SlotAktif = Slot & {
  penyediaNama: string;
  penyediaNim: string;
  /** Rata-rata bintang dari ulasan pesanan Selesai; null jika belum ada ulasan (A-13). */
  ratingRata: number | null;
  jumlahUlasan: number;
};

const REGEX_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const REGEX_BILANGAN = /^\d+$/;

/** Menerima "YYYY-MM-DD" yang benar-benar ada di kalender (menolak 2026-02-30). */
export function tanggalValid(nilai: string): boolean {
  if (!REGEX_TANGGAL.test(nilai)) return false;
  const tanggal = new Date(`${nilai}T00:00:00Z`);
  return !Number.isNaN(tanggal.getTime()) && tanggal.toISOString().slice(0, 10) === nilai;
}

type HasilKuota = { nilai: number } | { galat: string };

function periksaKuota(mentah: string): HasilKuota {
  if (!mentah) return { galat: "Kuota wajib diisi." };
  if (!REGEX_BILANGAN.test(mentah)) {
    // Angka negatif atau desimal juga berakhir di sini; pesan menyebut batas minimal agar jelas.
    return { galat: "Kuota harus berupa bilangan bulat minimal 1." };
  }
  const nilai = Number(mentah);
  if (nilai < 1) return { galat: "Kuota minimal 1." };
  if (nilai > KUOTA_MAKSIMUM) return { galat: `Kuota maksimal ${KUOTA_MAKSIMUM}.` };
  return { nilai };
}

function rapikanSlot(data: DataSlot): DataSlot {
  return {
    tujuan: data.tujuan.trim(),
    batasTutup: data.batasTutup.trim(),
    estimasiTiba: data.estimasiTiba.trim(),
    kuota: data.kuota.trim(),
  };
}

/**
 * Memeriksa formulir slot baru. Mengembalikan galat per kolom, atau null jika valid.
 * Dipakai oleh Skenario Normal 1 langkah 4 dan Skenario Tidak Normal-1 (AC-02.2).
 */
export function validasiSlotBaru(data: DataSlot, sekarang: Date = new Date()): GalatSlot | null {
  const galat: GalatSlot = {};
  const hariIni = tanggalWib(sekarang);

  if (!data.tujuan) galat.tujuan = "Tujuan wajib diisi.";
  else if (data.tujuan.length > PANJANG_TUJUAN_MAKSIMUM) {
    galat.tujuan = `Tujuan maksimal ${PANJANG_TUJUAN_MAKSIMUM} karakter.`;
  }

  if (!data.batasTutup) galat.batasTutup = "Batas tutup slot wajib diisi.";
  else if (!tanggalValid(data.batasTutup)) galat.batasTutup = "Batas tutup slot bukan tanggal yang valid.";
  else if (data.batasTutup < hariIni) galat.batasTutup = "Batas tutup slot sudah terlewat. Pilih hari ini atau tanggal berikutnya.";

  if (!data.estimasiTiba) galat.estimasiTiba = "Estimasi tanggal tiba wajib diisi.";
  else if (!tanggalValid(data.estimasiTiba)) galat.estimasiTiba = "Estimasi tanggal tiba bukan tanggal yang valid.";
  else if (data.estimasiTiba < hariIni) galat.estimasiTiba = "Estimasi tanggal tiba sudah terlewat.";

  // Batas tutup tidak boleh melewati tanggal kepulangan (UC-02 Alternatif-1, A-35).
  if (!galat.batasTutup && !galat.estimasiTiba && data.batasTutup > data.estimasiTiba) {
    galat.batasTutup = "Batas tutup slot tidak boleh melewati estimasi tanggal tiba.";
  }

  const kuota = periksaKuota(data.kuota);
  if ("galat" in kuota) galat.kuota = kuota.galat;

  return Object.keys(galat).length > 0 ? galat : null;
}

type BarisSlot = {
  id: number;
  penyedia_id: number;
  tujuan: string;
  batas_tutup: string;
  estimasi_tiba: string;
  kuota_maks: number;
  sisa_kuota: number;
  status: "Aktif";
};

function keSlot(b: BarisSlot): Slot {
  return {
    id: b.id,
    penyediaId: b.penyedia_id,
    tujuan: b.tujuan,
    batasTutup: b.batas_tutup,
    estimasiTiba: b.estimasi_tiba,
    kuotaMaks: b.kuota_maks,
    sisaKuota: b.sisa_kuota,
    status: b.status,
  };
}

/**
 * Skenario Normal 1, langkah 3 sampai 4: memvalidasi dan menyimpan slot baru.
 * Slot berstatus Aktif dengan sisa kuota sama dengan kuota maksimal (AC-02.1).
 * Jika ada galat, tidak ada yang disimpan (Skenario Tidak Normal-1, AC-02.2).
 */
export function publikasikanSlot(
  db: Database.Database,
  penyediaId: number,
  masukan: DataSlot,
  sekarang: Date = new Date(),
): HasilSlot<{ slotId: number }> {
  const data = rapikanSlot(masukan);
  const galat = validasiSlotBaru(data, sekarang);
  if (galat) return { ok: false, galat };

  const kuota = Number(data.kuota);
  const hasil = db
    .prepare(
      `INSERT INTO slot_perjalanan (penyedia_id, tujuan, batas_tutup, estimasi_tiba, kuota_maks, sisa_kuota, status, dibuat_pada)
       VALUES (@penyedia, @tujuan, @batas, @tiba, @kuota, @kuota, 'Aktif', @dibuat)`,
    )
    .run({
      penyedia: penyediaId,
      tujuan: data.tujuan,
      batas: data.batasTutup,
      tiba: data.estimasiTiba,
      kuota,
      dibuat: waktuWib(sekarang),
    });
  return { ok: true, data: { slotId: Number(hasil.lastInsertRowid) } };
}

/** Slot dianggap masih aktif sampai akhir hari batas tutup (A-06, A-07). */
export function slotMasihAktif(slot: Pick<Slot, "batasTutup">, sekarang: Date = new Date()): boolean {
  return slot.batasTutup >= tanggalWib(sekarang);
}

export function ambilSlot(db: Database.Database, slotId: number): Slot | undefined {
  const baris = db
    .prepare(
      `SELECT id, penyedia_id, tujuan, batas_tutup, estimasi_tiba, kuota_maks, sisa_kuota, status
       FROM slot_perjalanan WHERE id = ?`,
    )
    .get(slotId) as BarisSlot | undefined;
  return baris ? keSlot(baris) : undefined;
}

type BarisSlotAktif = BarisSlot & {
  penyedia_nama: string;
  penyedia_nim: string;
  rating_rata: number | null;
  jumlah_ulasan: number;
};

const SQL_SLOT_AKTIF = `
  SELECT s.id, s.penyedia_id, s.tujuan, s.batas_tutup, s.estimasi_tiba, s.kuota_maks, s.sisa_kuota, s.status,
         u.nama_lengkap AS penyedia_nama, u.nim AS penyedia_nim,
         (SELECT AVG(r.bintang) FROM ulasan r
            JOIN pesanan_titipan p ON p.id = r.pesanan_id
            JOIN slot_perjalanan sp ON sp.id = p.slot_id
          WHERE sp.penyedia_id = s.penyedia_id) AS rating_rata,
         (SELECT COUNT(*) FROM ulasan r
            JOIN pesanan_titipan p ON p.id = r.pesanan_id
            JOIN slot_perjalanan sp ON sp.id = p.slot_id
          WHERE sp.penyedia_id = s.penyedia_id) AS jumlah_ulasan
  FROM slot_perjalanan s
  JOIN pengguna u ON u.id = s.penyedia_id`;

function keSlotAktif(b: BarisSlotAktif): SlotAktif {
  return {
    ...keSlot(b),
    penyediaNama: b.penyedia_nama,
    penyediaNim: b.penyedia_nim,
    ratingRata: b.rating_rata,
    jumlahUlasan: b.jumlah_ulasan,
  };
}

/**
 * Daftar slot aktif untuk beranda (FR-02, Bab 5.1 Layar 1): status Aktif dan batas tutup belum lewat.
 * Slot dengan sisa kuota 0 tetap tampil; penandaan "Kuota Penuh" menjadi bagian UC-04 (AC-04.2).
 * Urutan: batas tutup terdekat lebih dulu (A-37).
 */
export function daftarSlotAktif(db: Database.Database, sekarang: Date = new Date()): SlotAktif[] {
  const baris = db
    .prepare(`${SQL_SLOT_AKTIF} WHERE s.status = 'Aktif' AND s.batas_tutup >= ? ORDER BY s.batas_tutup ASC, s.id DESC`)
    .all(tanggalWib(sekarang)) as BarisSlotAktif[];
  return baris.map(keSlotAktif);
}

export function ambilSlotDenganPenyedia(db: Database.Database, slotId: number): SlotAktif | undefined {
  const baris = db.prepare(`${SQL_SLOT_AKTIF} WHERE s.id = ?`).get(slotId) as BarisSlotAktif | undefined;
  return baris ? keSlotAktif(baris) : undefined;
}

function rapikanUbah(data: DataUbahSlot): DataUbahSlot {
  return { batasTutup: data.batasTutup.trim(), kuota: data.kuota.trim() };
}

/**
 * Skenario Alternatif-1, langkah 3 sampai 4: menambah kuota atau memperpanjang batas tutup.
 * Aturan (A-36):
 *  - hanya pemilik slot, dan hanya slot yang masih aktif;
 *  - kuota maksimal hanya boleh naik, sisa kuota naik sebesar selisihnya (pesanan yang sudah masuk tidak terhapus);
 *  - batas tutup hanya boleh maju, dan tidak boleh melewati estimasi tanggal tiba;
 *  - tujuan dan estimasi tanggal tiba tidak diubah.
 * Pembacaan dan penulisan berada dalam satu transaksi agar selisih kuota dihitung dari data terbaru.
 */
export function ubahSlot(
  db: Database.Database,
  penyediaId: number,
  slotId: number,
  masukan: DataUbahSlot,
  sekarang: Date = new Date(),
): HasilSlot<{ slotId: number }> {
  const data = rapikanUbah(masukan);

  return db
    .transaction((): HasilSlot<{ slotId: number }> => {
      const slot = ambilSlot(db, slotId);
      if (!slot || slot.penyediaId !== penyediaId) {
        return { ok: false, galat: { umum: "Slot tidak ditemukan atau bukan milik Anda." } };
      }
      if (!slotMasihAktif(slot, sekarang)) {
        return { ok: false, galat: { umum: "Slot ini sudah ditutup dan tidak dapat diubah." } };
      }

      const galat: GalatSlot = {};

      if (!data.batasTutup) galat.batasTutup = "Batas tutup slot wajib diisi.";
      else if (!tanggalValid(data.batasTutup)) galat.batasTutup = "Batas tutup slot bukan tanggal yang valid.";
      else if (data.batasTutup < slot.batasTutup) galat.batasTutup = "Batas tutup hanya boleh diperpanjang, tidak boleh dimajukan.";
      else if (data.batasTutup > slot.estimasiTiba) galat.batasTutup = "Batas tutup tidak boleh melewati estimasi tanggal tiba.";

      const kuota = periksaKuota(data.kuota);
      if ("galat" in kuota) galat.kuota = kuota.galat;
      else if (kuota.nilai < slot.kuotaMaks) galat.kuota = `Kuota hanya boleh ditambah. Kuota saat ini ${slot.kuotaMaks}.`;

      if (Object.keys(galat).length > 0) return { ok: false, galat };

      const kuotaBaru = (kuota as { nilai: number }).nilai;
      if (kuotaBaru === slot.kuotaMaks && data.batasTutup === slot.batasTutup) {
        return { ok: false, galat: { umum: "Tidak ada perubahan. Tambah kuota atau perpanjang batas tutup." } };
      }

      db.prepare(
        `UPDATE slot_perjalanan
         SET kuota_maks = @kuotaBaru,
             sisa_kuota = sisa_kuota + (@kuotaBaru - kuota_maks),
             batas_tutup = @batas
         WHERE id = @id AND penyedia_id = @penyedia`,
      ).run({ kuotaBaru, batas: data.batasTutup, id: slotId, penyedia: penyediaId });

      return { ok: true, data: { slotId } };
    })
    .immediate();
}

const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

/** "2026-12-10" menjadi "10 Desember 2026". */
export function formatTanggal(tanggal: string): string {
  const [tahun, bulan, hari] = tanggal.split("-").map(Number);
  return `${hari} ${BULAN[bulan - 1]} ${tahun}`;
}
