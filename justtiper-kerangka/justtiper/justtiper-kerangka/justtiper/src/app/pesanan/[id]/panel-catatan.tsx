"use client";

import { useActionState } from "react";
import { ubahCatatanAction } from "../actions";
import { STATUS_CATATAN_AWAL } from "../status";

/**
 * UC-04 Alternatif-1: tombol Ubah Catatan membuka kolom catatan khusus.
 * Memakai <details> agar formulir tetap ada di HTML meskipun JavaScript belum dimuat.
 */
export default function PanelCatatan({ pesananId, catatanAwal }: { pesananId: number; catatanAwal: string }) {
  const [state, aksi, sedangKirim] = useActionState(ubahCatatanAction, STATUS_CATATAN_AWAL);
  const galat = state.galat?.umum ?? state.galat?.catatanKhusus;

  return (
    <details className="rounded-lg border border-slate-200 bg-white p-4">
      <summary className="cursor-pointer text-sm font-medium">Ubah Catatan</summary>
      <form action={aksi} className="mt-3 space-y-3" noValidate>
        <input type="hidden" name="pesananId" value={pesananId} />
        <div className="space-y-1">
          <label htmlFor="input-catatanKhusus" className="block text-sm font-medium">Catatan khusus (varian atau ukuran)</label>
          <textarea id="input-catatanKhusus" name="catatanKhusus" rows={3} defaultValue={state.nilai?.catatanKhusus ?? catatanAwal}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2" />
          {galat && <p role="alert" className="text-sm text-red-600">{galat}</p>}
        </div>
        <button type="submit" disabled={sedangKirim} className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
          {sedangKirim ? "Menyimpan..." : "Simpan Catatan"}
        </button>
      </form>
    </details>
  );
}
