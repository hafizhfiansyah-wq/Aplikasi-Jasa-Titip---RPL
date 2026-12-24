import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type Database from "better-sqlite3";
import { applySchema, openDatabase } from "../src/lib/db";
import {
  PESAN_TAHAN_ULASAN,
  ajukanUbahCod,
  ambilPermintaanTerakhir,
  ambilUlasanPesanan,
  bolehUbahCod,
  daftarUlasanPenyedia,
  konfirmasiTerimaBarang,
  kirimUlasan,
  putusUbahCod,
  ringkasRatingPenyedia,
} from "../src/lib/serah-terima";
import { ambilPesananPenyedia } from "../src/lib/pesanan";

/** Pengujian UC-06 (FR-07, FR-08, AC-06.1, AC-06.2) dan skenario Alternatif-1 serta Tidak Normal-1. */

const SEKARANG = new Date(Date.UTC(2026, 11, 22, 3, 0, 0)); // 22 Desember 2026, 10.00 WIB
const TANPA_PUSH = { kirimPush: () => {}, sekarang: SEKARANG };

let db: Database.Database;
let folder: string;
let penyedia: number;
let pemesan: number;
let pemesanLain: number;
let penyediaLain: number;
let siap: number;
let dibeli: number;
let dipesan: number;
let selesaiLama: number;

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "justtiper-serah-"));
  db = openDatabase(path.join(folder, "uji.db"));
  applySchema(db);
  const pengguna = (nim: string) =>
    Number(
      db.prepare("INSERT INTO pengguna (nim, email_kampus, nama_lengkap, nomor_ponsel, dibuat_pada) VALUES (?, ?, ?, ?, ?)")
        .run(nim, `${nim}@student.universitaspertamina.ac.id`, `Pengguna ${nim}`, "081200000000", "2026-11-01 08:00:00").lastInsertRowid,
    );
  penyedia = pengguna("105225201");
  penyediaLain = pengguna("105225204");
  pemesan = pengguna("105225202");
  pemesanLain = pengguna("105225203");
  const slot = Number(
    db.prepare(`INSERT INTO slot_perjalanan (penyedia_id, tujuan, batas_tutup, estimasi_tiba, kuota_maks, sisa_kuota, status, dibuat_pada)
                VALUES (?, 'Tokyo, Jepang', '2026-12-28', '2027-01-03', 5, 2, 'Aktif', '2026-12-01 08:00:00')`)
      .run(penyedia).lastInsertRowid,
  );
  const pesanan = (kode: string, status: string, titik: string, pembeli = pemesan) =>
    Number(
      db.prepare(`INSERT INTO pesanan_titipan (kode_pesanan, slot_id, pemesan_id, nama_barang, deskripsi, estimasi_harga, titik_cod, status, dibuat_pada)
                  VALUES (?, ?, ?, 'Barang uji', 'Deskripsi', 100000, ?, ?, '2026-12-10 09:00:00')`)
        .run(kode, slot, pembeli, titik, status).lastInsertRowid,
    );
  siap = pesanan("ORD-201", "Siap Ambil / COD Kampus", "Kantin Utama");
  dibeli = pesanan("ORD-202", "Dibeli", "Gerbang Utama");
  dipesan = pesanan("ORD-203", "Dipesan", "Perpustakaan Pusat");
  selesaiLama = pesanan("ORD-204", "Selesai", "Kantin Utama");
  // Basis rating: satu ulasan bintang 4 untuk penyedia (kondisi awal).
  db.prepare("INSERT INTO ulasan (pesanan_id, bintang, teks_ulasan, dibuat_pada) VALUES (?, 4, 'Cukup baik', '2026-12-15 09:00:00')")
    .run(selesaiLama);
});

afterEach(() => {
  db.close();
  fs.rmSync(folder, { recursive: true, force: true });
});

const statusDi = (id: number) => (db.prepare("SELECT status FROM pesanan_titipan WHERE id = ?").get(id) as { status: string }).status;
const titikDi = (id: number) => (db.prepare("SELECT titik_cod FROM pesanan_titipan WHERE id = ?").get(id) as { titik_cod: string }).titik_cod;
const jumlahNotif = (jenis: string, penerima: number) =>
  (db.prepare("SELECT COUNT(*) AS n FROM notifikasi_terkirim WHERE jenis = ? AND penerima_id = ?").get(jenis, penerima) as { n: number }).n;

