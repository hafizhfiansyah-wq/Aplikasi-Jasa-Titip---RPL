"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { masukDenganNim } from "@/lib/masuk";
import { NAMA_COOKIE_SESI } from "@/lib/sesi";
import type { StatusMasuk } from "./status";

const MASA_SESI_DETIK = 60 * 60 * 8;

/** Hanya mengizinkan jalur di dalam aplikasi sebagai tujuan setelah masuk. */
function tujuanAman(nilai: FormDataEntryValue | null): string {
  return typeof nilai === "string" && /^\/(?!\/)/.test(nilai) ? nilai : "/";
}

export async function masukAction(_status: StatusMasuk, formData: FormData): Promise<StatusMasuk> {
  const nimMentah = formData.get("nim");
  const nim = typeof nimMentah === "string" ? nimMentah : "";

  const hasil = masukDenganNim(getDb(), nim);
  if (!hasil.ok) return { galat: hasil.galat, nim };

  (await cookies()).set(NAMA_COOKIE_SESI, String(hasil.data.id), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MASA_SESI_DETIK,
  });
  redirect(tujuanAman(formData.get("lanjut")));
}

export async function keluarAction(): Promise<void> {
  (await cookies()).delete(NAMA_COOKIE_SESI);
  redirect("/");
}
