import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type Database from "better-sqlite3";
import { applySchema, openDatabase } from "../src/lib/db";
import { ambilPenggunaDariSesi, ambilEmailKodeMasuk, mulaiMasuk, verifikasiMasuk } from "../src/lib/masuk";
import { PESAN_EMAIL_NON_KAMPUS } from "../src/lib/verifikasi-akun";

/** Pengujian masuk ke aplikasi (A-01, A-35, A-36). Prasyarat UC-02 "Penyedia Jasa telah masuk". */

const EMAIL = "105225201@student.universitaspertamina.ac.id";
const JAM = (menit: number) => new Date(Date.UTC(2026, 11, 17, 3, 0, 0) + menit * 60_000);

let db: Database.Database;
let folder: string;
let terkirim: { email: string; kode: string }[];
const kirimOtp = async (email: string, kode: string) => {
  terkirim.push({ email, kode });
};
const kodeTerakhir = () => terkirim[terkirim.length - 1].kode;

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "justtiper-masuk-"));
  db = openDatabase(path.join(folder, "uji.db"));
  applySchema(db);
  terkirim = [];
  db.prepare("INSERT INTO pengguna (nim, email_kampus, nama_lengkap, nomor_ponsel, dibuat_pada) VALUES (?, ?, ?, ?, ?)")
    .run("105225201", EMAIL, "Dewi Anggraini", "081200000201", "2026-11-01 08:00:00");
});

afterEach(() => {
  db.close();
  fs.rmSync(folder, { recursive: true, force: true });
});

describe("Masuk dengan kode OTP ke email kampus", () => {
  test("A-35: email akun terdaftar mengirim kode masuk ke email tersebut", async () => {
    const hasil = await mulaiMasuk(db, EMAIL.toUpperCase(), { kirimOtp, sekarang: JAM(0) });
    assert.equal(hasil.ok, true);
    assert.equal(terkirim.length, 1);
    assert.equal(terkirim[0].email, EMAIL, "email dinormalkan ke huruf kecil");
    if (hasil.ok) assert.equal(ambilEmailKodeMasuk(db, hasil.data.kodeMasukId), EMAIL);
  });

  test("A-35: email yang belum terdaftar ditolak dengan pesan untuk mendaftar dulu", async () => {
    const hasil = await mulaiMasuk(db, "105225999@student.universitaspertamina.ac.id", { kirimOtp, sekarang: JAM(0) });
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.emailKampus, "Akun dengan email ini belum terdaftar. Daftar terlebih dahulu.");
    assert.equal(terkirim.length, 0);
  });

  test("AC-01.2 (masuk): email publik ditolak dengan pesan resmi", async () => {
    const hasil = await mulaiMasuk(db, "pengguna@gmail.com", { kirimOtp, sekarang: JAM(0) });
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.emailKampus, PESAN_EMAIL_NON_KAMPUS);
  });

  test("A-35: kode masuk yang benar membuat sesi, dan sesi mengenali pengguna", async () => {
    const mulai = await mulaiMasuk(db, EMAIL, { kirimOtp, sekarang: JAM(0) });
    assert.equal(mulai.ok, true);
    if (!mulai.ok) return;

    const masuk = verifikasiMasuk(db, mulai.data.kodeMasukId, kodeTerakhir(), JAM(1));
    assert.equal(masuk.ok, true);
    if (!masuk.ok) return;
    assert.match(masuk.data.token, /^[0-9a-f]{64}$/);

    const pengguna = ambilPenggunaDariSesi(db, masuk.data.token, JAM(2));
    assert.equal(pengguna?.nim, "105225201");
    assert.equal(pengguna?.namaLengkap, "Dewi Anggraini");
    assert.equal((db.prepare("SELECT COUNT(*) AS n FROM kode_masuk").get() as { n: number }).n, 0);
  });

  test("A-35: token sesi tidak disimpan dalam bentuk asli", async () => {
    const mulai = await mulaiMasuk(db, EMAIL, { kirimOtp, sekarang: JAM(0) });
    if (!mulai.ok) return;
    const masuk = verifikasiMasuk(db, mulai.data.kodeMasukId, kodeTerakhir(), JAM(1));
    if (!masuk.ok) return;
    const tersimpan = db.prepare("SELECT token_hash FROM sesi_masuk").all() as { token_hash: string }[];
    assert.equal(tersimpan.length, 1);
    assert.notEqual(tersimpan[0].token_hash, masuk.data.token);
  });

  test("A-35: kode masuk salah tidak membuat sesi", async () => {
    const mulai = await mulaiMasuk(db, EMAIL, { kirimOtp, sekarang: JAM(0) });
    if (!mulai.ok) return;
    const salah = kodeTerakhir() === "000000" ? "111111" : "000000";
    const hasil = verifikasiMasuk(db, mulai.data.kodeMasukId, salah, JAM(1));
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.match(hasil.galat.kodeOtp ?? "", /tidak valid/);
    assert.equal((db.prepare("SELECT COUNT(*) AS n FROM sesi_masuk").get() as { n: number }).n, 0);
  });

  test("A-35: kode masuk yang kedaluwarsa ditolak", async () => {
    const mulai = await mulaiMasuk(db, EMAIL, { kirimOtp, sekarang: JAM(0) });
    if (!mulai.ok) return;
    const hasil = verifikasiMasuk(db, mulai.data.kodeMasukId, kodeTerakhir(), JAM(11));
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.match(hasil.galat.kodeOtp ?? "", /kedaluwarsa/);
  });

  test("A-35: meminta kode baru menggantikan kode masuk sebelumnya", async () => {
    const pertama = await mulaiMasuk(db, EMAIL, { kirimOtp, sekarang: JAM(0) });
    const kodePertama = kodeTerakhir();
    const kedua = await mulaiMasuk(db, EMAIL, { kirimOtp, sekarang: JAM(1) });
    assert.equal((db.prepare("SELECT COUNT(*) AS n FROM kode_masuk").get() as { n: number }).n, 1);
    if (!pertama.ok || !kedua.ok) return;
    const dengankodePertama = verifikasiMasuk(db, kedua.data.kodeMasukId, kodePertama, JAM(2));
    if (kodePertama !== kodeTerakhir()) assert.equal(dengankodePertama.ok, false);
    assert.equal(verifikasiMasuk(db, kedua.data.kodeMasukId, kodeTerakhir(), JAM(2)).ok, true);
  });

  test("A-36: sesi berlaku 24 jam, lalu tidak dikenali lagi", async () => {
    const mulai = await mulaiMasuk(db, EMAIL, { kirimOtp, sekarang: JAM(0) });
    if (!mulai.ok) return;
    const masuk = verifikasiMasuk(db, mulai.data.kodeMasukId, kodeTerakhir(), JAM(1));
    if (!masuk.ok) return;
    assert.notEqual(ambilPenggunaDariSesi(db, masuk.data.token, JAM(60 * 23)), null);
    assert.equal(ambilPenggunaDariSesi(db, masuk.data.token, JAM(60 * 25)), null);
  });

  test("A-35: token kosong atau tidak dikenal tidak menghasilkan pengguna", () => {
    assert.equal(ambilPenggunaDariSesi(db, undefined, JAM(0)), null);
    assert.equal(ambilPenggunaDariSesi(db, "tidak-dikenal", JAM(0)), null);
  });

  test("A-35: kode masuk yang sudah hilang meminta pengguna masuk dari awal", () => {
    const hasil = verifikasiMasuk(db, 999, "123456", JAM(0));
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.prosesHilang, true);
  });
});
