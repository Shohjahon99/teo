import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Qidiruv tizimi bitta manzilni ko'rsin: www asosiy domenga o'tadi.
  redirects: async () => [
    {
      source: "/:path*",
      has: [{ type: "host", value: "www.teoai.uz" }],
      destination: "https://teoai.uz/:path*",
      permanent: true,
    },
  ],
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
