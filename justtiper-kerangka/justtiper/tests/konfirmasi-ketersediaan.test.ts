import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type Database from "better-sqlite3";
import { seedTestData } from "../db/seed";
import { applySchema, openDatabase } from "../src/lib/db";
import {
  ALASAN_MAKSIMUM,
  CATATAN_MAKSIMUM,
  ambilPesanan,
  daftarPesananMasuk,
  daftarPesananSaya,
  formatRupiah,
  formatWaktu,
  indikatorStok,
  konfirmasiTersedia,
  nyatakanBarangHabis,
  riwayatPesanan,
  setujuiHargaAktual,
} from "../src/lib/pesanan";

/**
 * Pengujian UC-03 (FR-04, FR-06, AC-03.1, AC-03.2) dengan data uji dari db/seed.ts.
 * Pengguna: 1 = Penyedia (punya perangkat), 2 = Pemesan (punya perangkat), 3 = Pemesan (tanpa perangkat).
 * ORD-101 dan ORD-102 berstatus Dipesan di slot 1 (sisa 3 dari 5). ORD-106 berstatus Dipesan di slot 3 (sisa 0 dari 2).
 */

const SEKARANG = new Date(Date.UTC(2026, 11, 17, 3, 0, 0)); // 17 Des 2026, 10.00 WIB
const PENYEDIA = 1;
const PEMESAN_2 = 2;
const PEMESAN_3 = 3;

let db: Database.Database;
let folder: string;

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "justtiper-uc03-"));
  db = openDatabase(path.join(folder, "uji.db"));
  applySchema(db);
  seedTestData(db, SEKARANG);
});

afterEach(() => {
  db.close();
  fs.rmSync(folder, { recursive: true, force: true });
});

const sisaSlot = (id: number) =>
  (db.prepare("SELECT sisa_kuota AS n FROM slot_perjalanan WHERE id = ?").get(id) as { n: number }).n;
const jumlahRiwayat = (kode: string) => riwayatPesanan(db, ambilPesanan(db, kode)!.id).length;
const notifikasi = (penerima: number) =>
  db.prepare("SELECT jenis, pesanan_id, isi, waktu_kirim FROM notifikasi_terkirim WHERE penerima_id = ?").all(penerima) as {
    jenis: string; pesanan_id: number; isi: string; waktu_kirim: string;
  }[];
const kuotaTidakKonsisten = () =>
  db.prepare(`
    SELECT s.id FROM slot_perjalanan s
    WHERE s.kuota_maks - (SELECT COUNT(*) FROM pesanan_titipan p WHERE p.slot_id = s.id AND p.status <> 'Dibatalkan (Stok Habis)') <> s.sisa_kuota`).all();

describe("Kondisi awal UC-03", () => {
  test("ORD-101 berstatus Dipesan pada slot milik Penyedia", () => {
    const p = ambilPesanan(db, "ORD-101")!;
    assert.equal(p.status, "Dipesan");
    assert.equal(p.penyediaId, PENYEDIA);
    assert.equal(p.pemesanId, PEMESAN_2);
    assert.equal(p.catatanKonfirmasi, null);
  });
});

