import type Database from "better-sqlite3";
import { randomBytes } from "node:crypto";
import { catatNotifikasi, kirimPushLokal, type KirimPush, type NotifikasiTerkirim } from "./notifikasi";
import { STATUS_DIPESAN } from "./pesanan";
import { MAKS_FOTO_BYTE, TITIK_COD } from "./konstanta";
import { tanggalWib, waktuWib } from "./waktu";

/**
 * UC-04 "Mengajukan Pesanan Titipan" (FR-03, FR-07, AC-04.1, AC-04.2, AC-06.1).
 * Pemesan mengajukan barang pada slot aktif, dan dapat mengubah catatan selama pesanan masih Dipesan (Alt-1).
 */

/** Pesan kuota penuh dari UC-04 Tidak Normal-1, dipakai persis seperti di SRS. */
export const PESAN_KUOTA_PENUH = "Maaf, kuota slot perjalanan ini baru saja penuh";

export type MasukanPesanan = {
  namaBarang: string;
  deskripsi: string;
  estimasiHarga: string;
  catatanKhusus: string;
  titikCod: string;
};

export type FotoMasuk = { ukuran: number; tipe: string; isi: Uint8Array };

export type GalatPengajuan = Partial<Record<keyof MasukanPesanan | "foto" | "umum", string>>;

export type HasilPengajuan<T> =
  | { ok: true; data: T }
  | { ok: false; galat: GalatPengajuan; kuotaPenuh?: true; tidakDitemukan?: true };

export type OpsiPengajuan = {
  sekarang?: Date;
  kirimPush?: KirimPush;
  simpanFoto: (nama: string, isi: Uint8Array) => void;
  hapusFoto?: (nama: string) => void;
};

function adalahJpeg(isi: Uint8Array): boolean {
  return isi.length >= 3 && isi[0] === 0xff && isi[1] === 0xd8 && isi[2] === 0xff;
}

/** Validasi formulir pesanan (UC-04 langkah 4). Mengembalikan null jika semua data valid. */
export function validasiPengajuan(masukan: MasukanPesanan, foto: FotoMasuk | null): GalatPengajuan | null {
  const galat: GalatPengajuan = {};
  if (!masukan.namaBarang.trim()) galat.namaBarang = "Nama barang wajib diisi.";
  if (!masukan.deskripsi.trim()) galat.deskripsi = "Deskripsi barang wajib diisi.";

  const estimasi = masukan.estimasiHarga.trim();
  if (!estimasi) galat.estimasiHarga = "Estimasi harga wajib diisi.";
  else if (!/^\d+$/.test(estimasi)) galat.estimasiHarga = "Estimasi harga harus berupa angka bulat.";
  else if (Number(estimasi) < 1) galat.estimasiHarga = "Estimasi harga harus lebih dari 0.";

  if (!(TITIK_COD as readonly string[]).includes(masukan.titikCod)) galat.titikCod = "Pilih titik COD kampus.";

  if (foto) {
    if (foto.tipe !== "image/jpeg" || !adalahJpeg(foto.isi)) galat.foto = "Foto harus berformat JPG.";
    else if (foto.ukuran > MAKS_FOTO_BYTE) galat.foto = "Ukuran foto maksimal 5 MB.";
  }
  return Object.keys(galat).length > 0 ? galat : null;
}

/** Kode pesanan berikutnya, berurutan dari kode terbesar yang ada (A-53). */
export function kodeBerikutnya(db: Database.Database): string {
  const { n } = db
    .prepare("SELECT COALESCE(MAX(CAST(SUBSTR(kode_pesanan, 5) AS INTEGER)), 100) + 1 AS n FROM pesanan_titipan WHERE kode_pesanan LIKE 'ORD-%'")
    .get() as { n: number };
  return `ORD-${n}`;
}

/**
 * Skenario Normal 1: menyimpan pesanan Dipesan dan mengurangi sisa kuota 1.
 * Skenario Tidak Normal-1: jika kuota habis tepat sebelum pengiriman, pesanan tidak dibuat.
 * Pengurangan kuota dan penyimpanan pesanan berada dalam satu transaksi (NFR-04).
 */
