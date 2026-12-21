"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getPenggunaSaatIni } from "@/lib/sesi-server";
import { bukaSlot, ubahSlot } from "@/lib/slot";
import type { StatusSlot, StatusUbahSlot } from "./status";

function teks(formData: FormData, nama: string): string {
  const nilai = formData.get(nama);
  return typeof nilai === "string" ? nilai : "";
}

/** UC-02 Skenario Normal 1: publikasi slot baru oleh Penyedia Jasa yang sudah masuk. */
export async function bukaSlotAction(_status: StatusSlot, formData: FormData): Promise<StatusSlot> {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");

  const nilai = {
    tujuan: teks(formData, "tujuan"),
    batasTutup: teks(formData, "batasTutup"),
    estimasiTiba: teks(formData, "estimasiTiba"),
    kuotaMaks: teks(formData, "kuotaMaks"),
  };
  const hasil = bukaSlot(getDb(), nilai, pengguna.id, new Date());
  if (!hasil.ok) return { galat: hasil.galat, nilai };
  redirect("/");
}

/** UC-02 Skenario Alternatif-1: menambah kuota atau memperpanjang batas tutup. */
export async function ubahSlotAction(_status: StatusUbahSlot, formData: FormData): Promise<StatusUbahSlot> {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");

  const slotId = Number(teks(formData, "slotId"));
  if (!Number.isInteger(slotId) || slotId <= 0) redirect("/");

  const nilai = { kuotaMaks: teks(formData, "kuotaMaks"), batasTutup: teks(formData, "batasTutup") };
  const hasil = ubahSlot(getDb(), slotId, pengguna.id, nilai, new Date());
  if (!hasil.ok) {
    if (hasil.tidakDitemukan) redirect("/");
    return { galat: hasil.galat, nilai };
  }
  redirect("/");
}
