import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type Database from "better-sqlite3";
import { applySchema, openDatabase } from "../src/lib/db";
import { jalankanAksiJaringan, PESAN_KONEKSI_TERPUTUS } from "../src/lib/aksi-jaringan";
import { statusBerikutnya } from "../src/lib/konstanta";
import { majukanStatus } from "../src/lib/pelacakan";
import { ambilPesananPemesan, ambilPesananPenyedia } from "../src/lib/pesanan";

/** Pengujian UC-05 (FR-05, AC-05.1, AC-05.2, dan Tidak Normal-1). */

const SEKARANG = new Date(Date.UTC(2026, 11, 21, 3, 0, 0)); // 21 Desember 2026, 10.00 WIB
const TANPA_PUSH = { kirimPush: () => {}, sekarang: SEKARANG };

let db: Database.Database;
let folder: string;
let penyedia: number;
let penyediaLain: number;
let pemesan: number;
let pesanan: number;

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "justtiper-pelacakan-"));
  db = openDatabase(path.join(folder, "uji.db"));
  applySchema(db);
  const pengguna = (nim: string, nama: string) =>
    Number(
      db.prepare("INSERT INTO pengguna (nim, email_kampus, nama_lengkap, nomor_ponsel, dibuat_pada) VALUES (?, ?, ?, ?, ?)")
        .run(nim, `${nim}@student.universitaspertamina.ac.id`, nama, "081200000000", "2026-11-01 08:00:00").lastInsertRowid,
    );
  penyedia = pengguna("105225201", "Dewi Anggraini");
  penyediaLain = pengguna("105225204", "Andi Saputra");
  pemesan = pengguna("105225202", "Rizky Pratama");
  const slot = Number(
    db.prepare(`INSERT INTO slot_perjalanan (penyedia_id, tujuan, batas_tutup, estimasi_tiba, kuota_maks, sisa_kuota, status, dibuat_pada)
                VALUES (?, 'Seoul, Korea Selatan', '2026-12-28', '2027-01-03', 5, 4, 'Aktif', '2026-12-01 08:00:00')`)
      .run(penyedia).lastInsertRowid,
  );
  // Pesanan berstatus Stok Tersedia (kondisi awal UC-05).
  pesanan = Number(
    db.prepare(`INSERT INTO pesanan_titipan (kode_pesanan, slot_id, pemesan_id, nama_barang, deskripsi, estimasi_harga, titik_cod, status, dibuat_pada)
                VALUES ('ORD-103', ?, ?, 'Tas ransel laptop', 'Warna hitam', 420000, 'Gerbang Utama', 'Stok Tersedia', '2026-12-10 09:00:00')`)
      .run(slot, pemesan).lastInsertRowid,
  );
  db.prepare("INSERT INTO riwayat_status (pesanan_id, status, waktu) VALUES (?, 'Dipesan', '2026-12-10 09:00:00')").run(pesanan);
  db.prepare("INSERT INTO riwayat_status (pesanan_id, status, waktu) VALUES (?, 'Stok Tersedia', '2026-12-11 09:00:00')").run(pesanan);
});

afterEach(() => {
  db.close();
  fs.rmSync(folder, { recursive: true, force: true });
});

const statusDi = () => (db.prepare("SELECT status FROM pesanan_titipan WHERE id = ?").get(pesanan) as { status: string }).status;
const riwayat = () => db.prepare("SELECT status, waktu FROM riwayat_status WHERE pesanan_id = ? ORDER BY id").all(pesanan) as { status: string; waktu: string }[];
const jumlahNotif = (jenis: string) => (db.prepare("SELECT COUNT(*) AS n FROM notifikasi_terkirim WHERE jenis = ?").get(jenis) as { n: number }).n;

