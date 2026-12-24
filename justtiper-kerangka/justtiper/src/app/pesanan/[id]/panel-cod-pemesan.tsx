"use client";

import { useActionState } from "react";
import { ajukanUbahCodAction } from "../actions";
import { STATUS_AKSI_AWAL } from "../status";
import { TITIK_COD } from "@/lib/konstanta";

/** UC-06 Alternatif-1 langkah 1: Pemesan mengajukan perubahan titik COD di area kampus. */
export default function PanelCodPemesan({
  pesananId,
  titikSekarang,
  menunggu,
}: {
  pesananId: number;
  titikSekarang: string;
  menunggu: string | null;
}) {
  const [state, aksi, sedangKirim] = useActionState(ajukanUbahCodAction, STATUS_AKSI_AWAL);
  if (menunggu) {
    return (
      <p className="text-sm text-slate-700">
        Permintaan perubahan titik COD ke <span className="font-medium">{menunggu}</span> sedang menunggu persetujuan Penyedia Jasa.
      </p>
    );
  }
  const pilihan = TITIK_COD.filter((t) => t !== titikSekarang);
  return (
    <form action={aksi} className="space-y-3" noValidate>
      <input type="hidden" name="pesananId" value={pesananId} />
      <div className="space-y-1">
        <label htmlFor="input-titikBaru" className="block text-sm font-medium">Ubah titik COD dari {titikSekarang}</label>
        <select id="input-titikBaru" name="titikBaru" defaultValue="" className="w-full rounded-md border border-slate-300 bg-white px-3 py-2">
          <option value="" disabled>Pilih titik COD baru</option>
          {pilihan.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
      {state.galat && <p role="alert" className="text-sm text-red-600">{state.galat}</p>}
      <button type="submit" disabled={sedangKirim} className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-60">
        {sedangKirim ? "Mengirim..." : "Ajukan Perubahan Titik COD"}
      </button>
    </form>
  );
}