export function ajukanPesanan(
  db: Database.Database,
  slotId: number,
  pemesanId: number,
  masukan: MasukanPesanan,
  foto: FotoMasuk | null,
  opsi: OpsiPengajuan,
): HasilPengajuan<{ pesananId: number; kode: string }> {
  const galatFormat = validasiPengajuan(masukan, foto);
  if (galatFormat) return { ok: false, galat: galatFormat };

  const sekarang = opsi.sekarang ?? new Date();
  const hariIni = tanggalWib(sekarang);
  const nama = masukan.namaBarang.trim();
  const deskripsi = masukan.deskripsi.trim();
  const estimasi = Number(masukan.estimasiHarga.trim());
  const catatan = masukan.catatanKhusus.trim() || null;

  // Disimpan dalam objek agar TypeScript tidak menyempitkan nilainya di dalam callback transaksi.
  const keadaan: { namaBerkas: string | null; notifikasi: NotifikasiTerkirim | null } = { namaBerkas: null, notifikasi: null };

  let hasil: HasilPengajuan<{ pesananId: number; kode: string }>;
  try {
    hasil = db.transaction((): HasilPengajuan<{ pesananId: number; kode: string }> => {
      const slot = db
        .prepare("SELECT tujuan, penyedia_id, status, batas_tutup FROM slot_perjalanan WHERE id = ?")
        .get(slotId) as { tujuan: string; penyedia_id: number; status: string; batas_tutup: string } | undefined;
      if (!slot) return { ok: false, galat: { umum: "Slot perjalanan tidak ditemukan." }, tidakDitemukan: true };
      if (slot.status !== "Aktif" || slot.batas_tutup < hariIni) {
        return { ok: false, galat: { umum: "Slot perjalanan ini sudah tidak aktif." } };
      }

      // Syarat sisa > 0 dan status Aktif diperiksa di dalam UPDATE, sehingga dua pengajuan bersamaan
      // tidak bisa mengambil unit kuota yang sama.
      const ambil = db
        .prepare("UPDATE slot_perjalanan SET sisa_kuota = sisa_kuota - 1 WHERE id = ? AND sisa_kuota > 0 AND status = 'Aktif' AND batas_tutup >= ?")
        .run(slotId, hariIni);
      if (ambil.changes !== 1) return { ok: false, galat: { umum: PESAN_KUOTA_PENUH }, kuotaPenuh: true };

      const kode = kodeBerikutnya(db);
      if (foto) {
        keadaan.namaBerkas = `${kode}-${randomBytes(6).toString("hex")}.jpg`;
        opsi.simpanFoto(keadaan.namaBerkas, foto.isi);
      }

      const info = db
        .prepare(`INSERT INTO pesanan_titipan (kode_pesanan, slot_id, pemesan_id, nama_barang, deskripsi, estimasi_harga,
                    foto_referensi, catatan_khusus, titik_cod, status, dibuat_pada)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Dipesan', ?)`)
        .run(kode, slotId, pemesanId, nama, deskripsi, estimasi, keadaan.namaBerkas, catatan, masukan.titikCod.trim(), waktuWib(sekarang));
      const pesananId = Number(info.lastInsertRowid);
      db.prepare("INSERT INTO riwayat_status (pesanan_id, status, waktu) VALUES (?, ?, ?)")
        .run(pesananId, STATUS_DIPESAN, waktuWib(sekarang));

      keadaan.notifikasi = catatNotifikasi(db, {
        penerimaId: slot.penyedia_id,
        jenis: "Pesanan baru",
        pesananId,
        slotId,
        isi: `Pesanan baru ${kode} untuk "${nama}" pada slot ${slot.tujuan}.`,
        sekarang,
      });
      return { ok: true, data: { pesananId, kode } };
    })();
  } catch (error) {
    // Transaksi sudah dibatalkan. Foto yang sempat tertulis ikut dihapus.
    if (keadaan.namaBerkas && opsi.hapusFoto) opsi.hapusFoto(keadaan.namaBerkas);
    throw error;
  }

  if (hasil.ok && keadaan.notifikasi) {
    (opsi.kirimPush ?? kirimPushLokal)(keadaan.notifikasi.penerimaId, keadaan.notifikasi.isi);
  }
  return hasil;
}

/** Skenario Alternatif-1: mengubah catatan khusus selama pesanan masih Dipesan. */
export function ubahCatatan(
  db: Database.Database,
  pesananId: number,
  pemesanId: number,
  catatan: string,
): HasilPengajuan<{ pesananId: number }> {
  const baris = db
    .prepare("SELECT status FROM pesanan_titipan WHERE id = ? AND pemesan_id = ?")
    .get(pesananId, pemesanId) as { status: string } | undefined;
  if (!baris) return { ok: false, galat: {}, tidakDitemukan: true };
  const pesanSudahLewat = { ok: false as const, galat: { umum: "Catatan hanya dapat diubah selama pesanan masih berstatus Dipesan." } };
  if (baris.status !== STATUS_DIPESAN) return pesanSudahLewat;

  const hasil = db
    .prepare("UPDATE pesanan_titipan SET catatan_khusus = ? WHERE id = ? AND status = ?")
    .run(catatan.trim() || null, pesananId, STATUS_DIPESAN);
  if (hasil.changes !== 1) return pesanSudahLewat;
  return { ok: true, data: { pesananId } };
}

/** Nama berkas foto yang boleh dilihat: Pemesan pemilik pesanan atau Penyedia Jasa pemilik slot (A-52). */
export function ambilBerkasFoto(db: Database.Database, pesananId: number, penggunaId: number): string | null {
  const baris = db
    .prepare(`SELECT p.foto_referensi FROM pesanan_titipan p JOIN slot_perjalanan s ON s.id = p.slot_id
              WHERE p.id = ? AND (p.pemesan_id = ? OR s.penyedia_id = ?)`)
    .get(pesananId, penggunaId, penggunaId) as { foto_referensi: string | null } | undefined;
  return baris?.foto_referensi ?? null;
}
