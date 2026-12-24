import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { formatRupiah } from "@/lib/format";
import { ambilPesananPemesan, ambilPesananPenyedia, STATUS_DIPESAN } from "@/lib/pesanan";
import { getPenggunaSaatIni } from "@/lib/sesi-server";
import Segarkan from "./segarkan";
import PanelCatatan from "./panel-catatan";
import PanelStatus from "./panel-status";
import PanelPemesan from "./panel-pemesan";
import PanelPenyedia from "./panel-penyedia";

function labelWaktu(waktu: string): string {
  return waktu.slice(0, 16).replace("T", " ") + " WIB";
}

export default async function HalamanDetailPesanan({ params }: { params: Promise<{ id: string }> }) {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");

  const { id } = await params;
  const pesananId = Number(id);
  if (!Number.isInteger(pesananId)) redirect("/pesanan");

  const db = getDb();
  const sebagaiPenyedia = ambilPesananPenyedia(db, pesananId, pengguna.id);
  const sebagaiPemesan = sebagaiPenyedia ? null : ambilPesananPemesan(db, pesananId, pengguna.id);
  const pesanan = sebagaiPenyedia ?? sebagaiPemesan;
  if (!pesanan) redirect("/pesanan");

  const adalahPenyedia = sebagaiPenyedia !== null;
  const menungguHarga = pesanan.status === STATUS_DIPESAN && !!pesanan.catatanKonfirmasi;

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-6 py-10">
      <Segarkan />
      <div className="space-y-1">
        <Link href="/pesanan" className="text-sm underline">Kembali ke daftar pesanan</Link>
        <h1 className="text-2xl font-semibold">{pesanan.kode} · {pesanan.namaBarang}</h1>
        <p className="text-sm text-slate-600">
          {adalahPenyedia
            ? `Pemesan: ${pesanan.namaPemesan} (NIM ${pesanan.nimPemesan})`
            : `Penyedia Jasa: ${pesanan.namaPenyedia} (NIM ${pesanan.nimPenyedia})`}
        </p>
      </div>

      <section className="space-y-2 rounded-lg border border-slate-200 bg-white p-4">
        <p className="text-lg font-semibold">Status: {pesanan.status}</p>
        <p className="text-sm text-slate-700">Tujuan: {pesanan.tujuan}</p>
        <p className="text-sm text-slate-700">Estimasi harga: {formatRupiah(pesanan.estimasiHarga)}</p>
        <p className="text-sm text-slate-700">Deskripsi: {pesanan.deskripsi}</p>
        {pesanan.catatanKhusus && <p className="text-sm text-slate-700">Catatan khusus: {pesanan.catatanKhusus}</p>}
        <p className="text-sm text-slate-700">Titik COD: {pesanan.titikCod}</p>
        {pesanan.catatanKonfirmasi && <p className="text-sm text-slate-700">Catatan konfirmasi: {pesanan.catatanKonfirmasi}</p>}
        {pesanan.alasanPembatalan && <p className="text-sm text-slate-700">Alasan pembatalan: {pesanan.alasanPembatalan}</p>}
        {pesanan.adaFoto && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/unggahan/${pesanan.id}`} alt="Foto referensi barang" className="max-h-72 rounded-md border border-slate-200" />
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Tindakan</h2>
        {adalahPenyedia ? (
          <PanelPenyedia pesananId={pesanan.id} status={pesanan.status} />
        ) : menungguHarga ? (
          <PanelPemesan pesananId={pesanan.id} catatanKonfirmasi={pesanan.catatanKonfirmasi ?? ""} />
        ) : pesanan.status === STATUS_DIPESAN ? (
          <p className="text-sm text-slate-700">Menunggu konfirmasi ketersediaan dari Penyedia Jasa.</p>
        ) : (
          <p className="text-sm text-slate-700">Tidak ada tindakan yang perlu Anda lakukan saat ini.</p>
        )}
        {!adalahPenyedia && pesanan.status === STATUS_DIPESAN && (
          <PanelCatatan pesananId={pesanan.id} catatanAwal={pesanan.catatanKhusus ?? ""} />
        )}
        {adalahPenyedia && <PanelStatus pesananId={pesanan.id} status={pesanan.status} />}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Linimasa pelacakan</h2>
        <ul className="space-y-1 text-sm text-slate-700">
          {pesanan.riwayat.map((r, i) => (
            <li key={i}>{labelWaktu(r.waktu)}: {r.status}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
