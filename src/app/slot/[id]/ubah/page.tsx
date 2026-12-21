import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { penggunaSaatIni } from "@/lib/sesi";
import { ambilSlot, formatTanggal, slotMasihAktif } from "@/lib/slot-perjalanan";
import FormUbahSlot from "./form-ubah-slot";

export default async function HalamanUbahSlot({ params }: { params: Promise<{ id: string }> }) {
  const { id: idMentah } = await params;
  const id = Number(idMentah);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const pengguna = await penggunaSaatIni();
  if (!pengguna) redirect(`/masuk?lanjut=/slot/${id}/ubah`);

  const slot = ambilSlot(getDb(), id);
  if (!slot || slot.penyediaId !== pengguna.id) notFound();

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-6 py-12">
      <div className="space-y-2">
        <Link href={`/slot/${slot.id}`} className="text-sm text-slate-600 underline">Kembali ke detail slot</Link>
        <h1 className="text-2xl font-semibold">Ubah Slot</h1>
      </div>
      {slotMasihAktif(slot) ? (
        <FormUbahSlot
          slotId={slot.id}
          tujuan={slot.tujuan}
          estimasiTiba={slot.estimasiTiba}
          estimasiTibaTeks={formatTanggal(slot.estimasiTiba)}
          batasTutup={slot.batasTutup}
          kuotaMaks={slot.kuotaMaks}
          sisaKuota={slot.sisaKuota}
        />
      ) : (
        <p role="alert" className="rounded-md bg-slate-100 px-3 py-2 text-sm text-slate-700">
          Slot ini sudah ditutup dan tidak dapat diubah.
        </p>
      )}
    </main>
  );
}
