import { searchStocks } from "../api";
import { StockSearchResults } from "./StockSearchResults";

export default async function StockSearchPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";

  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">종목 탐색</h1>
        {query && query.length <= 100 && (
          <p className="break-words text-sm text-ink-secondary">‘{query}’ 검색 결과</p>
        )}
      </header>
      {query.length > 100 ? (
        <p role="alert" className="rounded-lg border border-border px-4 py-6 text-sm text-ink-secondary">
          검색어는 100자까지 입력할 수 있습니다.
        </p>
      ) : (
        <Results query={query} />
      )}
    </section>
  );
}

async function Results({ query }: { query: string }) {
  const baseUrl = process.env.BACKEND_URL ?? "http://127.0.0.1:8080";
  const stocks = await searchStocks(query, { baseUrl }).catch(() => null);

  if (!stocks) {
    return (
      <p role="alert" className="rounded-lg border border-border bg-surface px-4 py-6 text-sm text-ink-secondary">
        종목을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
      </p>
    );
  }

  return <StockSearchResults key={query} stocks={stocks} />;
}
