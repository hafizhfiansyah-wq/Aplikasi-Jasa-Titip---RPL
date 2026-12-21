"use client";

import { useActionState } from "react";
import KolomForm from "@/app/kolom-form";
import { barangHabisAction, konfirmasiTersediaAction, setujuiHargaAction } from "../actions";
import { STATUS_FORM_PESANAN_AWAL } from "../status";

export function FormKonfirmasiTersedia({ kode }: { kode: string }) {
  const [status, aksi, sedangKirim] = useActionState(
    konfirmasiTersediaAction.bind(null, kode),
    STATUS_FORM_PESANAN_AWAL,
  );
  const galat = status.galat ?? {};

  return (
    <form action={aksi} className="space-y-3" noValidate>
      <KolomForm
        label="Catatan konfirmasi (opsional)"
        name="catatan"
        defaultValue={status.nilai}
        galat={galat.catatan}
        maxLength={300}
        placeholder="Contoh: harga aktual di toko Rp130.000"
        bantuan="Isi hanya jika harga di toko berbeda dari estimasi. Pemesan harus menyetujuinya sebelum status menjadi Stok Tersedia."
      />
      {galat.umum && <p role="alert" className="text-sm text-red-600">{galat.umum}</p>}
      <button
        type="submit"
        disabled={sedangKirim}
        className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {sedangKirim ? "Menyimpan..." : "Konfirmasi Tersedia"}
      </button>
    </form>
  );
}

export function FormBarangHabis({ kode }: { kode: string }) {
  const [status, aksi, sedangKirim] = useActionState(barangHabisAction.bind(null, kode), STATUS_FORM_PESANAN_AWAL);
  const galat = status.galat ?? {};

  return (
    <form action={aksi} className="space-y-3" noValidate>
      <KolomForm
        label="Alasan barang habis"
        name="alasan"
        defaultValue={status.nilai}
        galat={galat.alasan}
        maxLength={200}
        placeholder="Contoh: stok di toko kosong"
      />
      {galat.umum && <p role="alert" className="text-sm text-red-600">{galat.umum}</p>}
      <button
        type="submit"
        disabled={sedangKirim}
        className="w-full rounded-md border border-red-600 px-4 py-2 font-medium text-red-700 disabled:opacity-60"
      >
        {sedangKirim ? "Menyimpan..." : "Barang Habis / Tidak Tersedia"}
      </button>
    </form>
  );
}

export function FormSetujuiHarga({ kode }: { kode: string }) {
  const [status, aksi, sedangKirim] = useActionState(
    setujuiHargaAction.bind(null, kode),
    STATUS_FORM_PESANAN_AWAL,
  );

  return (
    <form action={aksi} className="space-y-3">
      {status.galat?.umum && <p role="alert" className="text-sm text-red-600">{status.galat.umum}</p>}
      <button
        type="submit"
        disabled={sedangKirim}
        className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {sedangKirim ? "Menyimpan..." : "Setujui Harga"}
      </button>
    </form>
  );
}
