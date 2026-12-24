import type Database from "better-sqlite3";
import { catatNotifikasi, kirimPushLokal, type KirimPush, type NotifikasiTerkirim } from "./notifikasi";
import { waktuWib } from "./waktu";

/**
 * UC-03 "Mengonfirmasi Ketersediaan Barang" (FR-04, FR-06, AC-03.1, AC-03.2).
 * Penyedia Jasa mengubah status pesanan Dipesan menjadi Stok Tersedia atau Dibatalkan (Stok Habis).
 * Pemesan menyetujui harga aktual (Alt-1).
 */

export const STATUS_DIPESAN = "Dipesan";
export const STATUS_STOK_TERSEDIA = "Stok Tersedia";
export const STATUS_DIBATALKAN = "Dibatalkan (Stok Habis)";

export type GalatPesanan = { umum?: string; catatan?: string; alasan?: string };
export type HasilPesanan<T> =
  | { ok: true; data: T }
  | { ok: false; galat: GalatPesanan; tidakDitemukan?: true };

export type RiwayatPesanan = { status: string; waktu: string };

export type DetailPesanan = {
  id: number;
  kode: string;
  slotId: number;
  penyediaId: number;
  namaPenyedia: string;
  nimPenyedia: string;
  tujuan: string;
  pemesanId: number;
  namaPemesan: string;
  nimPemesan: string;
  namaBarang: string;
  deskripsi: string;
  estimasiHarga: number;
  catatanKhusus: string | null;
  titikCod: string;
  status: string;
  catatanKonfirmasi: string | null;
  alasanPembatalan: string | null;
  dibuatPada: string;
  adaFoto: boolean;
  riwayat: RiwayatPesanan[];
};

export type RingkasPesanan = {
  id: number;
  kode: string;
  namaBarang: string;
  status: string;
  tujuan: string;
  namaPenyedia: string;
  namaPemesan: string;
  dibuatPada: string;
};

const SQL_DETAIL = `
  SELECT p.id, p.kode_pesanan, p.slot_id, p.pemesan_id, p.nama_barang, p.deskripsi, p.estimasi_harga,
         p.catatan_khusus, p.titik_cod, p.status, p.catatan_konfirmasi, p.alasan_pembatalan, p.dibuat_pada, p.foto_referensi,
         s.penyedia_id, s.tujuan, pen.nama_lengkap AS nama_penyedia, pen.nim AS nim_penyedia,
         pem.nama_lengkap AS nama_pemesan, pem.nim AS nim_pemesan
  FROM pesanan_titipan p
  JOIN slot_perjalanan s ON s.id = p.slot_id
  JOIN pengguna pen ON pen.id = s.penyedia_id
  JOIN pengguna pem ON pem.id = p.pemesan_id`;

type BarisDetail = {
  id: number; kode_pesanan: string; slot_id: number; pemesan_id: number; nama_barang: string; deskripsi: string;
  estimasi_harga: number; catatan_khusus: string | null; titik_cod: string; status: string;
  catatan_konfirmasi: string | null; alasan_pembatalan: string | null; dibuat_pada: string;
  foto_referensi: string | null;
  penyedia_id: number; tujuan: string; nama_penyedia: string; nim_penyedia: string;
  nama_pemesan: string; nim_pemesan: string;
};

function bangunDetail(db: Database.Database, b: BarisDetail): DetailPesanan {
  const riwayat = db
    .prepare("SELECT status, waktu FROM riwayat_status WHERE pesanan_id = ? ORDER BY waktu, id")
    .all(b.id) as RiwayatPesanan[];
  return {
    id: b.id,
    kode: b.kode_pesanan,
    slotId: b.slot_id,
    penyediaId: b.penyedia_id,
    namaPenyedia: b.nama_penyedia,
    nimPenyedia: b.nim_penyedia,
    tujuan: b.tujuan,
    pemesanId: b.pemesan_id,
    namaPemesan: b.nama_pemesan,
    nimPemesan: b.nim_pemesan,
    namaBarang: b.nama_barang,
    deskripsi: b.deskripsi,
    estimasiHarga: b.estimasi_harga,
    catatanKhusus: b.catatan_khusus,
    titikCod: b.titik_cod,
    status: b.status,
    catatanKonfirmasi: b.catatan_konfirmasi,
    alasanPembatalan: b.alasan_pembatalan,
    dibuatPada: b.dibuat_pada,
    adaFoto: !!b.foto_referensi,
    riwayat,
  };
}

