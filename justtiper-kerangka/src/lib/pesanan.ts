import type Database from "better-sqlite3";
import { kirimNotifikasi } from "./notifikasi";
import { formatTanggal } from "./slot-perjalanan";
import { waktuWib } from "./waktu";

/**
 * Logika UC-03 "Mengonfirmasi Ketersediaan Barang" (FR-04, FR-06, AC-03.1, AC-03.2).
 * Fungsi menerima database dan waktu sebagai parameter agar bisa diuji tanpa server.
 */

export const STATUS_DIPESAN = "Dipesan";
export const STATUS_STOK_TERSEDIA = "Stok Tersedia";
export const STATUS_DIBATALKAN = "Dibatalkan (Stok Habis)";

/** Batas panjang masukan teks yang tidak diatur SRS (A-46). */
export const CATATAN_MAKSIMUM = 300;
export const ALASAN_MAKSIMUM = 200;

export type GalatPesanan = { catatan?: string; alasan?: string; umum?: string };
export type HasilAksi<T> = { ok: true; data: T } | { ok: false; galat: GalatPesanan };

export type Pesanan = {
  id: number;
  kode: string;
  slotId: number;
  tujuan: string;
  penyediaId: number;
  penyediaNama: string;
  penyediaNim: string;
  pemesanId: number;
  pemesanNama: string;
  pemesanNim: string;
  namaBarang: string;
  deskripsi: string;
  estimasiHarga: number;
  catatanKhusus: string | null;
  titikCod: string;
  status: string;
  catatanKonfirmasi: string | null;
  alasanPembatalan: string | null;
  dibuatPada: string;
};

type BarisPesanan = {
  id: number; kode_pesanan: string; slot_id: number; tujuan: string;
  penyedia_id: number; penyedia_nama: string; penyedia_nim: string;
  pemesan_id: number; pemesan_nama: string; pemesan_nim: string;
  nama_barang: string; deskripsi: string; estimasi_harga: number; catatan_khusus: string | null;
  titik_cod: string; status: string; catatan_konfirmasi: string | null;
  alasan_pembatalan: string | null; dibuat_pada: string;
};

const SQL_PESANAN = `
  SELECT p.id, p.kode_pesanan, p.slot_id, s.tujuan,
         s.penyedia_id, up.nama_lengkap AS penyedia_nama, up.nim AS penyedia_nim,
         p.pemesan_id, um.nama_lengkap AS pemesan_nama, um.nim AS pemesan_nim,
         p.nama_barang, p.deskripsi, p.estimasi_harga, p.catatan_khusus, p.titik_cod,
         p.status, p.catatan_konfirmasi, p.alasan_pembatalan, p.dibuat_pada
  FROM pesanan_titipan p
  JOIN slot_perjalanan s ON s.id = p.slot_id
  JOIN pengguna up ON up.id = s.penyedia_id
  JOIN pengguna um ON um.id = p.pemesan_id`;

function kePesanan(b: BarisPesanan): Pesanan {
  return {
    id: b.id, kode: b.kode_pesanan, slotId: b.slot_id, tujuan: b.tujuan,
    penyediaId: b.penyedia_id, penyediaNama: b.penyedia_nama, penyediaNim: b.penyedia_nim,
    pemesanId: b.pemesan_id, pemesanNama: b.pemesan_nama, pemesanNim: b.pemesan_nim,
    namaBarang: b.nama_barang, deskripsi: b.deskripsi, estimasiHarga: b.estimasi_harga,
    catatanKhusus: b.catatan_khusus, titikCod: b.titik_cod, status: b.status,
    catatanKonfirmasi: b.catatan_konfirmasi, alasanPembatalan: b.alasan_pembatalan, dibuatPada: b.dibuat_pada,
  };
}

export function ambilPesanan(db: Database.Database, kode: string): Pesanan | undefined {
  const b = db.prepare(`${SQL_PESANAN} WHERE p.kode_pesanan = ?`).get(kode) as BarisPesanan | undefined;
  return b ? kePesanan(b) : undefined;
}

/** Pesanan pada slot milik penyedia (pesanan masuk), terbaru lebih dulu. */
export function daftarPesananMasuk(db: Database.Database, penyediaId: number): Pesanan[] {
  const baris = db
    .prepare(`${SQL_PESANAN} WHERE s.penyedia_id = ? ORDER BY p.dibuat_pada DESC, p.id DESC`)
    .all(penyediaId) as BarisPesanan[];
  return baris.map(kePesanan);
}

