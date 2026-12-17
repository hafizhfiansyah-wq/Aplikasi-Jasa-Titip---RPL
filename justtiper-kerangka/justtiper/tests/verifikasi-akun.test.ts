import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type Database from "better-sqlite3";
import { applySchema, openDatabase } from "../src/lib/db";
import { waktuWib } from "../src/lib/waktu";
import {
  PESAN_EMAIL_NON_KAMPUS,
  kirimUlangOtp,
  mulaiPendaftaran,
  verifikasiOtpDanBuatAkun,
  type DataPendaftaran,
} from "../src/lib/verifikasi-akun";

/** Pengujian UC-01 (FR-01, AC-01.1, AC-01.2). Setiap kasus diberi label AC atau skenario. */

const DATA_VALID: DataPendaftaran = {
  namaLengkap: "Calon Pengguna Uji",
  nim: "105225009",
  nomorPonsel: "081200000009",
  emailKampus: "105225009@student.universitaspertamina.ac.id",
};

let db: Database.Database;
let folder: string;
let terkirim: { email: string; kode: string }[];
const kirimOtp = async (email: string, kode: string) => {
  terkirim.push({ email, kode });
};
const kodeTerakhir = () => terkirim[terkirim.length - 1].kode;
const kodeSalah = (kode: string) => (kode === "000000" ? "111111" : "000000");
const jam = (menit: number) => new Date(Date.UTC(2026, 11, 17, 3, 0, 0) + menit * 60_000);

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "justtiper-uji-"));
  db = openDatabase(path.join(folder, "uji.db"));
  applySchema(db);
  terkirim = [];
  // Akun terverifikasi yang sudah ada, untuk menguji duplikasi.
  db.prepare("INSERT INTO pengguna (nim, email_kampus, nama_lengkap, nomor_ponsel, dibuat_pada) VALUES (?, ?, ?, ?, ?)")
    .run("105225201", "105225201@student.universitaspertamina.ac.id", "Dewi Anggraini", "081200000201", "2026-11-01 08:00:00");
});

afterEach(() => {
  db.close();
  fs.rmSync(folder, { recursive: true, force: true });
});

const jumlah = (sql: string, ...params: unknown[]) =>
  (db.prepare(sql).get(...params) as { n: number }).n;

describe("AC-01.1 Skenario Normal 1: registrasi dan verifikasi email kampus berhasil", () => {
  test("AC-01.1 (langkah 2): data valid mengirim kode OTP dan menyimpan pendaftaran sementara", async () => {
    const hasil = await mulaiPendaftaran(db, DATA_VALID, { kirimOtp, sekarang: jam(0) });

    assert.equal(hasil.ok, true);
    assert.equal(terkirim.length, 1);
    assert.equal(terkirim[0].email, DATA_VALID.emailKampus);
    assert.match(terkirim[0].kode, /^\d{6}$/);

    const baris = db.prepare("SELECT kode_otp, kedaluwarsa_pada FROM pendaftaran_sementara").get() as
      { kode_otp: string; kedaluwarsa_pada: string };
    assert.notEqual(baris.kode_otp, terkirim[0].kode, "kode OTP tidak boleh disimpan dalam bentuk asli");
    assert.equal(baris.kedaluwarsa_pada, waktuWib(jam(0), 10), "kode berlaku 10 menit (A-04)");
  });

  test("AC-01.1 (langkah 3-4): kode OTP yang benar membuat akun terverifikasi dan menghapus pendaftaran", async () => {
    const mulai = await mulaiPendaftaran(db, DATA_VALID, { kirimOtp, sekarang: jam(0) });
    assert.equal(mulai.ok, true);
    if (!mulai.ok) return;

    const verif = verifikasiOtpDanBuatAkun(db, mulai.data.pendaftaranId, kodeTerakhir(), jam(1));
    assert.equal(verif.ok, true);

    const akun = db.prepare("SELECT nim, email_kampus, nama_lengkap, nomor_ponsel FROM pengguna WHERE nim = ?")
      .get("105225009") as Record<string, string>;
    assert.deepEqual(akun, {
      nim: "105225009",
      email_kampus: DATA_VALID.emailKampus,
      nama_lengkap: "Calon Pengguna Uji",
      nomor_ponsel: "081200000009",
    });
    assert.equal(jumlah("SELECT COUNT(*) AS n FROM pendaftaran_sementara"), 0, "pendaftaran sementara dihapus");
  });

  test("AC-01.1: akun belum dibuat sebelum kode OTP diverifikasi", async () => {
    await mulaiPendaftaran(db, DATA_VALID, { kirimOtp, sekarang: jam(0) });
    assert.equal(jumlah("SELECT COUNT(*) AS n FROM pengguna WHERE nim = ?", "105225009"), 0);
  });

  test("AC-01.1: email dan NIM disimpan dalam huruf kecil dan tanpa spasi di ujung", async () => {
    const masukan = { ...DATA_VALID, emailKampus: "  105225009@Student.UniversitasPertamina.ac.id ", namaLengkap: " Calon Pengguna Uji " };
    const hasil = await mulaiPendaftaran(db, masukan, { kirimOtp, sekarang: jam(0) });
    assert.equal(hasil.ok, true);
    if (!hasil.ok) return;
    assert.equal(hasil.data.emailKampus, DATA_VALID.emailKampus);
    assert.equal(terkirim[0].email, DATA_VALID.emailKampus);
  });
});

