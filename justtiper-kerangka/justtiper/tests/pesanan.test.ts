import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type Database from "better-sqlite3";
import { applySchema, openDatabase } from "../src/lib/db";
import {
  ambilPesananPemesan,
  ambilPesananPenyedia,
  barangHabis,
  konfirmasiTersedia,
  kirimHargaAktual,
  setujuiHarga,
} from "../src/lib/pesanan";

/** Pengujian UC-03 (FR-04, FR-06, AC-03.1, AC-03.2, dan Alt-1 serta Tidak Normal-1). */

const SEKARANG = new Date(Date.UTC(2026, 11, 21, 3, 0, 0));
const TANPA_PUSH = { kirimPush: () => {}, sekarang: SEKARANG };

let db: Database.Database;
let folder: string;
let penyedia: number;
let penyediaLain: number;
let pemesan: number;
let pemesanLain: number;
let slot: number;

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "justtiper-pesanan-"));
  db = openDatabase(path.join(folder, "uji.db"));
  applySchema(db);
  const pengguna = (nim: string, nama: string) =>
    Number(
      db.prepare("INSERT INTO pengguna (nim, email_kampus, nama_lengkap, nomor_ponsel, dibuat_pada) VALUES (?, ?, ?, ?, ?)")
        .run(nim, `${nim}@student.universitaspertamina.ac.id`, nama, "081200000000", "2026-11-01 08:00:00").lastInsertRowid,
    );
  penyedia = pengguna("105225201", "Dewi Anggraini");
  penyediaLain = pengguna("105225204", "Andi Saputra");
  pemesan = pengguna("105225202", "Rizky Pratama");
  pemesanLain = pengguna("105225203", "Salsa Maharani");
  // Slot dengan kuota 5 dan belum ada pesanan aktif. buatPesanan() mengurangi sisa kuota seperti aturan data.
  slot = Number(
    db.prepare(`INSERT INTO slot_perjalanan (penyedia_id, tujuan, batas_tutup, estimasi_tiba, kuota_maks, sisa_kuota, status, dibuat_pada)
                VALUES (?, 'Tokyo, Jepang', '2026-12-28', '2027-01-03', 5, 5, 'Aktif', '2026-12-01 08:00:00')`)
      .run(penyedia).lastInsertRowid,
  );
});

afterEach(() => {
  db.close();
  fs.rmSync(folder, { recursive: true, force: true });
});

/** Membuat pesanan Dipesan (atau status lain) pada slot uji. */
function buatPesanan(kode: string, status = "Dipesan", catatan: string | null = null, pemesanId = pemesan): number {
  const id = Number(
    db.prepare(`INSERT INTO pesanan_titipan (kode_pesanan, slot_id, pemesan_id, nama_barang, deskripsi, estimasi_harga,
                  titik_cod, status, catatan_konfirmasi, dibuat_pada)
                VALUES (?, ?, ?, 'Tas ransel laptop', 'Warna hitam', 420000, 'Gerbang Utama', ?, ?, '2026-12-10 09:00:00')`)
      .run(kode, slot, pemesanId, status, catatan).lastInsertRowid,
  );
  db.prepare("INSERT INTO riwayat_status (pesanan_id, status, waktu) VALUES (?, 'Dipesan', '2026-12-10 09:00:00')").run(id);
  if (status !== "Dibatalkan (Stok Habis)") {
    db.prepare("UPDATE slot_perjalanan SET sisa_kuota = sisa_kuota - 1 WHERE id = ?").run(slot);
  }
  return id;
}

const status = (id: number) => (db.prepare("SELECT status FROM pesanan_titipan WHERE id = ?").get(id) as { status: string }).status;
const sisaKuota = () => (db.prepare("SELECT sisa_kuota FROM slot_perjalanan WHERE id = ?").get(slot) as { sisa_kuota: number }).sisa_kuota;
const jumlahNotifikasi = (jenis: string) =>
  (db.prepare("SELECT COUNT(*) AS n FROM notifikasi_terkirim WHERE jenis = ?").get(jenis) as { n: number }).n;

