-- Skema database JustTIPer (SQLite).
-- Diturunkan dari docs/model-data.md; nama tabel dan kolom mengikuti model tersebut.
-- Aturan yang tidak bisa diwakili CHECK (mis. ulasan hanya untuk pesanan Selesai)
-- harus ditegakkan oleh kode aplikasi dan diperiksa oleh `npm run db:cek`.

-- E1 Pengguna: hanya akun yang sudah terverifikasi (A-03). Peran tidak disimpan (A-05).
CREATE TABLE IF NOT EXISTS pengguna (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  nim          TEXT NOT NULL UNIQUE,
  email_kampus TEXT NOT NULL UNIQUE,
  nama_lengkap TEXT NOT NULL,
  nomor_ponsel TEXT NOT NULL,
  dibuat_pada  TEXT NOT NULL
);

-- E2 Pendaftaran Sementara: data registrasi sebelum OTP valid (UC-01, A-03, A-04).
CREATE TABLE IF NOT EXISTS pendaftaran_sementara (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  nim              TEXT NOT NULL,
  email_kampus     TEXT NOT NULL,
  nama_lengkap     TEXT NOT NULL,
  nomor_ponsel     TEXT NOT NULL,
  kode_otp         TEXT NOT NULL,
  kedaluwarsa_pada TEXT NOT NULL,
  dibuat_pada      TEXT NOT NULL
);

-- E3 Slot Perjalanan (FR-02, UC-02). Status tutup tidak disimpan; dihitung dari tanggal dan kuota (A-07).
CREATE TABLE IF NOT EXISTS slot_perjalanan (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  penyedia_id   INTEGER NOT NULL REFERENCES pengguna (id),
  tujuan        TEXT NOT NULL,
  batas_tutup   TEXT NOT NULL,
  estimasi_tiba TEXT NOT NULL,
  kuota_maks    INTEGER NOT NULL CHECK (kuota_maks >= 1),
  sisa_kuota    INTEGER NOT NULL CHECK (sisa_kuota BETWEEN 0 AND kuota_maks),
  status        TEXT NOT NULL CHECK (status IN ('Aktif')),
  dibuat_pada   TEXT NOT NULL
);

-- E4 Pesanan Titipan (FR-03, FR-04, FR-07, UC-04). Daftar status mengikuti A-10.
CREATE TABLE IF NOT EXISTS pesanan_titipan (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  kode_pesanan        TEXT NOT NULL UNIQUE,
  slot_id             INTEGER NOT NULL REFERENCES slot_perjalanan (id),
  pemesan_id          INTEGER NOT NULL REFERENCES pengguna (id),
  nama_barang         TEXT NOT NULL,
  deskripsi           TEXT NOT NULL,
  estimasi_harga      INTEGER NOT NULL,
  foto_referensi      TEXT,
  catatan_khusus      TEXT,
  titik_cod           TEXT NOT NULL CHECK (titik_cod IN (
                        'Perpustakaan Pusat', 'Kantin Utama', 'Gerbang Utama', 'Gedung Kuliah')),
  jadwal_serah_terima TEXT,
  status              TEXT NOT NULL CHECK (status IN (
                        'Dipesan', 'Stok Tersedia', 'Dibeli', 'Dalam Pengiriman',
                        'Siap Ambil / COD Kampus', 'Selesai', 'Dibatalkan (Stok Habis)')),
  catatan_konfirmasi  TEXT,
  alasan_pembatalan   TEXT,
  dibuat_pada         TEXT NOT NULL
);

-- E5 Riwayat Status (FR-05, AC-05.1): satu baris untuk setiap perubahan status.
CREATE TABLE IF NOT EXISTS riwayat_status (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  pesanan_id INTEGER NOT NULL REFERENCES pesanan_titipan (id),
  status     TEXT NOT NULL CHECK (status IN (
               'Dipesan', 'Stok Tersedia', 'Dibeli', 'Dalam Pengiriman',
               'Siap Ambil / COD Kampus', 'Selesai', 'Dibatalkan (Stok Habis)')),
  waktu      TEXT NOT NULL
);

