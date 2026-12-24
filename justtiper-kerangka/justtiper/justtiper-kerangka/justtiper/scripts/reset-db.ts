import fs from "node:fs";
import { applySchema, muatEnvLokal, openDatabase, resolveDbPath } from "../src/lib/db";
import { seedTestData } from "../db/seed";

muatEnvLokal();
const file = resolveDbPath();

// Hapus database lama beserta berkas WAL-nya, lalu buat ulang dari skema dan data uji.
for (const akhiran of ["", "-wal", "-shm"]) {
  fs.rmSync(file + akhiran, { force: true });
}

const db = openDatabase(file);
applySchema(db);
seedTestData(db);

const tabel = [
  "pengguna",
  "pendaftaran_sementara",
  "slot_perjalanan",
  "pesanan_titipan",
  "riwayat_status",
  "ulasan",
  "perangkat_pengguna",
  "notifikasi_terkirim",
];

console.log(`Database siap: ${file}`);
for (const nama of tabel) {
  const { jumlah } = db.prepare(`SELECT COUNT(*) AS jumlah FROM ${nama}`).get() as { jumlah: number };
  console.log(`  ${nama.padEnd(24)} ${jumlah} baris`);
}
db.close();
