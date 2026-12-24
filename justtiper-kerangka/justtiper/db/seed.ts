import type Database from "better-sqlite3";
import { tanggalWib, waktuWib } from "../src/lib/waktu";

/**
 * Data uji untuk kondisi awal acceptance criteria di docs/srs_justtiper_v1_0.md.
 * Pemetaan AC ke data ada di README.md (bagian "Data uji").
 *
 * Tanggal dihitung relatif terhadap saat data dibuat, karena tanggal contoh di AC
 * (mis. 10 Desember 2026) sudah lewat (A-17). Waktu disimpan dalam WIB (A-06).
 * Hanya dijalankan pada database kosong; `npm run db:reset` menyiapkannya.
 */

const MENIT_PER_HARI = 24 * 60;

const PENGGUNA = [
  // id 1: Penyedia Jasa terverifikasi (AC-02.1, AC-02.2, AC-03.1, AC-03.2, AC-04.1, AC-04.2, AC-06.2)
  { id: 1, nim: "105225201", nama: "Dewi Anggraini", ponsel: "081200000201", dibuat: -30 * MENIT_PER_HARI },
  // id 2: Pemesan (AC-04.1, AC-05.2, AC-06.1, AC-06.2)
  { id: 2, nim: "105225202", nama: "Rizky Pratama", ponsel: "081200000202", dibuat: -30 * MENIT_PER_HARI },
  // id 3: Pemesan tambahan untuk pesanan lain
  { id: 3, nim: "105225203", nama: "Salsa Maharani", ponsel: "081200000203", dibuat: -20 * MENIT_PER_HARI },
];

// Nilai `batas` dan `tiba` dalam hari dari sekarang. Sisa kuota = kuota_maks - pesanan aktif.
const SLOT = [
  { id: 1, penyedia: 1, tujuan: "Tokyo, Jepang", batas: 7, tiba: 12, kuota: 5, sisa: 3, dibuat: -20 * MENIT_PER_HARI },
  { id: 2, penyedia: 1, tujuan: "Seoul, Korea Selatan", batas: 10, tiba: 15, kuota: 7, sisa: 1, dibuat: -20 * MENIT_PER_HARI },
  { id: 3, penyedia: 1, tujuan: "Tokyo, Jepang", batas: 7, tiba: 12, kuota: 2, sisa: 0, dibuat: -4 * MENIT_PER_HARI },
];

type Langkah = [status: string, selisihMenit: number];

