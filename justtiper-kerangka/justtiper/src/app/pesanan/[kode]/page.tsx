import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PembaruOtomatis from "@/app/pembaru-otomatis";
import { getDb } from "@/lib/db";
import {
  STATUS_DIPESAN,
  ambilPesanan,
  formatRupiah,
  formatWaktu,
  indikatorStok,
  riwayatPesanan,
} from "@/lib/pesanan";
import { penggunaSaatIni } from "@/lib/sesi";
import { FormBarangHabis, FormKonfirmasiTersedia, FormSetujuiHarga } from "./form-aksi";

export const dynamic = "force-dynamic";

const PESAN_BERHASIL: Record<string, string> = {
  tersedia: "Ketersediaan barang dikonfirmasi. Pemesan sudah diberi tahu.",
  menunggu_persetujuan: "Penyesuaian harga dikirim ke Pemesan. Status menjadi Stok Tersedia setelah Pemesan menyetujui.",
  habis: "Pesanan dibatalkan karena stok habis. Kuota slot sudah dikembalikan.",
  disetujui: "Harga aktual disetujui. Status pesanan menjadi Stok Tersedia.",
};

const WARNA_INDIKATOR = {
  menunggu: "bg-slate-100 text-slate-700",
  menunggu_harga: "bg-amber-100 text-amber-800",
  tersedia: "bg-emerald-100 text-emerald-800",
  habis: "bg-red-100 text-red-800",
} as const;

export default async function HalamanDetailPesanan({
  params,
  searchParams,
}: {
  params: Promise<{ kode: string }>;
  searchParams: Promise<{ pesan?: string }>;
}) {
  const { kode: kodeMentah } = await params;
  const kode = decodeURIComponent(kodeMentah);

  const pengguna = await penggunaSaatIni();
  if (!pengguna) redirect(`/masuk?lanjut=/pesanan/${encodeURIComponent(kode)}`);

  const db = getDb();
  const pesanan = ambilPesanan(db, kode);
  // Hanya Pemesan dan Penyedia dari pesanan ini yang boleh melihatnya (A-42).
  if (!pesanan || (pesanan.pemesanId !== pengguna.id && pesanan.penyediaId !== pengguna.id)) notFound();

  const { pesan } = await searchParams;
  const pesanBerhasil = pesan ? PESAN_BERHASIL[pesan] : undefined;

  const sebagaiPenyedia = pesanan.penyediaId === pengguna.id;
  const sebagaiPemesan = pesanan.pemesanId === pengguna.id;
  const indikator = indikatorStok(pesanan);
  const riwayat = riwayatPesanan(db, pesanan.id);
  const dipesan = pesanan.status === STATUS_DIPESAN;
  const menungguHarga = dipesan && !!pesanan.catatanKonfirmasi;

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-6 py-12">
      <PembaruOtomatis />

      <div className="space-y-2">
        <Link href="/pesanan" className="text-sm text-slate-600 underline">Kembali ke daftar pesanan</Link>
        <h1 className="text-2xl font-semibold">{pesanan.kode}</h1>
        <p className="text-slate-700">{pesanan.namaBarang}</p>
      </div>

      {pesanBerhasil && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{pesanBerhasil}</p>
      )}

      <section aria-label="Ketersediaan stok" className="space-y-2">
        <h2 className="text-sm font-medium text-slate-500">Ketersediaan stok</h2>
        <p
          data-testid="indikator-stok"
          className={`rounded-md px-3 py-2 font-medium ${WARNA_INDIKATOR[indikator.kunci]}`}
        >
          {indikator.teks}
        </p>
        <p className="text-sm text-slate-600">
          Status pesanan: <span data-testid="status-pesanan" className="font-medium">{pesanan.status}</span>
        </p>
        {pesanan.catatanKonfirmasi && (
          <p className="text-sm text-slate-700">Catatan konfirmasi Penyedia: {pesanan.catatanKonfirmasi}</p>
        )}
        {pesanan.alasanPembatalan && (
          <p className="text-sm text-slate-700">Alasan: {pesanan.alasanPembatalan}</p>
        )}
      </section>

      {sebagaiPenyedia && dipesan && (
        <section aria-label="Aksi Penyedia Jasa" className="space-y-6 rounded-lg border border-slate-200 bg-white p-4">
          {menungguHarga ? (
            <p className="text-sm text-slate-700">
              Menunggu Pemesan menyetujui harga aktual. Jika barang ternyata habis, gunakan tombol di bawah.
            </p>
          ) : (
            <FormKonfirmasiTersedia kode={pesanan.kode} />
          )}
          <FormBarangHabis kode={pesanan.kode} />
        </section>
      )}

      {sebagaiPemesan && menungguHarga && (
        <section aria-label="Aksi Pemesan" className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-4">
          <p className="text-sm text-amber-900">
            Penyedia Jasa mencantumkan harga aktual: <strong>{pesanan.catatanKonfirmasi}</strong>
          </p>
          <FormSetujuiHarga kode={pesanan.kode} />
        </section>
      )}

      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-slate-500">Deskripsi</dt>
        <dd>{pesanan.deskripsi}</dd>
        <dt className="text-slate-500">Estimasi harga</dt>
        <dd>{formatRupiah(pesanan.estimasiHarga)}</dd>
        {pesanan.catatanKhusus && (
          <>
            <dt className="text-slate-500">Catatan khusus</dt>
            <dd>{pesanan.catatanKhusus}</dd>
          </>
        )}
        <dt className="text-slate-500">Titik COD</dt>
        <dd>{pesanan.titikCod}</dd>
        <dt className="text-slate-500">Slot</dt>
        <dd>
          <Link href={`/slot/${pesanan.slotId}`} className="underline">{pesanan.tujuan}</Link>
        </dd>
        <dt className="text-slate-500">Penyedia Jasa</dt>
        <dd>{pesanan.penyediaNama} ({pesanan.penyediaNim})</dd>
        <dt className="text-slate-500">Pemesan</dt>
        <dd>{pesanan.pemesanNama} ({pesanan.pemesanNim})</dd>
      </dl>

      <section aria-label="Riwayat status" className="space-y-2">
        <h2 className="text-sm font-medium text-slate-500">Riwayat status</h2>
        <ol className="space-y-1 text-sm">
          {riwayat.map((r, i) => (
            <li key={i} className="flex justify-between gap-3">
              <span>{r.status}</span>
              <span className="text-slate-500">{formatWaktu(r.waktu)}</span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