describe("AC-05.1 Skenario Normal 1: pembaruan status dan linimasa", () => {
  test("AC-05.1: Stok Tersedia diperbarui menjadi Dibeli dan perubahan tercatat di linimasa dengan waktu", () => {
    const hasil = majukanStatus(db, pesanan, penyedia, "Stok Tersedia", "Dibeli", TANPA_PUSH);
    assert.equal(hasil.ok, true);
    assert.equal(statusDi(), "Dibeli");
    const terakhir = riwayat()[riwayat().length - 1];
    assert.equal(terakhir.status, "Dibeli");
    assert.equal(terakhir.waktu, "2026-12-21 10:00:00", "stempel waktu WIB dicatat");
  });

  test("AC-05.1: urutan Dibeli, Dalam Pengiriman, Siap Ambil / COD Kampus tercatat berurutan di linimasa", () => {
    majukanStatus(db, pesanan, penyedia, "Stok Tersedia", "Dibeli", TANPA_PUSH);
    majukanStatus(db, pesanan, penyedia, "Dibeli", "Dalam Pengiriman", TANPA_PUSH);
    majukanStatus(db, pesanan, penyedia, "Dalam Pengiriman", "Siap Ambil / COD Kampus", TANPA_PUSH);
    assert.equal(statusDi(), "Siap Ambil / COD Kampus");
    assert.deepEqual(riwayat().map((r) => r.status), ["Dipesan", "Stok Tersedia", "Dibeli", "Dalam Pengiriman", "Siap Ambil / COD Kampus"]);
  });

  test("AC-05.1 (syarat): melompati tahap ditolak dan status tidak berubah", () => {
    const hasil = majukanStatus(db, pesanan, penyedia, "Stok Tersedia", "Dalam Pengiriman", TANPA_PUSH);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat, "Status hanya dapat diubah ke tahap berikutnya.");
    assert.equal(statusDi(), "Stok Tersedia");
  });

  test("AC-05.1: pemesan melihat status terbaru dan linimasa lengkap pada pesanannya", () => {
    majukanStatus(db, pesanan, penyedia, "Stok Tersedia", "Dibeli", TANPA_PUSH);
    const dilihat = ambilPesananPemesan(db, pesanan, pemesan);
    assert.equal(dilihat?.status, "Dibeli");
    assert.equal(dilihat?.riwayat.length, 3);
    assert.equal(dilihat?.riwayat[2].status, "Dibeli");
  });

  test("AC-05.1 (syarat): penyedia lain tidak dapat memperbarui status pesanan ini", () => {
    const hasil = majukanStatus(db, pesanan, penyediaLain, "Stok Tersedia", "Dibeli", TANPA_PUSH);
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.tidakDitemukan, true);
    assert.equal(statusDi(), "Stok Tersedia");
    assert.equal(ambilPesananPenyedia(db, pesanan, penyediaLain), null);
  });

  test("UC-05: status tahap akhir tidak punya tahap berikutnya di UC-05 (Selesai dilakukan UC-06)", () => {
    assert.equal(statusBerikutnya("Siap Ambil / COD Kampus"), null);
    assert.equal(statusBerikutnya("Stok Tersedia"), "Dibeli");
  });
});

describe("AC-05.2: notifikasi push saat status berubah", () => {
  test("AC-05.2: perubahan ke Siap Ambil / COD Kampus memicu notifikasi Perubahan status untuk pemesan", () => {
    majukanStatus(db, pesanan, penyedia, "Stok Tersedia", "Dibeli", TANPA_PUSH);
    majukanStatus(db, pesanan, penyedia, "Dibeli", "Dalam Pengiriman", TANPA_PUSH);
    majukanStatus(db, pesanan, penyedia, "Dalam Pengiriman", "Siap Ambil / COD Kampus", TANPA_PUSH);
    const n = db.prepare("SELECT penerima_id, pesanan_id, isi FROM notifikasi_terkirim WHERE jenis = 'Perubahan status' ORDER BY id DESC LIMIT 1")
      .get() as { penerima_id: number; pesanan_id: number; isi: string };
    assert.equal(n.penerima_id, pemesan);
    assert.equal(n.pesanan_id, pesanan);
    assert.match(n.isi, /Siap Ambil \/ COD Kampus/);
    assert.equal(jumlahNotif("Perubahan status"), 3);
  });

  test("AC-05.2: notifikasi diterima dalam 10 detik dari perubahan status", () => {
    majukanStatus(db, pesanan, penyedia, "Stok Tersedia", "Dibeli", TANPA_PUSH);
    const waktuUbah = riwayat()[riwayat().length - 1].waktu;
    const waktuKirim = (db.prepare("SELECT waktu_kirim FROM notifikasi_terkirim WHERE jenis = 'Perubahan status' ORDER BY id DESC LIMIT 1")
      .get() as { waktu_kirim: string }).waktu_kirim;
    const selisihDetik = (Date.parse(waktuKirim.replace(" ", "T")) - Date.parse(waktuUbah.replace(" ", "T"))) / 1000;
    assert.ok(selisihDetik >= 0 && selisihDetik <= 10, `selisih ${selisihDetik} detik harus 0 sampai 10`);
  });

  test("AC-05.2: notifikasi didorong ke perangkat pemesan setelah perubahan tersimpan", () => {
    const didorong: number[] = [];
    majukanStatus(db, pesanan, penyedia, "Stok Tersedia", "Dibeli", {
      sekarang: SEKARANG,
      kirimPush: (penerima) => {
        didorong.push(penerima);
      },
    });
    assert.deepEqual(didorong, [pemesan]);
  });
});

