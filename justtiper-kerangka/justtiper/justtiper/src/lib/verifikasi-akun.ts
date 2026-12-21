import type Database from "better-sqlite3";
import { randomInt, timingSafeEqual } from "node:crypto";
import { hashKodeOtp } from "./kode-otp";
import { waktuWib } from "./waktu";

/**
 * Logika UC-01 "Memverifikasi Akun Mahasiswa" (FR-01, AC-01.1, AC-01.2).
 * Fungsi di sini menerima database dan waktu sebagai parameter agar bisa diuji tanpa server.
 */

/** Domain email yang diterima. Bab 2.3 membatasi pengguna pada mahasiswa aktif (A-22). */
export const DOMAIN_EMAIL_KAMPUS = "student.universitaspertamina.ac.id";

/** Pesan galat dari AC-01.2, dipakai persis seperti di SRS. */
export const PESAN_EMAIL_NON_KAMPUS = "Wajib menggunakan email resmi civitas akademika kampus";

/** Masa berlaku kode OTP (A-04). */
export const MASA_BERLAKU_OTP_MENIT = 10;

export type DataPendaftaran = {
  namaLengkap: string;
  nim: string;
  nomorPonsel: string;
  emailKampus: string;
};

export type Galat = Partial<Record<keyof DataPendaftaran | "kodeOtp" | "umum", string>>;

/** `pendaftaranTidakAda` menandai pendaftaran yang sudah hilang atau kedaluwarsa, sehingga halaman kembali ke awal. */
export type Hasil<T> =
  | { ok: true; data: T }
  | { ok: false; galat: Galat; pendaftaranTidakAda?: true };

export type KirimOtp = (email: string, kode: string) => Promise<void>;

const REGEX_NIM = /^\d{9}$/;
const REGEX_EMAIL = new RegExp(`^[^\\s@]+@${DOMAIN_EMAIL_KAMPUS.replace(/\./g, "\\.")}$`, "i");

/** Memeriksa format data pendaftaran. Mengembalikan null jika semua data valid. */
export function validasiPendaftaran(data: DataPendaftaran): Galat | null {
  const galat: Galat = {};
  if (!data.namaLengkap) galat.namaLengkap = "Nama lengkap wajib diisi.";
  if (!data.nim) galat.nim = "NIM wajib diisi.";
  else if (!REGEX_NIM.test(data.nim)) galat.nim = "NIM harus terdiri dari 9 digit angka.";
  if (!data.nomorPonsel) galat.nomorPonsel = "Nomor ponsel wajib diisi.";
  if (!data.emailKampus) galat.emailKampus = "Email kampus wajib diisi.";
  else if (!REGEX_EMAIL.test(data.emailKampus)) galat.emailKampus = PESAN_EMAIL_NON_KAMPUS;
  return Object.keys(galat).length > 0 ? galat : null;
}

/** Apakah email berdomain mahasiswa kampus (A-22). */
export function apakahEmailKampus(email: string): boolean {
  return REGEX_EMAIL.test(email);
}

