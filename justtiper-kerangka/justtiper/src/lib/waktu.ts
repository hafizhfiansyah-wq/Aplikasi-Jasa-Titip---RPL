const WIB_MS = 7 * 60 * 60 * 1000;

/**
 * Waktu dalam WIB sebagai teks "YYYY-MM-DD HH:MM:SS".
 * `selisihMenit` bisa negatif untuk waktu lampau. Semua waktu di database memakai WIB (A-06).
 */
export function waktuWib(acuan: Date, selisihMenit = 0): string {
  return new Date(acuan.getTime() + WIB_MS + selisihMenit * 60_000)
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");
}

/** Tanggal dalam WIB sebagai teks "YYYY-MM-DD". */
export function tanggalWib(acuan: Date, selisihHari = 0): string {
  return new Date(acuan.getTime() + WIB_MS + selisihHari * 86_400_000)
    .toISOString()
    .slice(0, 10);
}
