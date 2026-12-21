import type { GalatPesanan } from "@/lib/pesanan";

export type StatusFormPesanan = {
  galat?: GalatPesanan;
  nilai?: string;
};

export const STATUS_FORM_PESANAN_AWAL: StatusFormPesanan = {};
