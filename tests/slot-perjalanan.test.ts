import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type Database from "better-sqlite3";
import { applySchema, openDatabase } from "../src/lib/db";
import { masukDenganNim } from "../src/lib/masuk";
import {
  KUOTA_MAKSIMUM,
  daftarSlotAktif,
  formatTanggal,
  publikasikanSlot,
  tanggalValid,
  ubahSlot,
  type DataSlot,
} from "../src/lib/slot-perjalanan";

/**
 * Pengujian UC-02 (FR-02, AC-02.1, AC-02.2). Setiap kasus diberi label AC atau skenario.
 * "Hari ini" diatur ke 1 Desember 2026 agar tanggal contoh di AC-02.1 (10 dan 15 Desember 2026)
 * belum terlewat. Di aplikasi sungguhan tanggal itu sudah lewat (A-17).
 */

const SEKARANG = new Date(Date.UTC(2026, 11, 1, 3, 0, 0)); // 1 Des 2026, 10.00 WIB
const NANTI = (hari: number) => new Date(SEKARANG.getTime() + hari * 86_400_000);

const DATA_AC_021: DataSlot = {
  tujuan: "Tokyo, Jepang",
  batasTutup: "2026-12-10",
  estimasiTiba: "2026-12-15",
  kuota: "5",
};

let db: Database.Database;
let folder: string;
let penyediaId: number;
let lainId: number;

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "justtiper-slot-"));
  db = openDatabase(path.join(folder, "uji.db"));
  applySchema(db);
  const ins = db.prepare(
    "INSERT INTO pengguna (nim, email_kampus, nama_lengkap, nomor_ponsel, dibuat_pada) VALUES (?, ?, ?, ?, ?)",
  );
  penyediaId = Number(ins.run("105225201", "105225201@student.universitaspertamina.ac.id", "Dewi Anggraini", "081200000201", "2026-11-01 08:00:00").lastInsertRowid);
  lainId = Number(ins.run("105225202", "105225202@student.universitaspertamina.ac.id", "Rizky Pratama", "081200000202", "2026-11-01 08:00:00").lastInsertRowid);
});

afterEach(() => {
  db.close();
  fs.rmSync(folder, { recursive: true, force: true });
});

const jumlahSlot = () => (db.prepare("SELECT COUNT(*) AS n FROM slot_perjalanan").get() as { n: number }).n;
const baris = (id: number) =>
  db.prepare("SELECT * FROM slot_perjalanan WHERE id = ?").get(id) as {
    kuota_maks: number; sisa_kuota: number; batas_tutup: string; estimasi_tiba: string; tujuan: string; status: string;
  };

function buatSlot(data: Partial<DataSlot> = {}, pemilik = penyediaId): number {
  const hasil = publikasikanSlot(db, pemilik, { ...DATA_AC_021, ...data }, SEKARANG);
  assert.equal(hasil.ok, true);
  return hasil.ok ? hasil.data.slotId : 0;
}

describe("Kondisi awal UC-02: Penyedia Jasa masuk dengan akun terverifikasi", () => {
  test("NIM akun terverifikasi bisa dipakai masuk, NIM tidak dikenal ditolak", () => {
    assert.equal(masukDenganNim(db, "105225201").ok, true);
    const tidakAda = masukDenganNim(db, "105225999");
    assert.equal(tidakAda.ok, false);
    assert.equal(masukDenganNim(db, "").ok, false);
    assert.equal(masukDenganNim(db, "abc").ok, false);
  });
});

