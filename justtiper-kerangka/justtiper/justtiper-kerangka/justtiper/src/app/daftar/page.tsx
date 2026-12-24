import FormDaftar from "./form-daftar";

export default function HalamanDaftar() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 px-6 py-12">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Daftar Akun Baru</h1>
        <p className="text-sm text-slate-600">
          Gunakan NIM dan email resmi kampus (@student.universitaspertamina.ac.id). Kode verifikasi akan dikirim ke email tersebut.
        </p>
      </div>
      <FormDaftar />
    </main>
  );
}
