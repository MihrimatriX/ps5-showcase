import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep Next from picking a parent folder with its own lockfile as the workspace root.
  turbopack: { root: __dirname },
  outputFileTracingRoot: __dirname,
};

export default nextConfig;