describe("AC-01.2: email publik non-kampus ditolak", () => {
  test("AC-01.2: email gmail ditolak dengan pesan resmi, dan tidak ada OTP yang dikirim", async () => {
    const hasil = await mulaiPendaftaran(db, { ...DATA_VALID, emailKampus: "pengguna@gmail.com" }, { kirimOtp, sekarang: jam(0) });

    assert.equal(hasil.ok, false);
    if (hasil.ok) return;
    assert.equal(hasil.galat.emailKampus, PESAN_EMAIL_NON_KAMPUS);
    assert.equal(PESAN_EMAIL_NON_KAMPUS, "Wajib menggunakan email resmi civitas akademika kampus");
    assert.equal(terkirim.length, 0);
    assert.equal(jumlah("SELECT COUNT(*) AS n FROM pendaftaran_sementara"), 0);
  });

  test("AC-01.2 (varian): domain kampus lain atau domain yang hanya mirip ditolak (A-22)", async () => {
    const kandidat = [
      "105225009@universitaspertamina.ac.id",
      "105225009@student.universitaspertamina.ac.id.example.com",
      "105225009@notstudent.universitaspertamina.ac.id",
    ];
    for (const email of kandidat) {
      const hasil = await mulaiPendaftaran(db, { ...DATA_VALID, emailKampus: email }, { kirimOtp, sekarang: jam(0) });
      assert.equal(hasil.ok, false, `seharusnya ditolak: ${email}`);
      if (!hasil.ok) assert.equal(hasil.galat.emailKampus, PESAN_EMAIL_NON_KAMPUS);
    }
    assert.equal(terkirim.length, 0);
  });
});

describe("FR-01: validasi format dan duplikasi", () => {
  test("FR-01: NIM harus tepat 9 digit angka (A-23)", async () => {
    for (const nim of ["10522500", "1052250091", "10522500A", "105 225009"]) {
      const hasil = await mulaiPendaftaran(db, { ...DATA_VALID, nim }, { kirimOtp, sekarang: jam(0) });
      assert.equal(hasil.ok, false, `seharusnya ditolak: ${nim}`);
      if (!hasil.ok) assert.equal(hasil.galat.nim, "NIM harus terdiri dari 9 digit angka.");
    }
  });

  test("FR-01: NIM atau email yang sudah terdaftar ditolak", async () => {
    const nimSama = await mulaiPendaftaran(db, { ...DATA_VALID, nim: "105225201" }, { kirimOtp, sekarang: jam(0) });
    assert.equal(nimSama.ok, false);
    if (!nimSama.ok) assert.equal(nimSama.galat.nim, "NIM ini sudah terdaftar.");

    const emailSama = await mulaiPendaftaran(
      db,
      { ...DATA_VALID, emailKampus: "105225201@student.universitaspertamina.ac.id" },
      { kirimOtp, sekarang: jam(0) },
    );
    assert.equal(emailSama.ok, false);
    if (!emailSama.ok) assert.equal(emailSama.galat.emailKampus, "Email ini sudah terdaftar.");
    assert.equal(terkirim.length, 0);
  });

  test("FR-01: kolom wajib yang kosong dilaporkan satu per satu", async () => {
    const hasil = await mulaiPendaftaran(
      db,
      { namaLengkap: "", nim: "", nomorPonsel: "", emailKampus: "" },
      { kirimOtp, sekarang: jam(0) },
    );
    assert.equal(hasil.ok, false);
    if (hasil.ok) return;
    assert.deepEqual(Object.keys(hasil.galat).sort(), ["emailKampus", "namaLengkap", "nim", "nomorPonsel"]);
  });

  test("FR-01: pendaftaran baru untuk email yang sama menggantikan pendaftaran lama (A-30)", async () => {
    await mulaiPendaftaran(db, DATA_VALID, { kirimOtp, sekarang: jam(0) });
    const kedua = await mulaiPendaftaran(db, DATA_VALID, { kirimOtp, sekarang: jam(1) });
    assert.equal(kedua.ok, true);
    assert.equal(jumlah("SELECT COUNT(*) AS n FROM pendaftaran_sementara"), 1);

    if (!kedua.ok) return;
    const verif = verifikasiOtpDanBuatAkun(db, kedua.data.pendaftaranId, kodeTerakhir(), jam(2));
    assert.equal(verif.ok, true, "kode dari pendaftaran terbaru harus berlaku");
  });

  test("FR-01: kegagalan pengiriman OTP tidak meninggalkan pendaftaran yang kodenya tidak diketahui pengguna", async () => {
    const gagal = async () => {
      throw new Error("SMTP tidak tersedia");
    };
    const hasil = await mulaiPendaftaran(db, DATA_VALID, { kirimOtp: gagal, sekarang: jam(0) });
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.match(hasil.galat.umum ?? "", /gagal dikirim/);
    assert.equal(jumlah("SELECT COUNT(*) AS n FROM pendaftaran_sementara"), 0);
  });
});