describe("AC-02.1 Skenario Normal 1: publikasi slot perjalanan baru", () => {
  test("AC-02.1: data valid menyimpan slot Aktif dengan sisa kuota 5/5 di daftar beranda", () => {
    const hasil = publikasikanSlot(db, penyediaId, DATA_AC_021, SEKARANG);
    assert.equal(hasil.ok, true);

    const daftar = daftarSlotAktif(db, SEKARANG);
    assert.equal(daftar.length, 1);
    assert.equal(daftar[0].tujuan, "Tokyo, Jepang");
    assert.equal(daftar[0].batasTutup, "2026-12-10");
    assert.equal(daftar[0].estimasiTiba, "2026-12-15");
    assert.equal(daftar[0].kuotaMaks, 5);
    assert.equal(daftar[0].sisaKuota, 5);
    assert.equal(daftar[0].status, "Aktif");
    assert.equal(daftar[0].penyediaNim, "105225201");
    assert.equal(daftar[0].penyediaNama, "Dewi Anggraini");
  });

  test("slot tampil bagi pemesan dengan rating kosong jika penyedia belum punya ulasan", () => {
    buatSlot();
    assert.equal(daftarSlotAktif(db, SEKARANG)[0].ratingRata, null);
  });

  test("spasi di ujung teks dihapus sebelum disimpan", () => {
    const id = buatSlot({ tujuan: "  Seoul, Korea Selatan  ", kuota: " 3 " });
    assert.equal(baris(id).tujuan, "Seoul, Korea Selatan");
    assert.equal(baris(id).kuota_maks, 3);
  });

  test("batas tutup hari ini diterima karena berlaku sampai akhir hari (A-06)", () => {
    const hasil = publikasikanSlot(db, penyediaId, { ...DATA_AC_021, batasTutup: "2026-12-01" }, SEKARANG);
    assert.equal(hasil.ok, true);
  });

  test("batas tutup sama dengan estimasi tiba diterima", () => {
    const hasil = publikasikanSlot(db, penyediaId, { ...DATA_AC_021, batasTutup: "2026-12-15" }, SEKARANG);
    assert.equal(hasil.ok, true);
  });

  test("slot yang batas tutupnya sudah lewat tidak muncul di daftar aktif, yang jatuh hari ini masih muncul", () => {
    buatSlot({ batasTutup: "2026-12-10" });
    assert.equal(daftarSlotAktif(db, NANTI(9)).length, 1); // 10 Des: hari terakhir
    assert.equal(daftarSlotAktif(db, NANTI(10)).length, 0); // 11 Des: sudah lewat
  });

  test("daftar aktif diurutkan dari batas tutup terdekat", () => {
    buatSlot({ tujuan: "Seoul", batasTutup: "2026-12-12", estimasiTiba: "2026-12-20" });
    buatSlot({ tujuan: "Tokyo", batasTutup: "2026-12-05", estimasiTiba: "2026-12-20" });
    assert.deepEqual(daftarSlotAktif(db, SEKARANG).map((s) => s.tujuan), ["Tokyo", "Seoul"]);
  });
});

describe("AC-02.2 Skenario Tidak Normal-1: data formulir tidak lengkap atau kuota nol", () => {
  const tolak = (data: Partial<DataSlot>) => {
    const hasil = publikasikanSlot(db, penyediaId, { ...DATA_AC_021, ...data }, SEKARANG);
    assert.equal(hasil.ok, false);
    assert.equal(jumlahSlot(), 0, "slot tidak boleh tersimpan");
    return hasil.ok ? {} : hasil.galat;
  };

  test("AC-02.2: kuota 0 ditolak dengan pesan pada kolom kuota", () => {
    const galat = tolak({ kuota: "0" });
    assert.equal(galat.kuota, "Kuota minimal 1.");
    assert.equal(Object.keys(galat).length, 1);
  });

  test("AC-02.2: kuota negatif, desimal, atau bukan angka ditolak pada kolom kuota", () => {
    for (const kuota of ["-1", "2.5", "abc", "1e3", "٣"]) {
      assert.ok(tolak({ kuota }).kuota, `kuota "${kuota}" harus ditolak`);
    }
  });

  test("kuota di atas batas atas ditolak, batas atas itu sendiri diterima", () => {
    assert.ok(tolak({ kuota: String(KUOTA_MAKSIMUM + 1) }).kuota);
    assert.equal(publikasikanSlot(db, penyediaId, { ...DATA_AC_021, kuota: String(KUOTA_MAKSIMUM) }, SEKARANG).ok, true);
  });

  test("AC-02.2: tanggal tutup sudah terlewat ditolak dengan pesan pada kolom batas tutup", () => {
    const galat = tolak({ batasTutup: "2026-11-30" });
    assert.match(galat.batasTutup ?? "", /terlewat/);
    assert.equal(Object.keys(galat).length, 1);
  });

  test("kuota nol dan tanggal terlewat sekaligus: kedua kolom disorot", () => {
    const galat = tolak({ kuota: "0", batasTutup: "2026-11-30" });
    assert.ok(galat.kuota);
    assert.ok(galat.batasTutup);
  });

  test("Skenario Tidak Normal-1: tujuan kosong ditolak pada kolom tujuan", () => {
    assert.equal(tolak({ tujuan: "" }).tujuan, "Tujuan wajib diisi.");
    assert.equal(tolak({ tujuan: "   " }).tujuan, "Tujuan wajib diisi.");
  });

  test("Skenario Tidak Normal-1: setiap kolom kosong menyorot kolomnya sendiri", () => {
    const galat = tolak({ tujuan: "", batasTutup: "", estimasiTiba: "", kuota: "" });
    assert.deepEqual(Object.keys(galat).sort(), ["batasTutup", "estimasiTiba", "kuota", "tujuan"]);
  });

  test("tanggal yang tidak ada di kalender atau berformat salah ditolak", () => {
    assert.ok(tolak({ batasTutup: "2026-02-30" }).batasTutup);
    assert.ok(tolak({ batasTutup: "10/12/2026" }).batasTutup);
    assert.ok(tolak({ estimasiTiba: "besok" }).estimasiTiba);
  });

  test("estimasi tiba yang sudah lewat ditolak", () => {
    assert.match(tolak({ batasTutup: "2026-12-01", estimasiTiba: "2026-11-30" }).estimasiTiba ?? "", /terlewat/);
  });

  test("batas tutup setelah estimasi tiba ditolak (A-35)", () => {
    assert.match(tolak({ batasTutup: "2026-12-16", estimasiTiba: "2026-12-15" }).batasTutup ?? "", /melewati/);
  });

  test("tujuan lebih dari 100 karakter ditolak", () => {
    assert.ok(tolak({ tujuan: "x".repeat(101) }).tujuan);
  });

  test("slot tidak tersimpan dan tidak tampil di daftar setelah penolakan", () => {
    tolak({ kuota: "0" });
    assert.equal(daftarSlotAktif(db, SEKARANG).length, 0);
  });
});

