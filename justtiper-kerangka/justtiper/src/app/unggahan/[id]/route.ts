import { getDb } from "@/lib/db";
import { ambilBerkasFoto } from "@/lib/pengajuan";
import { getPenggunaSaatIni } from "@/lib/sesi-server";
import { bacaFotoBerkas } from "@/lib/unggahan";

/**
 * Foto referensi pesanan (A-52). Hanya Pemesan pemilik pesanan dan Penyedia Jasa pemilik slot yang boleh melihat.
 * Pengguna lain mendapat 404 agar keberadaan foto tidak bocor.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const pengguna = await getPenggunaSaatIni();
  if (!pengguna) return new Response("Diperlukan masuk.", { status: 401 });

  const { id } = await params;
  const pesananId = Number(id);
  const nama = Number.isInteger(pesananId) ? ambilBerkasFoto(getDb(), pesananId, pengguna.id) : null;
  const isi = nama ? bacaFotoBerkas(nama) : null;
  if (!isi) return new Response("Tidak ditemukan.", { status: 404 });

  // Response menerima ArrayBuffer; salin rentang byte yang tepat dari isi berkas.
  const buffer = isi.buffer.slice(isi.byteOffset, isi.byteOffset + isi.byteLength) as ArrayBuffer;
  return new Response(buffer, {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store" },
  });
}