describe("AC-03.1 Skenario Normal 1: Konfirmasi Barang Tersedia", () => {
  test("AC-03.1: ORD-101 berubah menjadi Stok Tersedia dan terlihat oleh Pemesan", () => {
    const hasil = konfirmasiTersedia(db, PENYEDIA, "ORD-101", { catatan: "" }, SEKARANG);
    assert.deepEqual(hasil, { ok: true, data: { hasil: "tersedia" } });

    // Yang dibaca layar Pemesan: status dan indikator stok.
    const dilihatPemesan = ambilPesanan(db, "ORD-101")!;
    assert.equal(dilihatPemesan.status, "Stok Tersedia");
    assert.equal(indikatorStok(dilihatPemesan).kunci, "tersedia");
  });

  test("perubahan status dicatat di riwayat dengan stempel waktu WIB", () => {
    const sebelum = jumlahRiwayat("ORD-101");
    konfirmasiTersedia(db, PENYEDIA, "ORD-101", { catatan: "" }, SEKARANG);
    const riwayat = riwayatPesanan(db, ambilPesanan(db, "ORD-101")!.id);
    assert.equal(riwayat.length, sebelum + 1);
    assert.deepEqual(riwayat.at(-1), { status: "Stok Tersedia", waktu: "2026-12-17 10:00:00" });
  });

  test("FR-06: Pemesan menerima notifikasi Konfirmasi stok pada detik yang sama dengan perubahan status", () => {
    konfirmasiTersedia(db, PENYEDIA, "ORD-101", { catatan: "" }, SEKARANG);
    const n = notifikasi(PEMESAN_2);
    assert.equal(n.length, 1);
    assert.equal(n[0].jenis, "Konfirmasi stok");
    assert.equal(n[0].pesanan_id, ambilPesanan(db, "ORD-101")!.id);
    const riwayat = riwayatPesanan(db, ambilPesanan(db, "ORD-101")!.id).at(-1)!;
    const selisihDetik = (Date.parse(n[0].waktu_kirim.replace(" ", "T") + "Z") - Date.parse(riwayat.waktu.replace(" ", "T") + "Z")) / 1000;
    assert.ok(selisihDetik >= 0 && selisihDetik <= 5, `selisih ${selisihDetik} detik`);
  });

  test("kuota slot tidak berubah saat barang tersedia", () => {
    konfirmasiTersedia(db, PENYEDIA, "ORD-101", { catatan: "" }, SEKARANG);
    assert.equal(sisaSlot(1), 3);
  });

  test("Pemesan tanpa perangkat push: status berubah, tetapi tidak ada notifikasi tercatat (A-45)", () => {
    // ORD-107 sudah Stok Tersedia; gunakan ORD-106 (Pemesan 3 tanpa perangkat).
    konfirmasiTersedia(db, PENYEDIA, "ORD-106", { catatan: "" }, SEKARANG);
    assert.equal(ambilPesanan(db, "ORD-106")!.status, "Stok Tersedia");
    assert.equal(notifikasi(PEMESAN_3).length, 0);
  });

  test("tombol dua kali: permintaan kedua ditolak dan riwayat tidak bertambah dua kali", () => {
    konfirmasiTersedia(db, PENYEDIA, "ORD-101", { catatan: "" }, SEKARANG);
    const kedua = konfirmasiTersedia(db, PENYEDIA, "ORD-101", { catatan: "" }, SEKARANG);
    assert.equal(kedua.ok, false);
    assert.match(kedua.ok ? "" : kedua.galat.umum ?? "", /Stok Tersedia/);
    assert.equal(notifikasi(PEMESAN_2).length, 1);
  });
});

