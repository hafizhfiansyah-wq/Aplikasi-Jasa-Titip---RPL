import { createHash } from "node:crypto";

/**
 * Kode OTP tidak pernah disimpan dalam bentuk asli (A-04).
 * Kerangka ini memakai SHA-256 tanpa garam; untuk produksi perlu metode yang memenuhi NFR-01 (A-19).
 */
export function hashKodeOtp(kode: string): string {
  return createHash("sha256").update(kode).digest("hex");
}
