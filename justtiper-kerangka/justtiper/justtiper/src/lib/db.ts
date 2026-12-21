import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

/**
 * Memuat .env.local untuk skrip (tsx tidak memuatnya otomatis seperti Next.js).
 * Harus dipanggil sebelum resolveDbPath().
 */
export function muatEnvLokal(): void {
  if (fs.existsSync(".env.local")) {
    process.loadEnvFile(".env.local");
  }
}

/** Lokasi file database. Bisa diganti lewat variabel lingkungan DATABASE_PATH. */
export function resolveDbPath(): string {
  return process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "justtiper.db");
}

/** Membuka koneksi SQLite dengan kunci asing aktif dan mode WAL. */
export function openDatabase(file: string = resolveDbPath()): Database.Database {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  return db;
}

/** Menerapkan skema dari db/schema.sql. Aman dijalankan ulang (IF NOT EXISTS). */
export function applySchema(
  db: Database.Database,
  schemaFile: string = path.join(process.cwd(), "db", "schema.sql"),
): void {
  db.exec(fs.readFileSync(schemaFile, "utf8"));
}

let instance: Database.Database | undefined;

/** Koneksi tunggal untuk kode server. Fitur-fitur SRS akan memakai fungsi ini. */
export function getDb(): Database.Database {
  if (!instance) {
    instance = openDatabase();
    applySchema(instance);
  }
  return instance;
}
