import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type Database from "better-sqlite3";
import { applySchema, openDatabase } from "../src/lib/db";
import { bukaSlot, daftarSlotAktif, validasiSlot, ubahSlot, type MasukanSlot } from "../src/lib/slot";

/** Pengujian UC-02 (FR-02, AC-02.1, AC-02.2, dan skenario Alternatif-1 serta Tidak Normal-1). */

const SEKARANG = new Date(Date.UTC(2026, 11, 17, 3, 0, 0)); // 17 Desember 2026, 10.00 WIB
const MASUKAN_VALID: MasukanSlot = {
  tujuan: "Tokyo, Jepang",
  batasTutup: "2026-12-24",
  estimasiTiba: "2026-12-29",
  kuotaMaks: "5",
};

let db: Database.Database;
let folder: string;
let penyedia: number;
let penyediaLain: number;

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "justtiper-slot-"));
  db = openDatabase(path.join(folder, "uji.db"));
  applySchema(db);
  const tambahPengguna = (nim: string, nama: string) =>
    Number(
      db.prepare("INSERT INTO pengguna (nim, email_kampus, nama_lengkap, nomor_ponsel, dibuat_pada) VALUES (?, ?, ?, ?, ?)")
        .run(nim, `${nim}@student.universitaspertamina.ac.id`, nama, "081200000000", "2026-11-01 08:00:00")
        .lastInsertRowid,
    );
  penyedia = tambahPengguna("105225201", "Dewi Anggraini");
  penyediaLain = tambahPengguna("105225202", "Rizky Pratama");
});

afterEach(() => {
  db.close();
  fs.rmSync(folder, { recursive: true, force: true });
});

const jumlah = (sql: string, ...params: unknown[]) => (db.prepare(sql).get(...params) as { n: number }).n;
const ambilSlot = (id: number) =>
  db.prepare("SELECT kuota_maks, sisa_kuota, batas_tutup, estimasi_tiba, status FROM slot_perjalanan WHERE id = ?")
    .get(id) as { kuota_maks: number; sisa_kuota: number; batas_tutup: string; estimasi_tiba: string; status: string };

function bukaSlotUji(masukan: Partial<MasukanSlot> = {}, oleh = penyedia): number {
  const hasil = bukaSlot(db, { ...MASUKAN_VALID, ...masukan }, oleh, SEKARANG);
  assert.equal(hasil.ok, true, "slot uji harus berhasil dibuka");
  if (!hasil.ok) throw new Error("tidak mungkin");
  return hasil.data.slotId;
}

describe("AC-02.1 Skenario Normal 1: publikasi slot perjalanan baru", () => {
  test("AC-02.1: slot valid tersimpan dengan status Aktif dan sisa kuota sama dengan kuota", () => {
    const id = bukaSlotUji();
    const slot = ambilSlot(id);
    assert.equal(slot.status, "Aktif");
    assert.equal(slot.kuota_maks, 5);
    assert.equal(slot.sisa_kuota, 5);
    assert.equal(slot.batas_tutup, "2026-12-24");
    assert.equal(slot.estimasi_tiba, "2026-12-29");
  });

  test("AC-02.1: slot baru tampil di daftar aktif (beranda) dengan sisa kuota 5/5", () => {
    bukaSlotUji();
    const daftar = daftarSlotAktif(db, SEKARANG);
    assert.equal(daftar.length, 1);
    assert.equal(daftar[0].tujuan, "Tokyo, Jepang");
    assert.equal(daftar[0].sisaKuota, 5);
    assert.equal(daftar[0].kuotaMaks, 5);
    assert.equal(daftar[0].namaPenyedia, "Dewi Anggraini");
    assert.equal(daftar[0].nimPenyedia, "105225201");
  });

  test("UC-02 (kondisi akhir): daftar aktif hanya memuat slot yang belum lewat batas tutup, urut batas terdekat", () => {
    bukaSlotUji({ batasTutup: "2026-12-30", estimasiTiba: "2027-01-05" });
    bukaSlotUji({ batasTutup: "2026-12-20" });
    bukaSlotUji({ batasTutup: "2026-12-22" });
    db.prepare("UPDATE slot_perjalanan SET batas_tutup = '2026-12-16' WHERE batas_tutup = '2026-12-20'").run();
    const daftar = daftarSlotAktif(db, SEKARANG);
    assert.deepEqual(daftar.map((s) => s.batasTutup), ["2026-12-22", "2026-12-30"]);
  });

  test("UC-02 (kondisi akhir): slot dengan status selain Aktif tidak tampil", () => {
    const id = bukaSlotUji();
    db.prepare("UPDATE slot_perjalanan SET status = 'Aktif' WHERE id = ?").run(id);
    assert.equal(daftarSlotAktif(db, SEKARANG).length, 1);
  });
});

