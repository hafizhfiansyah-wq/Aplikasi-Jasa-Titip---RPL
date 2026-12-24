import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getPenggunaSaatIni } from "@/lib/sesi-server";
import { ambilSlotMilik, bisaDiubah } from "@/lib/slot";
import { tanggalIndonesia } from "@/lib/waktu";
import FormUbahSlot from "./form-ubah-slot";

export default async function HalamanUbahSlot({ params }: { params: Promise<{ id: string }> }) {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");

  const { id } = await params;
  const slotId = Number(id);
  const slot = Number.isInteger(slotId) ? ambilSlotMilik(getDb(), slotId, pengguna.id) : null;
  if (!slot) redirect("/");

  const boleh = bisaDiubah(slot, new Date());
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-6 py-12">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Ubah Slot</h1>
        <p className="text-sm text-slate-600">
          Tujuan: <span className="font-medium">{slot.tujuan}</span>. Estimasi tiba: {tanggalIndonesia(slot.estimasiTiba)}.
        </p>
      </div>
      {boleh.bisa ? (
        <FormUbahSlot slot={slot} />
      ) : (
        <p role="status" className="text-sm text-slate-700">{boleh.alasan}</p>
      )}
      <Link href="/" className="text-sm font-medium underline">Kembali ke beranda</Link>
    </main>
  );
}
