"use client";

import { useActionState } from "react";
import { verifikasiAction } from "../actions";
import { STATUS_VERIFIKASI_AWAL } from "../status";

export default function FormVerifikasi() {
  const [status, aksi, sedangKirim] = useActionState(verifikasiAction, STATUS_VERIFIKASI_AWAL);
  const galat = status.galat?.kodeOtp ?? status.galat?.umum;

  return (
    <form action={aksi} className="space-y-4" noValidate>
      <div className="space-y-1">
        <label htmlFor="input-kodeOtp" className="block text-sm font-medium">Kode OTP</label>
        <input
          id="input-kodeOtp"
          name="kodeOtp"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 tracking-widest"
          aria-invalid={galat ? true : undefined}
        />
        {galat && <p role="alert" className="text-sm text-red-600">{galat}</p>}
      </div>

      <button
        type="submit"
        disabled={sedangKirim}
        className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {sedangKirim ? "Memverifikasi..." : "Verifikasi"}
      </button>
    </form>
  );
}
