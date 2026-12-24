import Link from "next/link";
import FormMasuk from "./form-masuk";

export default function HalamanMasuk() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-6 py-12">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Masuk</h1>
        <p className="text-sm text-slate-600">
          Masukkan email resmi kampus Anda. Kode masuk akan dikirim ke email tersebut.
        </p>
      </div>
      <FormMasuk />
      <p className="text-sm text-slate-600">
        Belum punya akun? <Link href="/daftar" className="font-medium underline">Daftar Akun Baru</Link>
      </p>
    </main>
  );
}