/** Detail pesanan untuk Penyedia Jasa pemilik slot. Pesanan milik slot lain dianggap tidak ditemukan. */
export function ambilPesananPenyedia(db: Database.Database, id: number, penyediaId: number): DetailPesanan | null {
  const b = db.prepare(`${SQL_DETAIL} WHERE p.id = ? AND s.penyedia_id = ?`).get(id, penyediaId) as BarisDetail | undefined;
  return b ? bangunDetail(db, b) : null;
}

/** Detail pesanan untuk Pemesan pemilik pesanan. */
export function ambilPesananPemesan(db: Database.Database, id: number, pemesanId: number): DetailPesanan | null {
  const b = db.prepare(`${SQL_DETAIL} WHERE p.id = ? AND p.pemesan_id = ?`).get(id, pemesanId) as BarisDetail | undefined;
  return b ? bangunDetail(db, b) : null;
}

type BarisRingkas = {
  id: number; kode_pesanan: string; nama_barang: string; status: string; tujuan: string;
  nama_penyedia: string; nama_pemesan: string; dibuat_pada: string;
};

function keRingkas(b: BarisRingkas): RingkasPesanan {
  return {
    id: b.id,
    kode: b.kode_pesanan,
    namaBarang: b.nama_barang,
    status: b.status,
    tujuan: b.tujuan,
    namaPenyedia: b.nama_penyedia,
    namaPemesan: b.nama_pemesan,
    dibuatPada: b.dibuat_pada,
  };
}

const SQL_RINGKAS = `
  SELECT p.id, p.kode_pesanan, p.nama_barang, p.status, p.dibuat_pada, s.tujuan,
         pen.nama_lengkap AS nama_penyedia, pem.nama_lengkap AS nama_pemesan
  FROM pesanan_titipan p
  JOIN slot_perjalanan s ON s.id = p.slot_id
  JOIN pengguna pen ON pen.id = s.penyedia_id
  JOIN pengguna pem ON pem.id = p.pemesan_id`;

/** Pesanan masuk untuk Penyedia Jasa: pesanan Dipesan lebih dulu, lalu yang terbaru. */
export function daftarPesananMasuk(db: Database.Database, penyediaId: number): RingkasPesanan[] {
  const baris = db
    .prepare(`${SQL_RINGKAS} WHERE s.penyedia_id = ?
              ORDER BY CASE WHEN p.status = 'Dipesan' THEN 0 ELSE 1 END, p.dibuat_pada DESC`)
    .all(penyediaId) as BarisRingkas[];
  return baris.map(keRingkas);
}

/** Pesanan milik Pemesan, yang terbaru lebih dulu. */
export function daftarPesananSaya(db: Database.Database, pemesanId: number): RingkasPesanan[] {
  const baris = db
    .prepare(`${SQL_RINGKAS} WHERE p.pemesan_id = ? ORDER BY p.dibuat_pada DESC`)
    .all(pemesanId) as BarisRingkas[];
  return baris.map(keRingkas);
}

type Opsi = { sekarang?: Date; kirimPush?: KirimPush };

/** Pesanan milik penyedia yang masih bisa dikonfirmasi (status Dipesan). Null jika bukan miliknya. */
function barisUntukPenyedia(db: Database.Database, id: number, penyediaId: number) {
  return db
    .prepare(`SELECT p.id, p.kode_pesanan, p.nama_barang, p.status, p.slot_id, p.pemesan_id, p.catatan_konfirmasi
              FROM pesanan_titipan p JOIN slot_perjalanan s ON s.id = p.slot_id
              WHERE p.id = ? AND s.penyedia_id = ?`)
    .get(id, penyediaId) as
    | { id: number; kode_pesanan: string; nama_barang: string; status: string; slot_id: number; pemesan_id: number; catatan_konfirmasi: string | null }
    | undefined;
}