describe("AC-06.1: titik temu (COD) resmi di area kampus", () => {
  test("AC-06.1: titik COD resmi Perpustakaan Pusat tersimpan pada pesanan dan terlihat oleh Penyedia Jasa setelah disetujui", () => {
    const ajuan = ajukanUbahCod(db, dibeli, pemesan, "Perpustakaan Pusat", TANPA_PUSH);
    assert.equal(ajuan.ok, true);
    const putus = putusUbahCod(db, dibeli, penyedia, true, TANPA_PUSH);
    assert.equal(putus.ok, true);
    assert.equal(ambilPesananPenyedia(db, dibeli, penyedia)?.titikCod, "Perpustakaan Pusat");
  });

  test("AC-06.1 (syarat): titik di luar daftar resmi ditolak dan titik COD tidak berubah", () => {
    const hasil = ajukanUbahCod(db, dibeli, pemesan, "Kantin Pusat", TANPA_PUSH);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.titikCod, "Pilih titik COD dari daftar resmi.");
    assert.equal(titikDi(dibeli), "Gerbang Utama");
  });

  test("AC-06.1 (syarat): mengajukan titik yang sama dengan titik saat ini ditolak", () => {
    const hasil = ajukanUbahCod(db, dibeli, pemesan, "Gerbang Utama", TANPA_PUSH);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.titikCod, "Titik COD sudah Gerbang Utama.");
  });
});

describe("UC-06 Skenario Alternatif-1: perubahan titik COD sebelum barang tiba", () => {
  test("Alt-1 langkah 1-2: permintaan dibuat berstatus Menunggu, titik belum berubah, dan penyedia diberi tahu", () => {
    const hasil = ajukanUbahCod(db, dipesan, pemesan, "Gedung Kuliah", TANPA_PUSH);
    assert.equal(hasil.ok, true);
    const permintaan = ambilPermintaanTerakhir(db, dipesan);
    assert.equal(permintaan?.status, "Menunggu");
    assert.equal(permintaan?.titikLama, "Perpustakaan Pusat");
    assert.equal(permintaan?.titikBaru, "Gedung Kuliah");
    assert.equal(titikDi(dipesan), "Perpustakaan Pusat", "titik COD belum berubah sebelum disetujui");
    assert.equal(jumlahNotif("Permintaan ubah COD", penyedia), 1);
  });

  test("Alt-1 langkah 3-4: Penyedia Jasa menyetujui, titik COD diperbarui, dan pemesan diberi tahu", () => {
    ajukanUbahCod(db, dipesan, pemesan, "Gedung Kuliah", TANPA_PUSH);
    const hasil = putusUbahCod(db, dipesan, penyedia, true, TANPA_PUSH);
    assert.equal(hasil.ok, true);
    assert.equal(titikDi(dipesan), "Gedung Kuliah");
    assert.equal(ambilPermintaanTerakhir(db, dipesan)?.status, "Disetujui");
    assert.equal(jumlahNotif("Permintaan ubah COD", pemesan), 1);
  });

  test("Alt-1: Penyedia Jasa menolak, dan titik COD tetap", () => {
    ajukanUbahCod(db, dipesan, pemesan, "Gedung Kuliah", TANPA_PUSH);
    const hasil = putusUbahCod(db, dipesan, penyedia, false, TANPA_PUSH);
    assert.equal(hasil.ok, true);
    assert.equal(titikDi(dipesan), "Perpustakaan Pusat");
    assert.equal(ambilPermintaanTerakhir(db, dipesan)?.status, "Ditolak");
  });

  test("Alt-1: permintaan kedua saat permintaan pertama masih menunggu ditolak", () => {
    ajukanUbahCod(db, dipesan, pemesan, "Gedung Kuliah", TANPA_PUSH);
    const kedua = ajukanUbahCod(db, dipesan, pemesan, "Kantin Utama", TANPA_PUSH);
    assert.equal(kedua.ok, false);
    if (!kedua.ok) assert.equal(kedua.galat.umum, "Masih ada permintaan perubahan titik COD yang menunggu persetujuan.");
  });

  test("Alt-1 (basis data): indeks unik parsial mencegah dua permintaan menunggu pada pesanan yang sama", () => {
    ajukanUbahCod(db, dipesan, pemesan, "Gedung Kuliah", TANPA_PUSH);
    assert.throws(
      () => db.prepare("INSERT INTO permintaan_ubah_cod (pesanan_id, titik_cod_lama, titik_cod_baru, status, dibuat_pada) VALUES (?, 'Perpustakaan Pusat', 'Kantin Utama', 'Menunggu', '2026-12-22 10:00:00')").run(dipesan),
      /UNIQUE/,
    );
  });

  test("Alt-1: titik COD tidak dapat diubah setelah barang Siap Ambil / COD Kampus", () => {
    assert.equal(bolehUbahCod("Siap Ambil / COD Kampus"), false);
    const hasil = ajukanUbahCod(db, siap, pemesan, "Gedung Kuliah", TANPA_PUSH);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.umum, "Titik COD tidak dapat diubah lagi setelah barang siap diambil.");
  });

  test("Alt-1: pemesan lain tidak dapat mengajukan perubahan dan penyedia lain tidak dapat memutuskan", () => {
    const ajuanOrangLain = ajukanUbahCod(db, dipesan, pemesanLain, "Gedung Kuliah", TANPA_PUSH);
    assert.equal(ajuanOrangLain.ok, false);
    if (!ajuanOrangLain.ok) assert.equal(ajuanOrangLain.tidakDitemukan, true);

    ajukanUbahCod(db, dipesan, pemesan, "Gedung Kuliah", TANPA_PUSH);
    const putusOrangLain = putusUbahCod(db, dipesan, penyediaLain, true, TANPA_PUSH);
    assert.equal(putusOrangLain.ok, false);
    if (!putusOrangLain.ok) assert.equal(putusOrangLain.tidakDitemukan, true);
    assert.equal(titikDi(dipesan), "Perpustakaan Pusat");
  });
});

