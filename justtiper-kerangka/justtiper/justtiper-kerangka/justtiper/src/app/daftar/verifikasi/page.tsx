import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { kirimUlangAction } from "../actions";
import { NAMA_COOKIE } from "../status";
import FormVerifikasi from "./form-verifikasi";

export default async function HalamanVerifikasi({
  searchParams,
}: {
  searchParams: Promise<{ kirim?: string }>;
}) {
  const nilaiCookie = (await cookies()).get(NAMA_COOKIE)?.value;
  const id = Number(nilaiCookie);
  const baris =
    nilaiCookie && Number.isInteger(id) && id > 0
      ? (getDb().prepare("SELECT email_kampus FROM pendaftaran_sementara WHERE id = ?").get(id) as
          | { email_kampus: string }
          | undefined)
      : undefined;
  if (!baris) redirect("/daftar");

  const { kirim } = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-6 py-12">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Verifikasi Email Kampus</h1>
        <p className="text-sm text-slate-600">
          Masukkan kode enam digit yang dikirim ke <span className="font-medium">{baris.email_kampus}</span>.
          Kode berlaku 10 menit.
        </p>
      </div>

      {kirim === "ulang" && (
        <p role="status" className="text-sm text-emerald-700">Kode OTP baru telah dikirim ke email kampus Anda.</p>
      )}
      {kirim === "gagal" && (
        <p role="alert" className="text-sm text-red-600">Kode OTP gagal dikirim. Coba lagi beberapa saat.</p>
      )}

      <FormVerifikasi />

      <form action={kirimUlangAction}>
        <button type="submit" className="text-sm font-medium text-slate-700 underline">
          Kirim Ulang Kode OTP
        </button>
      </form>
    </main>
  );
}