/**
 * Menjalankan perubahan status dan notifikasi dalam satu transaksi. Pengiriman push dilakukan setelah commit.
 * Pembaruan memakai syarat status = Dipesan, sehingga dua klik bersamaan tidak mengubah pesanan dua kali (NFR-04).
 */
function jalankanPerubahan(
  db: Database.Database,
  perubahan: () => { notifikasi?: NotifikasiTerkirim; berhasil: boolean },
  opsi: Opsi,
): { berhasil: boolean } {
  const hasil = db.transaction(perubahan)();
  if (hasil.berhasil && hasil.notifikasi) {
    (opsi.kirimPush ?? kirimPushLokal)(hasil.notifikasi.penerimaId, hasil.notifikasi.isi);
  }
  return { berhasil: hasil.berhasil };
}

function ubahStatus(db: Database.Database, id: number, statusBaru: string, alasan: string | null, sekarang: Date): boolean {
  const hasil = db
    .prepare("UPDATE pesanan_titipan SET status = ?, alasan_pembatalan = COALESCE(?, alasan_pembatalan) WHERE id = ? AND status = ?")
    .run(statusBaru, alasan, id, STATUS_DIPESAN);
  if (hasil.changes !== 1) return false;
  db.prepare("INSERT INTO riwayat_status (pesanan_id, status, waktu) VALUES (?, ?, ?)")
    .run(id, statusBaru, waktuWib(sekarang));
  return true;
}

/** Skenario Normal 1: "Konfirmasi Tersedia". Status menjadi Stok Tersedia dan Pemesan diberi tahu (AC-03.1). */
export function konfirmasiTersedia(db: Database.Database, pesananId: number, penyediaId: number, opsi: Opsi = {}): HasilPesanan<{ kode: string }> {
  const b = barisUntukPenyedia(db, pesananId, penyediaId);
  if (!b) return { ok: false, galat: {}, tidakDitemukan: true };
  if (b.status !== STATUS_DIPESAN) return { ok: false, galat: { umum: "Pesanan tidak lagi berstatus Dipesan." } };

  const sekarang = opsi.sekarang ?? new Date();
  const hasil = jalankanPerubahan(db, () => {
    if (!ubahStatus(db, pesananId, STATUS_STOK_TERSEDIA, null, sekarang)) return { berhasil: false };
    const notifikasi = catatNotifikasi(db, {
      penerimaId: b.pemesan_id,
      jenis: "Konfirmasi stok",
      pesananId,
      isi: `Barang "${b.nama_barang}" (${b.kode_pesanan}) tersedia di toko. Status: ${STATUS_STOK_TERSEDIA}.`,
      sekarang,
    });
    return { berhasil: true, notifikasi };
  }, opsi);

  if (!hasil.berhasil) return { ok: false, galat: { umum: "Pesanan tidak lagi berstatus Dipesan." } };
  return { ok: true, data: { kode: b.kode_pesanan } };
}

/**
 * Skenario Alternatif-1 (langkah 1-2): Penyedia mencantumkan harga aktual pada catatan konfirmasi.
 * Status tetap Dipesan sampai Pemesan menyetujui. Pemesan diberi tahu tentang penyesuaian harga.
 */
export function kirimHargaAktual(db: Database.Database, pesananId: number, penyediaId: number, catatan: string, opsi: Opsi = {}): HasilPesanan<{ kode: string }> {
  const b = barisUntukPenyedia(db, pesananId, penyediaId);
  if (!b) return { ok: false, galat: {}, tidakDitemukan: true };
  if (b.status !== STATUS_DIPESAN) return { ok: false, galat: { umum: "Pesanan tidak lagi berstatus Dipesan." } };

  const isi = catatan.trim();
  if (!isi) return { ok: false, galat: { catatan: "Harga aktual wajib diisi." } };

  const sekarang = opsi.sekarang ?? new Date();
  const hasil = jalankanPerubahan(db, () => {
    const hasilUbah = db
      .prepare("UPDATE pesanan_titipan SET catatan_konfirmasi = ? WHERE id = ? AND status = ?")
      .run(isi, pesananId, STATUS_DIPESAN);
    if (hasilUbah.changes !== 1) return { berhasil: false };
    const notifikasi = catatNotifikasi(db, {
      penerimaId: b.pemesan_id,
      jenis: "Penyesuaian harga",
      pesananId,
      isi: `Harga aktual untuk "${b.nama_barang}" (${b.kode_pesanan}): ${isi}. Setujui di halaman pesanan.`,
      sekarang,
    });
    return { berhasil: true, notifikasi };
  }, opsi);

  if (!hasil.berhasil) return { ok: false, galat: { umum: "Pesanan tidak lagi berstatus Dipesan." } };
  return { ok: true, data: { kode: b.kode_pesanan } };
}

