"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { konfirmasiTersedia, nyatakanBarangHabis, setujuiHargaAktual } from "@/lib/pesanan";
import { penggunaSaatIni } from "@/lib/sesi";
import type { StatusFormPesanan } from "./status";

function teks(formData: FormData, nama: string): string {
  const nilai = formData.get(nama);
  return typeof nilai === "string" ? nilai : "";
}

/** UC-03 Skenario Normal 1 (langkah 3 sampai 4) dan Alternatif-1 (langkah 1 sampai 2). */
export async function konfirmasiTersediaAction(
  kode: string,
  _status: StatusFormPesanan,
  formData: FormData,
): Promise<StatusFormPesanan> {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) redirect(`/masuk?lanjut=/pesanan/${kode}`);

  const catatan = teks(formData, "catatan");
  const hasil = konfirmasiTersedia(getDb(), pengguna.id, kode, { catatan });
  if (!hasil.ok) return { galat: hasil.galat, nilai: catatan };

  redirect(`/pesanan/${kode}?pesan=${hasil.data.hasil}`);
}

/** UC-03 Skenario Tidak Normal-1, AC-03.2. */
export async function barangHabisAction(
  kode: string,
  _status: StatusFormPesanan,
  formData: FormData,
): Promise<StatusFormPesanan> {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) redirect(`/masuk?lanjut=/pesanan/${kode}`);

  const alasan = teks(formData, "alasan");
  const hasil = nyatakanBarangHabis(getDb(), pengguna.id, kode, { alasan });
  if (!hasil.ok) return { galat: hasil.galat, nilai: alasan };

  redirect(`/pesanan/${kode}?pesan=habis`);
}

/** UC-03 Skenario Alternatif-1 langkah 3 sampai 4: Pemesan menyetujui harga aktual. */
export async function setujuiHargaAction(kode: string): Promise<StatusFormPesanan> {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) redirect(`/masuk?lanjut=/pesanan/${kode}`);

  const hasil = setujuiHargaAktual(getDb(), pengguna.id, kode);
  if (!hasil.ok) return { galat: hasil.galat };

  redirect(`/pesanan/${kode}?pesan=disetujui`);
}
