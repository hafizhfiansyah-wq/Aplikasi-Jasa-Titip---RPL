import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { formatRating } from "@/lib/format";
import { daftarUlasanPenyedia, ringkasRatingPenyedia } from "@/lib/serah-terima";
import { getPenggunaSaatIni } from "@/lib/sesi-server";
import { tanggalIndonesia } from "@/lib/waktu";

/** Profil Penyedia Jasa: rata-rata rating dan ulasan (AC-06.2). */
export default async function HalamanProfilPenyedia({ params }: { params: Promise<{ id: string }> }) {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");

  const { id } = await params;
  const penyediaId = Number(id);
  const db = getDb();
  const profil = Number.isInteger(penyediaId)
    ? (db.prepare("SELECT id, nim, nama_lengkap FROM pengguna WHERE id = ?").get(penyediaId) as
        | { id: number; nim: string; nama_lengkap: string }
        | undefined)
    : undefined;
  if (!profil) redirect("/");

  const rating = ringkasRatingPenyedia(db, penyediaId);
  const ulasan = daftarUlasanPenyedia(db, penyediaId);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-6 py-10">
      <Link href="/" className="text-sm underline">Kembali ke beranda</Link>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">{profil.nama_lengkap}</h1>
        <p className="text-sm text-slate-600">NIM {profil.nim}</p>
        <p className="text-sm font-medium text-slate-800">
          {rating.rataRata === null
            ? "Belum ada rating."
            : `Rating: ${formatRating(rating.rataRata)} dari 5 (${rating.jumlah} ulasan)`}
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Ulasan</h2>
        {ulasan.length === 0 && <p className="text-sm text-slate-600">Belum ada ulasan.</p>}
        <ul className="space-y-3">
          {ulasan.map((u, i) => (
            <li key={i} className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-sm font-medium">{"★".repeat(u.bintang)}{"☆".repeat(5 - u.bintang)} <span className="text-slate-500">{tanggalIndonesia(u.dibuatPada.slice(0, 10))}</span></p>
              <p className="mt-1 text-sm text-slate-700">{u.teks}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