describe("UC-05 Skenario Tidak Normal-1: koneksi putus saat memperbarui status", () => {
  test("Tidak Normal-1 (server): gangguan saat menyimpan notifikasi membatalkan perubahan status", () => {
    // Pemicu database yang sungguh-sungguh menggagalkan penyimpanan notifikasi di tengah transaksi.
    db.exec("CREATE TRIGGER gagal_notifikasi BEFORE INSERT ON notifikasi_terkirim BEGIN SELECT RAISE(ABORT, 'koneksi putus'); END;");
    const jumlahRiwayatAwal = riwayat().length;
    assert.throws(() => majukanStatus(db, pesanan, penyedia, "Stok Tersedia", "Dibeli", TANPA_PUSH), /koneksi putus/);
    assert.equal(statusDi(), "Stok Tersedia", "status tetap seperti sebelumnya");
    assert.equal(riwayat().length, jumlahRiwayatAwal, "linimasa tidak bertambah");
  });

  test("Tidak Normal-1 (ulang): permintaan yang sama setelah pembaruan berhasil tidak menggandakan data", () => {
    majukanStatus(db, pesanan, penyedia, "Stok Tersedia", "Dibeli", TANPA_PUSH);
    const ulang = majukanStatus(db, pesanan, penyedia, "Stok Tersedia", "Dibeli", TANPA_PUSH);
    assert.equal(ulang.ok, true);
    if (ulang.ok) assert.equal(ulang.data.sudahDiperbarui, true);
    assert.equal(riwayat().filter((r) => r.status === "Dibeli").length, 1, "riwayat Dibeli hanya satu");
    assert.equal(jumlahNotif("Perubahan status"), 1, "notifikasi hanya satu");
    assert.equal(statusDi(), "Dibeli");
  });

  test("Tidak Normal-1 (basi): status awal yang sudah berubah ditolak dengan petunjuk muat ulang", () => {
    majukanStatus(db, pesanan, penyedia, "Stok Tersedia", "Dibeli", TANPA_PUSH);
    majukanStatus(db, pesanan, penyedia, "Dibeli", "Dalam Pengiriman", TANPA_PUSH);
    // Klien masih mengira status "Dibeli" dan meminta tahap berikutnya, padahal server sudah di "Dalam Pengiriman".
    const basi = majukanStatus(db, pesanan, penyedia, "Dibeli", "Siap Ambil / COD Kampus", TANPA_PUSH);
    assert.equal(basi.ok, false);
    if (!basi.ok) assert.match(basi.galat, /sudah berubah menjadi "Dalam Pengiriman"/);
    assert.equal(statusDi(), "Dalam Pengiriman");
  });

  test("Tidak Normal-1 (klien): koneksi putus menghasilkan pesan galat sesuai SRS", async () => {
    type Status = { galat?: string; berhasil?: { statusBaru: string } };
    const hasil = await jalankanAksiJaringan<Status>(
      async () => {
        throw new TypeError("fetch failed");
      },
      () => ({ galat: PESAN_KONEKSI_TERPUTUS }),
    );
    assert.deepEqual(hasil, { galat: "Gagal memperbarui status, periksa koneksi internet Anda" });
  });

  test("Tidak Normal-1 (klien): aksi yang berhasil meneruskan hasilnya tanpa diubah", async () => {
    type Status = { galat?: string; berhasil?: { statusBaru: string } };
    const hasil = await jalankanAksiJaringan<Status>(
      async () => ({ berhasil: { statusBaru: "Dibeli" } }),
      () => ({ galat: PESAN_KONEKSI_TERPUTUS }),
    );
    assert.deepEqual(hasil, { berhasil: { statusBaru: "Dibeli" } });
  });
});
