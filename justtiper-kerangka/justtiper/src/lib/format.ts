/** Nominal rupiah untuk tampilan, misalnya "Rp350.000". */
export function formatRupiah(nominal: number): string {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(nominal);
}
