"use client";

import { useActionState, type ComponentProps } from "react";
import { daftarAction } from "./actions";
import { STATUS_DAFTAR_AWAL } from "./status";

export default function FormDaftar() {
  const [status, aksi, sedangKirim] = useActionState(daftarAction, STATUS_DAFTAR_AWAL);
  const nilai = status.nilai;
  const galat = status.galat ?? {};

  return (
    <form action={aksi} className="space-y-4" noValidate>
      <Kolom label="Nama lengkap" name="namaLengkap" defaultValue={nilai?.namaLengkap} galat={galat.namaLengkap} autoComplete="name" />
      <Kolom label="NIM" name="nim" defaultValue={nilai?.nim} galat={galat.nim} inputMode="numeric" maxLength={9} />
      <Kolom label="Nomor ponsel" name="nomorPonsel" type="tel" defaultValue={nilai?.nomorPonsel} galat={galat.nomorPonsel} autoComplete="tel" />
      <Kolom label="Email kampus" name="emailKampus" type="email" defaultValue={nilai?.emailKampus} galat={galat.emailKampus} autoComplete="email" />

      {galat.umum && (
        <p role="alert" className="text-sm text-red-600">{galat.umum}</p>
      )}

      <button
        type="submit"
        disabled={sedangKirim}
        className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {sedangKirim ? "Mengirim..." : "Daftar"}
      </button>
    </form>
  );
}

type PropsKolom = ComponentProps<"input"> & { label: string; galat?: string };

function Kolom({ label, galat, ...props }: PropsKolom) {
  const id = `input-${props.name}`;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <input
        id={id}
        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2"
        aria-invalid={galat ? true : undefined}
        aria-describedby={galat ? `${id}-galat` : undefined}
        {...props}
      />
      {galat && <p id={`${id}-galat`} className="text-sm text-red-600">{galat}</p>}
    </div>
  );
}