/** Pesanan yang diajukan pengguna sebagai Pemesan, terbaru lebih dulu. */
export function daftarPesananSaya(db: Database.Database, pemesanId: number): Pesanan[] {
  const baris = db
    .prepare(`${SQL_PESANAN} WHERE p.pemesan_id = ? ORDER BY p.dibuat_pada DESC, p.id DESC`)
    .all(pemesanId) as BarisPesanan[];
  return baris.map(kePesanan);
}

export type RiwayatStatus = { status: string; waktu: string };

export function riwayatPesanan(db: Database.Database, pesananId: number): RiwayatStatus[] {
  return db
    .prepare("SELECT status, waktu FROM riwayat_status WHERE pesanan_id = ? ORDER BY waktu ASC, id ASC")
    .all(pesananId) as RiwayatStatus[];
}

export type IndikatorStok = {
  kunci: "menunggu" | "menunggu_harga" | "tersedia" | "habis";
  teks: string;
};

/** Indikator ketersediaan stok untuk layar Pemesan dan Penyedia (Bab 5.1, Layar 3). */
export function indikatorStok(p: Pick<Pesanan, "status" | "catatanKonfirmasi">): IndikatorStok {
  if (p.status === STATUS_DIBATALKAN) return { kunci: "habis", teks: "Stok habis" };
  if (p.status === STATUS_DIPESAN) {
    return p.catatanKonfirmasi
      ? { kunci: "menunggu_harga", teks: "Menunggu persetujuan harga dari Pemesan" }
      : { kunci: "menunggu", teks: "Menunggu konfirmasi Penyedia Jasa" };
  }
  return { kunci: "tersedia", teks: "Stok tersedia" };
}

