"use client";

import { useActionState } from "react";
import { verifikasiMasukAction } from "../actions";
import { STATUS_VERIFIKASI_MASUK_AWAL } from "../status";
import { Kolom } from "../../kolom";

export default function FormVerifikasiMasuk() {
  const [status, aksi, sedangKirim] = useActionState(verifikasiMasukAction, STATUS_VERIFIKASI_MASUK_AWAL);
  const galat = status.galat?.kodeOtp ?? status.galat?.umum;

  return (
    <form action={aksi} className="space-y-4" noValidate>
      <Kolom
        label="Kode OTP"
        name="kodeOtp"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        galat={galat}
      />
      <button
        type="submit"
        disabled={sedangKirim}
        className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {sedangKirim ? "Memeriksa..." : "Masuk"}
      </button>
    </form>
  );
}
