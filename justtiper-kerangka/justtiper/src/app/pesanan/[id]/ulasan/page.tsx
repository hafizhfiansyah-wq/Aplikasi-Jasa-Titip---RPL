import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { STATUS_SELESAI } from "@/lib/konstanta";
import { ambilPesananPemesan } from "@/lib/pesanan";
import { ambilUlasanPesanan, PESAN_TAHAN_ULASAN } from "@/lib/serah-terima";
import { getPenggunaSaatIni } from "@/lib/sesi-server";
import FormUlasan from "./form-ulasan";

/**
 * Halaman ulasan UC-06. Sebelum Konfirmasi Terima Barang, akses ditahan dan pengguna diminta mengonfirmasi dulu
 * (Tidak Normal-1).
 */
export default async function HalamanUlasan({ params }: { params: Promise<{ id: string }> }) {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");

  const { id } = await params;
  const pesananId = Number(id);
  if (!Number.isInteger(pesananId)) redirect("/pesanan");

  const db = getDb();
  const pesanan = ambilPesananPemesan(db, pesananId, pengguna.id);
  if (!pesanan) redirect("/pesanan");
  const ulasan = ambilUlasanPesanan(db, pesananId);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-6 py-10">
      <Link href={`/pesanan/${pesanan.id}`} className="text-sm underline">Kembali ke pesanan</Link>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Beri Ulasan</h1>
        <p className="text-sm text-slate-600">{pesanan.kode} · {pesanan.namaBarang} dari {pesanan.namaPenyedia}</p>
      </div>

      {ulasan ? (
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-sm font-medium">Ulasan Anda sudah dikirim: {ulasan.bintang} bintang</p>
          <p className="mt-2 text-sm text-slate-700">{ulasan.teks}</p>
        </section>
      ) : pesanan.status !== STATUS_SELESAI ? (
        <section className="space-y-3">
          <p role="alert" className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{PESAN_TAHAN_ULASAN}</p>
          <Link href={`/pesanan/${pesanan.id}`} className="text-sm font-medium underline">Buka pesanan untuk konfirmasi</Link>
        </section>
      ) : (
        <FormUlasan pesananId={pesanan.id} />
      )}
    </main>
  );
}
