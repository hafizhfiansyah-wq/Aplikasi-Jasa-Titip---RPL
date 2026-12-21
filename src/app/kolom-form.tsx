import type { ComponentProps } from "react";

type PropsKolom = ComponentProps<"input"> & { label: string; galat?: string; bantuan?: string };

/** Kolom formulir dengan label, pesan galat per kolom, dan atribut aksesibilitas. */
export default function KolomForm({ label, galat, bantuan, ...props }: PropsKolom) {
  const id = `input-${props.name}`;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <input
        id={id}
        className={`w-full rounded-md border bg-white px-3 py-2 ${
          galat ? "border-red-500 ring-1 ring-red-500" : "border-slate-300"
        } disabled:bg-slate-100 disabled:text-slate-500`}
        aria-invalid={galat ? true : undefined}
        aria-describedby={galat ? `${id}-galat` : bantuan ? `${id}-bantuan` : undefined}
        {...props}
      />
      {bantuan && !galat && <p id={`${id}-bantuan`} className="text-xs text-slate-500">{bantuan}</p>}
      {galat && <p id={`${id}-galat`} className="text-sm text-red-600">{galat}</p>}
    </div>
  );
}
