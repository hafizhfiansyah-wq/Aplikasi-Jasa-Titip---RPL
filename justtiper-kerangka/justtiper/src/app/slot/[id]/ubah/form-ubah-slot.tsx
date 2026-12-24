"use client";

import { useActionState } from "react";
import { ubahSlotAction } from "@/app/slot/actions";
import { STATUS_UBAH_SLOT_AWAL } from "@/app/slot/status";
import { Kolom } from "@/app/kolom";
import type { SlotAktif } from "@/lib/slot";

export default function FormUbahSlot({ slot }: { slot: SlotAktif }) {
  const [status, aksi, sedangKirim] = useActionState(ubahSlotAction, STATUS_UBAH_SLOT_AWAL);
  const nilai = status.nilai;
  const galat = status.galat ?? {};

  return (
    <form action={aksi} className="space-y-4" noValidate>
      <input type="hidden" name="slotId" value={slot.id} />
      <Kolom
        label="Jumlah kuota (hanya bisa ditambah)"
        name="kuotaMaks"
        type="number"
        min={slot.kuotaMaks}
        step={1}
        defaultValue={nilai?.kuotaMaks ?? String(slot.kuotaMaks)}
        galat={galat.kuotaMaks}
      />
      <Kolom
        label="Batas waktu pemesanan (hanya bisa diperpanjang)"
        name="batasTutup"
        type="date"
        defaultValue={nilai?.batasTutup ?? slot.batasTutup}
        galat={galat.batasTutup}
      />
      {galat.umum && <p role="alert" className="text-sm text-red-600">{galat.umum}</p>}
      <button
        type="submit"
        disabled={sedangKirim}
        className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {sedangKirim ? "Menyimpan..." : "Simpan Perubahan"}
      </button>
    </form>
  );
}
