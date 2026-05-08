import type { NextConfig } from "next";
import bundleAnalyzer from "@next/bundle-analyzer";

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig: NextConfig = {
  reactStrictMode: false,
  reactCompiler: true,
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