describe("Skenario Alternatif-1: Konfirmasi Harga Berbeda Sebelum Pembelian", () => {
  const CATATAN = "Harga aktual di toko Rp130.000";

  test("dengan catatan harga: status tetap Dipesan, catatan tersimpan, indikator menunggu persetujuan", () => {
    const hasil = konfirmasiTersedia(db, PENYEDIA, "ORD-106", { catatan: CATATAN }, SEKARANG);
    assert.deepEqual(hasil, { ok: true, data: { hasil: "menunggu_persetujuan" } });
    const p = ambilPesanan(db, "ORD-106")!;
    assert.equal(p.status, "Dipesan");
    assert.equal(p.catatanKonfirmasi, CATATAN);
    assert.equal(indikatorStok(p).kunci, "menunggu_harga");
    assert.equal(jumlahRiwayat("ORD-106"), 1, "belum ada perubahan status");
  });

  test("Pemesan diberi notifikasi Penyesuaian harga (bila punya perangkat)", () => {
    db.prepare("INSERT INTO perangkat_pengguna (pengguna_id, token_push, dibuat_pada) VALUES (3, 'token-uji-3', '2026-12-01 08:00:00')").run();
    konfirmasiTersedia(db, PENYEDIA, "ORD-106", { catatan: CATATAN }, SEKARANG);
    const n = notifikasi(PEMESAN_3);
    assert.equal(n.length, 1);
    assert.equal(n[0].jenis, "Penyesuaian harga");
    assert.ok(n[0].isi.includes(CATATAN));
  });

  test("Pemesan menyetujui: status dikunci menjadi Stok Tersedia dan riwayat bertambah", () => {
    konfirmasiTersedia(db, PENYEDIA, "ORD-106", { catatan: CATATAN }, SEKARANG);
    const hasil = setujuiHargaAktual(db, PEMESAN_3, "ORD-106", SEKARANG);
    assert.equal(hasil.ok, true);
    assert.equal(ambilPesanan(db, "ORD-106")!.status, "Stok Tersedia");
    assert.equal(riwayatPesanan(db, ambilPesanan(db, "ORD-106")!.id).at(-1)!.status, "Stok Tersedia");
    assert.equal(sisaSlot(3), 0, "kuota tidak berubah");
  });

  test("Penyedia diberi notifikasi Perubahan status setelah Pemesan menyetujui (A-44)", () => {
    konfirmasiTersedia(db, PENYEDIA, "ORD-106", { catatan: CATATAN }, SEKARANG);
    setujuiHargaAktual(db, PEMESAN_3, "ORD-106", SEKARANG);
    const n = notifikasi(PENYEDIA);
    assert.equal(n.length, 1);
    assert.equal(n[0].jenis, "Perubahan status");
  });

  test("persetujuan hanya oleh Pemesan pesanan itu", () => {
    konfirmasiTersedia(db, PENYEDIA, "ORD-106", { catatan: CATATAN }, SEKARANG);
    assert.equal(setujuiHargaAktual(db, PEMESAN_2, "ORD-106", SEKARANG).ok, false);
    assert.equal(setujuiHargaAktual(db, PENYEDIA, "ORD-106", SEKARANG).ok, false);
    assert.equal(ambilPesanan(db, "ORD-106")!.status, "Dipesan");
  });

  test("tanpa catatan harga, tidak ada yang bisa disetujui", () => {
    const hasil = setujuiHargaAktual(db, PEMESAN_2, "ORD-101", SEKARANG);
    assert.equal(hasil.ok, false);
    assert.equal(ambilPesanan(db, "ORD-101")!.status, "Dipesan");
  });

  test("selama menunggu persetujuan, Penyedia tidak bisa mengonfirmasi lagi (tidak melewati persetujuan)", () => {
    konfirmasiTersedia(db, PENYEDIA, "ORD-106", { catatan: CATATAN }, SEKARANG);
    const ulang = konfirmasiTersedia(db, PENYEDIA, "ORD-106", { catatan: "" }, SEKARANG);
    assert.equal(ulang.ok, false);
    assert.match(ulang.ok ? "" : ulang.galat.umum ?? "", /menunggu persetujuan/);
    assert.equal(ambilPesanan(db, "ORD-106")!.status, "Dipesan");
  });

  test("selama menunggu persetujuan, Penyedia masih bisa menyatakan barang habis", () => {
    konfirmasiTersedia(db, PENYEDIA, "ORD-106", { catatan: CATATAN }, SEKARANG);
    assert.equal(nyatakanBarangHabis(db, PENYEDIA, "ORD-106", { alasan: "Stok kosong" }, SEKARANG).ok, true);
    assert.equal(ambilPesanan(db, "ORD-106")!.status, "Dibatalkan (Stok Habis)");
  });

  test("catatan lebih dari batas ditolak pada kolom catatan dan tidak disimpan", () => {
    const hasil = konfirmasiTersedia(db, PENYEDIA, "ORD-106", { catatan: "x".repeat(CATATAN_MAKSIMUM + 1) }, SEKARANG);
    assert.equal(hasil.ok, false);
    assert.ok(!hasil.ok && hasil.galat.catatan);
    assert.equal(ambilPesanan(db, "ORD-106")!.catatanKonfirmasi, null);
  });
});

