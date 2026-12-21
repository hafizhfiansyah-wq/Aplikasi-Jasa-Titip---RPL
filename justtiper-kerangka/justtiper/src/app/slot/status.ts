import type { GalatSlot } from "@/lib/slot-perjalanan";

export type StatusFormSlot = {
  galat?: GalatSlot;
  nilai?: { tujuan: string; batasTutup: string; estimasiTiba: string; kuota: string };
};

export const STATUS_FORM_SLOT_AWAL: StatusFormSlot = {};

export type StatusUbahSlot = {
  galat?: GalatSlot;
  nilai?: { batasTutup: string; kuota: string };
};

export const STATUS_UBAH_SLOT_AWAL: StatusUbahSlot = {};
