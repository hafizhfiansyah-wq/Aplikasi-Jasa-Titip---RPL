import type { Galat } from "@/lib/verifikasi-akun";

/** Nama cookie yang menghubungkan browser dengan pendaftaran yang sedang menunggu OTP. */
export const NAMA_COOKIE = "pendaftaran_id";

export type StatusDaftar = {
  galat?: Galat;
  nilai?: {
    namaLengkap: string;
    nim: string;
    nomorPonsel: string;
    emailKampus: string;
  };
};

export const STATUS_DAFTAR_AWAL: StatusDaftar = {};

export type StatusVerifikasi = { galat?: Galat };

export const STATUS_VERIFIKASI_AWAL: StatusVerifikasi = {};
