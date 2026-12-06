import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // PDF eksporti shriftlarni diskdan o'qiydi — Vercel funksiyasiga qo'shilishi kerak.
  outputFileTracingIncludes: {
    "/api/export/pdf/*": ["./fonts/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
