"use client";

import { useActionState } from "react";
import KolomForm from "@/app/kolom-form";
import { bukaSlotAction } from "../actions";
import { STATUS_FORM_SLOT_AWAL } from "../status";

export default function FormSlot() {
  const [status, aksi, sedangKirim] = useActionState(bukaSlotAction, STATUS_FORM_SLOT_AWAL);
  const nilai = status.nilai;
  const galat = status.galat ?? {};

  return (
    <form action={aksi} className="space-y-4" noValidate>
      <KolomForm
        label="Kota atau negara tujuan"
        name="tujuan"
        defaultValue={nilai?.tujuan}
        galat={galat.tujuan}
        placeholder="Contoh: Tokyo, Jepang"
        maxLength={100}
      />
      <KolomForm
        label="Batas waktu pemesanan"
        name="batasTutup"
        type="date"
        defaultValue={nilai?.batasTutup}
        galat={galat.batasTutup}
        bantuan="Pemesan masih bisa menitip sampai akhir hari ini."
      />
      <KolomForm
        label="Estimasi tanggal tiba di kampus"
        name="estimasiTiba"
        type="date"
        defaultValue={nilai?.estimasiTiba}
        galat={galat.estimasiTiba}
      />
      <KolomForm
        label="Jumlah kuota maksimal"
        name="kuota"
        inputMode="numeric"
        defaultValue={nilai?.kuota}
        galat={galat.kuota}
        bantuan="Satu pesanan memakai 1 kuota."
      />

      {galat.umum && <p role="alert" className="text-sm text-red-600">{galat.umum}</p>}

      <button
        type="submit"
        disabled={sedangKirim}
        className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {sedangKirim ? "Memublikasikan..." : "Publikasikan Slot"}
      </button>
    </form>
  );
}
