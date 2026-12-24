"use client";

import { useActionState } from "react";
import { putusUbahCodAction } from "../actions";
import { STATUS_AKSI_AWAL } from "../status";

/** UC-06 Alternatif-1 langkah 3: Penyedia Jasa menyetujui atau menolak perubahan titik COD. */
export default function PanelCodPenyedia({ pesananId, titikLama, titikBaru }: { pesananId: number; titikLama: string; titikBaru: string }) {
  const [state, aksi, sedangKirim] = useActionState(putusUbahCodAction, STATUS_AKSI_AWAL);
  return (
    <form action={aksi} className="space-y-3" noValidate>
      <input type="hidden" name="pesananId" value={pesananId} />
      <p className="text-sm text-slate-700">
        Pemesan meminta titik COD diubah dari <span className="font-medium">{titikLama}</span> ke <span className="font-medium">{titikBaru}</span>.
      </p>
      {state.galat && <p role="alert" className="text-sm text-red-600">{state.galat}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" name="aksi" value="setujui" disabled={sedangKirim} className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
          Setujui Perubahan COD
        </button>
        <button type="submit" name="aksi" value="tolak" disabled={sedangKirim} className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-60">
          Tolak Perubahan COD
        </button>
      </div>
    </form>
  );
}
