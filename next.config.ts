import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Photos ship from /public/media as plain <img>; Workers has no built-in image optimiser.
  images: { unoptimized: true },
  // One address: www.merowen.com goes to merowen.com.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.merowen.com" }],
        destination: "https://merowen.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

initOpenNextCloudflareForDev();
