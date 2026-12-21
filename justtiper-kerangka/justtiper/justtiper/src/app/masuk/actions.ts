"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { kirimKodeOtp } from "@/lib/kirim-otp";
import { mulaiMasuk, verifikasiMasuk } from "@/lib/masuk";
import { NAMA_COOKIE_MASUK, NAMA_COOKIE_SESI } from "@/lib/sesi-server";
import type { StatusMasuk, StatusVerifikasiMasuk } from "./status";

const MASA_COOKIE_MASUK_DETIK = 15 * 60;
const MASA_COOKIE_SESI_DETIK = 24 * 60 * 60;

function teks(formData: FormData, nama: string): string {
  const nilai = formData.get(nama);
  return typeof nilai === "string" ? nilai : "";
}

/** Masuk langkah 1: kirim kode OTP ke email kampus yang sudah terdaftar. */
export async function masukAction(_status: StatusMasuk, formData: FormData): Promise<StatusMasuk> {
  const email = teks(formData, "emailKampus");
  const hasil = await mulaiMasuk(getDb(), email, { kirimOtp: kirimKodeOtp });
  if (!hasil.ok) return { galat: hasil.galat, nilai: { emailKampus: email } };

  (await cookies()).set(NAMA_COOKIE_MASUK, String(hasil.data.kodeMasukId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MASA_COOKIE_MASUK_DETIK,
  });
  redirect("/masuk/verifikasi");
}

/** Masuk langkah 2: memeriksa kode OTP lalu membuat sesi. */
export async function verifikasiMasukAction(
  _status: StatusVerifikasiMasuk,
  formData: FormData,
): Promise<StatusVerifikasiMasuk> {
  const nilai = (await cookies()).get(NAMA_COOKIE_MASUK)?.value;
  const id = Number(nilai);
  if (!nilai || !Number.isInteger(id) || id <= 0) redirect("/masuk");

  const hasil = verifikasiMasuk(getDb(), id, teks(formData, "kodeOtp"), new Date());
  if (!hasil.ok) {
    if (hasil.prosesHilang) {
      (await cookies()).delete(NAMA_COOKIE_MASUK);
      redirect("/masuk");
    }
    return { galat: hasil.galat };
  }

  const penyimpan = await cookies();
  penyimpan.delete(NAMA_COOKIE_MASUK);
  penyimpan.set(NAMA_COOKIE_SESI, hasil.data.token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MASA_COOKIE_SESI_DETIK,
  });
  redirect("/");
}
