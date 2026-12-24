import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getPenggunaSaatIni } from "@/lib/sesi-server";
import { ambilSlotDetail, bisaDititipi } from "@/lib/slot";
import FormTitip from "./form-titip";

/** Formulir pemesanan barang (UC-04 Skenario Normal 1 langkah 2). */
export default async function HalamanTitip({ params }: { params: Promise<{ id: string }> }) {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");

  const { id } = await params;
  const slotId = Number(id);
  const slot = Number.isInteger(slotId) ? ambilSlotDetail(getDb(), slotId) : null;
  if (!slot) redirect("/");
  if (!bisaDititipi(slot, new Date()).bisa) redirect(`/slot/${slot.id}`);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-6 py-10">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Titip Barang</h1>
        <p className="text-sm text-slate-600">
          Slot: {slot.tujuan}. Penyedia: {slot.namaPenyedia}. Sisa kuota {slot.sisaKuota}/{slot.kuotaMaks}.
        </p>
      </div>
      <FormTitip slotId={slot.id} />
    </main>
  );
}
