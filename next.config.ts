import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    // En Cloudflare Workers la optimización de imágenes de Next necesita Cloudflare Images.
    // Servimos las imágenes tal cual desde /public, que ya están optimizadas.
    unoptimized: true,
  },
};

export default nextConfig;

// Permite usar bindings de Cloudflare (getCloudflareContext) en `next dev`
initOpenNextCloudflareForDev();
