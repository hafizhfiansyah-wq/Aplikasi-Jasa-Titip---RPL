import { cookies } from "next/headers";
import { getDb } from "./db";
import { ambilPenggunaDariSesi, type PenggunaSaatIni } from "./masuk";

/** Cookie yang menandai pengguna yang sedang masuk (A-34). Hanya untuk kerangka lokal. */
export const NAMA_COOKIE_SESI = "pengguna_id";

/** Pengguna yang sedang masuk, atau null jika belum masuk atau akunnya tidak ada lagi. */
export async function penggunaSaatIni(): Promise<PenggunaSaatIni | null> {
  const nilai = (await cookies()).get(NAMA_COOKIE_SESI)?.value;
  if (!nilai) return null;
  const id = Number(nilai);
  if (!Number.isInteger(id) || id <= 0) return null;
  return ambilPenggunaDariSesi(getDb(), nilai) ?? null;
}