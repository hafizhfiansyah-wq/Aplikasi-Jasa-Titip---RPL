import type { ComponentProps } from "react";

type PropsKolom = ComponentProps<"input"> & { label: string; galat?: string };

/** Kolom formulir dengan label dan pesan galat per kolom (AC-02.2: pesan validasi pada kolom yang tidak sesuai). */
export function Kolom({ label, galat, ...props }: PropsKolom) {
  const id = `input-${props.name ?? label}`;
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
