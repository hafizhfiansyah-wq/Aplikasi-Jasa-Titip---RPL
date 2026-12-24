import Link from "next/link";
import { getDb } from "@/lib/db";
import { formatRating } from "@/lib/format";
import { PESAN_KUOTA_PENUH } from "@/lib/pengajuan";
import { getPenggunaSaatIni } from "@/lib/sesi-server";
import { bisaDiubah, daftarSlotAktif } from "@/lib/slot";
import { ringkasRatingPenyedia } from "@/lib/serah-terima";
import { tanggalIndonesia } from "@/lib/waktu";

export default async function Beranda({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const sekarang = new Date();
  const { pesan } = await searchParams;
  const db = getDb();
  const [pengguna, slot] = await Promise.all([getPenggunaSaatIni(), Promise.resolve(daftarSlotAktif(db, sekarang))]);

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">JustTIPer</h1>
          {pengguna ? (
            <p className="text-sm text-slate-600">Masuk sebagai {pengguna.namaLengkap} (NIM {pengguna.nim})</p>
          ) : (
            <p className="text-sm text-slate-600">Belum masuk.</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {pengguna ? (
            <>
              <Link href="/pesanan" className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium">
                Pesanan
              </Link>
              <Link href="/slot/baru" className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white">
                + Buka Slot
              </Link>
            </>
          ) : (
            <>
              <Link href="/masuk" className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium">
                Masuk
              </Link>
              <Link href="/daftar" className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white">
                Daftar Akun Baru
              </Link>
            </>
          )}
        </div>
      </header>

      {pesan === "kuota-penuh" && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {PESAN_KUOTA_PENUH}
        </p>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Slot perjalanan aktif</h2>
        {slot.length === 0 && <p className="text-sm text-slate-600">Belum ada slot perjalanan aktif.</p>}
        <ul className="space-y-3">
          {slot.map((s) => {
            const rating = ringkasRatingPenyedia(db, s.penyediaId);
            return (
              <li key={s.id} className="rounded-lg border border-slate-200 bg-white p-4">
                <h3 className="font-medium">{s.tujuan}</h3>
                <p className="text-sm text-slate-700">Penyedia: {s.namaPenyedia} (NIM {s.nimPenyedia})</p>
                <p className="text-sm text-slate-700">
                  Rating: {rating.rataRata === null ? "belum ada" : `${formatRating(rating.rataRata)} dari 5 (${rating.jumlah} ulasan)`}
                </p>
                <p className="text-sm text-slate-700">Sisa kuota: {s.sisaKuota}/{s.kuotaMaks}</p>
                <p className="text-sm text-slate-700">Batas tutup: {tanggalIndonesia(s.batasTutup)}</p>
                <div className="mt-2 flex flex-wrap gap-4 text-sm font-medium">
                  <Link href={`/slot/${s.id}`} className="underline">Titip Barang</Link>
                  <Link href={`/penyedia/${s.penyediaId}`} className="underline">Profil penyedia</Link>
                  {pengguna?.id === s.penyediaId && bisaDiubah(s, sekarang).bisa && (
                    <Link href={`/slot/${s.id}/ubah`} className="underline">Ubah Slot</Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
