import fs from "node:fs";
import { muatEnvLokal, openDatabase, resolveDbPath } from "../src/lib/db";
import { tanggalWib, waktuWib } from "../src/lib/waktu";

/**
 * Memeriksa bahwa data uji memenuhi kondisi awal setiap AC yang memakai data
 * dan bahwa aturan data (sisa kuota, status, ulasan) konsisten.
 * Ini memeriksa DATA, bukan perilaku aplikasi; perilaku diuji setelah fiturnya dibangun.
 */

muatEnvLokal();
const file = resolveDbPath();
if (!fs.existsSync(file)) {
  console.error(`Database belum ada di ${file}. Jalankan: npm run db:reset`);
  process.exit(1);
}

const db = openDatabase(file);
const sekarang = new Date();
const kini = waktuWib(sekarang);
const hariIni = tanggalWib(sekarang);

type Hasil = { id: string; ok: boolean; keterangan: string };
const hasil: Hasil[] = [];
const cek = (id: string, ok: boolean, keterangan: string) => hasil.push({ id, ok, keterangan });

const satu = <T>(sql: string, ...params: unknown[]): T | undefined =>
  db.prepare(sql).get(...params) as T | undefined;

const NIM_PENYEDIA = "105225201";
const NIM_PEMESAN = "105225202";
const KODE_TERIMA = "Dibatalkan (Stok Habis)";

// ---------- Aturan data (berlaku untuk semua baris) ----------
const fkRusak = db.pragma("foreign_key_check") as unknown[];
cek("DATA-FK", fkRusak.length === 0, "semua kunci asing valid");

const kuotaTidakCocok = db
  .prepare(`
    SELECT s.id FROM slot_perjalanan s
    WHERE s.kuota_maks - (
      SELECT COUNT(*) FROM pesanan_titipan p
      WHERE p.slot_id = s.id AND p.status <> @batal
    ) <> s.sisa_kuota`)
  .all({ batal: KODE_TERIMA });
cek("DATA-KUOTA", kuotaTidakCocok.length === 0, "sisa_kuota = kuota_maks - pesanan aktif di setiap slot");

const statusTidakCocok = db
  .prepare(`
    SELECT p.kode_pesanan FROM pesanan_titipan p
    WHERE p.status <> (
      SELECT r.status FROM riwayat_status r
      WHERE r.pesanan_id = p.id ORDER BY r.waktu DESC, r.id DESC LIMIT 1)`)
  .all();
cek("DATA-STATUS", statusTidakCocok.length === 0, "status pesanan sama dengan langkah terakhir riwayat");

const pesananTanpaRiwayat = db
  .prepare(`SELECT p.id FROM pesanan_titipan p WHERE NOT EXISTS (SELECT 1 FROM riwayat_status r WHERE r.pesanan_id = p.id)`)
  .all();
cek("DATA-RIWAYAT", pesananTanpaRiwayat.length === 0, "setiap pesanan punya minimal satu riwayat status");

const ulasanSalah = db
  .prepare(`SELECT u.id FROM ulasan u JOIN pesanan_titipan p ON p.id = u.pesanan_id WHERE p.status <> 'Selesai'`)
  .all();
cek("DATA-ULASAN", ulasanSalah.length === 0, "ulasan hanya untuk pesanan berstatus Selesai (FR-08)");

// ---------- Kondisi awal per AC ----------
const penyedia = satu<{ id: number }>("SELECT id FROM pengguna WHERE nim = ?", NIM_PENYEDIA);
const pemesan = satu<{ id: number }>("SELECT id FROM pengguna WHERE nim = ?", NIM_PEMESAN);

// AC-01.1: NIM 105225009 dan emailnya belum terdaftar; alur dimulai dari formulir kosong.
const emailUji = "105225009@student.universitaspertamina.ac.id";
const sudahTerdaftar = satu("SELECT id FROM pengguna WHERE nim = ? OR email_kampus = ?", "105225009", emailUji);
cek("AC-01.1", !sudahTerdaftar, "NIM dan email 105225009 belum terdaftar (alur dimulai dari formulir)");

// AC-01.2: tidak memerlukan data. Diuji dengan email umum yang diketik saat tes.
cek("AC-01.2", true, "tidak memerlukan data (diuji dengan email non-kampus)");

// AC-02.1 dan AC-02.2: Penyedia Jasa sudah terverifikasi.
cek("AC-02.1", !!penyedia, "Penyedia Jasa terverifikasi (NIM 105225201) tersedia");
cek("AC-02.2", !!penyedia, "Penyedia Jasa terverifikasi (NIM 105225201) tersedia");

// AC-03.1: pesanan Dipesan milik slot penyedia.
const ord101 = satu<{ status: string; penyedia: string }>(
  `SELECT p.status, u.nim AS penyedia FROM pesanan_titipan p
   JOIN slot_perjalanan s ON s.id = p.slot_id JOIN pengguna u ON u.id = s.penyedia_id
   WHERE p.kode_pesanan = 'ORD-101'`);
cek("AC-03.1", ord101?.status === "Dipesan" && ord101.penyedia === NIM_PENYEDIA,
  "ORD-101 berstatus Dipesan pada slot milik penyedia");

