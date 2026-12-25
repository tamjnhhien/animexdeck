import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The Docker image runs a self-contained server; `next start` and Vercel use the normal output.
  output: process.env.BUILD_STANDALONE === "true" ? "standalone" : undefined,
  // Import files are posted through a server action; Vercel caps bodies at 4.5 MB.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
