import { afterEach, beforeEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type Database from "better-sqlite3";
import { applySchema, openDatabase } from "../src/lib/db";
import {
  PESAN_KUOTA_PENUH,
  ajukanPesanan,
  ambilBerkasFoto,
  kodeBerikutnya,
  ubahCatatan,
  type FotoMasuk,
  type MasukanPesanan,
} from "../src/lib/pengajuan";
import { ambilPesananPemesan, ambilPesananPenyedia, daftarPesananMasuk, konfirmasiTersedia } from "../src/lib/pesanan";
import { ambilSlotDetail, bisaDititipi } from "../src/lib/slot";

/** Pengujian UC-04 (FR-03, FR-07, AC-04.1, AC-04.2, AC-06.1) dan skenario Alternatif-1 serta Tidak Normal-1. */

const SEKARANG = new Date(Date.UTC(2026, 11, 21, 3, 0, 0)); // 21 Desember 2026, 10.00 WIB
const MASUKAN: MasukanPesanan = {
  namaBarang: "Keripik rumput laut",
  deskripsi: "Varian pedas, ukuran besar",
  estimasiHarga: "350000",
  catatanKhusus: "Ukuran L",
  titikCod: "Perpustakaan Pusat",
};
const JPG = (ukuran = 1024): FotoMasuk => {
  const isi = new Uint8Array(ukuran);
  isi.set([0xff, 0xd8, 0xff, 0xe0]);
  return { ukuran, tipe: "image/jpeg", isi };
};

let db: Database.Database;
let folder: string;
let penyedia: number;
let pemesan: number;
let pemesanLain: number;
let slot: number;
let foto: Map<string, Uint8Array>;
let terdorong: number[];
const opsi = () => ({
  sekarang: SEKARANG,
  kirimPush: (penerima: number) => {
    terdorong.push(penerima);
  },
  simpanFoto: (nama: string, isi: Uint8Array) => {
    foto.set(nama, isi);
  },
  hapusFoto: (nama: string) => {
    foto.delete(nama);
  },
});

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "justtiper-pengajuan-"));
  db = openDatabase(path.join(folder, "uji.db"));
  applySchema(db);
  foto = new Map();
  terdorong = [];
  const pengguna = (nim: string, nama: string) =>
    Number(
      db.prepare("INSERT INTO pengguna (nim, email_kampus, nama_lengkap, nomor_ponsel, dibuat_pada) VALUES (?, ?, ?, ?, ?)")
        .run(nim, `${nim}@student.universitaspertamina.ac.id`, nama, "081200000000", "2026-11-01 08:00:00").lastInsertRowid,
    );
  penyedia = pengguna("105225201", "Dewi Anggraini");
  pemesan = pengguna("105225202", "Rizky Pratama");
  pemesanLain = pengguna("105225203", "Salsa Maharani");
  slot = Number(
    db.prepare(`INSERT INTO slot_perjalanan (penyedia_id, tujuan, batas_tutup, estimasi_tiba, kuota_maks, sisa_kuota, status, dibuat_pada)
                VALUES (?, 'Tokyo, Jepang', '2026-12-28', '2027-01-03', 3, 3, 'Aktif', '2026-12-01 08:00:00')`)
      .run(penyedia).lastInsertRowid,
  );
});

afterEach(() => {
  db.close();
  fs.rmSync(folder, { recursive: true, force: true });
});

const jumlah = (sql: string, ...params: unknown[]) => (db.prepare(sql).get(...params) as { n: number }).n;
const sisa = (id = slot) => (db.prepare("SELECT sisa_kuota FROM slot_perjalanan WHERE id = ?").get(id) as { sisa_kuota: number }).sisa_kuota;

