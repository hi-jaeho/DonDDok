import type { StockSummary } from "./types";

type SearchOptions = {
  autocomplete?: boolean;
  baseUrl?: string;
  signal?: AbortSignal;
};

export async function searchStocks(
  query: string,
  { autocomplete = false, baseUrl = "", signal }: SearchOptions = {},
): Promise<StockSummary[]> {
  const endpoint = autocomplete ? "/api/v1/stocks/autocomplete" : "/api/v1/stocks";
  const url = `${baseUrl}${endpoint}?${new URLSearchParams({ q: query })}`;
  const response = await fetch(url, { cache: "no-store", signal });
  if (!response.ok) throw new Error("종목 검색에 실패했습니다.");
  const body: { data: StockSummary[] } = await response.json();
  return body.data;
}
