"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import {
  barangHabis,
  konfirmasiTersedia,
  kirimHargaAktual,
  setujuiHarga,
  type HasilPesanan,
} from "@/lib/pesanan";
import { ubahCatatan } from "@/lib/pengajuan";
import { getPenggunaSaatIni } from "@/lib/sesi-server";
import type { StatusCatatan, StatusKonfirmasi, StatusSetujuiHarga } from "./status";

function teks(formData: FormData, nama: string): string {
  const nilai = formData.get(nama);
  return typeof nilai === "string" ? nilai : "";
}

/** UC-03 Skenario Normal 1, Alternatif-1 langkah 1, dan Tidak Normal-1: aksi Penyedia Jasa pada pesanan. */
export async function konfirmasiAction(_status: StatusKonfirmasi, formData: FormData): Promise<StatusKonfirmasi> {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");

  const id = Number(teks(formData, "pesananId"));
  if (!Number.isInteger(id) || id <= 0) redirect("/pesanan");

  const nilai = { catatan: teks(formData, "catatan"), alasan: teks(formData, "alasan") };
  const db = getDb();
  const aksi = teks(formData, "aksi");

  let hasil: HasilPesanan<{ kode: string }>;
  if (aksi === "tersedia") hasil = konfirmasiTersedia(db, id, pengguna.id);
  else if (aksi === "harga") hasil = kirimHargaAktual(db, id, pengguna.id, nilai.catatan);
  else if (aksi === "habis") hasil = barangHabis(db, id, pengguna.id, nilai.alasan);
  else redirect(`/pesanan/${id}`);

  if (!hasil.ok) {
    if (hasil.tidakDitemukan) redirect("/pesanan");
    return { galat: hasil.galat, nilai };
  }
  redirect(`/pesanan/${id}`);
}

/** UC-03 Skenario Alternatif-1 langkah 3: Pemesan menyetujui harga aktual. */
export async function setujuiHargaAction(_status: StatusSetujuiHarga, formData: FormData): Promise<StatusSetujuiHarga> {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");

  const id = Number(teks(formData, "pesananId"));
  if (!Number.isInteger(id) || id <= 0) redirect("/pesanan");

  const hasil = setujuiHarga(getDb(), id, pengguna.id);
  if (!hasil.ok) {
    if (hasil.tidakDitemukan) redirect("/pesanan");
    return { galat: hasil.galat };
  }
  redirect(`/pesanan/${id}`);
}

/** UC-04 Skenario Alternatif-1: Pemesan mengubah catatan khusus selama pesanan masih Dipesan. */
export async function ubahCatatanAction(_status: StatusCatatan, formData: FormData): Promise<StatusCatatan> {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");

  const id = Number(teks(formData, "pesananId"));
  if (!Number.isInteger(id) || id <= 0) redirect("/pesanan");

  const catatan = teks(formData, "catatanKhusus");
  const hasil = ubahCatatan(getDb(), id, pengguna.id, catatan);
  if (!hasil.ok) {
    if (hasil.tidakDitemukan) redirect("/pesanan");
    return { galat: hasil.galat, nilai: { catatanKhusus: catatan } };
  }
  redirect(`/pesanan/${id}`);
}