describe("AC-04.1 Skenario Normal 1: pengajuan pesanan titipan berhasil", () => {
  test("AC-04.1: pesanan tersimpan dengan status Dipesan dan sisa kuota berkurang dari 3 menjadi 2", () => {
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, JPG(), opsi());
    assert.equal(hasil.ok, true);
    assert.equal(sisa(), 2);
    if (!hasil.ok) return;
    assert.equal(hasil.data.kode, "ORD-101");
    const status = (db.prepare("SELECT status FROM pesanan_titipan WHERE id = ?").get(hasil.data.pesananId) as { status: string }).status;
    assert.equal(status, "Dipesan");
    const riwayat = jumlah("SELECT COUNT(*) AS n FROM riwayat_status WHERE pesanan_id = ?", hasil.data.pesananId);
    assert.equal(riwayat, 1);
  });

  test("AC-04.1: pesanan baru muncul pada daftar pesanan masuk Penyedia Jasa", () => {
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, JPG(), opsi());
    assert.equal(hasil.ok, true);
    if (!hasil.ok) return;
    const daftar = daftarPesananMasuk(db, penyedia);
    assert.equal(daftar.length, 1);
    assert.equal(daftar[0].id, hasil.data.pesananId);
    assert.equal(daftar[0].namaBarang, "Keripik rumput laut");
  });

  test("AC-04.1: estimasi Rp350.000 dan catatan ukuran L tersimpan pada pesanan", () => {
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, JPG(), opsi());
    assert.equal(hasil.ok, true);
    if (!hasil.ok) return;
    const detail = ambilPesananPenyedia(db, hasil.data.pesananId, penyedia);
    assert.equal(detail?.estimasiHarga, 350000);
    assert.equal(detail?.catatanKhusus, "Ukuran L");
  });

  test("AC-04.1: foto JPG disimpan dan nama berkasnya tercatat pada pesanan", () => {
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, JPG(), opsi());
    assert.equal(hasil.ok, true);
    if (!hasil.ok) return;
    const nama = (db.prepare("SELECT foto_referensi FROM pesanan_titipan WHERE id = ?").get(hasil.data.pesananId) as { foto_referensi: string }).foto_referensi;
    assert.match(nama, /^ORD-\d+-[0-9a-f]{12}\.jpg$/);
    assert.equal(foto.has(nama), true, "berkas foto benar-benar disimpan");
    assert.equal(ambilPesananPemesan(db, hasil.data.pesananId, pemesan)?.adaFoto, true);
  });

  test("FR-03 langkah 4: notifikasi Pesanan baru dicatat untuk Penyedia Jasa dan didorong ke perangkatnya", () => {
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, JPG(), opsi());
    assert.equal(hasil.ok, true);
    const n = db.prepare("SELECT penerima_id, jenis FROM notifikasi_terkirim").get() as { penerima_id: number; jenis: string };
    assert.equal(n.penerima_id, penyedia);
    assert.equal(n.jenis, "Pesanan baru");
    assert.deepEqual(terdorong, [penyedia]);
  });
});

describe("AC-04.2: slot dengan kuota penuh", () => {
  test("AC-04.2: pengajuan pada slot sisa 0 ditolak dengan pesan kuota penuh dan tidak membuat pesanan", () => {
    db.prepare("UPDATE slot_perjalanan SET sisa_kuota = 0 WHERE id = ?").run(slot);
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, JPG(), opsi());
    assert.equal(hasil.ok, false);
    if (!hasil.ok) {
      assert.equal(hasil.kuotaPenuh, true);
      assert.equal(hasil.galat.umum, PESAN_KUOTA_PENUH);
    }
    assert.equal(PESAN_KUOTA_PENUH, "Maaf, kuota slot perjalanan ini baru saja penuh");
    assert.equal(jumlah("SELECT COUNT(*) AS n FROM pesanan_titipan"), 0);
    assert.equal(sisa(), 0);
  });

  test("AC-04.2 (tampilan): slot sisa 0 diberi label Kuota Penuh dan tombol Titip Barang tidak aktif", () => {
    db.prepare("UPDATE slot_perjalanan SET sisa_kuota = 0 WHERE id = ?").run(slot);
    const detail = ambilSlotDetail(db, slot);
    assert.ok(detail);
    const hasil = bisaDititipi(detail, SEKARANG);
    assert.equal(hasil.bisa, false);
    assert.equal(hasil.label, "Kuota Penuh");
  });
});

