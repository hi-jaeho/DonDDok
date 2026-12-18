import type { NextConfig } from "next";

const backendUrl = process.env.BACKEND_URL ?? "http://127.0.0.1:8080";

const marketDataUrl = process.env.MARKET_DATA_URL ?? "http://127.0.0.1:8000";

const config: NextConfig = {
  async redirects() {
    return [{ source: "/account", destination: "/settings", permanent: false }];
  },
  async rewrites() {
    return [
      { source: "/api/market-data/history/:symbol", destination: `${marketDataUrl}/prices/:symbol` },
      { source: "/api/market-data/:kind(quotes|valuations)", destination: `${marketDataUrl}/prices/:kind` },
      { source: "/ai/v1/:path*", destination: `${backendUrl}/ai/v1/:path*` },
      { source: "/api/v1/:path*", destination: `${backendUrl}/api/v1/:path*` },
    ];
  },
};

export default config;
