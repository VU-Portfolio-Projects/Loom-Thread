import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The parent folder holds other projects' lockfiles; this app is its own root.
  turbopack: { root: process.cwd() },
};
export default config;