describe("AC-03.2 Skenario Tidak Normal-1: Barang Habis di Toko", () => {
  test("AC-03.2: ORD-102 menjadi Dibatalkan (Stok Habis) dan sisa kuota slot 1 bertambah 1 (3 menjadi 4)", () => {
    assert.equal(sisaSlot(1), 3);
    const hasil = nyatakanBarangHabis(db, PENYEDIA, "ORD-102", { alasan: "Stok di toko kosong" }, SEKARANG);
    assert.equal(hasil.ok, true);
    const p = ambilPesanan(db, "ORD-102")!;
    assert.equal(p.status, "Dibatalkan (Stok Habis)");
    assert.equal(p.alasanPembatalan, "Stok di toko kosong");
    assert.equal(indikatorStok(p).kunci, "habis");
    assert.equal(sisaSlot(1), 4);
  });

  test("riwayat bertambah satu baris Dibatalkan (Stok Habis)", () => {
    const sebelum = jumlahRiwayat("ORD-102");
    nyatakanBarangHabis(db, PENYEDIA, "ORD-102", { alasan: "Stok kosong" }, SEKARANG);
    assert.equal(jumlahRiwayat("ORD-102"), sebelum + 1);
    assert.equal(riwayatPesanan(db, ambilPesanan(db, "ORD-102")!.id).at(-1)!.status, "Dibatalkan (Stok Habis)");
  });

  test("Pemesan menerima notifikasi Pembatalan stok habis yang memuat alasan", () => {
    nyatakanBarangHabis(db, PENYEDIA, "ORD-102", { alasan: "Stok kosong" }, SEKARANG);
    const n = notifikasi(PEMESAN_2);
    assert.equal(n.length, 1);
    assert.equal(n[0].jenis, "Pembatalan stok habis");
    assert.ok(n[0].isi.includes("Stok kosong"));
  });

  test("alasan kosong atau hanya spasi ditolak pada kolom alasan; tidak ada yang berubah", () => {
    for (const alasan of ["", "   "]) {
      const hasil = nyatakanBarangHabis(db, PENYEDIA, "ORD-102", { alasan }, SEKARANG);
      assert.equal(hasil.ok, false);
      assert.equal(hasil.ok ? "" : hasil.galat.alasan, "Alasan wajib diisi.");
    }
    assert.equal(ambilPesanan(db, "ORD-102")!.status, "Dipesan");
    assert.equal(sisaSlot(1), 3);
    assert.equal(notifikasi(PEMESAN_2).length, 0);
  });

  test("alasan lebih dari batas ditolak", () => {
    const hasil = nyatakanBarangHabis(db, PENYEDIA, "ORD-102", { alasan: "x".repeat(ALASAN_MAKSIMUM + 1) }, SEKARANG);
    assert.equal(hasil.ok, false);
    assert.ok(!hasil.ok && hasil.galat.alasan);
  });

  test("dibatalkan dua kali: kuota hanya kembali sekali (NFR-04)", () => {
    nyatakanBarangHabis(db, PENYEDIA, "ORD-102", { alasan: "Stok kosong" }, SEKARANG);
    const kedua = nyatakanBarangHabis(db, PENYEDIA, "ORD-102", { alasan: "Stok kosong" }, SEKARANG);
    assert.equal(kedua.ok, false);
    assert.equal(sisaSlot(1), 4);
    assert.equal(notifikasi(PEMESAN_2).length, 1);
  });

  test("pesanan pada slot penuh (ORD-106, sisa 0 dari 2): kuota kembali menjadi 1", () => {
    nyatakanBarangHabis(db, PENYEDIA, "ORD-106", { alasan: "Stok kosong" }, SEKARANG);
    assert.equal(sisaSlot(3), 1);
  });

  test("sisa kuota tidak pernah melebihi kuota maksimal", () => {
    // Keadaan tidak konsisten yang sengaja dibuat: sisa sudah penuh walau ada pesanan aktif.
    db.prepare("UPDATE slot_perjalanan SET sisa_kuota = kuota_maks WHERE id = 1").run();
    assert.equal(nyatakanBarangHabis(db, PENYEDIA, "ORD-102", { alasan: "Stok kosong" }, SEKARANG).ok, true);
    assert.equal(sisaSlot(1), 5);
  });

  test("aturan data DATA-KUOTA tetap terpenuhi setelah pembatalan", () => {
    nyatakanBarangHabis(db, PENYEDIA, "ORD-102", { alasan: "Stok kosong" }, SEKARANG);
    nyatakanBarangHabis(db, PENYEDIA, "ORD-106", { alasan: "Stok kosong" }, SEKARANG);
    assert.deepEqual(kuotaTidakKonsisten(), []);
  });
});

