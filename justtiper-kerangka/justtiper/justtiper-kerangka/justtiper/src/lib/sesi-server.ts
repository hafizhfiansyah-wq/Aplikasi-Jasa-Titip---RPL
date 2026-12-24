import { cookies } from "next/headers";
import { getDb } from "./db";
import { ambilPenggunaDariSesi, type PenggunaSaatIni } from "./masuk";

/** Cookie sesi masuk (token acak, A-35) dan cookie pendaftaran/masuk yang menunggu OTP. */
export const NAMA_COOKIE_SESI = "sesi";
export const NAMA_COOKIE_MASUK = "masuk_id";

/** Pengguna yang sedang masuk di browser ini, atau null jika belum masuk atau sesi sudah kedaluwarsa. */
export async function getPenggunaSaatIni(): Promise<PenggunaSaatIni | null> {
  const token = (await cookies()).get(NAMA_COOKIE_SESI)?.value;
  return ambilPenggunaDariSesi(getDb(), token, new Date());
}
