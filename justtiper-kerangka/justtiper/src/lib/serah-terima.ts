import type Database from "better-sqlite3";
import { catatNotifikasi, kirimPushLokal, type KirimPush, type NotifikasiTerkirim } from "./notifikasi";
import { STATUS_SELESAI, STATUS_SIAP_AMBIL, TITIK_COD } from "./konstanta";
import { waktuWib } from "./waktu";

/**
 * UC-06 "Menetapkan Titik Temu (COD) & Ulasan" (FR-07, FR-08, AC-06.1, AC-06.2).
 * - Skenario Normal 1: Pemesan mengonfirmasi penerimaan (status Selesai), lalu memberi rating dan ulasan.
 * - Skenario Alternatif-1: Pemesan mengajukan perubahan titik COD, dan Penyedia Jasa menyetujui atau menolak.
 * - Skenario Tidak Normal-1: ulasan ditahan sampai penerimaan dikonfirmasi.
 */

export const PESAN_TAHAN_ULASAN = "Konfirmasi Terima Barang terlebih dahulu sebelum memberi ulasan.";

/** Tahap ketika titik COD masih boleh diubah: sebelum barang tiba di COD kampus (A-68). */
export const STATUS_BOLEH_UBAH_COD = ["Dipesan", "Stok Tersedia", "Dibeli", "Dalam Pengiriman"] as const;

export function bolehUbahCod(status: string): boolean {
  return (STATUS_BOLEH_UBAH_COD as readonly string[]).includes(status);
}

export type GalatSerah = { umum?: string; bintang?: string; teks?: string; titikCod?: string };
export type HasilSerah<T> =
  | { ok: true; data: T }
  | { ok: false; galat: GalatSerah; tidakDitemukan?: true; ditahan?: true };

type Opsi = { sekarang?: Date; kirimPush?: KirimPush };

function kirimSetelahCommit(notifikasi: NotifikasiTerkirim | null, opsi: Opsi): void {
  if (notifikasi) (opsi.kirimPush ?? kirimPushLokal)(notifikasi.penerimaId, notifikasi.isi);
}

/** Skenario Normal 1, langkah 1-2: Pemesan menekan Konfirmasi Terima Barang. Status menjadi Selesai. */
export function konfirmasiTerimaBarang(
  db: Database.Database,
  pesananId: number,
  pemesanId: number,
  opsi: Opsi = {},
): HasilSerah<{ kode: string; sudahDiperbarui: boolean }> {
  const b = db
    .prepare("SELECT id, status, kode_pesanan FROM pesanan_titipan WHERE id = ? AND pemesan_id = ?")
    .get(pesananId, pemesanId) as { id: number; status: string; kode_pesanan: string } | undefined;
  if (!b) return { ok: false, galat: {}, tidakDitemukan: true };
  if (b.status === STATUS_SELESAI) return { ok: true, data: { kode: b.kode_pesanan, sudahDiperbarui: true } };
  if (b.status !== STATUS_SIAP_AMBIL) {
    return { ok: false, galat: { umum: "Konfirmasi hanya dapat dilakukan saat barang Siap Ambil / COD Kampus." } };
  }

  const waktu = waktuWib(opsi.sekarang ?? new Date());
  const berhasil = db.transaction(() => {
    const ubah = db
      .prepare("UPDATE pesanan_titipan SET status = ? WHERE id = ? AND status = ?")
      .run(STATUS_SELESAI, pesananId, STATUS_SIAP_AMBIL);
    if (ubah.changes !== 1) return false;
    db.prepare("INSERT INTO riwayat_status (pesanan_id, status, waktu) VALUES (?, ?, ?)").run(pesananId, STATUS_SELESAI, waktu);
    return true;
  })();
  if (!berhasil) return { ok: false, galat: { umum: "Status pesanan sudah berubah. Muat ulang halaman." } };
  return { ok: true, data: { kode: b.kode_pesanan, sudahDiperbarui: false } };
}