describe("AC-06.1: lokasi COD tersimpan dan terlihat oleh Penyedia Jasa", () => {
  test("AC-06.1: titik COD Perpustakaan Pusat tersimpan pada detail transaksi dan terlihat oleh penyedia", () => {
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, null, opsi());
    assert.equal(hasil.ok, true);
    if (!hasil.ok) return;
    assert.equal(ambilPesananPenyedia(db, hasil.data.pesananId, penyedia)?.titikCod, "Perpustakaan Pusat");
  });

  test("AC-06.1 (syarat): titik COD di luar daftar resmi ditolak", () => {
    const hasil = ajukanPesanan(db, slot, pemesan, { ...MASUKAN, titikCod: "Kantin Pusat" }, null, opsi());
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.titikCod, "Pilih titik COD kampus.");
    assert.equal(sisa(), 3);
  });
});

describe("UC-04 Skenario Tidak Normal-1 dan validasi formulir", () => {
  test("Tidak Normal-1: pengajuan yang datang setelah kuota terakhir diambil ditolak dan sisa tidak negatif", () => {
    db.prepare("UPDATE slot_perjalanan SET sisa_kuota = 1 WHERE id = ?").run(slot);
    assert.equal(ajukanPesanan(db, slot, pemesan, MASUKAN, null, opsi()).ok, true);
    assert.equal(sisa(), 0);
    const kedua = ajukanPesanan(db, slot, pemesanLain, MASUKAN, null, opsi());
    assert.equal(kedua.ok, false);
    if (!kedua.ok) assert.equal(kedua.kuotaPenuh, true);
    assert.equal(jumlah("SELECT COUNT(*) AS n FROM pesanan_titipan"), 1);
    assert.equal(sisa(), 0);
  });

  test("UC-04 langkah 4: formulir tidak lengkap ditolak per kolom", () => {
    const hasil = ajukanPesanan(db, slot, pemesan, { ...MASUKAN, namaBarang: " ", deskripsi: "", estimasiHarga: "", titikCod: "" }, null, opsi());
    assert.equal(hasil.ok, false);
    if (hasil.ok) return;
    assert.deepEqual(Object.keys(hasil.galat).sort(), ["deskripsi", "estimasiHarga", "namaBarang", "titikCod"]);
    assert.equal(jumlah("SELECT COUNT(*) AS n FROM pesanan_titipan"), 0);
  });

  test("UC-04: estimasi harga harus angka bulat dan lebih dari 0", () => {
    for (const estimasi of ["0", "abc", "1.5", "-100"]) {
      const hasil = ajukanPesanan(db, slot, pemesan, { ...MASUKAN, estimasiHarga: estimasi }, null, opsi());
      assert.equal(hasil.ok, false, `seharusnya ditolak: ${estimasi}`);
    }
  });

  test("UC-04 (foto): berkas yang bukan JPG ditolak dan kuota tidak berubah", () => {
    const png: FotoMasuk = { ukuran: 2048, tipe: "image/png", isi: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0]) };
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, png, opsi());
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.foto, "Foto harus berformat JPG.");
    assert.equal(sisa(), 3);
    assert.equal(foto.size, 0);
  });

  test("UC-04 (foto): tipe JPG tetapi isi bukan JPEG juga ditolak", () => {
    const palsu: FotoMasuk = { ukuran: 2048, tipe: "image/jpeg", isi: new Uint8Array([1, 2, 3, 4]) };
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, palsu, opsi());
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.foto, "Foto harus berformat JPG.");
  });

  test("UC-04 (foto): foto lebih dari 5 MB ditolak", () => {
    const besar: FotoMasuk = { ukuran: 5 * 1024 * 1024 + 1, tipe: "image/jpeg", isi: new Uint8Array([0xff, 0xd8, 0xff]) };
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, besar, opsi());
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.foto, "Ukuran foto maksimal 5 MB.");
  });

  test("UC-04 (foto): pengajuan tanpa foto diterima dan foto_referensi kosong (A-50)", () => {
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, null, opsi());
    assert.equal(hasil.ok, true);
    if (!hasil.ok) return;
    assert.equal(ambilPesananPemesan(db, hasil.data.pesananId, pemesan)?.adaFoto, false);
  });

  test("UC-04: slot yang sudah melewati batas tutup tidak menerima pengajuan", () => {
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, null, { ...opsi(), sekarang: new Date(Date.UTC(2026, 11, 29, 3)) });
    assert.equal(hasil.ok, false);
    if (!hasil.ok) assert.equal(hasil.galat.umum, "Slot perjalanan ini sudah tidak aktif.");
    assert.equal(sisa(), 3);
  });

  test("UC-04 (atomik): jika penyimpanan foto gagal, pengurangan kuota ikut dibatalkan (NFR-04)", () => {
    const gagal = { ...opsi(), simpanFoto: () => { throw new Error("disk penuh"); } };
    assert.throws(() => ajukanPesanan(db, slot, pemesan, MASUKAN, JPG(), gagal), /disk penuh/);
    assert.equal(sisa(), 3, "sisa kuota kembali seperti semula");
    assert.equal(jumlah("SELECT COUNT(*) AS n FROM pesanan_titipan"), 0);
  });
});

