import { redirect } from "next/navigation";
import { getPenggunaSaatIni } from "@/lib/sesi-server";
import FormBukaSlot from "./form-buka-slot";

export default async function HalamanBukaSlot() {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-6 py-12">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Buka Slot Perjalanan</h1>
        <p className="text-sm text-slate-600">
          Dibuka oleh {pengguna.namaLengkap} (NIM {pengguna.nim}).
        </p>
      </div>
      <FormBukaSlot />
    </main>
  );
}
