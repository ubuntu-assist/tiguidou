import type { NextConfig } from "next";

const config: NextConfig = {
  // Workspace packages ship TypeScript sources.
  transpilePackages: [
    "@tiguidou/ui",
    "@tiguidou/domain",
    "@tiguidou/config",
    "@tiguidou/exam-specs",
    "@tiguidou/test-support",
  ],
  poweredByHeader: false,
  reactStrictMode: true,
};

export default config;
