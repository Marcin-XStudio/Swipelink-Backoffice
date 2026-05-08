import type { NextConfig } from "next";
import bundleAnalyzer from "@next/bundle-analyzer";

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig: NextConfig = {
  reactStrictMode: false,
  reactCompiler: true,
  // Prisma 7's generated client uses CommonJS `require()` for its runtime
  // helpers; let Next.js leave them as external Node modules at build time
  // instead of trying to bundle them with Turbopack.
  serverExternalPackages: [
    "@prisma/client",
    "@prisma/adapter-pg",
    "@prisma/client-runtime-utils",
  ],
  // cacheComponents disabled: this is an always-authenticated admin tool, every
  // page reads cookies + live DB. The strict-Suspense rule mostly fights us here.
  // Re-enable later if we add cacheable public surfaces.
  allowedDevOrigins: ["127.0.0.1", "*.ngrok-free.app", "*.ngrok.app"],
  modularizeImports: {
    "date-fns": {
      transform: "date-fns/{{member}}",
    },
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "5mb",
      allowedOrigins: [
        "localhost:3000",
        "127.0.0.1:3000",
        "*.ngrok-free.app",
        "*.ngrok.app",
      ],
    },
    staleTimes: {
      dynamic: 60,
      static: 300,
    },
  },
};

export default withBundleAnalyzer(nextConfig);