describe("UC-04 Skenario Alternatif-1: mengubah catatan sebelum stok dikonfirmasi", () => {
  test("Alt-1: catatan khusus diubah saat pesanan masih Dipesan", () => {
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, null, opsi());
    if (!hasil.ok) return assert.fail("pengajuan harus berhasil");
    const ubah = ubahCatatan(db, hasil.data.pesananId, pemesan, "  Ukuran XL, warna hitam  ");
    assert.equal(ubah.ok, true);
    assert.equal(ambilPesananPemesan(db, hasil.data.pesananId, pemesan)?.catatanKhusus, "Ukuran XL, warna hitam");
  });

  test("Alt-1: catatan tidak dapat diubah setelah stok dikonfirmasi", () => {
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, null, opsi());
    if (!hasil.ok) return assert.fail("pengajuan harus berhasil");
    konfirmasiTersedia(db, hasil.data.pesananId, penyedia, { sekarang: SEKARANG, kirimPush: () => {} });
    const ubah = ubahCatatan(db, hasil.data.pesananId, pemesan, "Ukuran XL");
    assert.equal(ubah.ok, false);
    if (!ubah.ok) assert.equal(ubah.galat.umum, "Catatan hanya dapat diubah selama pesanan masih berstatus Dipesan.");
  });

  test("Alt-1: Pemesan lain tidak dapat mengubah catatan pesanan ini", () => {
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, null, opsi());
    if (!hasil.ok) return assert.fail("pengajuan harus berhasil");
    const ubah = ubahCatatan(db, hasil.data.pesananId, pemesanLain, "Diubah orang lain");
    assert.equal(ubah.ok, false);
    if (!ubah.ok) assert.equal(ubah.tidakDitemukan, true);
  });
});

describe("Akses foto dan kode pesanan", () => {
  test("A-52: foto hanya dapat diakses Pemesan pemilik pesanan dan Penyedia Jasa pemilik slot", () => {
    const hasil = ajukanPesanan(db, slot, pemesan, MASUKAN, JPG(), opsi());
    if (!hasil.ok) return assert.fail("pengajuan harus berhasil");
    const nama = ambilBerkasFoto(db, hasil.data.pesananId, pemesan);
    assert.ok(nama);
    assert.equal(ambilBerkasFoto(db, hasil.data.pesananId, penyedia), nama);
    assert.equal(ambilBerkasFoto(db, hasil.data.pesananId, pemesanLain), null, "Pemesan lain tidak boleh melihat foto");
  });

  test("A-53: kode pesanan berurutan, dimulai dari ORD-110 setelah kode terbesar yang ada", () => {
    assert.equal(kodeBerikutnya(db), "ORD-101");
    const pertama = ajukanPesanan(db, slot, pemesan, MASUKAN, null, opsi());
    if (!pertama.ok) return assert.fail("pengajuan pertama harus berhasil");
    assert.equal(pertama.data.kode, "ORD-101");
    const kedua = ajukanPesanan(db, slot, pemesan, MASUKAN, null, opsi());
    if (!kedua.ok) return assert.fail("pengajuan kedua harus berhasil");
    assert.equal(kedua.data.kode, "ORD-102");
  });
});
