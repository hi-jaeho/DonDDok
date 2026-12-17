"use client";

import { useEffect, useState } from "react";
import type { MarketDataMetadata } from "../hooks/useStockMarketData";
import { CachedMarketDataNote } from "./CachedMarketDataNote";

const periods = [
  { value: "7d", label: "1주" },
  { value: "1mo", label: "1개월" },
  { value: "3mo", label: "3개월" },
  { value: "1y", label: "1년" },
] as const;

type Period = (typeof periods)[number]["value"];
type ClosingPrice = { date: string; close: number };
type HistoryPayload = MarketDataMetadata & { prices: ClosingPrice[] };
type HistoryResult = { period: Period; data: HistoryPayload | null };

export function StockPriceChart({ symbol, name, currency }: {
  symbol: string;
  name: string;
  currency: string;
}) {
  const [period, setPeriod] = useState<Period>("3mo");
  const [result, setResult] = useState<HistoryResult>();
  const history = result?.period === period ? result.data : undefined;
  const selectedPeriod = periods.find((option) => option.value === period);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/market-data/history/${encodeURIComponent(symbol)}?period=${period}`, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
        });
        if (!response.ok && response.status !== 404) throw new Error("주가 조회 실패");
        const data: HistoryPayload = response.ok ? await response.json() : { prices: [] };
        if (!controller.signal.aborted) setResult({ period, data });
      } catch {
        if (!controller.signal.aborted) setResult({ period, data: null });
      }
    }
    void load();
    return () => controller.abort();
  }, [period, symbol]);

  return (
    <section className="min-w-0 rounded-[14px] border border-border bg-surface p-5 sm:p-6 lg:col-span-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">주가 추이</h2>
          <p className="mt-1 text-xs text-ink-secondary">최근 {selectedPeriod?.label} 일별 종가 · {currency}</p>
        </div>
        <div role="group" aria-label="주가 차트 기간" className="inline-flex rounded-[9px] border border-border bg-surface-subtle p-1">
          {periods.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={period === value}
              onClick={() => {
                if (value === period) return;
                setResult(undefined);
                setPeriod(value);
              }}
              className="whitespace-nowrap rounded-md border border-transparent px-2 py-1 text-xs font-medium text-ink-secondary hover:text-primary focus-visible:outline-primary aria-pressed:border-border aria-pressed:bg-surface aria-pressed:text-primary sm:px-3"
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <div className="mt-4 rounded-[9px] border border-border bg-surface-subtle p-3 sm:p-4">
        {history?.prices.length ? (
          <ClosingPriceLine key={period} prices={history.prices} name={name} currency={currency} />
        ) : (
          <p role={history === null ? "alert" : "status"} className="grid h-52 place-items-center text-sm text-ink-secondary">
            {history === undefined ? "주가를 불러오는 중…" : history === null ? "주가를 불러오지 못했습니다." : "이 기간의 주가 데이터가 없습니다."}
          </p>
        )}
      </div>
      <CachedMarketDataNote data={history} />
    </section>
  );
}

function ClosingPriceLine({ prices, name, currency }: { prices: ClosingPrice[]; name: string; currency: string }) {
  const [activeIndex, setActiveIndex] = useState<number>();
  const count = prices.length;
  const selected = activeIndex ?? count - 1;
  const selectedPrice = prices[selected];
  const closes = prices.map(({ close }) => close);
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const padding = (max - min || max * 0.1 || 1) * 0.12;
  const low = Math.max(0, min - padding);
  const high = max + padding;
  const grid = [0, 0.25, 0.5, 0.75, 1];
  const xAt = (index: number) => count === 1 ? 300 : index / (count - 1) * 600;
  const yAt = (price: number) => (high - price) / (high - low) * 144 + 8;
  const points = prices.map(({ close }, index) => `${xAt(index)},${yAt(close)}`).join(" ");
  const dateIndices = [...new Set([0, Math.round((count - 1) / 3), Math.round((count - 1) * 2 / 3), count - 1])];
  const format = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });

  return (
    <figure aria-label={`${name} 일별 종가`}>
      <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-1 text-xs tabular-nums text-ink-secondary">
        <span>{selectedPrice.date}</span>
        <strong className="text-sm text-ink">{format.format(selectedPrice.close)} {currency}</strong>
      </figcaption>
      <div className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-2">
        <div aria-hidden="true" className="flex flex-col justify-between py-1 text-right text-[10px] tabular-nums text-ink-secondary sm:text-xs">
          {grid.map((level) => <span key={level}>{format.format(high - (high - low) * level)}</span>)}
        </div>
        <svg
          viewBox="0 0 600 160"
          preserveAspectRatio="none"
          className="h-44 w-full touch-pan-y overflow-visible rounded text-primary focus-visible:outline-primary sm:h-48"
          role="img"
          tabIndex={0}
          aria-label={`${name} 종가 차트. 좌우 방향키로 거래일 확인`}
          onKeyDown={(event) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            const step = event.key === "ArrowLeft" ? -1 : 1;
            setActiveIndex((index) => Math.max(0, Math.min(count - 1, (index ?? count - 1) + step)));
          }}
          onPointerMove={(event) => {
            const bounds = event.currentTarget.getBoundingClientRect();
            const position = (event.clientX - bounds.left) / bounds.width;
            setActiveIndex(Math.max(0, Math.min(count - 1, Math.round(position * (count - 1)))));
          }}
          onPointerLeave={() => setActiveIndex(undefined)}
        >
          {grid.map((level) => {
            const y = level * 144 + 8;
            return <line key={level} x1="0" x2="600" y1={y} y2={y} stroke="var(--border)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />;
          })}
          <line x1={xAt(selected)} x2={xAt(selected)} y1="8" y2="152" stroke="currentColor" strokeOpacity="0.25" vectorEffect="non-scaling-stroke" />
          <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <circle cx={xAt(selected)} cy={yAt(selectedPrice.close)} r="3" fill="currentColor" />
        </svg>
        <div aria-hidden="true" className="col-start-2 flex justify-between gap-1 border-t border-border pt-2 text-[10px] tabular-nums text-ink-secondary sm:text-xs">
          {dateIndices.map((index) => <span key={index}>{prices[index].date.slice(5).replace("-", ".")}</span>)}
        </div>
      </div>
    </figure>
  );
}
