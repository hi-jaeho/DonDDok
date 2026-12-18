"use client";

import type { MarketDataMetadata } from "../hooks/useStockMarketData";

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Seoul",
});

export function CachedMarketDataNote({ data }: { data?: MarketDataMetadata | null }) {
  if (!data?.stale || !data.fetchedAt) return null;

  return (
    <p className="mt-2 text-xs text-ink-secondary">
      이전 데이터 · <time dateTime={data.fetchedAt}>{dateFormat.format(new Date(data.fetchedAt))}</time> 기준
    </p>
  );
}
