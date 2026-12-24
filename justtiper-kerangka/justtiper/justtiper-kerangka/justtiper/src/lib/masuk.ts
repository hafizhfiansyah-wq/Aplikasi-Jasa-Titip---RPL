import type Database from "better-sqlite3";
import { createHash, randomBytes } from "node:crypto";
import { hashKodeOtp } from "./kode-otp";
import {
  apakahEmailKampus,
  buatKodeOtp,
  kodeCocok,
  MASA_BERLAKU_OTP_MENIT,
  PESAN_EMAIL_NON_KAMPUS,
  type Galat,
  type KirimOtp,
} from "./verifikasi-akun";
import { waktuWib } from "./waktu";

/**
 * Masuk ke aplikasi memakai kode OTP ke email kampus (A-01, A-35).
 * Sesi berlaku 24 jam (A-36). Token sesi disimpan hanya dalam bentuk hash.
 */

export const MASA_SESI_JAM = 24;

export type PenggunaSaatIni = { id: number; nim: string; namaLengkap: string; emailKampus: string };

export type HasilMasuk<T> =
  | { ok: true; data: T }
  | { ok: false; galat: Galat; prosesHilang?: true };

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Langkah 1 masuk: memastikan akun ada, lalu mengirim kode OTP. Satu kode masuk aktif per pengguna. */
export async function mulaiMasuk(
  db: Database.Database,
  emailMasukan: string,
  opsi: { kirimOtp: KirimOtp; sekarang?: Date },
): Promise<HasilMasuk<{ kodeMasukId: number; emailKampus: string }>> {
  const email = emailMasukan.trim().toLowerCase();
  if (!email) return { ok: false, galat: { emailKampus: "Email kampus wajib diisi." } };
  if (!apakahEmailKampus(email)) return { ok: false, galat: { emailKampus: PESAN_EMAIL_NON_KAMPUS } };

  const pengguna = db.prepare("SELECT id FROM pengguna WHERE email_kampus = ?").get(email) as
    | { id: number }
    | undefined;
  if (!pengguna) {
    return { ok: false, galat: { emailKampus: "Akun dengan email ini belum terdaftar. Daftar terlebih dahulu." } };
  }

  const sekarang = opsi.sekarang ?? new Date();
  const kode = buatKodeOtp();
  const kodeMasukId = db.transaction(() => {
    db.prepare("DELETE FROM kode_masuk WHERE pengguna_id = ?").run(pengguna.id);
    const hasil = db
      .prepare("INSERT INTO kode_masuk (pengguna_id, kode_otp, kedaluwarsa_pada, dibuat_pada) VALUES (?, ?, ?, ?)")
      .run(pengguna.id, hashKodeOtp(kode), waktuWib(sekarang, MASA_BERLAKU_OTP_MENIT), waktuWib(sekarang));
    return Number(hasil.lastInsertRowid);
  })();

  try {
    await opsi.kirimOtp(email, kode);
  } catch {
    db.prepare("DELETE FROM kode_masuk WHERE id = ?").run(kodeMasukId);
    return { ok: false, galat: { umum: "Kode OTP gagal dikirim. Coba lagi beberapa saat." } };
  }
  return { ok: true, data: { kodeMasukId, emailKampus: email } };
}

/** Email tujuan kode masuk, untuk ditampilkan di halaman verifikasi. */
export function ambilEmailKodeMasuk(db: Database.Database, kodeMasukId: number): string | null {
  const baris = db
    .prepare("SELECT p.email_kampus FROM kode_masuk k JOIN pengguna p ON p.id = k.pengguna_id WHERE k.id = ?")
    .get(kodeMasukId) as { email_kampus: string } | undefined;
  return baris?.email_kampus ?? null;
}

/** Langkah 2 masuk: memeriksa kode OTP, lalu membuat sesi. Kode masuk dihapus setelah berhasil. */
export function verifikasiMasuk(
  db: Database.Database,
  kodeMasukId: number,
  kodeMasukan: string,
  sekarang: Date = new Date(),
): HasilMasuk<{ token: string; penggunaId: number }> {
  const baris = db
    .prepare("SELECT id, pengguna_id, kode_otp, kedaluwarsa_pada FROM kode_masuk WHERE id = ?")
    .get(kodeMasukId) as
    | { id: number; pengguna_id: number; kode_otp: string; kedaluwarsa_pada: string }
    | undefined;
  if (!baris) {
    return { ok: false, galat: { umum: "Kode masuk tidak ditemukan. Masuk dari awal." }, prosesHilang: true };
  }

  const kode = kodeMasukan.trim();
  if (baris.kedaluwarsa_pada <= waktuWib(sekarang)) {
    return { ok: false, galat: { kodeOtp: "Kode OTP sudah kedaluwarsa. Masuk kembali untuk mendapatkan kode baru." } };
  }
  if (!/^\d{6}$/.test(kode) || !kodeCocok(kode, baris.kode_otp)) {
    return {
      ok: false,
      galat: { kodeOtp: "Kode OTP tidak valid. Periksa kembali kode yang dikirim ke email kampus Anda." },
    };
  }

  const token = randomBytes(32).toString("hex");
  db.transaction(() => {
    db.prepare("DELETE FROM kode_masuk WHERE id = ?").run(baris.id);
    db.prepare("INSERT INTO sesi_masuk (token_hash, pengguna_id, kedaluwarsa_pada, dibuat_pada) VALUES (?, ?, ?, ?)")
      .run(hashToken(token), baris.pengguna_id, waktuWib(sekarang, MASA_SESI_JAM * 60), waktuWib(sekarang));
  })();
  return { ok: true, data: { token, penggunaId: baris.pengguna_id } };
}

/** Mengenali pengguna dari token sesi. Mengembalikan null jika token kosong, tidak dikenal, atau kedaluwarsa. */
export function ambilPenggunaDariSesi(
  db: Database.Database,
  token: string | undefined,
  sekarang: Date = new Date(),
): PenggunaSaatIni | null {
  if (!token) return null;
  const baris = db
    .prepare(`SELECT p.id, p.nim, p.nama_lengkap, p.email_kampus
              FROM sesi_masuk s JOIN pengguna p ON p.id = s.pengguna_id
              WHERE s.token_hash = ? AND s.kedaluwarsa_pada > ?`)
    .get(hashToken(token), waktuWib(sekarang)) as
    | { id: number; nim: string; nama_lengkap: string; email_kampus: string }
    | undefined;
  return baris
    ? { id: baris.id, nim: baris.nim, namaLengkap: baris.nama_lengkap, emailKampus: baris.email_kampus }
    : null;
}
