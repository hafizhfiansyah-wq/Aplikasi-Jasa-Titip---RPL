import type Database from "better-sqlite3";

/**
 * Cara masuk sementara untuk kerangka lokal (A-34). SRS belum menetapkan cara masuk (A-01),
 * padahal UC-02 mensyaratkan Penyedia Jasa "telah masuk ke aplikasi dengan akun terverifikasi".
 * Pengguna memilih akunnya dengan NIM, TANPA bukti kepemilikan. Jangan dipakai di produksi.
 */

export type PenggunaMasuk = { id: number; nim: string; namaLengkap: string };

export type HasilMasuk = { ok: true; data: PenggunaMasuk } | { ok: false; galat: string };

export function masukDenganNim(db: Database.Database, nimMasukan: string): HasilMasuk {
  const nim = nimMasukan.trim();
  if (!nim) return { ok: false, galat: "NIM wajib diisi." };
  if (!/^\d{9}$/.test(nim)) return { ok: false, galat: "NIM harus terdiri dari 9 digit angka." };

  const baris = db.prepare("SELECT id, nim, nama_lengkap FROM pengguna WHERE nim = ?").get(nim) as
    | { id: number; nim: string; nama_lengkap: string }
    | undefined;
  if (!baris) return { ok: false, galat: "NIM belum terdaftar. Daftar akun baru terlebih dahulu." };
  return { ok: true, data: { id: baris.id, nim: baris.nim, namaLengkap: baris.nama_lengkap } };
}

export function ambilPengguna(db: Database.Database, id: number): PenggunaMasuk | undefined {
  const baris = db.prepare("SELECT id, nim, nama_lengkap FROM pengguna WHERE id = ?").get(id) as
    | { id: number; nim: string; nama_lengkap: string }
    | undefined;
  return baris ? { id: baris.id, nim: baris.nim, namaLengkap: baris.nama_lengkap } : undefined;
}
