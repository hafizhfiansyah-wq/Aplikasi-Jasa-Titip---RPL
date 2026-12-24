"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { ajukanPesanan, type FotoMasuk, type MasukanPesanan } from "@/lib/pengajuan";
import { getPenggunaSaatIni } from "@/lib/sesi-server";
import { bukaSlot, ubahSlot } from "@/lib/slot";
import { hapusFotoBaru, simpanFotoBaru } from "@/lib/unggahan";
import type { StatusSlot, StatusTitip, StatusUbahSlot } from "./status";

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

/** UC-04 Skenario Normal 1: Pemesan mengirim formulir titipan barang pada slot aktif. */
export async function ajukanPesananAction(_status: StatusTitip, formData: FormData): Promise<StatusTitip> {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");

  const slotId = Number(teks(formData, "slotId"));
  if (!Number.isInteger(slotId) || slotId <= 0) redirect("/");

  const masukan: MasukanPesanan = {
    namaBarang: teks(formData, "namaBarang"),
    deskripsi: teks(formData, "deskripsi"),
    estimasiHarga: teks(formData, "estimasiHarga"),
    catatanKhusus: teks(formData, "catatanKhusus"),
    titikCod: teks(formData, "titikCod"),
  };

  const entriFoto = formData.get("foto");
  const foto: FotoMasuk | null =
    entriFoto instanceof File && entriFoto.size > 0
      ? { ukuran: entriFoto.size, tipe: entriFoto.type, isi: new Uint8Array(await entriFoto.arrayBuffer()) }
      : null;

  let hasil;
  try {
    hasil = ajukanPesanan(getDb(), slotId, pengguna.id, masukan, foto, {
      simpanFoto: simpanFotoBaru,
      hapusFoto: hapusFotoBaru,
    });
  } catch {
    return { galat: { foto: "Foto gagal disimpan. Coba lagi beberapa saat." }, nilai: masukan };
  }

  if (!hasil.ok) {
    if (hasil.kuotaPenuh) redirect("/?pesan=kuota-penuh");
    if (hasil.tidakDitemukan) redirect("/");
    return { galat: hasil.galat, nilai: masukan };
  }
  redirect(`/pesanan/${hasil.data.pesananId}`);
}