export function formatRupiah(angka: number): string {
  return `Rp${String(angka).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

/** "2026-12-17 14:03:11" menjadi "17 Desember 2026, 14.03 WIB". */
export function formatWaktu(waktu: string): string {
  const [tanggal, jam] = waktu.split(" ");
  return `${formatTanggal(tanggal)}, ${jam.slice(0, 5).replace(":", ".")} WIB`;
}

function tambahRiwayat(db: Database.Database, pesananId: number, status: string, sekarang: Date): void {
  db.prepare("INSERT INTO riwayat_status (pesanan_id, status, waktu) VALUES (?, ?, ?)").run(
    pesananId, status, waktuWib(sekarang),
  );
}

const GALAT_BUKAN_MILIK: GalatPesanan = { umum: "Pesanan tidak ditemukan atau bukan pesanan pada slot Anda." };

function galatStatus(p: Pesanan): GalatPesanan {
  return { umum: `Pesanan sudah diproses. Status saat ini: ${p.status}.` };
}

/**
 * Skenario Normal 1 langkah 3 sampai 4, dan Skenario Alternatif-1 langkah 1 sampai 2.
 *  - Tanpa catatan: status menjadi "Stok Tersedia" dan Pemesan diberi notifikasi "Konfirmasi stok" (AC-03.1).
 *  - Dengan catatan (harga aktual): status tetap "Dipesan" sampai Pemesan menyetujui; Pemesan diberi
 *    notifikasi "Penyesuaian harga" (A-11, A-43).
 */
export function konfirmasiTersedia(
  db: Database.Database,
  penyediaId: number,
  kode: string,
  masukan: { catatan: string },
  sekarang: Date = new Date(),
): HasilAksi<{ hasil: "tersedia" | "menunggu_persetujuan" }> {
  const catatan = masukan.catatan.trim();

  return db
    .transaction((): HasilAksi<{ hasil: "tersedia" | "menunggu_persetujuan" }> => {
      const p = ambilPesanan(db, kode);
      if (!p || p.penyediaId !== penyediaId) return { ok: false, galat: GALAT_BUKAN_MILIK };
      if (p.status !== STATUS_DIPESAN) return { ok: false, galat: galatStatus(p) };
      if (p.catatanKonfirmasi) {
        return { ok: false, galat: { umum: "Pesanan sedang menunggu persetujuan harga dari Pemesan." } };
      }
      if (catatan.length > CATATAN_MAKSIMUM) {
        return { ok: false, galat: { catatan: `Catatan maksimal ${CATATAN_MAKSIMUM} karakter.` } };
      }

      if (catatan) {
        db.prepare("UPDATE pesanan_titipan SET catatan_konfirmasi = ? WHERE id = ?").run(catatan, p.id);
        kirimNotifikasi(db, {
          penerimaId: p.pemesanId,
          jenis: "Penyesuaian harga",
          pesananId: p.id,
          isi: `Penyedia mencantumkan harga aktual untuk ${p.kode} (${p.namaBarang}): ${catatan}. Mohon setujui di detail pesanan.`,
        }, sekarang);
        return { ok: true, data: { hasil: "menunggu_persetujuan" } };
      }

      db.prepare("UPDATE pesanan_titipan SET status = ? WHERE id = ?").run(STATUS_STOK_TERSEDIA, p.id);
      tambahRiwayat(db, p.id, STATUS_STOK_TERSEDIA, sekarang);
      kirimNotifikasi(db, {
        penerimaId: p.pemesanId,
        jenis: "Konfirmasi stok",
        pesananId: p.id,
        isi: `Barang ${p.namaBarang} (${p.kode}) tersedia di toko tujuan.`,
      }, sekarang);
      return { ok: true, data: { hasil: "tersedia" } };
    })
    .immediate();
}

/**
 * Skenario Alternatif-1 langkah 3 sampai 4: Pemesan menyetujui harga aktual, dan status dikunci
 * menjadi "Stok Tersedia" (A-11). Penyedia diberi notifikasi "Perubahan status" (A-44).
 */
export function setujuiHargaAktual(
  db: Database.Database,
  pemesanId: number,
  kode: string,
  sekarang: Date = new Date(),
): HasilAksi<{ kode: string }> {
  return db
    .transaction((): HasilAksi<{ kode: string }> => {
      const p = ambilPesanan(db, kode);
      if (!p || p.pemesanId !== pemesanId) {
        return { ok: false, galat: { umum: "Pesanan tidak ditemukan atau bukan pesanan Anda." } };
      }
      if (p.status !== STATUS_DIPESAN) return { ok: false, galat: galatStatus(p) };
      if (!p.catatanKonfirmasi) {
        return { ok: false, galat: { umum: "Tidak ada penyesuaian harga yang perlu disetujui." } };
      }

      db.prepare("UPDATE pesanan_titipan SET status = ? WHERE id = ?").run(STATUS_STOK_TERSEDIA, p.id);
      tambahRiwayat(db, p.id, STATUS_STOK_TERSEDIA, sekarang);
      kirimNotifikasi(db, {
        penerimaId: p.penyediaId,
        jenis: "Perubahan status",
        pesananId: p.id,
        isi: `${p.pemesanNama} menyetujui harga aktual ${p.kode}. Status: ${STATUS_STOK_TERSEDIA}.`,
      }, sekarang);
      return { ok: true, data: { kode: p.kode } };
    })
    .immediate();
}

/**
 * Skenario Tidak Normal-1 dan AC-03.2: barang habis. Pesanan dibatalkan, 1 kuota kembali ke slot,
 * dan Pemesan diberi notifikasi "Pembatalan stok habis". Semuanya dalam satu transaksi, sehingga
 * kuota tidak bisa bertambah dua kali untuk pesanan yang sama (NFR-04).
 */
export function nyatakanBarangHabis(
  db: Database.Database,
  penyediaId: number,
  kode: string,
  masukan: { alasan: string },
  sekarang: Date = new Date(),
): HasilAksi<{ kode: string }> {
  const alasan = masukan.alasan.trim();

  return db
    .transaction((): HasilAksi<{ kode: string }> => {
      const p = ambilPesanan(db, kode);
      if (!p || p.penyediaId !== penyediaId) return { ok: false, galat: GALAT_BUKAN_MILIK };
      if (p.status !== STATUS_DIPESAN) return { ok: false, galat: galatStatus(p) };
      if (!alasan) return { ok: false, galat: { alasan: "Alasan wajib diisi." } };
      if (alasan.length > ALASAN_MAKSIMUM) {
        return { ok: false, galat: { alasan: `Alasan maksimal ${ALASAN_MAKSIMUM} karakter.` } };
      }

      db.prepare("UPDATE pesanan_titipan SET status = ?, alasan_pembatalan = ? WHERE id = ?").run(
        STATUS_DIBATALKAN, alasan, p.id,
      );
      tambahRiwayat(db, p.id, STATUS_DIBATALKAN, sekarang);
      // Batas atas kuota_maks menjaga CHECK sisa_kuota <= kuota_maks tetap terpenuhi.
      db.prepare("UPDATE slot_perjalanan SET sisa_kuota = MIN(kuota_maks, sisa_kuota + 1) WHERE id = ?").run(p.slotId);
      kirimNotifikasi(db, {
        penerimaId: p.pemesanId,
        jenis: "Pembatalan stok habis",
        pesananId: p.id,
        isi: `Pesanan ${p.kode} (${p.namaBarang}) dibatalkan karena stok habis. Alasan: ${alasan}.`,
      }, sekarang);
      return { ok: true, data: { kode: p.kode } };
    })
    .immediate();
}
