import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better-sqlite3 adalah modul native; jangan dibundel oleh Next.js.
  serverExternalPackages: ["better-sqlite3"],
  experimental: {
    serverActions: {
      // Foto referensi maksimal 5 MB (A-50). Batas default server action (1 MB) terlalu kecil.
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;
