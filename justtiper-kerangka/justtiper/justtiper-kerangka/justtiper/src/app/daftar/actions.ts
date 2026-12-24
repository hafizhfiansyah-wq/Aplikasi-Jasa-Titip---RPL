"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { kirimKodeOtp } from "@/lib/kirim-otp";
import { kirimUlangOtp, mulaiPendaftaran, verifikasiOtpDanBuatAkun } from "@/lib/verifikasi-akun";
import { NAMA_COOKIE, type StatusDaftar, type StatusVerifikasi } from "./status";

/** Pendaftaran menunggu OTP selama 1 jam di browser (kode OTP sendiri berlaku 10 menit). */
const MASA_COOKIE_DETIK = 60 * 60;

function teks(formData: FormData, nama: string): string {
  const nilai = formData.get(nama);
  return typeof nilai === "string" ? nilai : "";
}

async function ambilPendaftaranId(): Promise<number | null> {
  const nilai = (await cookies()).get(NAMA_COOKIE)?.value;
  const id = Number(nilai);
  return nilai && Number.isInteger(id) && id > 0 ? id : null;
}

/** Skenario Normal 1, langkah 1 sampai 2 (UC-01). */
export async function daftarAction(_status: StatusDaftar, formData: FormData): Promise<StatusDaftar> {
  const nilai = {
    namaLengkap: teks(formData, "namaLengkap"),
    nim: teks(formData, "nim"),
    nomorPonsel: teks(formData, "nomorPonsel"),
    emailKampus: teks(formData, "emailKampus"),
  };

  const hasil = await mulaiPendaftaran(getDb(), nilai, { kirimOtp: kirimKodeOtp });
  if (!hasil.ok) return { galat: hasil.galat, nilai };

  (await cookies()).set(NAMA_COOKIE, String(hasil.data.pendaftaranId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MASA_COOKIE_DETIK,
  });
  redirect("/daftar/verifikasi");
}

/** Skenario Normal 1, langkah 3 sampai 4 (UC-01). */
export async function verifikasiAction(_status: StatusVerifikasi, formData: FormData): Promise<StatusVerifikasi> {
  const id = await ambilPendaftaranId();
  if (id === null) redirect("/daftar");

  const hasil = verifikasiOtpDanBuatAkun(getDb(), id, teks(formData, "kodeOtp"));
  if (!hasil.ok) {
    if (hasil.pendaftaranTidakAda) {
      (await cookies()).delete(NAMA_COOKIE);
      redirect("/daftar");
    }
    return { galat: hasil.galat };
  }

  (await cookies()).delete(NAMA_COOKIE);
  redirect("/");
}

/** Skenario Alternatif-1 (UC-01): kirim ulang kode OTP. */
export async function kirimUlangAction(_formData: FormData): Promise<void> {
  const id = await ambilPendaftaranId();
  if (id === null) redirect("/daftar");

  const hasil = await kirimUlangOtp(getDb(), id, { kirimOtp: kirimKodeOtp });
  if (!hasil.ok) {
    if (hasil.pendaftaranTidakAda) {
      (await cookies()).delete(NAMA_COOKIE);
      redirect("/daftar");
    }
    redirect("/daftar/verifikasi?kirim=gagal");
  }
  redirect("/daftar/verifikasi?kirim=ulang");
}
