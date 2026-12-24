"use client";

import { useActionState } from "react";
import { ajukanPesananAction } from "@/app/slot/actions";
import { STATUS_TITIP_AWAL } from "@/app/slot/status";
import { Kolom } from "@/app/kolom";
import { TITIK_COD } from "@/lib/konstanta";

/** Formulir UC-04: nama barang, deskripsi, estimasi harga, foto JPG, catatan khusus, dan titik COD (FR-03, FR-07). */
export default function FormTitip({ slotId }: { slotId: number }) {
  const [status, aksi, sedangKirim] = useActionState(ajukanPesananAction, STATUS_TITIP_AWAL);
  const nilai = status.nilai;
  const galat = status.galat ?? {};

  return (
    <form action={aksi} encType="multipart/form-data" className="space-y-4" noValidate>
      <input type="hidden" name="slotId" value={slotId} />

      <Kolom label="Nama barang" name="namaBarang" defaultValue={nilai?.namaBarang} galat={galat.namaBarang} />
      <Kolom label="Deskripsi barang" name="deskripsi" defaultValue={nilai?.deskripsi} galat={galat.deskripsi} />
      <Kolom label="Estimasi harga (Rp)" name="estimasiHarga" type="number" min={1} step={1} defaultValue={nilai?.estimasiHarga} galat={galat.estimasiHarga} />

      <div className="space-y-1">
        <label htmlFor="input-foto" className="block text-sm font-medium">Foto referensi (JPG, maksimal 5 MB, opsional)</label>
        <input id="input-foto" type="file" name="foto" accept="image/jpeg" className="w-full text-sm" aria-invalid={galat.foto ? true : undefined} />
        {galat.foto && <p className="text-sm text-red-600">{galat.foto}</p>}
      </div>

      <Kolom label="Catatan khusus (varian atau ukuran, opsional)" name="catatanKhusus" defaultValue={nilai?.catatanKhusus} galat={galat.catatanKhusus} />

      <div className="space-y-1">
        <label htmlFor="input-titikCod" className="block text-sm font-medium">Titik COD kampus</label>
        <select id="input-titikCod" name="titikCod" defaultValue={nilai?.titikCod ?? ""} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2" aria-invalid={galat.titikCod ? true : undefined}>
          <option value="">Pilih titik COD</option>
          {TITIK_COD.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        {galat.titikCod && <p className="text-sm text-red-600">{galat.titikCod}</p>}
      </div>

      {galat.umum && <p role="alert" className="text-sm text-red-600">{galat.umum}</p>}

      <button type="submit" disabled={sedangKirim} className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60">
        {sedangKirim ? "Mengirim..." : "Kirim Pengajuan Titipan"}
      </button>
    </form>
  );
}