describe("Otorisasi dan status yang tidak sah", () => {
  test("pengguna selain Penyedia slot tidak bisa mengonfirmasi atau membatalkan", () => {
    assert.equal(konfirmasiTersedia(db, PEMESAN_2, "ORD-101", { catatan: "" }, SEKARANG).ok, false);
    assert.equal(nyatakanBarangHabis(db, PEMESAN_2, "ORD-101", { alasan: "x" }, SEKARANG).ok, false);
    assert.equal(ambilPesanan(db, "ORD-101")!.status, "Dipesan");
    assert.equal(sisaSlot(1), 3);
  });

  test("kode pesanan yang tidak ada ditolak", () => {
    assert.equal(konfirmasiTersedia(db, PENYEDIA, "ORD-999", { catatan: "" }, SEKARANG).ok, false);
    assert.equal(nyatakanBarangHabis(db, PENYEDIA, "ORD-999", { alasan: "x" }, SEKARANG).ok, false);
    assert.equal(setujuiHargaAktual(db, PEMESAN_2, "ORD-999", SEKARANG).ok, false);
  });

  test("pesanan yang sudah melewati Dipesan tidak bisa dikonfirmasi atau dibatalkan (ORD-103, ORD-104, ORD-105)", () => {
    for (const kode of ["ORD-103", "ORD-104", "ORD-105"]) {
      const status = ambilPesanan(db, kode)!.status;
      const k = konfirmasiTersedia(db, PENYEDIA, kode, { catatan: "" }, SEKARANG);
      const b = nyatakanBarangHabis(db, PENYEDIA, kode, { alasan: "x" }, SEKARANG);
      assert.equal(k.ok, false, kode);
      assert.equal(b.ok, false, kode);
      assert.equal(ambilPesanan(db, kode)!.status, status);
    }
    assert.equal(sisaSlot(2), 1, "kuota slot 2 tidak berubah");
  });

  test("pesanan yang sudah dibatalkan tidak bisa dikonfirmasi tersedia", () => {
    nyatakanBarangHabis(db, PENYEDIA, "ORD-102", { alasan: "Stok kosong" }, SEKARANG);
    assert.equal(konfirmasiTersedia(db, PENYEDIA, "ORD-102", { catatan: "" }, SEKARANG).ok, false);
  });

  test("kegagalan tidak meninggalkan perubahan setengah jadi (transaksi)", () => {
    nyatakanBarangHabis(db, PENYEDIA, "ORD-102", { alasan: "" }, SEKARANG);
    assert.equal(jumlahRiwayat("ORD-102"), 1);
    assert.equal(sisaSlot(1), 3);
  });
});

describe("Daftar pesanan dan fungsi bantu", () => {
  test("pesanan masuk Penyedia memuat semua pesanan di slotnya; Pemesan hanya melihat miliknya", () => {
    assert.equal(daftarPesananMasuk(db, PENYEDIA).length, 8);
    assert.equal(daftarPesananMasuk(db, PEMESAN_2).length, 0);
    assert.equal(daftarPesananSaya(db, PEMESAN_2).length, 5);
    assert.equal(daftarPesananSaya(db, PEMESAN_3).length, 3);
    assert.ok(daftarPesananSaya(db, PEMESAN_2).every((p) => p.pemesanId === PEMESAN_2));
  });

  test("indikatorStok untuk setiap keadaan", () => {
    assert.equal(indikatorStok({ status: "Dipesan", catatanKonfirmasi: null }).kunci, "menunggu");
    assert.equal(indikatorStok({ status: "Dipesan", catatanKonfirmasi: "Rp1" }).kunci, "menunggu_harga");
    assert.equal(indikatorStok({ status: "Stok Tersedia", catatanKonfirmasi: null }).kunci, "tersedia");
    assert.equal(indikatorStok({ status: "Dalam Pengiriman", catatanKonfirmasi: null }).kunci, "tersedia");
    assert.equal(indikatorStok({ status: "Dibatalkan (Stok Habis)", catatanKonfirmasi: null }).kunci, "habis");
  });

  test("formatRupiah dan formatWaktu", () => {
    assert.equal(formatRupiah(120000), "Rp120.000");
    assert.equal(formatRupiah(950), "Rp950");
    assert.equal(formatRupiah(1250000), "Rp1.250.000");
    assert.equal(formatWaktu("2026-12-17 14:03:11"), "17 Desember 2026, 14.03 WIB");
  });
});