describe("AC-03.1 Skenario Normal 1: Konfirmasi Tersedia", () => {
  test("AC-03.1: Konfirmasi Tersedia mengubah status menjadi Stok Tersedia dan menambah riwayat", () => {
    const id = buatPesanan("ORD-101");
    const hasil = konfirmasiTersedia(db, id, penyedia, TANPA_PUSH);
    assert.equal(hasil.ok, true);
    assert.equal(status(id), "Stok Tersedia");
    const riwayat = db.prepare("SELECT status FROM riwayat_status WHERE pesanan_id = ? ORDER BY id").all(id) as { status: string }[];
    assert.deepEqual(riwayat.map((r) => r.status), ["Dipesan", "Stok Tersedia"]);
    assert.equal(sisaKuota(), 4, "konfirmasi tersedia tidak mengubah sisa kuota");
  });

  test("AC-03.1: status yang sama terlihat oleh Pemesan pada pesanannya", () => {
    const id = buatPesanan("ORD-101");
    konfirmasiTersedia(db, id, penyedia, TANPA_PUSH);
    const dilihat = ambilPesananPemesan(db, id, pemesan);
    assert.equal(dilihat?.status, "Stok Tersedia");
  });

  test("FR-06 / Normal 1 langkah 4: notifikasi konfirmasi stok tercatat untuk Pemesan dengan waktu kirim", () => {
    const id = buatPesanan("ORD-101");
    konfirmasiTersedia(db, id, penyedia, TANPA_PUSH);
    const n = db.prepare("SELECT penerima_id, pesanan_id, waktu_kirim FROM notifikasi_terkirim WHERE jenis = 'Konfirmasi stok'")
      .get() as { penerima_id: number; pesanan_id: number; waktu_kirim: string };
    assert.equal(n.penerima_id, pemesan);
    assert.equal(n.pesanan_id, id);
    assert.equal(n.waktu_kirim, "2026-12-21 10:00:00", "waktu kirim dicatat dalam WIB");
  });

  test("AC-03.1: penyedia lain tidak dapat mengonfirmasi pesanan ini", () => {
    const id = buatPesanan("ORD-101");
    const hasil = konfirmasiTersedia(db, id, penyediaLain, TANPA_PUSH);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.tidakDitemukan, true);
    assert.equal(status(id), "Dipesan");
    assert.equal(ambilPesananPenyedia(db, id, penyediaLain), null);
  });

  test("AC-03.1 (syarat): pesanan yang sudah Stok Tersedia tidak dapat dikonfirmasi ulang", () => {
    const id = buatPesanan("ORD-101", "Stok Tersedia");
    const hasil = konfirmasiTersedia(db, id, penyedia, TANPA_PUSH);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.umum, "Pesanan tidak lagi berstatus Dipesan.");
    assert.equal(jumlahNotifikasi("Konfirmasi stok"), 0);
  });
});

describe("AC-03.2 Skenario Tidak Normal-1: Barang Habis / Tidak Tersedia", () => {
  test("AC-03.2: barang habis dengan alasan membatalkan pesanan dan mengembalikan 1 kuota", () => {
    const id = buatPesanan("ORD-102");
    const hasil = barangHabis(db, id, penyedia, "Stok kosong di rak", TANPA_PUSH);
    assert.equal(hasil.ok, true);
    assert.equal(status(id), "Dibatalkan (Stok Habis)");
    assert.equal(sisaKuota(), 5, "sisa kuota bertambah 1 unit");
    const alasan = (db.prepare("SELECT alasan_pembatalan FROM pesanan_titipan WHERE id = ?").get(id) as { alasan_pembatalan: string }).alasan_pembatalan;
    assert.equal(alasan, "Stok kosong di rak");
  });

  test("AC-03.2: pembatalan dicatat di riwayat dan diberitahukan kepada Pemesan", () => {
    const id = buatPesanan("ORD-102");
    barangHabis(db, id, penyedia, "Stok kosong di rak", TANPA_PUSH);
    const riwayat = db.prepare("SELECT status FROM riwayat_status WHERE pesanan_id = ? ORDER BY id").all(id) as { status: string }[];
    assert.equal(riwayat[riwayat.length - 1].status, "Dibatalkan (Stok Habis)");
    const n = db.prepare("SELECT penerima_id FROM notifikasi_terkirim WHERE jenis = 'Pembatalan stok habis'").get() as { penerima_id: number };
    assert.equal(n.penerima_id, pemesan);
  });

  test("AC-03.2: alasan kosong ditolak, dan tidak ada yang berubah", () => {
    const id = buatPesanan("ORD-102");
    const hasil = barangHabis(db, id, penyedia, "   ", TANPA_PUSH);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.alasan, "Alasan singkat wajib diisi.");
    assert.equal(status(id), "Dipesan");
    assert.equal(sisaKuota(), 4);
  });

  test("AC-03.2 (invarian): sisa kuota tetap sama dengan kuota maksimal dikurangi pesanan aktif", () => {
    const a = buatPesanan("ORD-102");
    buatPesanan("ORD-103");
    barangHabis(db, a, penyedia, "Habis", TANPA_PUSH);
    const slotBaris = db.prepare("SELECT kuota_maks, sisa_kuota FROM slot_perjalanan WHERE id = ?").get(slot) as { kuota_maks: number; sisa_kuota: number };
    const aktif = (db.prepare("SELECT COUNT(*) AS n FROM pesanan_titipan WHERE slot_id = ? AND status <> 'Dibatalkan (Stok Habis)'").get(slot) as { n: number }).n;
    assert.equal(slotBaris.sisa_kuota, slotBaris.kuota_maks - aktif);
  });

  test("AC-03.2 (syarat): barang habis tidak dapat diterapkan pada pesanan yang sudah tersedia", () => {
    const id = buatPesanan("ORD-102", "Stok Tersedia");
    const hasil = barangHabis(db, id, penyedia, "Terlambat", TANPA_PUSH);
    assert.equal(hasil.ok, false);
    assert.equal(sisaKuota(), 4, "kuota tidak boleh bertambah");
  });
});

