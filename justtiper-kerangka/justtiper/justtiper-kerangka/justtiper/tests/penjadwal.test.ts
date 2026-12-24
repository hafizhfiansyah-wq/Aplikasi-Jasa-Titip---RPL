import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type Database from "better-sqlite3";
import { applySchema, openDatabase } from "../src/lib/db";
import { jalankanPengingatH1 } from "../src/lib/penjadwal";

/** Pengujian Penjadwal Notifikasi, UC-05 Alternatif-1 (pengingat H-1 sebelum batas tutup slot). */

// 16 Desember 2026, 08.00 WIB. Batas tutup slot pada 17 Desember berarti hari ini adalah H-1.
const H_MIN_1 = new Date(Date.UTC(2026, 11, 16, 1, 0, 0));
const BATAS_BESOK = "2026-12-17";

let db: Database.Database;
let folder: string;
let penyedia: number;
let pemesanA: number;
let pemesanB: number;
let slot: number;
let didorong: number[];
const dorong = (penerima: number) => {
  didorong.push(penerima);
};

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "justtiper-penjadwal-"));
  db = openDatabase(path.join(folder, "uji.db"));
  applySchema(db);
  didorong = [];
  const pengguna = (nim: string) =>
    Number(
      db.prepare("INSERT INTO pengguna (nim, email_kampus, nama_lengkap, nomor_ponsel, dibuat_pada) VALUES (?, ?, ?, ?, ?)")
        .run(nim, `${nim}@student.universitaspertamina.ac.id`, `Pengguna ${nim}`, "081200000000", "2026-11-01 08:00:00").lastInsertRowid,
    );
  penyedia = pengguna("105225201");
  pemesanA = pengguna("105225202");
  pemesanB = pengguna("105225203");
  slot = Number(
    db.prepare(`INSERT INTO slot_perjalanan (penyedia_id, tujuan, batas_tutup, estimasi_tiba, kuota_maks, sisa_kuota, status, dibuat_pada)
                VALUES (?, 'Tokyo, Jepang', ?, '2026-12-25', 5, 2, 'Aktif', '2026-12-01 08:00:00')`)
      .run(penyedia, BATAS_BESOK).lastInsertRowid,
  );
});

afterEach(() => {
  db.close();
  fs.rmSync(folder, { recursive: true, force: true });
});

function pesanan(kode: string, pemesan: number, status: string, idSlot = slot): number {
  return Number(
    db.prepare(`INSERT INTO pesanan_titipan (kode_pesanan, slot_id, pemesan_id, nama_barang, deskripsi, estimasi_harga, titik_cod, status, dibuat_pada)
                VALUES (?, ?, ?, 'Barang uji', 'Deskripsi', 100000, 'Kantin Utama', ?, '2026-12-10 09:00:00')`)
      .run(kode, idSlot, pemesan, status).lastInsertRowid,
  );
}

const jumlah = (jenis: string) => (db.prepare("SELECT COUNT(*) AS n FROM notifikasi_terkirim WHERE jenis = ?").get(jenis) as { n: number }).n;

