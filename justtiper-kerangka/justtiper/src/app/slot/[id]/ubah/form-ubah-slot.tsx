"use client";

import { useActionState } from "react";
import KolomForm from "@/app/kolom-form";
import { ubahSlotAction } from "../../actions";
import { STATUS_UBAH_SLOT_AWAL } from "../../status";

type Props = {
  slotId: number;
  tujuan: string;
  estimasiTiba: string;
  estimasiTibaTeks: string;
  batasTutup: string;
  kuotaMaks: number;
  sisaKuota: number;
};

export default function FormUbahSlot(p: Props) {
  const [status, aksi, sedangKirim] = useActionState(ubahSlotAction.bind(null, p.slotId), STATUS_UBAH_SLOT_AWAL);
  const galat = status.galat ?? {};

  return (
    <form action={aksi} className="space-y-4" noValidate>
      <KolomForm label="Tujuan" name="tujuanTampil" value={p.tujuan} disabled readOnly />
      <KolomForm label="Estimasi tanggal tiba" name="estimasiTibaTampil" value={p.estimasiTibaTeks} disabled readOnly />
      <KolomForm
        label="Batas waktu pemesanan"
        name="batasTutup"
        type="date"
        defaultValue={status.nilai?.batasTutup ?? p.batasTutup}
        galat={galat.batasTutup}
        bantuan={`Hanya bisa diperpanjang, paling lambat ${p.estimasiTibaTeks}.`}
      />
      <KolomForm
        label="Jumlah kuota maksimal"
        name="kuota"
        inputMode="numeric"
        defaultValue={status.nilai?.kuota ?? String(p.kuotaMaks)}
        galat={galat.kuota}
        bantuan={`Hanya bisa ditambah. Kuota saat ini ${p.kuotaMaks}, sisa ${p.sisaKuota}.`}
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
