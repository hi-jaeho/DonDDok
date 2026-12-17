"use client";

import { useEffect, useState } from "react";
import { searchStocks } from "../api";
import type { StockSummary } from "../types";

type SearchResult =
  | { query: string; status: "success"; stocks: StockSummary[] }
  | { query: string; status: "error" };

export function useStockSearch(query: string) {
  const [result, setResult] = useState<SearchResult>();

  useEffect(() => {
    if (!query) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const stocks = await searchStocks(query, { autocomplete: true, signal: controller.signal });
        if (!controller.signal.aborted) setResult({ query, status: "success", stocks });
      } catch {
        if (!controller.signal.aborted) setResult({ query, status: "error" });
      }
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return query && result?.query === query ? result : undefined;
}
