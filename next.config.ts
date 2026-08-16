import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keep HMR output separate from production builds. Sharing `.next` lets a
  // concurrent build invalidate the dev server's CSS and JS asset manifest.
  distDir: isDevelopment ? ".next-dev" : ".next",
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
