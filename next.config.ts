import type { NextConfig } from "next";

// Aplikasi ini hampir seluruhnya dinamis (data per pengurus yang login),
// jadi Cache Components tidak dipakai.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: { bodySizeLimit: "6mb" }, // foto nota maks. 5 MB
  },
};

export default nextConfig;