// Riwayat disusun sampai status terkini. Status pesanan diambil dari langkah terakhir.
const PESANAN: {
  id: number;
  kode: string;
  slot: number;
  pemesan: number;
  barang: string;
  deskripsi: string;
  harga: number;
  catatan: string | null;
  cod: string;
  jadwal?: number;
  riwayat: Langkah[];
}[] = [
  {
    id: 1, kode: "ORD-101", slot: 1, pemesan: 2, barang: "Kopi bubuk instan 200 gram",
    deskripsi: "Varian original, kemasan 200 gram.", harga: 120000, catatan: "Varian original",
    cod: "Perpustakaan Pusat",
    riwayat: [["Dipesan", -2 * MENIT_PER_HARI]],
  },
  {
    id: 2, kode: "ORD-102", slot: 1, pemesan: 2, barang: "Sepatu sneakers putih",
    deskripsi: "Warna putih polos.", harga: 850000, catatan: "Ukuran 42",
    cod: "Kantin Utama",
    riwayat: [["Dipesan", -1 * MENIT_PER_HARI]],
  },
  {
    id: 3, kode: "ORD-103", slot: 2, pemesan: 2, barang: "Tas ransel laptop",
    deskripsi: "Kapasitas 20 liter, warna hitam.", harga: 420000, catatan: null,
    cod: "Gerbang Utama",
    riwayat: [["Dipesan", -5 * MENIT_PER_HARI], ["Stok Tersedia", -4 * MENIT_PER_HARI]],
  },
  {
    id: 4, kode: "ORD-104", slot: 2, pemesan: 2, barang: "Keripik rumput laut",
    deskripsi: "Varian pedas, ukuran besar.", harga: 65000, catatan: null,
    cod: "Gedung Kuliah",
    riwayat: [
      ["Dipesan", -6 * MENIT_PER_HARI],
      ["Stok Tersedia", -5 * MENIT_PER_HARI],
      ["Dibeli", -4 * MENIT_PER_HARI],
      ["Dalam Pengiriman", -2 * MENIT_PER_HARI],
    ],
  },
  {
    id: 5, kode: "ORD-105", slot: 2, pemesan: 2, barang: "Parfum mini 30 ml",
    deskripsi: "Botol 30 ml.", harga: 275000, catatan: null,
    cod: "Perpustakaan Pusat", jadwal: -1 * MENIT_PER_HARI,
    riwayat: [
      ["Dipesan", -9 * MENIT_PER_HARI],
      ["Stok Tersedia", -8 * MENIT_PER_HARI],
      ["Dibeli", -7 * MENIT_PER_HARI],
      ["Dalam Pengiriman", -6 * MENIT_PER_HARI],
      ["Siap Ambil / COD Kampus", -2 * MENIT_PER_HARI],
      ["Selesai", -1 * MENIT_PER_HARI],
    ],
  },
  {
    id: 6, kode: "ORD-106", slot: 3, pemesan: 3, barang: "Jaket musim dingin",
    deskripsi: "Ukuran M, warna abu-abu.", harga: 900000, catatan: null,
    cod: "Gerbang Utama",
    riwayat: [["Dipesan", -1 * MENIT_PER_HARI]],
  },
  {
    id: 7, kode: "ORD-107", slot: 3, pemesan: 3, barang: "Buku catatan jurnal",
    deskripsi: "Ukuran A5, isi 100 lembar.", harga: 95000, catatan: null,
    cod: "Gedung Kuliah",
    riwayat: [["Dipesan", -3 * MENIT_PER_HARI], ["Stok Tersedia", -2 * MENIT_PER_HARI]],
  },
  {
    id: 9, kode: "ORD-109", slot: 2, pemesan: 3, barang: "Sendal hotel",
    deskripsi: "Ukuran 42, warna hitam.", harga: 150000, catatan: null,
    cod: "Gedung Kuliah",
    riwayat: [["Dipesan", -1 * MENIT_PER_HARI]],
  },
  {
    id: 8, kode: "ORD-108", slot: 2, pemesan: 3, barang: "Cokelat Tokyo Banana",
    deskripsi: "Kemasan isi 12 pcs.", harga: 180000, catatan: null,
    cod: "Kantin Utama",
    riwayat: [
      ["Dipesan", -14 * MENIT_PER_HARI],
      ["Stok Tersedia", -13 * MENIT_PER_HARI],
      ["Dibeli", -12 * MENIT_PER_HARI],
      ["Dalam Pengiriman", -11 * MENIT_PER_HARI],
      ["Siap Ambil / COD Kampus", -10 * MENIT_PER_HARI],
      ["Selesai", -9 * MENIT_PER_HARI],
    ],
  },
  {
    id: 10, kode: "ORD-110", slot: 2, pemesan: 2, barang: "Kopi Kapal Api 500 gram",
    deskripsi: "Varian susu gula aren.", harga: 90000, catatan: null,
    cod: "Kantin Utama",
    riwayat: [
      ["Dipesan", -6 * MENIT_PER_HARI],
      ["Stok Tersedia", -5 * MENIT_PER_HARI],
      ["Dibeli", -4 * MENIT_PER_HARI],
      ["Dalam Pengiriman", -3 * MENIT_PER_HARI],
      ["Siap Ambil / COD Kampus", -1 * MENIT_PER_HARI],
    ],
  },
];

// Ulasan pada pesanan yang sudah Selesai. Memberi rata-rata awal 4,0 untuk penyedia id 1 (AC-06.2).
const ULASAN = [
  { pesanan: 8, bintang: 4, teks: "Barang sesuai pesanan dan serah terima di kampus lancar.", dibuat: -9 * MENIT_PER_HARI },
];

