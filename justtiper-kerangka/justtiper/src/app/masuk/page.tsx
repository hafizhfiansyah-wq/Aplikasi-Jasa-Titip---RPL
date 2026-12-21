import Link from "next/link";
import FormMasuk from "./form-masuk";

export default async function HalamanMasuk({
  searchParams,
}: {
  searchParams: Promise<{ lanjut?: string }>;
}) {
  const { lanjut } = await searchParams;
  const tujuan = lanjut && /^\/(?!\/)/.test(lanjut) ? lanjut : "/";

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-6 py-12">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Masuk</h1>
        <p className="text-sm text-slate-600">Masukkan NIM akun yang sudah terverifikasi.</p>
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Cara masuk sementara untuk pengembangan lokal: tanpa kata sandi atau kode OTP. Jangan dipakai di produksi.
        </p>
      </div>
      <FormMasuk lanjut={tujuan} />
      <p className="text-sm text-slate-600">
        Belum punya akun?{" "}
        <Link href="/daftar" className="font-medium text-slate-900 underline">Daftar Akun Baru</Link>
      </p>
    </main>
  );
}
