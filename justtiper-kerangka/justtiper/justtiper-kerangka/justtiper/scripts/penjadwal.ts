import fs from "node:fs";
import { applySchema, muatEnvLokal, openDatabase, resolveDbPath } from "../src/lib/db";
import { jalankanPengingatH1 } from "../src/lib/penjadwal";

/**
 * Penjadwal Notifikasi (UC-05 Alternatif-1). Berjalan sebagai proses terpisah, memeriksa setiap 60 detik.
 *   npm run penjadwal                  berjalan terus
 *   npm run penjadwal:sekali           satu putaran lalu berhenti
 *   ... -- --anggap-sekarang 2026-12-23   simulasi tanggal WIB (untuk uji manual H-1)
 */
muatEnvLokal();
const args = process.argv.slice(2);
const sekali = args.includes("--sekali");
const i = args.indexOf("--anggap-sekarang");
let anggap: Date | null = null;
if (i >= 0) {
  const nilai = args[i + 1] ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nilai)) {
    console.error("Format --anggap-sekarang harus YYYY-MM-DD.");
    process.exit(1);
  }
  anggap = new Date(`${nilai}T08:00:00+07:00`);
}

const file = resolveDbPath();
if (!fs.existsSync(file)) {
  console.error(`Database belum ada di ${file}. Jalankan: npm run db:reset`);
  process.exit(1);
}
const db = openDatabase(file);
applySchema(db);

function satuPutaran(): void {
  const sekarang = anggap ?? new Date();
  const hasil = jalankanPengingatH1(db, sekarang);
  console.log(
    `[PENJADWAL] ${sekarang.toISOString()} pengingat dikirim: ${hasil.pengingatDikirim}, dilewati (sudah pernah): ${hasil.dilewati}`,
  );
}

satuPutaran();
if (sekali) {
  db.close();
  process.exit(0);
}
setInterval(satuPutaran, 60_000);