const PERANGKAT = [
  { pengguna: 1, token: "contoh-token-penyedia-001", dibuat: -30 * MENIT_PER_HARI },
  { pengguna: 2, token: "contoh-token-pemesan-002", dibuat: -30 * MENIT_PER_HARI },
];

export function seedTestData(db: Database.Database, acuan: Date = new Date()): void {
  const hari = (n: number) => tanggalWib(acuan, n);
  const waktu = (menit: number) => waktuWib(acuan, menit);

  db.transaction(() => {
    const insPengguna = db.prepare(`
      INSERT INTO pengguna (id, nim, email_kampus, nama_lengkap, nomor_ponsel, dibuat_pada)
      VALUES (@id, @nim, @email, @nama, @ponsel, @dibuat)`);
    for (const p of PENGGUNA) {
      insPengguna.run({
        id: p.id,
        nim: p.nim,
        email: `${p.nim}@student.universitaspertamina.ac.id`,
        nama: p.nama,
        ponsel: p.ponsel,
        dibuat: waktu(p.dibuat),
      });
    }

    // AC-01.1 dimulai dari formulir kosong (UC-01 membuat pendaftaran sendiri), jadi tidak ada data pendaftaran di sini.

    const insSlot = db.prepare(`
      INSERT INTO slot_perjalanan (id, penyedia_id, tujuan, batas_tutup, estimasi_tiba, kuota_maks, sisa_kuota, status, dibuat_pada)
      VALUES (@id, @penyedia, @tujuan, @batas, @tiba, @kuota, @sisa, 'Aktif', @dibuat)`);
    for (const s of SLOT) {
      insSlot.run({
        id: s.id,
        penyedia: s.penyedia,
        tujuan: s.tujuan,
        batas: hari(s.batas),
        tiba: hari(s.tiba),
        kuota: s.kuota,
        sisa: s.sisa,
        dibuat: waktu(s.dibuat),
      });
    }

    const insPesanan = db.prepare(`
      INSERT INTO pesanan_titipan (id, kode_pesanan, slot_id, pemesan_id, nama_barang, deskripsi, estimasi_harga,
                                   foto_referensi, catatan_khusus, titik_cod, jadwal_serah_terima, status,
                                   catatan_konfirmasi, alasan_pembatalan, dibuat_pada)
      VALUES (@id, @kode, @slot, @pemesan, @barang, @deskripsi, @harga,
              NULL, @catatan, @cod, @jadwal, @status, NULL, NULL, @dibuat)`);
    const insRiwayat = db.prepare(`
      INSERT INTO riwayat_status (pesanan_id, status, waktu) VALUES (@pesanan, @status, @waktu)`);

    for (const p of PESANAN) {
      insPesanan.run({
        id: p.id,
        kode: p.kode,
        slot: p.slot,
        pemesan: p.pemesan,
        barang: p.barang,
        deskripsi: p.deskripsi,
        harga: p.harga,
        catatan: p.catatan,
        cod: p.cod,
        jadwal: p.jadwal === undefined ? null : waktu(p.jadwal),
        status: p.riwayat[p.riwayat.length - 1][0],
        dibuat: waktu(p.riwayat[0][1]),
      });
      for (const [status, menit] of p.riwayat) {
        insRiwayat.run({ pesanan: p.id, status, waktu: waktu(menit) });
      }
    }

    const insUlasan = db.prepare(`
      INSERT INTO ulasan (pesanan_id, bintang, teks_ulasan, dibuat_pada)
      VALUES (@pesanan, @bintang, @teks, @dibuat)`);
    for (const u of ULASAN) {
      insUlasan.run({ pesanan: u.pesanan, bintang: u.bintang, teks: u.teks, dibuat: waktu(u.dibuat) });
    }

    const insPerangkat = db.prepare(`
      INSERT INTO perangkat_pengguna (pengguna_id, token_push, dibuat_pada)
      VALUES (@pengguna, @token, @dibuat)`);
    for (const pr of PERANGKAT) {
      insPerangkat.run({ pengguna: pr.pengguna, token: pr.token, dibuat: waktu(pr.dibuat) });
    }
  })();
}
