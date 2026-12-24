"use client";

import { useActionState } from "react";
import { konfirmasiAction } from "../actions";
import { STATUS_KONFIRMASI_AWAL } from "../status";
import { Kolom } from "../../kolom";

/** Aksi Penyedia Jasa pada pesanan Dipesan: UC-03 Normal 1, Alt-1, dan Tidak Normal-1. */
export default function PanelPenyedia({ pesananId, status }: { pesananId: number; status: string }) {
  const [state, aksi, sedangKirim] = useActionState(konfirmasiAction, STATUS_KONFIRMASI_AWAL);

  if (status !== "Dipesan") {
    return <p className="text-sm text-slate-700">Pesanan sudah berstatus {status}. Tidak ada aksi konfirmasi.</p>;
  }

  const galat = state.galat ?? {};
  return (
    <form action={aksi} className="space-y-4" noValidate>
      <input type="hidden" name="pesananId" value={pesananId} />
      <Kolom label="Harga aktual (isi jika berbeda dari estimasi)" name="catatan" defaultValue={state.nilai?.catatan} galat={galat.catatan} />
      <Kolom label="Alasan singkat (isi jika barang habis)" name="alasan" defaultValue={state.nilai?.alasan} galat={galat.alasan} />
      {galat.umum && <p role="alert" className="text-sm text-red-600">{galat.umum}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" name="aksi" value="tersedia" disabled={sedangKirim}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
          Konfirmasi Tersedia
        </button>
        <button type="submit" name="aksi" value="harga" disabled={sedangKirim}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-60">
          Kirim Harga Aktual
        </button>
        <button type="submit" name="aksi" value="habis" disabled={sedangKirim}
          className="rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 disabled:opacity-60">
          Barang Habis / Tidak Tersedia
        </button>
      </div>
    </form>
  );
}