-- E6 Ulasan (FR-08, UC-06): satu ulasan per pesanan (A-13).
CREATE TABLE IF NOT EXISTS ulasan (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  pesanan_id  INTEGER NOT NULL UNIQUE REFERENCES pesanan_titipan (id),
  bintang     INTEGER NOT NULL CHECK (bintang BETWEEN 1 AND 5),
  teks_ulasan TEXT NOT NULL,
  dibuat_pada TEXT NOT NULL
);

-- E7 Perangkat Pengguna: token push per perangkat (FR-06, Bab 5.2, A-15).
CREATE TABLE IF NOT EXISTS perangkat_pengguna (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  pengguna_id INTEGER NOT NULL REFERENCES pengguna (id),
  token_push  TEXT NOT NULL UNIQUE,
  dibuat_pada TEXT NOT NULL
);

-- E8 Notifikasi Terkirim: catatan notifikasi push (FR-06, NFR-03, A-15).
CREATE TABLE IF NOT EXISTS notifikasi_terkirim (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  penerima_id INTEGER NOT NULL REFERENCES pengguna (id),
  jenis       TEXT NOT NULL CHECK (jenis IN (
                'Konfirmasi stok', 'Penyesuaian harga', 'Pembatalan stok habis',
                'Pesanan baru', 'Perubahan status', 'Pengingat jadwal', 'Permintaan ubah COD')),
  pesanan_id  INTEGER REFERENCES pesanan_titipan (id),
  slot_id     INTEGER REFERENCES slot_perjalanan (id),
  isi         TEXT NOT NULL,
  waktu_kirim TEXT NOT NULL
);

-- Masuk (A-01, A-35, A-36): kode OTP masuk dan sesi. Token sesi hanya disimpan dalam bentuk hash.
CREATE TABLE IF NOT EXISTS kode_masuk (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  pengguna_id      INTEGER NOT NULL UNIQUE REFERENCES pengguna (id),
  kode_otp         TEXT NOT NULL,
  kedaluwarsa_pada TEXT NOT NULL,
  dibuat_pada      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sesi_masuk (
  token_hash       TEXT PRIMARY KEY,
  pengguna_id      INTEGER NOT NULL REFERENCES pengguna (id),
  kedaluwarsa_pada TEXT NOT NULL,
  dibuat_pada      TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_slot_penyedia       ON slot_perjalanan (penyedia_id);
CREATE INDEX IF NOT EXISTS idx_pesanan_slot        ON pesanan_titipan (slot_id);
CREATE INDEX IF NOT EXISTS idx_pesanan_pemesan     ON pesanan_titipan (pemesan_id);
CREATE INDEX IF NOT EXISTS idx_riwayat_pesanan     ON riwayat_status (pesanan_id, waktu);
CREATE INDEX IF NOT EXISTS idx_perangkat_pengguna  ON perangkat_pengguna (pengguna_id);
CREATE INDEX IF NOT EXISTS idx_notifikasi_penerima ON notifikasi_terkirim (penerima_id);

-- UC-06 Alternatif-1 (FR-07): permintaan perubahan titik COD yang menunggu persetujuan Penyedia Jasa.
-- Indeks unik parsial memastikan hanya satu permintaan "Menunggu" per pesanan.
CREATE TABLE IF NOT EXISTS permintaan_ubah_cod (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  pesanan_id      INTEGER NOT NULL REFERENCES pesanan_titipan (id),
  titik_cod_lama  TEXT NOT NULL,
  titik_cod_baru  TEXT NOT NULL CHECK (titik_cod_baru IN ('Perpustakaan Pusat', 'Kantin Utama', 'Gerbang Utama', 'Gedung Kuliah')),
  status          TEXT NOT NULL CHECK (status IN ('Menunggu', 'Disetujui', 'Ditolak')),
  dibuat_pada     TEXT NOT NULL,
  diputuskan_pada TEXT
);

CREATE INDEX IF NOT EXISTS idx_permintaan_cod_pesanan ON permintaan_ubah_cod (pesanan_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_satu_permintaan_menunggu ON permintaan_ubah_cod (pesanan_id) WHERE status = 'Menunggu';