// AC-03.2: pesanan Dipesan yang akan dibatalkan karena stok habis.
const ord102 = satu<{ status: string }>("SELECT status FROM pesanan_titipan WHERE kode_pesanan = 'ORD-102'");
cek("AC-03.2", ord102?.status === "Dipesan", "ORD-102 berstatus Dipesan");

// UC-03 Alt-1: pesanan Dipesan untuk diuji harga aktual dan persetujuan pemesan.
const ord109 = satu<{ status: string }>("SELECT status FROM pesanan_titipan WHERE kode_pesanan = 'ORD-109'");
cek("UC-03 (Alt-1)", ord109?.status === "Dipesan", "ORD-109 berstatus Dipesan untuk uji harga aktual");

// UC-06 (kondisi awal): pesanan Siap Ambil / COD Kampus tanpa ulasan, untuk konfirmasi penerimaan.
const ord110 = satu<{ status: string; id: number }>("SELECT id, status FROM pesanan_titipan WHERE kode_pesanan = 'ORD-110'");
const ulasan110 = ord110 ? satu("SELECT id FROM ulasan WHERE pesanan_id = ?", ord110.id) : undefined;
cek("UC-06 (kondisi awal)", ord110?.status === "Siap Ambil / COD Kampus" && !ulasan110, "ORD-110 berstatus Siap Ambil / COD Kampus tanpa ulasan");

// AC-04.1: slot Tokyo aktif, sisa 3, belum lewat batas tutup; pemesan tersedia.
const slotSisa3 = satu("SELECT id FROM slot_perjalanan WHERE tujuan = 'Tokyo, Jepang' AND sisa_kuota = 3 AND status = 'Aktif' AND batas_tutup >= ?", hariIni);
cek("AC-04.1", !!slotSisa3 && !!pemesan, "slot Tokyo, Jepang aktif dengan sisa kuota 3 dan belum lewat batas tutup");

// AC-04.2: slot Tokyo dengan sisa kuota 0.
const slotPenuh = satu("SELECT id FROM slot_perjalanan WHERE tujuan = 'Tokyo, Jepang' AND sisa_kuota = 0");
cek("AC-04.2", !!slotPenuh, "slot Tokyo, Jepang dengan sisa kuota 0 tersedia");

// AC-05.1: pesanan Stok Tersedia, siap diubah ke Dibeli.
const ord103 = satu<{ status: string }>("SELECT status FROM pesanan_titipan WHERE kode_pesanan = 'ORD-103'");
cek("AC-05.1", ord103?.status === "Stok Tersedia", "ORD-103 berstatus Stok Tersedia");

// AC-05.2: pesanan Dalam Pengiriman; pemesan punya token push untuk menerima notifikasi.
const ord104 = satu<{ status: string; pemesan_id: number }>("SELECT status, pemesan_id FROM pesanan_titipan WHERE kode_pesanan = 'ORD-104'");
const punyaToken = ord104 ? satu("SELECT id FROM perangkat_pengguna WHERE pengguna_id = ?", ord104.pemesan_id) : undefined;
cek("AC-05.2", ord104?.status === "Dalam Pengiriman" && !!punyaToken,
  "ORD-104 berstatus Dalam Pengiriman dan pemesannya punya perangkat push");

// AC-06.1: slot aktif dengan sisa kuota dan pemesan tersedia.
const slotAktif = satu("SELECT id FROM slot_perjalanan WHERE status = 'Aktif' AND sisa_kuota > 0 AND batas_tutup >= ?", hariIni);
cek("AC-06.1", !!slotAktif && !!pemesan, "ada slot aktif dengan sisa kuota untuk diajukan pemesan");

// AC-06.2: pesanan Selesai yang belum punya ulasan; penyedia sudah punya rata-rata rating awal.
const ord105 = satu<{ status: string; id: number }>("SELECT id, status FROM pesanan_titipan WHERE kode_pesanan = 'ORD-105'");
const ulasanOrd105 = ord105 ? satu("SELECT id FROM ulasan WHERE pesanan_id = ?", ord105.id) : undefined;
const ratingAwal = penyedia
  ? satu<{ rata: number | null }>(
      `SELECT AVG(u.bintang) AS rata FROM ulasan u
       JOIN pesanan_titipan p ON p.id = u.pesanan_id JOIN slot_perjalanan s ON s.id = p.slot_id
       WHERE s.penyedia_id = ?`, penyedia.id)
  : undefined;
cek("AC-06.2",
  ord105?.status === "Selesai" && !ulasanOrd105 && ratingAwal?.rata != null,
  "ORD-105 berstatus Selesai tanpa ulasan; penyedia sudah punya rata-rata rating awal");

// ---------- Keluaran ----------
for (const h of hasil) {
  console.log(`${h.ok ? "OK    " : "GAGAL "} ${h.id.padEnd(9)} ${h.keterangan}`);
}
console.log("\nCatatan: AC-N01.1 sampai AC-N05.1 belum ditulis di SRS, jadi tidak diperiksa di sini.");

const gagal = hasil.filter((h) => !h.ok).length;
console.log(`\n${hasil.length - gagal} dari ${hasil.length} pemeriksaan lolos.`);
db.close();
process.exit(gagal === 0 ? 0 : 1);
