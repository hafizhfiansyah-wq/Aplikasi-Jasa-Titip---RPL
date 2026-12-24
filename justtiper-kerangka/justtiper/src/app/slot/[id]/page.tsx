import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getPenggunaSaatIni } from "@/lib/sesi-server";
import { ambilSlotDetail, bisaDititipi } from "@/lib/slot";
import { tanggalIndonesia } from "@/lib/waktu";

/** Detail slot perjalanan (UC-04, AC-04.2). Tombol Titip Barang tidak aktif jika kuota penuh. */
export default async function HalamanDetailSlot({ params }: { params: Promise<{ id: string }> }) {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");

  const { id } = await params;
  const slotId = Number(id);
  const slot = Number.isInteger(slotId) ? ambilSlotDetail(getDb(), slotId) : null;
  if (!slot) redirect("/");

  const cek = bisaDititipi(slot, new Date());
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-6 py-10">
      <Link href="/" className="text-sm underline">Kembali ke beranda</Link>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{slot.tujuan}</h1>
        <p className="text-sm text-slate-700">Penyedia: {slot.namaPenyedia} (NIM {slot.nimPenyedia})</p>
        <p className="text-sm text-slate-700">Sisa kuota: {slot.sisaKuota}/{slot.kuotaMaks}</p>
        <p className="text-sm text-slate-700">Batas tutup: {tanggalIndonesia(slot.batasTutup)}</p>
        <p className="text-sm text-slate-700">Estimasi tiba di kampus: {tanggalIndonesia(slot.estimasiTiba)}</p>
      </div>

      {cek.label && (
        <p className="w-fit rounded-md bg-red-50 px-3 py-1 text-sm font-medium text-red-700">{cek.label}</p>
      )}

      {cek.bisa ? (
        <Link href={`/slot/${slot.id}/titip`} className="w-fit rounded-md bg-slate-900 px-4 py-2 font-medium text-white">
          Titip Barang
        </Link>
      ) : (
        <button type="button" disabled className="w-fit rounded-md bg-slate-300 px-4 py-2 font-medium text-white">
          Titip Barang
        </button>
      )}
    </main>
  );
}
