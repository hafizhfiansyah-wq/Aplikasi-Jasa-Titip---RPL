import fs from "node:fs";
import path from "node:path";
import { resolveDbPath } from "./db";

/**
 * Penyimpanan foto referensi UC-04 (A-52). Berkas disimpan di folder data/unggahan, di samping database.
 * Nama berkas dibuat oleh sistem, lalu divalidasi lagi saat dibaca agar tidak bisa keluar dari folder.
 */

export const POLA_NAMA_BERKAS = /^ORD-\d+-[0-9a-f]{12}\.jpg$/;

export function folderUnggahan(): string {
  return path.join(path.dirname(resolveDbPath()), "unggahan");
}

export function simpanFotoBaru(nama: string, isi: Uint8Array): void {
  if (!POLA_NAMA_BERKAS.test(nama)) throw new Error("nama berkas tidak valid");
  fs.mkdirSync(folderUnggahan(), { recursive: true });
  fs.writeFileSync(path.join(folderUnggahan(), nama), isi, { flag: "wx" });
}

export function hapusFotoBaru(nama: string): void {
  if (!POLA_NAMA_BERKAS.test(nama)) return;
  fs.rmSync(path.join(folderUnggahan(), nama), { force: true });
}

/** Mengembalikan isi foto, atau null jika nama tidak valid atau berkas hilang. */
export function bacaFotoBerkas(nama: string): Uint8Array | null {
  if (!POLA_NAMA_BERKAS.test(nama)) return null;
  try {
    return new Uint8Array(fs.readFileSync(path.join(folderUnggahan(), nama)));
  } catch {
    return null;
  }
}
