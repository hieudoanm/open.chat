import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";
const internalHost = process.env.TAURI_DEV_HOST ?? "localhost";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  assetPrefix: isProduction ? undefined : `http://${internalHost}:3300`,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
