/**
 * Pengiriman kode OTP untuk kerangka lokal.
 * SMTP kampus (Bab 5.2) belum disambungkan, jadi kode ditulis ke konsol server (A-19).
 * Jangan dipakai di produksi.
 */
export async function kirimKodeOtp(email: string, kode: string): Promise<void> {
  console.log(`[OTP] Kode verifikasi untuk ${email}: ${kode}`);
}
