"use client";

import { useActionState } from "react";
import { masukAction } from "./actions";
import { STATUS_MASUK_AWAL } from "./status";

export default function FormMasuk({ lanjut }: { lanjut: string }) {
  const [status, aksi, sedangKirim] = useActionState(masukAction, STATUS_MASUK_AWAL);

  return (
    <form action={aksi} className="space-y-4" noValidate>
      <input type="hidden" name="lanjut" value={lanjut} />
      <div className="space-y-1">
        <label htmlFor="input-nim" className="block text-sm font-medium">NIM</label>
        <input
          id="input-nim"
          name="nim"
          inputMode="numeric"
          maxLength={9}
          defaultValue={status.nim}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2"
          aria-invalid={status.galat ? true : undefined}
        />
        {status.galat && <p role="alert" className="text-sm text-red-600">{status.galat}</p>}
      </div>
      <button
        type="submit"
        disabled={sedangKirim}
        className="w-full rounded-md bg-slate-900 px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {sedangKirim ? "Masuk..." : "Masuk"}
      </button>
    </form>
  );
}
