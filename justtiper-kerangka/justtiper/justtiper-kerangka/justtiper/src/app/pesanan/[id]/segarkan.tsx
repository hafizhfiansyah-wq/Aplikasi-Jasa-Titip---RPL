"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Memuat ulang data setiap 5 detik, agar perubahan status tampil di layar Pemesan (FR-04, AC-03.1). */
export default function Segarkan() {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(id);
  }, [router]);
  return null;
}
