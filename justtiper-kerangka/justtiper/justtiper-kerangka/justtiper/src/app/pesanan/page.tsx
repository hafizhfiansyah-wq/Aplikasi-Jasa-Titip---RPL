import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { daftarPesananMasuk, daftarPesananSaya, type RingkasPesanan } from "@/lib/pesanan";
import { getPenggunaSaatIni } from "@/lib/sesi-server";

function Daftar({ judul, pesanan, kosong }: { judul: string; pesanan: RingkasPesanan[]; kosong: string }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{judul}</h2>
      {pesanan.length === 0 && <p className="text-sm text-slate-600">{kosong}</p>}
      <ul className="space-y-3">
        {pesanan.map((p) => (
          <li key={p.id} className="rounded-lg border border-slate-200 bg-white p-4">
            <Link href={`/pesanan/${p.id}`} className="font-medium underline">{p.kode} · {p.namaBarang}</Link>
            <p className="text-sm text-slate-700">Status: {p.status}</p>
            <p className="text-sm text-slate-700">Tujuan: {p.tujuan}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function HalamanPesanan() {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) redirect("/masuk");

  const db = getDb();
  const masuk = daftarPesananMasuk(db, pengguna.id);
  const saya = daftarPesananSaya(db, pengguna.id);

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-8 px-6 py-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Pesanan</h1>
        <Link href="/" className="text-sm underline">Kembali ke beranda</Link>
      </div>
      <Daftar judul="Pesanan masuk (sebagai Penyedia Jasa)" pesanan={masuk} kosong="Belum ada pesanan masuk pada slot Anda." />
      <Daftar judul="Pesanan saya (sebagai Pemesan)" pesanan={saya} kosong="Anda belum memiliki pesanan." />
    </main>
  );
}