describe("UC-05 Alternatif-1: pengingat otomatis H-1 oleh Penjadwal Notifikasi", () => {
  test("Alt-1: penyedia dan pemesan pesanan aktif diingatkan pada H-1 sebelum batas tutup", () => {
    pesanan("ORD-201", pemesanA, "Dipesan");
    pesanan("ORD-202", pemesanB, "Stok Tersedia");
    const hasil = jalankanPengingatH1(db, H_MIN_1, { kirimPush: dorong });
    assert.equal(hasil.pengingatDikirim, 3, "1 penyedia + 2 pemesan");
    assert.equal(jumlah("Pengingat jadwal"), 3);
    assert.deepEqual([...didorong].sort(), [penyedia, pemesanA, pemesanB].sort());
  });

  test("Alt-1: pengingat dicatat dengan slot dan pesanan yang bersangkutan", () => {
    const idPesanan = pesanan("ORD-201", pemesanA, "Dipesan");
    jalankanPengingatH1(db, H_MIN_1, { kirimPush: () => {} });
    const dariPemesan = db.prepare("SELECT slot_id, pesanan_id FROM notifikasi_terkirim WHERE penerima_id = ? AND jenis = 'Pengingat jadwal'")
      .get(pemesanA) as { slot_id: number; pesanan_id: number };
    assert.equal(dariPemesan.slot_id, slot);
    assert.equal(dariPemesan.pesanan_id, idPesanan);
    const dariPenyedia = db.prepare("SELECT slot_id, pesanan_id FROM notifikasi_terkirim WHERE penerima_id = ? AND jenis = 'Pengingat jadwal'")
      .get(penyedia) as { slot_id: number; pesanan_id: number | null };
    assert.equal(dariPenyedia.slot_id, slot);
    assert.equal(dariPenyedia.pesanan_id, null, "pengingat penyedia bersifat per slot");
  });

  test("Alt-1: pengingat hanya dikirim sekali meskipun penjadwal berjalan berulang kali (A-62)", () => {
    pesanan("ORD-201", pemesanA, "Dipesan");
    jalankanPengingatH1(db, H_MIN_1, { kirimPush: () => {} });
    const kedua = jalankanPengingatH1(db, H_MIN_1, { kirimPush: () => {} });
    assert.equal(kedua.pengingatDikirim, 0);
    assert.equal(kedua.dilewati, 2);
    assert.equal(jumlah("Pengingat jadwal"), 2, "tidak ada pengingat ganda");
  });

  test("Alt-1: pesanan Selesai dan Dibatalkan tidak diingatkan", () => {
    pesanan("ORD-201", pemesanA, "Selesai");
    pesanan("ORD-202", pemesanB, "Dibatalkan (Stok Habis)");
    const hasil = jalankanPengingatH1(db, H_MIN_1, { kirimPush: () => {} });
    assert.equal(jumlah("Pengingat jadwal"), 1, "hanya penyedia yang diingatkan");
    assert.equal(hasil.pengingatDikirim, 1);
  });

  test("Alt-1: penyedia diingatkan sekali per slot, walaupun slot memiliki banyak pesanan", () => {
    pesanan("ORD-201", pemesanA, "Dipesan");
    pesanan("ORD-202", pemesanA, "Stok Tersedia");
    pesanan("ORD-203", pemesanB, "Dibeli");
    jalankanPengingatH1(db, H_MIN_1, { kirimPush: () => {} });
    const dariPenyedia = (db.prepare("SELECT COUNT(*) AS n FROM notifikasi_terkirim WHERE penerima_id = ? AND jenis = 'Pengingat jadwal'")
      .get(penyedia) as { n: number }).n;
    assert.equal(dariPenyedia, 1);
  });

  test("Alt-1: slot yang batas tutupnya bukan besok tidak diingatkan", () => {
    db.prepare("UPDATE slot_perjalanan SET batas_tutup = '2026-12-18' WHERE id = ?").run(slot);
    pesanan("ORD-201", pemesanA, "Dipesan");
    const hasil = jalankanPengingatH1(db, H_MIN_1, { kirimPush: () => {} });
    assert.equal(hasil.pengingatDikirim, 0);
    assert.equal(jumlah("Pengingat jadwal"), 0);
  });

  test("Alt-1: pada hari batas tutup itu sendiri tidak ada pengingat H-1", () => {
    pesanan("ORD-201", pemesanA, "Dipesan");
    const hariH = new Date(Date.UTC(2026, 11, 17, 1, 0, 0));
    const hasil = jalankanPengingatH1(db, hariH, { kirimPush: () => {} });
    assert.equal(hasil.pengingatDikirim, 0);
  });

  test("Alt-1: pengingat didorong ke perangkat setelah dicatat", () => {
    pesanan("ORD-201", pemesanA, "Dipesan");
    jalankanPengingatH1(db, H_MIN_1, { kirimPush: dorong });
    assert.equal(didorong.length, 2);
    assert.ok(didorong.includes(penyedia) && didorong.includes(pemesanA));
  });
});
