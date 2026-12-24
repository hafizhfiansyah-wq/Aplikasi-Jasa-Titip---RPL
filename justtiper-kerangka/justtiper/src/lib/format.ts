/** Nominal rupiah untuk tampilan, misalnya "Rp350.000". */
export function formatRupiah(nominal: number): string {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(nominal);
}

/** Skor rata-rata rating, satu desimal dengan koma, misalnya "4,5". */
export function formatRating(rata: number): string {
  return new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(rata);
}
