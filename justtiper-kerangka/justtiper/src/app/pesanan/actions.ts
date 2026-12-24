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
import { majukanStatus } from "@/lib/pelacakan";
import { ajukanUbahCod, konfirmasiTerimaBarang, kirimUlasan, putusUbahCod, type GalatSerah } from "@/lib/serah-terima";
import { getPenggunaSaatIni } from "@/lib/sesi-server";
import type { StatusAksi, StatusCatatan, StatusKonfirmasi, StatusPerbarui, StatusSetujuiHarga, StatusUlasan } from "./status";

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

/**
 * UC-05 Skenario Normal 1: Penyedia Jasa memajukan status ke tahap berikutnya.
 * Tidak memakai redirect, agar klien bisa menampilkan galat koneksi dan memuat ulang data sendiri (Tidak Normal-1).
 */
export async function perbaruiStatusAction(_status: StatusPerbarui, formData: FormData): Promise<StatusPerbarui> {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) return { galat: "Sesi masuk berakhir. Masuk kembali." };

  const id = Number(teks(formData, "pesananId"));
  const dari = teks(formData, "dariStatus");
  const ke = teks(formData, "keStatus");
  if (!Number.isInteger(id) || id <= 0 || !dari || !ke) return { galat: "Permintaan tidak valid." };

  let hasil;
  try {
    hasil = majukanStatus(getDb(), id, pengguna.id, dari, ke);
  } catch {
    return { galat: "Gagal memperbarui status. Status tetap seperti sebelumnya; coba lagi." };
  }
  if (!hasil.ok) return { galat: hasil.galat };
  return { berhasil: { statusBaru: hasil.data.statusBaru } };
}

/** Pesan singkat untuk satu galat (UC-06). Urutannya mengikuti kolom yang paling penting lebih dulu. */
function pesanGalat(g: GalatSerah): string {
  return g.umum ?? g.titikCod ?? g.bintang ?? g.teks ?? "Permintaan tidak dapat diproses.";
}

/** UC-06 Normal 1 langkah 1-2: Pemesan menekan Konfirmasi Terima Barang. */
export async function konfirmasiTerimaAction(_status: StatusAksi, formData: FormData): Promise<StatusAksi> {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");
  const id = Number(teks(formData, "pesananId"));
  if (!Number.isInteger(id) || id <= 0) redirect("/pesanan");

  const hasil = konfirmasiTerimaBarang(getDb(), id, pengguna.id);
  if (!hasil.ok) {
    if (hasil.tidakDitemukan) redirect("/pesanan");
    return { galat: pesanGalat(hasil.galat) };
  }
  redirect(`/pesanan/${id}`);
}

/** UC-06 Normal 1 langkah 3-4 dan Tidak Normal-1: Pemesan mengirim rating dan ulasan. */
export async function kirimUlasanAction(_status: StatusUlasan, formData: FormData): Promise<StatusUlasan> {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");
  const id = Number(teks(formData, "pesananId"));
  if (!Number.isInteger(id) || id <= 0) redirect("/pesanan");

  const nilai = { bintang: teks(formData, "bintang"), teks: teks(formData, "teks") };
  const hasil = kirimUlasan(getDb(), id, pengguna.id, nilai);
  if (!hasil.ok) {
    if (hasil.tidakDitemukan) redirect("/pesanan");
    return { galat: hasil.galat, nilai };
  }
  redirect(`/pesanan/${id}`);
}

/** UC-06 Alternatif-1 langkah 1-2: Pemesan mengajukan perubahan titik COD. */
export async function ajukanUbahCodAction(_status: StatusAksi, formData: FormData): Promise<StatusAksi> {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");
  const id = Number(teks(formData, "pesananId"));
  if (!Number.isInteger(id) || id <= 0) redirect("/pesanan");

  const hasil = ajukanUbahCod(getDb(), id, pengguna.id, teks(formData, "titikBaru"));
  if (!hasil.ok) {
    if (hasil.tidakDitemukan) redirect("/pesanan");
    return { galat: pesanGalat(hasil.galat) };
  }
  redirect(`/pesanan/${id}`);
}

/** UC-06 Alternatif-1 langkah 3-4: Penyedia Jasa menyetujui atau menolak perubahan titik COD. */
export async function putusUbahCodAction(_status: StatusAksi, formData: FormData): Promise<StatusAksi> {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");
  const id = Number(teks(formData, "pesananId"));
  if (!Number.isInteger(id) || id <= 0) redirect("/pesanan");

  const setujui = teks(formData, "aksi") === "setujui";
  const hasil = putusUbahCod(getDb(), id, pengguna.id, setujui);
  if (!hasil.ok) {
    if (hasil.tidakDitemukan) redirect("/pesanan");
    return { galat: pesanGalat(hasil.galat) };
  }
  redirect(`/pesanan/${id}`);
}
