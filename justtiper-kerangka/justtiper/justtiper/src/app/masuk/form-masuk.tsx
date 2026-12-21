"use client";

import { useActionState } from "react";
import { masukAction } from "./actions";
import { STATUS_MASUK_AWAL } from "./status";
import { Kolom } from "../kolom";

export default function FormMasuk() {
  const [status, aksi, sedangKirim] = useActionState(masukAction, STATUS_MASUK_AWAL);
  const galat = status.galat ?? {};

  return (
    <form action={aksi} className="space-y-4" noValidate>
      <Kolom
        label="Email kampus"
        name="emailKampus"
        type="email"
        autoComplete="email"
        defaultValue={status.nilai?.emailKampus}
        galat={galat.emailKampus}
      />
      {galat.umum && <p role="alert" className="text-sm text-red-600">{galat.umum}</p>}
      <button
        type="submit"
        disabled={sedangKirim}
        className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {sedangKirim ? "Mengirim..." : "Kirim Kode Masuk"}
      </button>
    </form>
  );
}
