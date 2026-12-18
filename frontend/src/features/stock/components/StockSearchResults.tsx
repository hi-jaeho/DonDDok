"use client";

import Link from "next/link";
import { useState } from "react";
import { useStockMarketData, yahooSymbol, type StockQuote } from "../hooks/useStockMarketData";
import { stockCountryName } from "../country";
import type { StockSummary } from "../types";

const marketCapFormat = new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 2 });
const countryFilters = ["", "KR", "US", "JP"] as const;
const perFormat = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });

export function StockSearchResults({ stocks, compact = false }: {
  stocks: StockSummary[];
  compact?: boolean;
}) {
  const quotes = useStockMarketData(stocks, "quotes");
  const valuations = useStockMarketData(stocks, "valuations", !compact);
  const [country, setCountry] = useState<(typeof countryFilters)[number]>("");
  const [marketCapOrder, setMarketCapOrder] = useState<"descending" | "ascending">("descending");

  if (compact && !stocks.length) {
    return <p role="status" className="px-4 py-6 text-sm text-ink-secondary">검색 결과가 없습니다.</p>;
  }

  if (compact) {
    return (
      <ul aria-label="종목 검색 결과" className="space-y-1">
        {stocks.map((stock) => {
          const name = stock.nameKo || stock.name;
          return (
            <li key={stock.stockId}>
              <Link
                href={`/stocks/${stock.stockId}`}
                className="group flex items-center gap-3 rounded-md px-3 py-2 text-ink hover:bg-surface-subtle focus-visible:bg-primary-tint"
              >
                <StockMark name={name} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{name}</p>
                  <p className="text-xs tabular-nums text-ink-secondary">{stock.ticker} · {stockCountryName(stock.country)}</p>
                </div>
                <div className="ml-auto shrink-0 text-right">
                  <QuotePrice quote={quotes[yahooSymbol(stock)]} currency={stock.currency} />
                  <QuoteChange quote={quotes[yahooSymbol(stock)]} />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  const rankedStocks = stocks.filter((stock) => !country || stock.country === country).sort((left, right) => {
    const leftCap = valuations[yahooSymbol(left)]?.marketCapKrw;
    const rightCap = valuations[yahooSymbol(right)]?.marketCapKrw;
    if (leftCap == null) return rightCap == null ? 0 : 1;
    if (rightCap == null) return -1;
    return marketCapOrder === "descending" ? rightCap - leftCap : leftCap - rightCap;
  });

  return (
    <section aria-label="종목 목록" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-border bg-surface px-3 py-3 sm:px-4">
        <div role="group" aria-label="국가 필터" className="inline-flex rounded-[9px] border border-border bg-surface-subtle p-1">
          {countryFilters.map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={country === code}
              onClick={() => setCountry(code)}
              className="min-w-12 rounded-md border border-transparent px-2 py-1.5 text-sm text-ink-secondary hover:text-primary focus-visible:outline-primary aria-pressed:border-border aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:text-primary"
            >
              {code ? stockCountryName(code) : "전체"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <p aria-live="polite" className="whitespace-nowrap text-xs tabular-nums text-ink-secondary">
            {country ? stockCountryName(country) : "전체"} {rankedStocks.length.toLocaleString("ko-KR")}개 종목
          </p>
          <button
            type="button"
            aria-label={`시가총액 순, ${marketCapOrder === "descending" ? "큰 순서" : "작은 순서"}`}
            onClick={() => setMarketCapOrder((order) => order === "descending" ? "ascending" : "descending")}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-ink hover:border-primary hover:text-primary focus-visible:outline-primary"
          >
            <span aria-hidden="true" className="grid gap-[2px] text-primary">
              <span className={`h-px bg-current ${marketCapOrder === "descending" ? "w-3" : "w-1"}`} />
              <span className="h-px w-2 bg-current" />
              <span className={`h-px bg-current ${marketCapOrder === "descending" ? "w-1" : "w-3"}`} />
            </span>
            시가총액 순
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-[14px] border border-border bg-surface">
        {rankedStocks.length ? (
          <table className="w-full text-left text-sm">
            <caption className="sr-only">종목 검색 결과</caption>
            <thead className="border-b border-border bg-surface-subtle text-xs text-ink-secondary">
              <tr className="whitespace-nowrap">
                <th scope="col" className="px-4 py-3 font-medium sm:px-6">종목명 / 티커</th>
                <th scope="col" className="px-3 py-3 font-medium">업종</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">현재가</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">등락률</th>
                <th scope="col" aria-sort={marketCapOrder} className="px-3 py-3 text-right font-medium">시가총액 (원)</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">PER</th>
                <th scope="col" className="px-3 py-3 text-right font-medium sm:pr-6">상세</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rankedStocks.map((stock) => {
                const name = stock.nameKo || stock.name;
                const symbol = yahooSymbol(stock);
                const valuation = valuations[symbol];
                const marketCap = valuation?.marketCapKrw;
                const trailingPe = valuation?.trailingPe;
                const missing = valuation === undefined ? "조회 중" : "—";
      
                return (
                  <tr key={stock.stockId} className="group hover:bg-surface-subtle focus-within:bg-surface-subtle">
                    <td className="px-4 py-3 sm:px-6">
                      <div className="flex min-w-32 items-center gap-3">
                        <StockMark name={name} />
                        <div className="min-w-0">
                          <Link
                            href={`/stocks/${stock.stockId}`}
                            className="rounded break-words font-semibold text-ink hover:text-primary hover:underline focus-visible:outline-primary"
                          >
                            {name}
                          </Link>
                          <p className="mt-0.5 text-xs tabular-nums text-ink-secondary">{stock.ticker} · {stockCountryName(stock.country)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-ink-secondary">{stock.sector || "—"}</td>
                    <td className="px-3 py-3 text-right"><QuotePrice quote={quotes[symbol]} currency={stock.currency} /></td>
                    <td className="px-3 py-3 text-right"><QuoteChange quote={quotes[symbol]} /></td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                      {marketCap == null ? missing : marketCapFormat.format(marketCap)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                      {trailingPe == null ? missing : `${perFormat.format(trailingPe)}배`}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right sm:pr-6">
                      <Link href={`/stocks/${stock.stockId}`} aria-label={`${name} 상세 보기`} className="rounded text-sm font-medium text-primary hover:underline focus-visible:outline-primary">
                        보기 <span aria-hidden="true">›</span>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p role="status" className="px-4 py-6 text-sm text-ink-secondary">표시할 종목이 없습니다.</p>
        )}
      </div>
    </section>
  );
}

function QuotePrice({ quote, currency }: { quote?: StockQuote | null; currency: string }) {
  if (!quote) return <span className="text-xs text-ink-secondary">{quote === null ? "—" : "조회 중"}</span>;
  const price = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 }).format(quote.price);
  return <span className="whitespace-nowrap text-sm font-semibold tabular-nums">{price} {currency}</span>;
}

function QuoteChange({ quote }: { quote?: StockQuote | null }) {
  const change = quote?.changePercent;
  if (change == null) return <span className="block text-xs text-ink-secondary">—</span>;
  const formatted = new Intl.NumberFormat("ko-KR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    signDisplay: "exceptZero",
  }).format(change);
  const color = change > 0 ? "text-danger" : change < 0 ? "text-primary" : "text-ink-secondary";
  return <span className={`block whitespace-nowrap text-xs font-medium tabular-nums ${color}`}>{formatted}%</span>;
}

function StockMark({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-surface-subtle text-xs font-semibold text-primary group-hover:border-transparent group-hover:bg-primary-tint group-focus-within:bg-primary-tint"
    >
      {Array.from(name)[0]}
    </span>
  );
}