describe("UC-03 Skenario Alternatif-1: harga aktual berbeda sebelum pembelian", () => {
  test("Alt-1 langkah 1-2: harga aktual tercatat, status tetap Dipesan, dan Pemesan diberi tahu", () => {
    const id = buatPesanan("ORD-109");
    const hasil = kirimHargaAktual(db, id, penyedia, "Rp 155.000", TANPA_PUSH);
    assert.equal(hasil.ok, true);
    assert.equal(status(id), "Dipesan");
    const catatan = (db.prepare("SELECT catatan_konfirmasi FROM pesanan_titipan WHERE id = ?").get(id) as { catatan_konfirmasi: string }).catatan_konfirmasi;
    assert.equal(catatan, "Rp 155.000");
    assert.equal(jumlahNotifikasi("Penyesuaian harga"), 1);
  });

  test("Alt-1 langkah 3-4: Pemesan menyetujui harga dan status dikunci menjadi Stok Tersedia", () => {
    const id = buatPesanan("ORD-109");
    kirimHargaAktual(db, id, penyedia, "Rp 155.000", TANPA_PUSH);
    const hasil = setujuiHarga(db, id, pemesan, TANPA_PUSH);
    assert.equal(hasil.ok, true);
    assert.equal(status(id), "Stok Tersedia");
    assert.equal(ambilPesananPemesan(db, id, pemesan)?.catatanKonfirmasi, "Rp 155.000", "kesepakatan harga tetap tercatat");
  });

  test("Alt-1: persetujuan tanpa penyesuaian harga ditolak", () => {
    const id = buatPesanan("ORD-109");
    const hasil = setujuiHarga(db, id, pemesan, TANPA_PUSH);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.umum, "Belum ada penyesuaian harga yang perlu disetujui.");
    assert.equal(status(id), "Dipesan");
  });

  test("Alt-1: Pemesan lain tidak dapat menyetujui harga pesanan ini", () => {
    const id = buatPesanan("ORD-109");
    kirimHargaAktual(db, id, penyedia, "Rp 155.000", TANPA_PUSH);
    const hasil = setujuiHarga(db, id, pemesanLain, TANPA_PUSH);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.tidakDitemukan, true);
    assert.equal(status(id), "Dipesan");
  });

  test("Tidak Normal-1 (Alt-1): harga aktual kosong ditolak", () => {
    const id = buatPesanan("ORD-109");
    const hasil = kirimHargaAktual(db, id, penyedia, "  ", TANPA_PUSH);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.catatan, "Harga aktual wajib diisi.");
    assert.equal(jumlahNotifikasi("Penyesuaian harga"), 0);
  });

  test("Alt-1: pesanan yang sudah dibatalkan tidak lagi menerima penyesuaian harga", () => {
    const id = buatPesanan("ORD-109");
    barangHabis(db, id, penyedia, "Habis", TANPA_PUSH);
    const hasil = kirimHargaAktual(db, id, penyedia, "Rp 155.000", TANPA_PUSH);
    assert.equal(hasil.ok, false);
    assert.equal(setujuiHarga(db, id, pemesan, TANPA_PUSH).ok, false);
    assert.equal(status(id), "Dibatalkan (Stok Habis)");
  });
});
