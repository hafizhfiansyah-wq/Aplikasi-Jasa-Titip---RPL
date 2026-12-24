import type { GalatSerah } from "@/lib/serah-terima";
import type { GalatPesanan } from "@/lib/pesanan";
import type { GalatPengajuan } from "@/lib/pengajuan";

export type NilaiKonfirmasi = { catatan: string; alasan: string };
export type StatusKonfirmasi = { galat?: GalatPesanan; nilai?: NilaiKonfirmasi };
export const STATUS_KONFIRMASI_AWAL: StatusKonfirmasi = {};

export type StatusSetujuiHarga = { galat?: GalatPesanan };
export const STATUS_SETUJUI_AWAL: StatusSetujuiHarga = {};

export type StatusCatatan = { galat?: GalatPengajuan; nilai?: { catatanKhusus: string } };
export const STATUS_CATATAN_AWAL: StatusCatatan = {};

export type StatusPerbarui = { galat?: string; berhasil?: { statusBaru: string } };
export const STATUS_PERBARUI_AWAL: StatusPerbarui = {};


export type StatusAksi = { galat?: string };
export const STATUS_AKSI_AWAL: StatusAksi = {};

export type StatusUlasan = { galat?: GalatSerah; nilai?: { bintang: string; teks: string } };
export const STATUS_ULASAN_AWAL: StatusUlasan = {};
