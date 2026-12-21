import { cookies } from "next/headers";
import { getDb } from "./db";
import { ambilPengguna, type PenggunaMasuk } from "./masuk";

/** Cookie yang menandai pengguna yang sedang masuk (A-34). Hanya untuk kerangka lokal. */
export const NAMA_COOKIE_SESI = "pengguna_id";

/** Pengguna yang sedang masuk, atau null jika belum masuk atau akunnya tidak ada lagi. */
export async function penggunaSaatIni(): Promise<PenggunaMasuk | null> {
  const nilai = (await cookies()).get(NAMA_COOKIE_SESI)?.value;
  const id = Number(nilai);
  if (!nilai || !Number.isInteger(id) || id <= 0) return null;
  return ambilPengguna(getDb(), id) ?? null;
}
