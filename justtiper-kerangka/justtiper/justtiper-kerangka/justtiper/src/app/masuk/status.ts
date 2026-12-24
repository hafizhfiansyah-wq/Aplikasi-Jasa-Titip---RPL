import type { Galat } from "@/lib/verifikasi-akun";

export type StatusMasuk = { galat?: Galat; nilai?: { emailKampus: string } };
export const STATUS_MASUK_AWAL: StatusMasuk = {};

export type StatusVerifikasiMasuk = { galat?: Galat };
export const STATUS_VERIFIKASI_MASUK_AWAL: StatusVerifikasiMasuk = {};