describe("AC-02.2 dan Skenario Tidak Normal-1: formulir tidak valid tidak dipublikasikan", () => {
  test("AC-02.2: kuota nol ditolak dengan pesan pada kolom kuota", () => {
    const hasil = bukaSlot(db, { ...MASUKAN_VALID, kuotaMaks: "0" }, penyedia, SEKARANG);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.kuotaMaks, "Jumlah kuota minimal 1.");
    assert.equal(jumlah("SELECT COUNT(*) AS n FROM slot_perjalanan"), 0, "slot tidak boleh tersimpan");
  });

  test("AC-02.2: kuota negatif, pecahan, dan huruf ditolak", () => {
    const cara: [string, string][] = [
      ["-1", "Jumlah kuota minimal 1."],
      ["2.5", "Jumlah kuota harus berupa angka bulat."],
      ["abc", "Jumlah kuota harus berupa angka bulat."],
    ];
    for (const [kuota, pesan] of cara) {
      const hasil = validasiSlot({ ...MASUKAN_VALID, kuotaMaks: kuota }, SEKARANG);
      assert.equal(hasil.ok, false, `seharusnya ditolak: ${kuota}`);
      if (!hasil.ok) assert.equal(hasil.galat.kuotaMaks, pesan);
    }
  });

  test("AC-02.2: batas tutup yang sudah terlewat ditolak, sedangkan hari ini masih diterima", () => {
    const terlewat = validasiSlot({ ...MASUKAN_VALID, batasTutup: "2026-12-16" }, SEKARANG);
    assert.equal(terlewat.ok, false);
    if (!terlewat.ok) assert.equal(terlewat.galat.batasTutup, "Tanggal tutup slot sudah terlewat.");

    const hariIni = validasiSlot({ ...MASUKAN_VALID, batasTutup: "2026-12-17" }, SEKARANG);
    assert.equal(hariIni.ok, true, "batas tutup hari ini belum terlewat");
  });

  test("Skenario Tidak Normal-1: tujuan dan tanggal kosong dilaporkan per kolom, kuota yang benar tidak ikut dilaporkan", () => {
    const hasil = bukaSlot(db, { tujuan: "  ", batasTutup: "", estimasiTiba: "", kuotaMaks: "5" }, penyedia, SEKARANG);
    assert.equal(hasil.ok, false);
    if (hasil.ok) return;
    assert.deepEqual(Object.keys(hasil.galat).sort(), ["batasTutup", "estimasiTiba", "tujuan"]);
    assert.equal(jumlah("SELECT COUNT(*) AS n FROM slot_perjalanan"), 0);
  });

  test("UC-02: tanggal yang tidak ada di kalender (30 Februari) ditolak", () => {
    const hasil = validasiSlot({ ...MASUKAN_VALID, batasTutup: "2026-02-30" }, SEKARANG);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.batasTutup, "Tanggal tidak valid.");
  });
});

describe("UC-02 Skenario Alternatif-1: mengubah kuota atau memperpanjang batas tutup", () => {
  test("Alt-1: menambah kuota menaikkan kuota dan sisa kuota dengan selisih yang sama", () => {
    const id = bukaSlotUji();
    db.prepare("UPDATE slot_perjalanan SET sisa_kuota = 3 WHERE id = ?").run(id); // misalnya dua pesanan aktif
    const hasil = ubahSlot(db, id, penyedia, { kuotaMaks: "7", batasTutup: "2026-12-24" }, SEKARANG);
    assert.equal(hasil.ok, true);
    const slot = ambilSlot(id);
    assert.equal(slot.kuota_maks, 7);
    assert.equal(slot.sisa_kuota, 5, "sisa bertambah sebesar 2");
  });

  test("Alt-1: memperpanjang batas tutup berhasil", () => {
    const id = bukaSlotUji();
    const hasil = ubahSlot(db, id, penyedia, { kuotaMaks: "5", batasTutup: "2026-12-28" }, SEKARANG);
    assert.equal(hasil.ok, true);
    assert.equal(ambilSlot(id).batas_tutup, "2026-12-28");
  });

  test("Alt-1: memperpendek batas tutup ditolak, dan data tidak berubah", () => {
    const id = bukaSlotUji();
    const hasil = ubahSlot(db, id, penyedia, { kuotaMaks: "5", batasTutup: "2026-12-20" }, SEKARANG);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.batasTutup, "Batas tutup hanya bisa diperpanjang.");
    assert.equal(ambilSlot(id).batas_tutup, "2026-12-24");
  });

  test("Alt-1: kuota tidak boleh dikurangi", () => {
    const id = bukaSlotUji();
    const hasil = ubahSlot(db, id, penyedia, { kuotaMaks: "4", batasTutup: "2026-12-24" }, SEKARANG);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.kuotaMaks, "Kuota hanya bisa ditambah. Kuota saat ini 5.");
    assert.equal(ambilSlot(id).kuota_maks, 5);
  });

  test("Alt-1: kuota nol pada saat ubah juga ditolak dengan pesan validasi", () => {
    const id = bukaSlotUji();
    const hasil = ubahSlot(db, id, penyedia, { kuotaMaks: "0", batasTutup: "2026-12-24" }, SEKARANG);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.kuotaMaks, "Jumlah kuota minimal 1.");
  });

  test("Alt-1: perubahan ditolak setelah hari kepulangan (estimasi tiba) terlewat", () => {
    // Batas tutup masih berlaku (5 Januari), tetapi tanggal kepulangan 29 Desember sudah lewat.
    const id = bukaSlotUji({ batasTutup: "2027-01-05", estimasiTiba: "2026-12-29" });
    const hasil = ubahSlot(db, id, penyedia, { kuotaMaks: "6", batasTutup: "2027-01-05" }, new Date(Date.UTC(2026, 11, 30, 3)));
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.umum, "Slot tidak dapat diubah setelah tanggal kepulangan.");
  });

  test("Alt-1: slot yang batas tutupnya sudah lewat tidak dapat diubah", () => {
    const id = bukaSlotUji();
    const hasil = ubahSlot(db, id, penyedia, { kuotaMaks: "6", batasTutup: "2026-12-26" }, new Date(Date.UTC(2026, 11, 25, 3)));
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.umum, "Slot sudah tidak aktif dan tidak dapat diubah.");
  });

  test("Alt-1: penyedia lain tidak dapat mengubah slot milik orang lain", () => {
    const id = bukaSlotUji();
    const hasil = ubahSlot(db, id, penyediaLain, { kuotaMaks: "9", batasTutup: "2026-12-24" }, SEKARANG);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.tidakDitemukan, true);
    assert.equal(ambilSlot(id).kuota_maks, 5);
  });
});
