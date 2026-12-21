import Link from "next/link";
import { getDb } from "@/lib/db";
import { penggunaSaatIni } from "@/lib/sesi";
import { daftarSlotAktif, formatTanggal } from "@/lib/slot-perjalanan";
import { keluarAction } from "./masuk/actions";

// Daftar slot berubah setiap saat dan memakai cookie, jadi halaman ini tidak boleh dibuat statis.
export const dynamic = "force-dynamic";

export default async function Beranda({
  searchParams,
}: {
  searchParams: Promise<{ dibuat?: string }>;
}) {
  const { dibuat } = await searchParams;
  const pengguna = await penggunaSaatIni();
  const slot = daftarSlotAktif(getDb());

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-6 py-12">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">JustTIPer</h1>
        {pengguna ? (
          <div className="flex items-center gap-3 text-sm">
            <span>{pengguna.namaLengkap} ({pengguna.nim})</span>
            <Link href="/pesanan" className="font-medium text-slate-700 underline">Pesanan</Link>
            <form action={keluarAction}>
              <button type="submit" className="font-medium text-slate-700 underline">Keluar</button>
            </form>
          </div>
        ) : (
          <div className="flex items-center gap-3 text-sm">
            <Link href="/masuk" className="font-medium text-slate-700 underline">Masuk</Link>
            <Link href="/daftar" className="rounded-md bg-slate-900 px-3 py-1.5 font-medium text-white">
              Daftar Akun Baru
            </Link>
          </div>
        )}
      </header>

      {dibuat === "1" && pengguna && (
        <p role="status" className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Slot perjalanan berhasil dipublikasikan dan tampil pada daftar di bawah.
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Slot perjalanan aktif</h2>
        {pengguna && (
          <Link href="/slot/baru" className="rounded-md bg-slate-900 px-4 py-2 font-medium text-white">
            + Buka Slot
          </Link>
        )}
      </div>

      {slot.length === 0 ? (
        <p className="rounded-md bg-white px-4 py-6 text-center text-sm text-slate-600">
          Belum ada slot perjalanan aktif.
        </p>
      ) : (
        <ul className="space-y-3">
          {slot.map((s) => (
            <li key={s.id}>
              <Link
                href={`/slot/${s.id}`}
                className="block space-y-1 rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-400"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-lg font-medium">{s.tujuan}</span>
                  <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-sm font-medium">
                    Sisa kuota {s.sisaKuota}/{s.kuotaMaks}
                  </span>
                </div>
                <p className="text-sm text-slate-600">
                  {s.penyediaNama} ({s.penyediaNim}) ·{" "}
                  {s.ratingRata === null ? "Belum ada ulasan" : `Rating ${s.ratingRata.toFixed(1).replace(".", ",")}`}
                </p>
                <p className="text-sm text-slate-600">
                  Tutup {formatTanggal(s.batasTutup)} · Tiba {formatTanggal(s.estimasiTiba)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
