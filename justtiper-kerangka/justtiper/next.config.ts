import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better-sqlite3 adalah modul native; jangan dibundel oleh Next.js.
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
