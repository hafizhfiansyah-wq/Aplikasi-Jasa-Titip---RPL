"use client";

import { useActionState } from "react";
import { kirimUlasanAction } from "../../actions";
import { STATUS_ULASAN_AWAL } from "../../status";

/** UC-06 Normal 1 langkah 3: Pemesan memilih skor bintang 1 sampai 5 dan menulis ulasan singkat. */
export default function FormUlasan({ pesananId }: { pesananId: number }) {
  const [state, aksi, sedangKirim] = useActionState(kirimUlasanAction, STATUS_ULASAN_AWAL);
  const galat = state.galat ?? {};
  return (
    <form action={aksi} className="space-y-4" noValidate>
      <input type="hidden" name="pesananId" value={pesananId} />
      <div className="space-y-1">
        <label htmlFor="input-bintang" className="block text-sm font-medium">Skor bintang (1 sampai 5)</label>
        <select id="input-bintang" name="bintang" defaultValue={state.nilai?.bintang ?? "5"} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2" aria-invalid={galat.bintang ? true : undefined}>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={String(n)}>{n} bintang</option>
          ))}
        </select>
        {galat.bintang && <p className="text-sm text-red-600">{galat.bintang}</p>}
      </div>
      <div className="space-y-1">
        <label htmlFor="input-teks" className="block text-sm font-medium">Ulasan singkat</label>
        <textarea id="input-teks" name="teks" rows={4} defaultValue={state.nilai?.teks ?? ""} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2" aria-invalid={galat.teks ? true : undefined} />
        {galat.teks && <p className="text-sm text-red-600">{galat.teks}</p>}
      </div>
      {galat.umum && <p role="alert" className="text-sm text-red-600">{galat.umum}</p>}
      <button type="submit" disabled={sedangKirim} className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60">
        {sedangKirim ? "Mengirim..." : "Kirim Ulasan"}
      </button>
    </form>
  );
}
