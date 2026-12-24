import type { GalatSlot } from "@/lib/slot";
import type { GalatPengajuan, MasukanPesanan } from "@/lib/pengajuan";

export type NilaiSlot = { tujuan: string; batasTutup: string; estimasiTiba: string; kuotaMaks: string };

export type StatusSlot = { galat?: GalatSlot; nilai?: NilaiSlot };
export const STATUS_SLOT_AWAL: StatusSlot = {};

export type StatusUbahSlot = { galat?: GalatSlot; nilai?: { kuotaMaks: string; batasTutup: string } };
export const STATUS_UBAH_SLOT_AWAL: StatusUbahSlot = {};

export type StatusTitip = { galat?: GalatPengajuan; nilai?: MasukanPesanan };
export const STATUS_TITIP_AWAL: StatusTitip = {};