/**
 * Skenario Normal 1, langkah 3-4 dan Tidak Normal-1: ulasan hanya dapat dikirim setelah status Selesai.
 * Satu ulasan per pesanan (A-13). Skor bintang bilangan bulat 1 sampai 5 (FR-08).
 */
export function kirimUlasan(
  db: Database.Database,
  pesananId: number,
  pemesanId: number,
  masukan: { bintang: string; teks: string },
  opsi: Opsi = {},
): HasilSerah<{ pesananId: number }> {
  const b = db
    .prepare("SELECT id, status FROM pesanan_titipan WHERE id = ? AND pemesan_id = ?")
    .get(pesananId, pemesanId) as { id: number; status: string } | undefined;
  if (!b) return { ok: false, galat: {}, tidakDitemukan: true };
  if (b.status !== STATUS_SELESAI) return { ok: false, galat: { umum: PESAN_TAHAN_ULASAN }, ditahan: true };
  if (db.prepare("SELECT 1 FROM ulasan WHERE pesanan_id = ?").get(pesananId)) {
    return { ok: false, galat: { umum: "Ulasan untuk pesanan ini sudah dikirim." } };
  }

  const galat: GalatSerah = {};
  const bintangTeks = masukan.bintang.trim();
  if (!/^[1-5]$/.test(bintangTeks)) galat.bintang = "Pilih skor bintang 1 sampai 5.";
  const teks = masukan.teks.trim();
  if (!teks) galat.teks = "Ulasan wajib diisi.";
  if (Object.keys(galat).length > 0) return { ok: false, galat };

  try {
    db.prepare("INSERT INTO ulasan (pesanan_id, bintang, teks_ulasan, dibuat_pada) VALUES (?, ?, ?, ?)")
      .run(pesananId, Number(bintangTeks), teks, waktuWib(opsi.sekarang ?? new Date()));
  } catch (error) {
    // Dua pengiriman bersamaan: UNIQUE pada pesanan_id mencegah ulasan ganda.
    if (error instanceof Error && "code" in error && error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return { ok: false, galat: { umum: "Ulasan untuk pesanan ini sudah dikirim." } };
    }
    throw error;
  }
  return { ok: true, data: { pesananId } };
}

/** Alternatif-1 langkah 1-2: Pemesan mengajukan perubahan titik COD di area kampus (FR-07). */
export function ajukanUbahCod(
  db: Database.Database,
  pesananId: number,
  pemesanId: number,
  titikBaru: string,
  opsi: Opsi = {},
): HasilSerah<{ permintaanId: number }> {
  const b = db
    .prepare(`SELECT p.id, p.status, p.titik_cod, p.kode_pesanan, s.penyedia_id
              FROM pesanan_titipan p JOIN slot_perjalanan s ON s.id = p.slot_id
              WHERE p.id = ? AND p.pemesan_id = ?`)
    .get(pesananId, pemesanId) as
    | { id: number; status: string; titik_cod: string; kode_pesanan: string; penyedia_id: number }
    | undefined;
  if (!b) return { ok: false, galat: {}, tidakDitemukan: true };
  if (!bolehUbahCod(b.status)) {
    return { ok: false, galat: { umum: "Titik COD tidak dapat diubah lagi setelah barang siap diambil." } };
  }

  const titik = titikBaru.trim();
  if (!(TITIK_COD as readonly string[]).includes(titik)) return { ok: false, galat: { titikCod: "Pilih titik COD dari daftar resmi." } };
  if (titik === b.titik_cod) return { ok: false, galat: { titikCod: `Titik COD sudah ${b.titik_cod}.` } };

  const sekarang = opsi.sekarang ?? new Date();
  const keadaan: { permintaanId: number; notifikasi: NotifikasiTerkirim | null } = { permintaanId: 0, notifikasi: null };
  const pesanMenunggu = { ok: false as const, galat: { umum: "Masih ada permintaan perubahan titik COD yang menunggu persetujuan." } };
  if (db.prepare("SELECT 1 FROM permintaan_ubah_cod WHERE pesanan_id = ? AND status = 'Menunggu'").get(pesananId)) {
    return pesanMenunggu;
  }

  try {
    db.transaction(() => {
      const info = db
        .prepare("INSERT INTO permintaan_ubah_cod (pesanan_id, titik_cod_lama, titik_cod_baru, status, dibuat_pada) VALUES (?, ?, ?, 'Menunggu', ?)")
        .run(pesananId, b.titik_cod, titik, waktuWib(sekarang));
      keadaan.permintaanId = Number(info.lastInsertRowid);
      keadaan.notifikasi = catatNotifikasi(db, {
        penerimaId: b.penyedia_id,
        jenis: "Permintaan ubah COD",
        pesananId,
        isi: `Pemesan meminta titik COD pesanan ${b.kode_pesanan} diubah dari ${b.titik_cod} ke ${titik}.`,
        sekarang,
      });
    })();
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "SQLITE_CONSTRAINT_UNIQUE") return pesanMenunggu;
    throw error;
  }
  kirimSetelahCommit(keadaan.notifikasi, opsi);
  return { ok: true, data: { permintaanId: keadaan.permintaanId } };
}