describe("UC-01 Skenario Alternatif-1: kirim ulang kode OTP", () => {
  test("UC-01 Alt-1: kirim ulang membuat kode baru, dan kode lama tidak lagi berlaku", async () => {
    const mulai = await mulaiPendaftaran(db, DATA_VALID, { kirimOtp, sekarang: jam(0) });
    assert.equal(mulai.ok, true);
    if (!mulai.ok) return;
    const kodeLama = kodeTerakhir();

    const ulang = await kirimUlangOtp(db, mulai.data.pendaftaranId, { kirimOtp, sekarang: jam(2) });
    assert.equal(ulang.ok, true);
    assert.equal(terkirim.length, 2);
    const kodeBaru = kodeTerakhir();
    assert.notEqual(kodeBaru, kodeLama, "kode yang dibangkitkan harus berbeda (peluang kebetulan sangat kecil)");

    const dengankodeLama = verifikasiOtpDanBuatAkun(db, mulai.data.pendaftaranId, kodeLama, jam(3));
    assert.equal(dengankodeLama.ok, false, "kode lama harus ditolak");

    const dengankodeBaru = verifikasiOtpDanBuatAkun(db, mulai.data.pendaftaranId, kodeBaru, jam(3));
    assert.equal(dengankodeBaru.ok, true);
  });

  test("UC-01 Alt-1: setelah kode kedaluwarsa, kirim ulang memberi kode yang berlaku", async () => {
    const mulai = await mulaiPendaftaran(db, DATA_VALID, { kirimOtp, sekarang: jam(0) });
    assert.equal(mulai.ok, true);
    if (!mulai.ok) return;

    const kedaluwarsa = verifikasiOtpDanBuatAkun(db, mulai.data.pendaftaranId, kodeTerakhir(), jam(11));
    assert.equal(kedaluwarsa.ok, false);
    if (!kedaluwarsa.ok) assert.match(kedaluwarsa.galat.kodeOtp ?? "", /kedaluwarsa/);

    await kirimUlangOtp(db, mulai.data.pendaftaranId, { kirimOtp, sekarang: jam(11) });
    const setelahUlang = verifikasiOtpDanBuatAkun(db, mulai.data.pendaftaranId, kodeTerakhir(), jam(12));
    assert.equal(setelahUlang.ok, true);
  });

  test("UC-01 Alt-1: kirim ulang untuk pendaftaran yang sudah hilang meminta pengguna mulai dari awal", async () => {
    const hasil = await kirimUlangOtp(db, 999, { kirimOtp, sekarang: jam(0) });
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.pendaftaranTidakAda, true);
    assert.equal(terkirim.length, 0);
  });
});

describe("UC-01 Skenario Tidak Normal-1: kode OTP tidak valid", () => {
  test("UC-01 Tidak Normal-1: kode OTP salah tidak membuat akun dan pendaftaran tetap ada", async () => {
    const mulai = await mulaiPendaftaran(db, DATA_VALID, { kirimOtp, sekarang: jam(0) });
    assert.equal(mulai.ok, true);
    if (!mulai.ok) return;

    const hasil = verifikasiOtpDanBuatAkun(db, mulai.data.pendaftaranId, kodeSalah(kodeTerakhir()), jam(1));
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.match(hasil.galat.kodeOtp ?? "", /tidak valid/);
    assert.equal(jumlah("SELECT COUNT(*) AS n FROM pengguna WHERE nim = ?", "105225009"), 0);
    assert.equal(jumlah("SELECT COUNT(*) AS n FROM pendaftaran_sementara"), 1, "pendaftaran tetap ada untuk dicoba lagi");
  });

  test("UC-01 Tidak Normal-1: kode yang bukan enam digit ditolak", async () => {
    const mulai = await mulaiPendaftaran(db, DATA_VALID, { kirimOtp, sekarang: jam(0) });
    assert.equal(mulai.ok, true);
    if (!mulai.ok) return;
    for (const kode of ["12345", "1234567", "abcdef", ""]) {
      const hasil = verifikasiOtpDanBuatAkun(db, mulai.data.pendaftaranId, kode, jam(1));
      assert.equal(hasil.ok, false, `seharusnya ditolak: "${kode}"`);
    }
  });

  test("UC-01 Tidak Normal-1: verifikasi untuk pendaftaran yang tidak ada meminta pengguna mulai dari awal", () => {
    const hasil = verifikasiOtpDanBuatAkun(db, 999, "123456", jam(0));
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.pendaftaranTidakAda, true);
  });
});
