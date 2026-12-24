"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { perbaruiStatusAction } from "../actions";
import { STATUS_PERBARUI_AWAL, type StatusPerbarui } from "../status";
import { jalankanAksiJaringan, PESAN_KONEKSI_TERPUTUS } from "@/lib/aksi-jaringan";
import { STATUS_DIBATALKAN, STATUS_DIPESAN, STATUS_SELESAI, statusBerikutnya } from "@/lib/konstanta";

/**
 * UC-05 Skenario Normal 1 (Penyedia Jasa) dan Tidak Normal-1 (koneksi putus).
 * Jika permintaan gagal di jaringan, pesan galat tampil dan status di server tetap seperti sebelumnya.
 */
export default function PanelStatus({ pesananId, status }: { pesananId: number; status: string }) {
  const router = useRouter();
  const [state, aksi, sedangKirim] = useActionState(
    async (prev: StatusPerbarui, formData: FormData): Promise<StatusPerbarui> => {
      const hasil = await jalankanAksiJaringan(
        () => perbaruiStatusAction(prev, formData),
        (): StatusPerbarui => ({ galat: PESAN_KONEKSI_TERPUTUS }),
      );
      if (hasil.berhasil) router.refresh();
      return hasil;
    },
    STATUS_PERBARUI_AWAL,
  );

  if (status === STATUS_DIPESAN || status === STATUS_SELESAI || status === STATUS_DIBATALKAN) return null;

  const berikutnya = statusBerikutnya(status);
  if (!berikutnya) {
    return (
      <p className="text-sm text-slate-700">
        Barang siap diambil. Menunggu Pemesan mengonfirmasi penerimaan (UC-06).
      </p>
    );
  }

  return (
    <form action={aksi} className="space-y-3" noValidate>
      <input type="hidden" name="pesananId" value={pesananId} />
      <input type="hidden" name="dariStatus" value={status} />
      <input type="hidden" name="keStatus" value={berikutnya} />
      {state.galat && <p role="alert" className="text-sm text-red-600">{state.galat}</p>}
      {state.berhasil && <p role="status" className="text-sm text-emerald-700">Status diperbarui menjadi {state.berhasil.statusBaru}.</p>}
      <button type="submit" disabled={sedangKirim} className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
        {sedangKirim ? "Menyimpan..." : `Perbarui ke ${berikutnya}`}
      </button>
    </form>
  );
}
