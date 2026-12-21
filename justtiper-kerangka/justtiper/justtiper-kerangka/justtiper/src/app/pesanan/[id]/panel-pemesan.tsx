"use client";

import { useActionState } from "react";
import { setujuiHargaAction } from "../actions";
import { STATUS_SETUJUI_AWAL } from "../status";

/** Persetujuan harga oleh Pemesan (UC-03 Alt-1 langkah 3). Hanya tampil jika ada penyesuaian harga yang menunggu. */
export default function PanelPemesan({ pesananId, catatanKonfirmasi }: { pesananId: number; catatanKonfirmasi: string }) {
  const [state, aksi, sedangKirim] = useActionState(setujuiHargaAction, STATUS_SETUJUI_AWAL);
  return (
    <form action={aksi} className="space-y-3">
      <input type="hidden" name="pesananId" value={pesananId} />
      <p className="text-sm text-slate-700">
        Penyedia Jasa mengusulkan harga aktual: <span className="font-medium">{catatanKonfirmasi}</span>.
      </p>
      {state.galat?.umum && <p role="alert" className="text-sm text-red-600">{state.galat.umum}</p>}
      <button type="submit" disabled={sedangKirim}
        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
        Setujui Harga
      </button>
    </form>
  );
}
