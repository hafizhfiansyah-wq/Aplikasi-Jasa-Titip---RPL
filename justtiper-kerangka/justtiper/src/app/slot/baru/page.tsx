import Link from "next/link";
import { redirect } from "next/navigation";
import { penggunaSaatIni } from "@/lib/sesi";
import FormSlot from "./form-slot";

export default async function HalamanBukaSlot() {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) redirect("/masuk?lanjut=/slot/baru");

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-6 py-12">
      <div className="space-y-2">
        <Link href="/" className="text-sm text-slate-600 underline">Kembali ke beranda</Link>
        <h1 className="text-2xl font-semibold">Buka Slot Perjalanan</h1>
        <p className="text-sm text-slate-600">
          Isi rencana perjalanan Anda agar Pemesan dapat mengajukan titipan.
        </p>
      </div>
      <FormSlot />
    </main>
  );
}
