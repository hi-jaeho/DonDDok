import type { NextConfig } from "next";

const backendUrl = (
  process.env.BACKEND_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://127.0.0.1:8080"
).replace(/\/+$/, "");

const config: NextConfig = {
  async redirects() {
    return [{ source: "/account", destination: "/settings", permanent: false }];
  },
  async rewrites() {
    return [
      // The browser follows the documented prefix while these controllers use /api.
      ...["auth", "users", "community"].map((resource) => ({
        source: `/api/v1/${resource}/:path*`,
        destination: `${backendUrl}/api/${resource}/:path*`,
      })),
      { source: "/api/v1/:path*", destination: `${backendUrl}/api/v1/:path*` },
    ];
  },
};

export default config;