describe("Skenario Alternatif-1: mengubah kuota atau memperpanjang batas waktu slot", () => {
  const ubah = (id: number, data: { batasTutup: string; kuota: string }, pemilik = penyediaId, saat = SEKARANG) =>
    ubahSlot(db, pemilik, id, data, saat);

  test("menambah kuota menaikkan kuota maksimal dan sisa kuota sebesar selisihnya", () => {
    const id = buatSlot();
    const hasil = ubah(id, { batasTutup: "2026-12-10", kuota: "8" });
    assert.equal(hasil.ok, true);
    assert.equal(baris(id).kuota_maks, 8);
    assert.equal(baris(id).sisa_kuota, 8);
  });

  test("kuota yang sudah terpakai pesanan tetap terhitung: sisa naik, bukan di-reset", () => {
    const id = buatSlot();
    db.prepare("UPDATE slot_perjalanan SET sisa_kuota = 2 WHERE id = ?").run(id); // 3 pesanan aktif
    assert.equal(ubah(id, { batasTutup: "2026-12-10", kuota: "7" }).ok, true);
    assert.equal(baris(id).kuota_maks, 7);
    assert.equal(baris(id).sisa_kuota, 4); // 7 - 3 pesanan
  });

  test("slot penuh (sisa 0) bisa dibuka lagi dengan menambah kuota", () => {
    const id = buatSlot({ kuota: "2" });
    db.prepare("UPDATE slot_perjalanan SET sisa_kuota = 0 WHERE id = ?").run(id);
    assert.equal(ubah(id, { batasTutup: "2026-12-10", kuota: "4" }).ok, true);
    assert.equal(baris(id).sisa_kuota, 2);
  });

  test("memperpanjang batas tutup memperbarui tanggal dan tidak mengubah kuota", () => {
    const id = buatSlot();
    assert.equal(ubah(id, { batasTutup: "2026-12-14", kuota: "5" }).ok, true);
    assert.equal(baris(id).batas_tutup, "2026-12-14");
    assert.equal(baris(id).kuota_maks, 5);
    assert.equal(baris(id).sisa_kuota, 5);
  });

  test("batas tutup boleh diperpanjang tepat sampai estimasi tiba", () => {
    const id = buatSlot();
    assert.equal(ubah(id, { batasTutup: "2026-12-15", kuota: "5" }).ok, true);
  });

  test("batas tutup melewati estimasi tiba ditolak dan data tidak berubah", () => {
    const id = buatSlot();
    const hasil = ubah(id, { batasTutup: "2026-12-16", kuota: "6" });
    assert.equal(hasil.ok, false);
    assert.match(hasil.ok ? "" : hasil.galat.batasTutup ?? "", /melewati/);
    assert.equal(baris(id).batas_tutup, "2026-12-10");
    assert.equal(baris(id).kuota_maks, 5, "perubahan kuota juga tidak tersimpan");
  });

  test("batas tutup tidak boleh dimajukan", () => {
    const id = buatSlot();
    const hasil = ubah(id, { batasTutup: "2026-12-05", kuota: "5" });
    assert.equal(hasil.ok, false);
    assert.match(hasil.ok ? "" : hasil.galat.batasTutup ?? "", /diperpanjang/);
  });

  test("kuota tidak boleh dikurangi", () => {
    const id = buatSlot();
    const hasil = ubah(id, { batasTutup: "2026-12-10", kuota: "3" });
    assert.equal(hasil.ok, false);
    assert.equal(hasil.ok ? "" : hasil.galat.kuota, "Kuota hanya boleh ditambah. Kuota saat ini 5.");
    assert.equal(baris(id).kuota_maks, 5);
  });

  test("kuota nol atau tanggal kosong ditolak pada kolomnya", () => {
    const id = buatSlot();
    const hasil = ubah(id, { batasTutup: "", kuota: "0" });
    assert.equal(hasil.ok, false);
    assert.ok(!hasil.ok && hasil.galat.batasTutup && hasil.galat.kuota);
  });

  test("tanpa perubahan apa pun ditolak dengan pesan umum", () => {
    const id = buatSlot();
    const hasil = ubah(id, { batasTutup: "2026-12-10", kuota: "5" });
    assert.equal(hasil.ok, false);
    assert.ok(!hasil.ok && hasil.galat.umum);
  });

  test("slot milik penyedia lain tidak bisa diubah", () => {
    const id = buatSlot();
    const hasil = ubah(id, { batasTutup: "2026-12-12", kuota: "9" }, lainId);
    assert.equal(hasil.ok, false);
    assert.equal(baris(id).kuota_maks, 5);
    assert.equal(baris(id).batas_tutup, "2026-12-10");
  });

  test("slot yang tidak ada ditolak", () => {
    assert.equal(ubah(9999, { batasTutup: "2026-12-12", kuota: "9" }).ok, false);
  });

  test("slot yang batas tutupnya sudah lewat tidak bisa diubah (sudah tidak aktif)", () => {
    const id = buatSlot();
    const hasil = ubah(id, { batasTutup: "2026-12-14", kuota: "9" }, penyediaId, NANTI(10)); // 11 Des
    assert.equal(hasil.ok, false);
    assert.match(hasil.ok ? "" : hasil.galat.umum ?? "", /ditutup/);
    assert.equal(baris(id).kuota_maks, 5);
  });

  test("slot masih bisa diperpanjang pada hari terakhir batas tutup", () => {
    const id = buatSlot();
    assert.equal(ubah(id, { batasTutup: "2026-12-14", kuota: "5" }, penyediaId, NANTI(9)).ok, true); // 10 Des
  });

  test("setelah ubah, invarian kuota tetap: sisa_kuota tidak pernah di luar 0..kuota_maks", () => {
    const id = buatSlot();
    db.prepare("UPDATE slot_perjalanan SET sisa_kuota = 0 WHERE id = ?").run(id);
    ubah(id, { batasTutup: "2026-12-10", kuota: "6" });
    const b = baris(id);
    assert.ok(b.sisa_kuota >= 0 && b.sisa_kuota <= b.kuota_maks);
  });
});

describe("Fungsi bantu", () => {
  test("tanggalValid", () => {
    assert.equal(tanggalValid("2026-12-10"), true);
    assert.equal(tanggalValid("2028-02-29"), true);
    assert.equal(tanggalValid("2026-02-29"), false);
    assert.equal(tanggalValid("2026-13-01"), false);
    assert.equal(tanggalValid("2026-1-1"), false);
  });

  test("formatTanggal memakai nama bulan Indonesia", () => {
    assert.equal(formatTanggal("2026-12-10"), "10 Desember 2026");
    assert.equal(formatTanggal("2026-01-05"), "5 Januari 2026");
  });
});
