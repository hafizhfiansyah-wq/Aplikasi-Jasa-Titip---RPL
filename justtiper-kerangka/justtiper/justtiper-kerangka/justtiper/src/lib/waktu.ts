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

/** Apakah teks berformat "YYYY-MM-DD" adalah tanggal kalender yang valid. */
export function tanggalValid(nilai: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nilai)) return false;
  const t = new Date(`${nilai}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === nilai;
}

/** Tanggal "YYYY-MM-DD" ditampilkan dalam format Indonesia, misalnya "24 Desember 2026". */
export function tanggalIndonesia(nilai: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${nilai}T00:00:00+07:00`));
}