describe("UC-06 Skenario Normal 1: konfirmasi penerimaan dan rating", () => {
  test("Normal 1 langkah 1-2: Konfirmasi Terima Barang mengubah Siap Ambil menjadi Selesai dan mencatat riwayat", () => {
    const hasil = konfirmasiTerimaBarang(db, siap, pemesan, TANPA_PUSH);
    assert.equal(hasil.ok, true);
    assert.equal(statusDi(siap), "Selesai");
    const terakhir = db.prepare("SELECT status FROM riwayat_status WHERE pesanan_id = ? ORDER BY id DESC LIMIT 1").get(siap) as { status: string };
    assert.equal(terakhir.status, "Selesai");
  });

  test("Normal 1: konfirmasi ulang pada pesanan yang sudah Selesai tidak mengubah apa pun", () => {
    konfirmasiTerimaBarang(db, siap, pemesan, TANPA_PUSH);
    const ulang = konfirmasiTerimaBarang(db, siap, pemesan, TANPA_PUSH);
    assert.equal(ulang.ok, true);
    if (ulang.ok) assert.equal(ulang.data.sudahDiperbarui, true);
    const jumlahSelesai = (db.prepare("SELECT COUNT(*) AS n FROM riwayat_status WHERE pesanan_id = ? AND status = 'Selesai'").get(siap) as { n: number }).n;
    assert.equal(jumlahSelesai, 1, "riwayat Selesai hanya satu");
  });

  test("Normal 1 (syarat): Konfirmasi Terima Barang ditolak jika barang belum Siap Ambil", () => {
    const hasil = konfirmasiTerimaBarang(db, dibeli, pemesan, TANPA_PUSH);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.umum, "Konfirmasi hanya dapat dilakukan saat barang Siap Ambil / COD Kampus.");
    assert.equal(statusDi(dibeli), "Dibeli");
  });

  test("AC-06.2: ulasan bintang 5 dan teks tersimpan setelah Selesai, dan rata-rata rating penyedia menjadi 4,5", () => {
    konfirmasiTerimaBarang(db, siap, pemesan, TANPA_PUSH);
    const hasil = kirimUlasan(db, siap, pemesan, { bintang: "5", teks: "Barang sesuai pesanan dan tepat waktu" }, TANPA_PUSH);
    assert.equal(hasil.ok, true);
    assert.equal(ambilUlasanPesanan(db, siap)?.bintang, 5);
    assert.equal(ringkasRatingPenyedia(db, penyedia).rataRata, 4.5, "rata-rata dari ulasan 4 dan 5");
    assert.equal(ringkasRatingPenyedia(db, penyedia).jumlah, 2);
  });

  test("AC-06.2: ulasan tampil pada daftar ulasan profil Penyedia Jasa tanpa identitas Pemesan", () => {
    konfirmasiTerimaBarang(db, siap, pemesan, TANPA_PUSH);
    kirimUlasan(db, siap, pemesan, { bintang: "5", teks: "Barang sesuai pesanan dan tepat waktu" }, TANPA_PUSH);
    const daftar = daftarUlasanPenyedia(db, penyedia);
    assert.equal(daftar[0].teks, "Barang sesuai pesanan dan tepat waktu");
    assert.equal(daftar[0].bintang, 5);
    assert.equal(Object.keys(daftar[0]).includes("nama"), false, "nama pemesan tidak ikut ditampilkan");
  });

  test("FR-08: skor bintang di luar 1 sampai 5, bukan bilangan bulat, atau ulasan kosong ditolak", () => {
    konfirmasiTerimaBarang(db, siap, pemesan, TANPA_PUSH);
    for (const bintang of ["0", "6", "3.5", "abc", ""]) {
      const hasil = kirimUlasan(db, siap, pemesan, { bintang, teks: "Ulasan" }, TANPA_PUSH);
      assert.equal(hasil.ok, false, `seharusnya ditolak: "${bintang}"`);
      if (!hasil.ok) assert.equal(hasil.galat.bintang, "Pilih skor bintang 1 sampai 5.");
    }
    const kosong = kirimUlasan(db, siap, pemesan, { bintang: "4", teks: "   " }, TANPA_PUSH);
    assert.equal(kosong.ok, false);
    if (!kosong.ok) assert.equal(kosong.galat.teks, "Ulasan wajib diisi.");
    assert.equal(ambilUlasanPesanan(db, siap), null);
  });

  test("FR-08: satu ulasan per pesanan, ulasan kedua ditolak", () => {
    konfirmasiTerimaBarang(db, siap, pemesan, TANPA_PUSH);
    kirimUlasan(db, siap, pemesan, { bintang: "5", teks: "Pertama" }, TANPA_PUSH);
    const kedua = kirimUlasan(db, siap, pemesan, { bintang: "1", teks: "Kedua" }, TANPA_PUSH);
    assert.equal(kedua.ok, false);
    if (!kedua.ok) assert.equal(kedua.galat.umum, "Ulasan untuk pesanan ini sudah dikirim.");
    assert.equal(ambilUlasanPesanan(db, siap)?.teks, "Pertama");
  });

  test("Penyedia tanpa ulasan memiliki rata-rata kosong", () => {
    db.prepare("DELETE FROM ulasan").run();
    assert.equal(ringkasRatingPenyedia(db, penyedia).rataRata, null);
  });
});

