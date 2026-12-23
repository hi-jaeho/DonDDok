import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const backendUrl = (
  process.env.BACKEND_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://127.0.0.1:8080"
).replace(/\/+$/, "");

const marketDataUrl = process.env.MARKET_DATA_URL ?? "http://127.0.0.1:8000";

const config: NextConfig = {
  output: "standalone",
  async redirects() {
    return [{ source: "/account", destination: "/settings", permanent: false }];
  },
  async rewrites() {
    return [
      { source: "/api/market-data/history/:symbol", destination: `${marketDataUrl}/prices/:symbol` },
      { source: "/api/market-data/income-statement/:symbol", destination: `${marketDataUrl}/prices/income-statement/:symbol` },
      { source: "/api/market-data/:kind(quotes|valuations|analysis)", destination: `${marketDataUrl}/prices/:kind` },
      { source: "/ai/v1/:path*", destination: `${backendUrl}/ai/v1/:path*` },
      // The browser follows the documented prefix while these controllers use /api.
      ...["auth", "users", "community"].map((resource) => ({
        source: `/api/v1/${resource}/:path*`,
        destination: `${backendUrl}/api/${resource}/:path*`,
      })),
      { source: "/api/v1/:path*", destination: `${backendUrl}/api/v1/:path*` },
    ];
  },
};

export default function nextConfig(phase: string): NextConfig {
  return {
    ...config,
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
  };
}