/** Membuat kode OTP enam digit (A-19 untuk cara pengirimannya). */
export function buatKodeOtp(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

function rapikan(data: DataPendaftaran): DataPendaftaran {
  return {
    namaLengkap: data.namaLengkap.trim(),
    nim: data.nim.trim(),
    nomorPonsel: data.nomorPonsel.trim(),
    emailKampus: data.emailKampus.trim().toLowerCase(),
  };
}

/** Sudah ada akun terverifikasi dengan NIM atau email ini? */
function cariBentrokAkun(db: Database.Database, nim: string, email: string): Galat | null {
  if (db.prepare("SELECT 1 FROM pengguna WHERE nim = ?").get(nim)) {
    return { nim: "NIM ini sudah terdaftar." };
  }
  if (db.prepare("SELECT 1 FROM pengguna WHERE email_kampus = ?").get(email)) {
    return { emailKampus: "Email ini sudah terdaftar." };
  }
  return null;
}

type BarisPendaftaran = { id: number; email_kampus: string; kode_otp: string; kedaluwarsa_pada: string };

/**
 * Skenario Normal 1, langkah 1 sampai 2: memeriksa data, membuat kode OTP,
 * menyimpan pendaftaran sementara, dan mengirim kode ke email kampus.
 * Pendaftaran lama untuk email yang sama digantikan (A-30).
 */
export async function mulaiPendaftaran(
  db: Database.Database,
  masukan: DataPendaftaran,
  opsi: { kirimOtp: KirimOtp; sekarang?: Date },
): Promise<Hasil<{ pendaftaranId: number; emailKampus: string }>> {
  const data = rapikan(masukan);
  const galatFormat = validasiPendaftaran(data);
  if (galatFormat) return { ok: false, galat: galatFormat };

  const bentrok = cariBentrokAkun(db, data.nim, data.emailKampus);
  if (bentrok) return { ok: false, galat: bentrok };

  const sekarang = opsi.sekarang ?? new Date();
  const kode = buatKodeOtp();
  const kedaluwarsa = waktuWib(sekarang, MASA_BERLAKU_OTP_MENIT);

  const pendaftaranId = db.transaction(() => {
    db.prepare("DELETE FROM pendaftaran_sementara WHERE email_kampus = ?").run(data.emailKampus);
    const hasil = db
      .prepare(`INSERT INTO pendaftaran_sementara (nim, email_kampus, nama_lengkap, nomor_ponsel, kode_otp, kedaluwarsa_pada, dibuat_pada)
                VALUES (@nim, @email, @nama, @ponsel, @kode, @kedaluwarsa, @dibuat)`)
      .run({
        nim: data.nim,
        email: data.emailKampus,
        nama: data.namaLengkap,
        ponsel: data.nomorPonsel,
        kode: hashKodeOtp(kode),
        kedaluwarsa,
        dibuat: waktuWib(sekarang),
      });
    return Number(hasil.lastInsertRowid);
  })();

  try {
    await opsi.kirimOtp(data.emailKampus, kode);
  } catch {
    // Pengiriman gagal: pendaftaran dibatalkan agar tidak ada kode yang tidak diketahui pengguna.
    db.prepare("DELETE FROM pendaftaran_sementara WHERE id = ?").run(pendaftaranId);
    return { ok: false, galat: { umum: "Kode OTP gagal dikirim. Coba lagi beberapa saat." } };
  }

  return { ok: true, data: { pendaftaranId, emailKampus: data.emailKampus } };
}

/**
 * Skenario Alternatif-1: membangkitkan kode OTP baru untuk pendaftaran yang sudah ada.
 * Kode lama langsung tidak berlaku setelah kode baru terkirim.
 */
export async function kirimUlangOtp(
  db: Database.Database,
  pendaftaranId: number,
  opsi: { kirimOtp: KirimOtp; sekarang?: Date },
): Promise<Hasil<{ emailKampus: string }>> {
  const baris = db
    .prepare("SELECT id, email_kampus, kode_otp, kedaluwarsa_pada FROM pendaftaran_sementara WHERE id = ?")
    .get(pendaftaranId) as BarisPendaftaran | undefined;
  if (!baris) return { ok: false, galat: { umum: "Pendaftaran tidak ditemukan. Mulai pendaftaran dari awal." }, pendaftaranTidakAda: true };

  const sekarang = opsi.sekarang ?? new Date();
  const kode = buatKodeOtp();
  try {
    await opsi.kirimOtp(baris.email_kampus, kode);
  } catch {
    return { ok: false, galat: { umum: "Kode OTP gagal dikirim. Coba lagi beberapa saat." } };
  }

  db.prepare("UPDATE pendaftaran_sementara SET kode_otp = ?, kedaluwarsa_pada = ? WHERE id = ?")
    .run(hashKodeOtp(kode), waktuWib(sekarang, MASA_BERLAKU_OTP_MENIT), pendaftaranId);
  return { ok: true, data: { emailKampus: baris.email_kampus } };
}

/** Membandingkan kode masukan dengan hash tersimpan secara aman terhadap serangan waktu. */
export function kodeCocok(kodeMasukan: string, hashTersimpan: string): boolean {
  const a = Buffer.from(hashKodeOtp(kodeMasukan), "hex");
  const b = Buffer.from(hashTersimpan, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Skenario Normal 1, langkah 3 sampai 4: memvalidasi kode OTP lalu membuat akun terverifikasi.
 * Jika kode salah, akun tidak dibuat (Skenario Tidak Normal-1).
 */
export function verifikasiOtpDanBuatAkun(
  db: Database.Database,
  pendaftaranId: number,
  kodeMasukan: string,
  sekarang: Date = new Date(),
): Hasil<{ penggunaId: number; emailKampus: string }> {
  const baris = db
    .prepare("SELECT id, nim, email_kampus, nama_lengkap, nomor_ponsel, kode_otp, kedaluwarsa_pada FROM pendaftaran_sementara WHERE id = ?")
    .get(pendaftaranId) as
    | { id: number; nim: string; email_kampus: string; nama_lengkap: string; nomor_ponsel: string; kode_otp: string; kedaluwarsa_pada: string }
    | undefined;
  if (!baris) return { ok: false, galat: { umum: "Pendaftaran tidak ditemukan. Mulai pendaftaran dari awal." }, pendaftaranTidakAda: true };

  const kode = kodeMasukan.trim();
  if (baris.kedaluwarsa_pada <= waktuWib(sekarang)) {
    return { ok: false, galat: { kodeOtp: "Kode OTP sudah kedaluwarsa. Tekan \"Kirim Ulang Kode OTP\"." } };
  }
  if (!/^\d{6}$/.test(kode) || !kodeCocok(kode, baris.kode_otp)) {
    return {
      ok: false,
      galat: { kodeOtp: "Kode OTP tidak valid. Periksa kembali kode yang dikirim ke email kampus Anda." },
    };
  }

  try {
    return db.transaction(() => {
      const bentrok = cariBentrokAkun(db, baris.nim, baris.email_kampus);
      if (bentrok) return { ok: false as const, galat: bentrok };

      const hasil = db
        .prepare("INSERT INTO pengguna (nim, email_kampus, nama_lengkap, nomor_ponsel, dibuat_pada) VALUES (?, ?, ?, ?, ?)")
        .run(baris.nim, baris.email_kampus, baris.nama_lengkap, baris.nomor_ponsel, waktuWib(sekarang));
      db.prepare("DELETE FROM pendaftaran_sementara WHERE id = ?").run(baris.id);
      return {
        ok: true as const,
        data: { penggunaId: Number(hasil.lastInsertRowid), emailKampus: baris.email_kampus },
      };
    })();
  } catch (error) {
    // Jika dua pendaftaran selesai bersamaan, UNIQUE constraint di tabel pengguna mencegah duplikasi.
    if (error instanceof Error && "code" in error && error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return { ok: false, galat: { umum: "NIM atau email ini sudah terdaftar." } };
    }
    throw error;
  }
}
