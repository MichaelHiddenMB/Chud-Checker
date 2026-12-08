import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the project root (a stray lockfile in a parent directory confuses inference).
  outputFileTracingRoot: __dirname,
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
