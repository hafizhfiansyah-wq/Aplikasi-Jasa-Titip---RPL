import type { GalatPesanan } from "@/lib/pesanan";

export type NilaiKonfirmasi = { catatan: string; alasan: string };
export type StatusKonfirmasi = { galat?: GalatPesanan; nilai?: NilaiKonfirmasi };
export const STATUS_KONFIRMASI_AWAL: StatusKonfirmasi = {};

export type StatusSetujuiHarga = { galat?: GalatPesanan };
export const STATUS_SETUJUI_AWAL: StatusSetujuiHarga = {};