/** Skenario Alternatif-1 (langkah 3-4): Pemesan menyetujui harga aktual. Status dikunci menjadi Stok Tersedia. */
export function setujuiHarga(db: Database.Database, pesananId: number, pemesanId: number, opsi: Opsi = {}): HasilPesanan<{ kode: string }> {
  const b = db
    .prepare("SELECT id, kode_pesanan, status, catatan_konfirmasi FROM pesanan_titipan WHERE id = ? AND pemesan_id = ?")
    .get(pesananId, pemesanId) as { id: number; kode_pesanan: string; status: string; catatan_konfirmasi: string | null } | undefined;
  if (!b) return { ok: false, galat: {}, tidakDitemukan: true };
  if (b.status !== STATUS_DIPESAN) return { ok: false, galat: { umum: "Pesanan tidak lagi menunggu persetujuan." } };
  if (!b.catatan_konfirmasi) return { ok: false, galat: { umum: "Belum ada penyesuaian harga yang perlu disetujui." } };

  const sekarang = opsi.sekarang ?? new Date();
  const hasil = jalankanPerubahan(db, () => ({ berhasil: ubahStatus(db, pesananId, STATUS_STOK_TERSEDIA, null, sekarang) }), opsi);
  if (!hasil.berhasil) return { ok: false, galat: { umum: "Pesanan tidak lagi menunggu persetujuan." } };
  return { ok: true, data: { kode: b.kode_pesanan } };
}

/**
 * Skenario Tidak Normal-1 / AC-03.2: barang habis di toko. Pesanan dibatalkan, sisa kuota slot bertambah 1,
 * dan Pemesan diberi tahu. Alasan singkat wajib diisi.
 */
export function barangHabis(db: Database.Database, pesananId: number, penyediaId: number, alasan: string, opsi: Opsi = {}): HasilPesanan<{ kode: string }> {
  const b = barisUntukPenyedia(db, pesananId, penyediaId);
  if (!b) return { ok: false, galat: {}, tidakDitemukan: true };
  if (b.status !== STATUS_DIPESAN) return { ok: false, galat: { umum: "Pesanan tidak lagi berstatus Dipesan." } };

  const alasanBersih = alasan.trim();
  if (!alasanBersih) return { ok: false, galat: { alasan: "Alasan singkat wajib diisi." } };

  const sekarang = opsi.sekarang ?? new Date();
  const hasil = jalankanPerubahan(db, () => {
    if (!ubahStatus(db, pesananId, STATUS_DIBATALKAN, alasanBersih, sekarang)) return { berhasil: false };
    db.prepare("UPDATE slot_perjalanan SET sisa_kuota = sisa_kuota + 1 WHERE id = ?").run(b.slot_id);
    const notifikasi = catatNotifikasi(db, {
      penerimaId: b.pemesan_id,
      jenis: "Pembatalan stok habis",
      pesananId,
      slotId: b.slot_id,
      isi: `Barang "${b.nama_barang}" (${b.kode_pesanan}) habis di toko dan dibatalkan. Alasan: ${alasanBersih}.`,
      sekarang,
    });
    return { berhasil: true, notifikasi };
  }, opsi);

  if (!hasil.berhasil) return { ok: false, galat: { umum: "Pesanan tidak lagi berstatus Dipesan." } };
  return { ok: true, data: { kode: b.kode_pesanan } };
}
