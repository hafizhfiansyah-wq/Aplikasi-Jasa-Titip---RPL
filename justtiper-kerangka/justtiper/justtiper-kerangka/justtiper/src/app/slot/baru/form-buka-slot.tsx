"use client";

import { useActionState } from "react";
import { bukaSlotAction } from "../actions";
import { STATUS_SLOT_AWAL } from "../status";
import { Kolom } from "../../kolom";

export default function FormBukaSlot() {
  const [status, aksi, sedangKirim] = useActionState(bukaSlotAction, STATUS_SLOT_AWAL);
  const nilai = status.nilai;
  const galat = status.galat ?? {};

  return (
    <form action={aksi} className="space-y-4" noValidate>
      <Kolom label="Kota atau negara tujuan" name="tujuan" defaultValue={nilai?.tujuan} galat={galat.tujuan} />
      <Kolom label="Batas waktu pemesanan (tanggal tutup slot)" name="batasTutup" type="date" defaultValue={nilai?.batasTutup} galat={galat.batasTutup} />
      <Kolom label="Estimasi tanggal tiba di kampus" name="estimasiTiba" type="date" defaultValue={nilai?.estimasiTiba} galat={galat.estimasiTiba} />
      <Kolom label="Jumlah kuota maksimal" name="kuotaMaks" type="number" min={1} step={1} defaultValue={nilai?.kuotaMaks} galat={galat.kuotaMaks} />
      {galat.umum && <p role="alert" className="text-sm text-red-600">{galat.umum}</p>}
      <button
        type="submit"
        disabled={sedangKirim}
        className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {sedangKirim ? "Menyimpan..." : "Publikasikan Slot"}
      </button>
    </form>
  );
}