/** Alternatif-1 langkah 3-4: Penyedia Jasa menyetujui atau menolak permintaan perubahan titik COD. */
export function putusUbahCod(
  db: Database.Database,
  pesananId: number,
  penyediaId: number,
  setujui: boolean,
  opsi: Opsi = {},
): HasilSerah<{ titikCod: string }> {
  const b = db
    .prepare(`SELECT p.id, p.status, p.titik_cod, p.kode_pesanan, p.pemesan_id
              FROM pesanan_titipan p JOIN slot_perjalanan s ON s.id = p.slot_id
              WHERE p.id = ? AND s.penyedia_id = ?`)
    .get(pesananId, penyediaId) as
    | { id: number; status: string; titik_cod: string; kode_pesanan: string; pemesan_id: number }
    | undefined;
  if (!b) return { ok: false, galat: {}, tidakDitemukan: true };

  const permintaan = db
    .prepare("SELECT id, titik_cod_baru FROM permintaan_ubah_cod WHERE pesanan_id = ? AND status = 'Menunggu'")
    .get(pesananId) as { id: number; titik_cod_baru: string } | undefined;
  if (!permintaan) return { ok: false, galat: { umum: "Tidak ada permintaan perubahan titik COD yang menunggu." } };
  if (!bolehUbahCod(b.status)) return { ok: false, galat: { umum: "Pesanan sudah melewati tahap perubahan titik COD." } };

  const sekarang = opsi.sekarang ?? new Date();
  const waktu = waktuWib(sekarang);
  const keadaan: { notifikasi: NotifikasiTerkirim | null } = { notifikasi: null };
  const berhasil = db.transaction(() => {
    const putus = db
      .prepare("UPDATE permintaan_ubah_cod SET status = ?, diputuskan_pada = ? WHERE id = ? AND status = 'Menunggu'")
      .run(setujui ? "Disetujui" : "Ditolak", waktu, permintaan.id);
    if (putus.changes !== 1) return false;
    if (setujui) db.prepare("UPDATE pesanan_titipan SET titik_cod = ? WHERE id = ?").run(permintaan.titik_cod_baru, pesananId);
    const titikAkhir = setujui ? permintaan.titik_cod_baru : b.titik_cod;
    keadaan.notifikasi = catatNotifikasi(db, {
      penerimaId: b.pemesan_id,
      jenis: "Permintaan ubah COD",
      pesananId,
      isi: setujui
        ? `Perubahan titik COD pesanan ${b.kode_pesanan} disetujui. Titik COD sekarang: ${titikAkhir}.`
        : `Perubahan titik COD pesanan ${b.kode_pesanan} ditolak. Titik COD tetap: ${titikAkhir}.`,
      sekarang,
    });
    return true;
  })();
  if (!berhasil) return { ok: false, galat: { umum: "Permintaan sudah diputuskan. Muat ulang halaman." } };
  kirimSetelahCommit(keadaan.notifikasi, opsi);
  return { ok: true, data: { titikCod: setujui ? permintaan.titik_cod_baru : b.titik_cod } };
}

