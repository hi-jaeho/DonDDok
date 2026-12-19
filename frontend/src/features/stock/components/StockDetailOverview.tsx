"use client";

import { stockCountryName } from "../country";
import { useStockMarketData, yahooSymbol } from "../hooks/useStockMarketData";
import type { StockSummary } from "../types";
import { CachedMarketDataNote } from "./CachedMarketDataNote";
import { StockAnalystOverview } from "./StockAnalystOverview";
import { StockPriceChart } from "./StockPriceChart";

const capFormat = new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 2 });
const metricFormat = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });
const signedPercent = new Intl.NumberFormat("ko-KR", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});

export function StockDetailOverview({ stock }: { stock: StockSummary }) {
  const name = stock.nameKo || stock.name;
  const symbol = yahooSymbol(stock);
  const quote = useStockMarketData([stock], "quotes")[symbol];
  const valuation = useStockMarketData([stock], "valuations")[symbol];
  const priceFormat = new Intl.NumberFormat("ko-KR", { style: "currency", currency: stock.currency });
  const signedPrice = new Intl.NumberFormat("ko-KR", {
    style: "currency",
    currency: stock.currency,
    signDisplay: "exceptZero",
  });
  const change = quote?.changePercent;
  const changeColor = change && change > 0 ? "text-danger" : change && change < 0 ? "text-primary" : "text-ink-secondary";

  const metrics = [
    { label: "시가총액", value: valuation?.marketCapKrw, format: capFormat, unit: "원" },
    { label: "PER (주가수익비율)", value: valuation?.trailingPe, format: metricFormat, unit: "배" },
    { label: "PBR (주가순자산비율)", value: valuation?.priceToBook, format: metricFormat, unit: "배" },
    { label: "ROE (자기자본이익률)", value: valuation?.returnOnEquityPercent, format: metricFormat, unit: "%" },
    { label: "배당수익률", value: valuation?.dividendYieldPercent, format: metricFormat, unit: "%" },
  ];

  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-border bg-surface p-5 sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[28px] font-bold tracking-tight">{name}</h1>
            <span className="rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs tabular-nums text-ink-secondary">
              {stock.ticker} · {stockCountryName(stock.country)} · {stock.market}
            </span>
          </div>
          {stock.sector && <p className="mt-1 text-sm text-ink-secondary">{stock.sector}</p>}
        </div>
        <div className="tabular-nums sm:text-right">
          <p className="text-[28px] font-bold tracking-tight">
            {quote ? priceFormat.format(quote.price) : quote === undefined ? "시세 조회 중" : "—"}
          </p>
          {change != null && (
            <p className={`text-sm font-medium ${changeColor}`}>
              {quote?.changeAmount != null && `${signedPrice.format(quote.changeAmount)} (`}
              {signedPercent.format(change / 100)}{quote?.changeAmount != null && ")"} 전일 대비
            </p>
          )}
          <CachedMarketDataNote data={quote} />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <StockPriceChart symbol={symbol} name={name} currency={stock.currency} />
        <section className="rounded-[14px] border border-border bg-surface p-5 sm:p-6 lg:col-span-4">
          <h2 className="text-base font-semibold">주요 투자 지표</h2>
          <dl className="mt-4 divide-y divide-border">
            {metrics.map(({ label, value, format, unit }) => (
              <div key={label} className="flex items-baseline justify-between gap-3 py-3.5">
                <dt className="text-sm text-ink-secondary">{label}</dt>
                <dd className="shrink-0 whitespace-nowrap text-right text-sm font-semibold tabular-nums">
                  {value != null ? `${format.format(value)}${unit}` : valuation === undefined ? "조회 중" : "—"}
                </dd>
              </div>
            ))}
          </dl>
          <CachedMarketDataNote data={valuation} />
        </section>
      </div>
      <StockAnalystOverview stock={stock} />
    </>
  );
}
