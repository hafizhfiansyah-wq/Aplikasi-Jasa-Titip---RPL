import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { penggunaSaatIni } from "@/lib/sesi";
import { ambilSlotDenganPenyedia, formatTanggal, slotMasihAktif } from "@/lib/slot-perjalanan";

export default async function HalamanDetailSlot({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ diubah?: string }>;
}) {
  const { id: idMentah } = await params;
  const id = Number(idMentah);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const slot = ambilSlotDenganPenyedia(getDb(), id);
  if (!slot) notFound();

  const pengguna = await penggunaSaatIni();
  const { diubah } = await searchParams;
  const aktif = slotMasihAktif(slot);
  const milikSendiri = pengguna?.id === slot.penyediaId;

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-6 py-12">
      <div className="space-y-2">
        <Link href="/" className="text-sm text-slate-600 underline">Kembali ke beranda</Link>
        <h1 className="text-2xl font-semibold">{slot.tujuan}</h1>
        {!aktif && (
          <p className="inline-block rounded-md bg-slate-200 px-2 py-1 text-sm font-medium text-slate-700">Ditutup</p>
        )}
      </div>

      {diubah === "1" && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Slot perjalanan berhasil diperbarui.
        </p>
      )}

      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-slate-500">Sisa kuota</dt>
        <dd className="font-medium">{slot.sisaKuota}/{slot.kuotaMaks}</dd>
        <dt className="text-slate-500">Batas waktu pemesanan</dt>
        <dd>{formatTanggal(slot.batasTutup)}</dd>
        <dt className="text-slate-500">Estimasi tiba di kampus</dt>
        <dd>{formatTanggal(slot.estimasiTiba)}</dd>
        <dt className="text-slate-500">Penyedia Jasa</dt>
        <dd>{slot.penyediaNama} ({slot.penyediaNim})</dd>
        <dt className="text-slate-500">Rating</dt>
        <dd>
          {slot.ratingRata === null
            ? "Belum ada ulasan"
            : `${slot.ratingRata.toFixed(1).replace(".", ",")} dari ${slot.jumlahUlasan} ulasan`}
        </dd>
      </dl>

      {milikSendiri && aktif && (
        <Link
          href={`/slot/${slot.id}/ubah`}
          className="w-fit rounded-md border border-slate-900 px-4 py-2 font-medium text-slate-900"
        >
          Ubah Slot
        </Link>
      )}
    </main>
  );
}
