"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { penggunaSaatIni } from "@/lib/sesi";
import { publikasikanSlot, ubahSlot } from "@/lib/slot-perjalanan";
import type { StatusFormSlot, StatusUbahSlot } from "./status";

function teks(formData: FormData, nama: string): string {
  const nilai = formData.get(nama);
  return typeof nilai === "string" ? nilai : "";
}

/** UC-02 Skenario Normal 1 (langkah 3 sampai 4) dan Skenario Tidak Normal-1. */
export async function bukaSlotAction(_status: StatusFormSlot, formData: FormData): Promise<StatusFormSlot> {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) redirect("/masuk?lanjut=/slot/baru");

  const nilai = {
    tujuan: teks(formData, "tujuan"),
    batasTutup: teks(formData, "batasTutup"),
    estimasiTiba: teks(formData, "estimasiTiba"),
    kuota: teks(formData, "kuota"),
  };

  const hasil = publikasikanSlot(getDb(), pengguna.id, nilai);
  if (!hasil.ok) return { galat: hasil.galat, nilai };

  // Langkah 4: slot ditampilkan pada daftar slot aktif di beranda (A-41).
  redirect("/?dibuat=1");
}

/** UC-02 Skenario Alternatif-1 (langkah 3 sampai 4). */
export async function ubahSlotAction(
  slotId: number,
  _status: StatusUbahSlot,
  formData: FormData,
): Promise<StatusUbahSlot> {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) redirect(`/masuk?lanjut=/slot/${slotId}/ubah`);

  const nilai = { batasTutup: teks(formData, "batasTutup"), kuota: teks(formData, "kuota") };

  const hasil = ubahSlot(getDb(), pengguna.id, slotId, nilai);
  if (!hasil.ok) return { galat: hasil.galat, nilai };

  redirect(`/slot/${slotId}?diubah=1`);
}
