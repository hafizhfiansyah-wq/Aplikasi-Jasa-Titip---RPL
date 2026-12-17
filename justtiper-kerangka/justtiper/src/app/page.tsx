import Link from "next/link";

export default function Beranda() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-6 px-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold">JustTIPer</h1>
        <p className="text-slate-600">
          Pendaftaran akun (UC-01) sudah tersedia. Fitur lain sesuai SRS belum dibangun.
        </p>
      </div>
      <Link
        href="/daftar"
        className="w-fit rounded-md bg-slate-900 px-4 py-2 font-medium text-white"
      >
        Daftar Akun Baru
      </Link>
    </main>
  );
}
