"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Memuat ulang data halaman secara berkala agar perubahan status dari pihak lain tampil
 * dalam batas 5 detik (FR-04, NFR-03). Interval 3 detik ditambah waktu render. Berhenti saat
 * tab tersembunyi dan memuat ulang segera saat tab dibuka kembali (A-47).
 */
export default function PembaruOtomatis({ intervalMs = 3000 }: { intervalMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    const segarkan = () => {
      if (!document.hidden) router.refresh();
    };
    const timer = setInterval(segarkan, intervalMs);
    document.addEventListener("visibilitychange", segarkan);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", segarkan);
    };
  }, [router, intervalMs]);

  return null;
}
