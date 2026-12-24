"use client";

import { useActionState } from "react";
import { konfirmasiTerimaAction } from "../actions";
import { STATUS_AKSI_AWAL } from "../status";

/** UC-06 Normal 1 langkah 1: Pemesan menekan Konfirmasi Terima Barang setelah memeriksa barang di COD. */
export default function PanelTerima({ pesananId }: { pesananId: number }) {
  const [state, aksi, sedangKirim] = useActionState(konfirmasiTerimaAction, STATUS_AKSI_AWAL);
  return (
    <form action={aksi} className="space-y-3" noValidate>
      <input type="hidden" name="pesananId" value={pesananId} />
      <p className="text-sm text-slate-700">Periksa barang di titik COD, lalu konfirmasi penerimaan.</p>
      {state.galat && <p role="alert" className="text-sm text-red-600">{state.galat}</p>}
      <button type="submit" disabled={sedangKirim} className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
        {sedangKirim ? "Menyimpan..." : "Konfirmasi Terima Barang"}
      </button>
    </form>
  );
}