describe("UC-06 Skenario Tidak Normal-1: ulasan ditahan sebelum konfirmasi penerimaan", () => {
  test("Tidak Normal-1: ulasan ditahan saat barang masih Siap Ambil dan tidak tersimpan", () => {
    const hasil = kirimUlasan(db, siap, pemesan, { bintang: "5", teks: "Belum konfirmasi" }, TANPA_PUSH);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) {
      assert.equal(hasil.ditahan, true);
      assert.equal(hasil.galat.umum, PESAN_TAHAN_ULASAN);
    }
    assert.equal(ambilUlasanPesanan(db, siap), null);
    assert.equal(statusDi(siap), "Siap Ambil / COD Kampus", "status tidak berubah oleh percobaan ulasan");
  });

  test("Tidak Normal-1: ulasan ditahan saat barang masih dalam pengiriman", () => {
    const hasil = kirimUlasan(db, dibeli, pemesan, { bintang: "5", teks: "Terlalu cepat" }, TANPA_PUSH);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.ditahan, true);
    assert.equal(ambilUlasanPesanan(db, dibeli), null);
  });

  test("Tidak Normal-1: pemesan lain tidak dapat mengirim ulasan pesanan ini", () => {
    konfirmasiTerimaBarang(db, siap, pemesan, TANPA_PUSH);
    const hasil = kirimUlasan(db, siap, pemesanLain, { bintang: "1", teks: "Bukan milik saya" }, TANPA_PUSH);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.tidakDitemukan, true);
    assert.equal(ambilUlasanPesanan(db, siap), null);
  });
});
