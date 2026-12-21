import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { ambilEmailKodeMasuk } from "@/lib/masuk";
import { NAMA_COOKIE_MASUK } from "@/lib/sesi-server";
import FormVerifikasiMasuk from "./form-verifikasi-masuk";

export default async function HalamanVerifikasiMasuk() {
  const nilai = (await cookies()).get(NAMA_COOKIE_MASUK)?.value;
  const id = Number(nilai);
  const email = nilai && Number.isInteger(id) && id > 0 ? ambilEmailKodeMasuk(getDb(), id) : null;
  if (!email) redirect("/masuk");

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-6 py-12">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Masukkan Kode Masuk</h1>
        <p className="text-sm text-slate-600">
          Kode enam digit telah dikirim ke <span className="font-medium">{email}</span>. Kode berlaku 10 menit.
        </p>
      </div>
      <FormVerifikasiMasuk />
      <p className="text-sm text-slate-600">
        <Link href="/masuk" className="font-medium underline">Masuk dengan email lain</Link>
      </p>
    </main>
  );
}
