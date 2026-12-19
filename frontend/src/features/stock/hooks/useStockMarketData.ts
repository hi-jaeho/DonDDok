"use client";

import { useEffect, useState } from "react";
import type { StockSummary } from "../types";

export type MarketDataMetadata = {
  fetchedAt?: string;
  stale?: boolean;
};

export type StockQuote = MarketDataMetadata & {
  price: number;
  changePercent: number | null;
  changeAmount: number | null;
};

export type StockValuation = MarketDataMetadata & {
  marketCapKrw: number | null;
  trailingPe: number | null;
  priceToBook: number | null;
  returnOnEquityPercent: number | null;
  dividendYieldPercent: number | null;
};

type AnalysisSection<T> = MarketDataMetadata & { data: T };

export type StockEstimate = {
  period: string;
  average: number;
  currency: string | null;
  analysts: number | null;
};

export type StockAnalysis = {
  targets: AnalysisSection<{ low: number | null; mean: number | null; high: number | null }> | null;
  recommendations: AnalysisSection<{
    strongBuy: number | null;
    buy: number | null;
    hold: number | null;
    sell: number | null;
    strongSell: number | null;
  }> | null;
  earnings: AnalysisSection<StockEstimate[]> | null;
  revenue: AnalysisSection<StockEstimate[]> | null;
  holders: AnalysisSection<{
    name: string;
    shares: number | null;
    ownershipFraction: number | null;
    reportedOn: string | null;
  }[]> | null;
};

type StockData = {
  quotes: StockQuote;
  valuations: StockValuation;
  analysis: StockAnalysis;
};

export function yahooSymbol(stock: StockSummary) {
  const ticker = stock.ticker.toUpperCase();
  if (stock.country === "KR" && stock.market === "KOSDAQ") return `${ticker}.KQ`;
  if (stock.country === "KR") return `${ticker}.KS`;
  if (stock.country === "JP") return `${ticker}.T`;
  return ticker.replaceAll(".", "-");
}

export function useStockMarketData<Kind extends keyof StockData>(
  stocks: StockSummary[],
  kind: Kind,
  enabled = true,
) {
  type Values = Record<string, StockData[Kind] | null>;

  const searchKey = enabled ? [...new Set(stocks.map(yahooSymbol))].join(",") : "";
  const [result, setResult] = useState<{ key: string; values: Values }>({ key: "", values: {} });

  useEffect(() => {
    if (!searchKey) return;
    const controller = new AbortController();
    const symbols = searchKey.split(",");

    async function load() {
      const values: Values = {};
      for (let index = 0; index < symbols.length; index += 16) {
        const batch = symbols.slice(index, index + 16);
        const query = new URLSearchParams(batch.map((symbol) => ["symbols", symbol]));
        try {
          const response = await fetch(`/api/market-data/${kind}?${query}`, {
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(kind === "quotes" ? 12000 : 25000)]),
          });
          if (!response.ok) throw new Error("시세 조회 실패");
          Object.assign(values, await response.json() as Values);
        } catch {
          if (controller.signal.aborted) return;
          const missing = symbols.slice(index).map((symbol) => [symbol, null]);
          Object.assign(values, Object.fromEntries(missing));
          setResult({ key: searchKey, values: { ...values } });
          return;
        }
        if (controller.signal.aborted) return;
        setResult({ key: searchKey, values: { ...values } });
      }
    }

    void load();
    return () => controller.abort();
  }, [searchKey, kind]);

  return result.key === searchKey ? result.values : {};
}
