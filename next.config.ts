import type { NextConfig } from "next";
import { IMAGE_HOSTS } from "./lib/images.ts";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: IMAGE_HOSTS.map((hostname) => ({ protocol: "https", hostname })),
    // Every width and format of a photo counts against the monthly quota: one width for thumbnails and one for large photos.
    formats: ["image/avif"],
    imageSizes: [],
    deviceSizes: [480, 1080],
    minimumCacheTTL: 31 * 24 * 3600,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