export type PermintaanCod = {
  id: number;
  titikLama: string;
  titikBaru: string;
  status: string;
  dibuatPada: string;
  diputuskanPada: string | null;
};

/** Permintaan perubahan titik COD terakhir untuk pesanan (menunggu, disetujui, atau ditolak). */
export function ambilPermintaanTerakhir(db: Database.Database, pesananId: number): PermintaanCod | null {
  const b = db
    .prepare("SELECT id, titik_cod_lama, titik_cod_baru, status, dibuat_pada, diputuskan_pada FROM permintaan_ubah_cod WHERE pesanan_id = ? ORDER BY id DESC LIMIT 1")
    .get(pesananId) as
    | { id: number; titik_cod_lama: string; titik_cod_baru: string; status: string; dibuat_pada: string; diputuskan_pada: string | null }
    | undefined;
  if (!b) return null;
  return {
    id: b.id,
    titikLama: b.titik_cod_lama,
    titikBaru: b.titik_cod_baru,
    status: b.status,
    dibuatPada: b.dibuat_pada,
    diputuskanPada: b.diputuskan_pada,
  };
}

export type UlasanPesanan = { bintang: number; teks: string; dibuatPada: string };

export function ambilUlasanPesanan(db: Database.Database, pesananId: number): UlasanPesanan | null {
  const b = db
    .prepare("SELECT bintang, teks_ulasan, dibuat_pada FROM ulasan WHERE pesanan_id = ?")
    .get(pesananId) as { bintang: number; teks_ulasan: string; dibuat_pada: string } | undefined;
  return b ? { bintang: b.bintang, teks: b.teks_ulasan, dibuatPada: b.dibuat_pada } : null;
}

export type RingkasRating = { rataRata: number | null; jumlah: number };

/** Skor rata-rata rating Penyedia Jasa (AC-06.2). Null jika belum ada ulasan. */
export function ringkasRatingPenyedia(db: Database.Database, penyediaId: number): RingkasRating {
  const b = db
    .prepare(`SELECT AVG(u.bintang) AS rata, COUNT(*) AS jumlah
              FROM ulasan u JOIN pesanan_titipan p ON p.id = u.pesanan_id JOIN slot_perjalanan s ON s.id = p.slot_id
              WHERE s.penyedia_id = ?`)
    .get(penyediaId) as { rata: number | null; jumlah: number };
  return { rataRata: b.jumlah > 0 ? b.rata : null, jumlah: b.jumlah };
}

export type UlasanPenyedia = { bintang: number; teks: string; dibuatPada: string };

/** Ulasan yang tampil di profil Penyedia Jasa. Identitas Pemesan tidak ditampilkan. */
export function daftarUlasanPenyedia(db: Database.Database, penyediaId: number): UlasanPenyedia[] {
  const baris = db
    .prepare(`SELECT u.bintang, u.teks_ulasan, u.dibuat_pada
              FROM ulasan u JOIN pesanan_titipan p ON p.id = u.pesanan_id JOIN slot_perjalanan s ON s.id = p.slot_id
              WHERE s.penyedia_id = ? ORDER BY u.id DESC`)
    .all(penyediaId) as { bintang: number; teks_ulasan: string; dibuat_pada: string }[];
  return baris.map((b) => ({ bintang: b.bintang, teks: b.teks_ulasan, dibuatPada: b.dibuat_pada }));
}
