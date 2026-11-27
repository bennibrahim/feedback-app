import type { NextConfig } from "next";

// The dev server only accepts requests from "localhost" by default. A phone on
// the same Wi-Fi uses the laptop's network address instead, so we also allow
// the address in APP_URL (the one the QR codes point to). One setting drives both.
// This only affects the dev server; production ignores allowedDevOrigins.
const appUrl = process.env.APP_URL;
const devOrigins =
  appUrl && URL.canParse(appUrl) ? [new URL(appUrl).hostname] : [];

const nextConfig: NextConfig = {
  allowedDevOrigins: devOrigins,
  cacheComponents: true,
  partialPrefetching: true,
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
