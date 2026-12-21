import Link from "next/link";
import { redirect } from "next/navigation";
import PembaruOtomatis from "@/app/pembaru-otomatis";
import { getDb } from "@/lib/db";
import { daftarPesananMasuk, daftarPesananSaya, indikatorStok, type Pesanan } from "@/lib/pesanan";
import { penggunaSaatIni } from "@/lib/sesi";

export const dynamic = "force-dynamic";

function DaftarPesanan({ judul, pesanan, kosong, tampilkan }: {
  judul: string;
  pesanan: Pesanan[];
  kosong: string;
  tampilkan: (p: Pesanan) => string;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{judul}</h2>
      {pesanan.length === 0 ? (
        <p className="rounded-md bg-white px-4 py-4 text-sm text-slate-600">{kosong}</p>
      ) : (
        <ul className="space-y-3">
          {pesanan.map((p) => (
            <li key={p.id}>
              <Link
                href={`/pesanan/${encodeURIComponent(p.kode)}`}
                className="block space-y-1 rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-400"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="font-medium">{p.kode} · {p.namaBarang}</span>
                  <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium">{p.status}</span>
                </div>
                <p className="text-sm text-slate-600">{tampilkan(p)} · {p.tujuan}</p>
                <p className="text-sm text-slate-600">{indikatorStok(p).teks}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function HalamanPesanan() {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) redirect("/masuk?lanjut=/pesanan");

  const db = getDb();
  const masuk = daftarPesananMasuk(db, pengguna.id);
  const saya = daftarPesananSaya(db, pengguna.id);

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-8 px-6 py-12">
      <PembaruOtomatis />
      <div className="space-y-2">
        <Link href="/" className="text-sm text-slate-600 underline">Kembali ke beranda</Link>
        <h1 className="text-2xl font-semibold">Pesanan</h1>
      </div>
      <DaftarPesanan
        judul="Pesanan masuk"
        pesanan={masuk}
        kosong="Belum ada pesanan pada slot Anda."
        tampilkan={(p) => `Dari ${p.pemesanNama}`}
      />
      <DaftarPesanan
        judul="Pesanan saya"
        pesanan={saya}
        kosong="Anda belum mengajukan pesanan."
        tampilkan={(p) => `Penyedia ${p.penyediaNama}`}
      />
    </main>
  );
}
