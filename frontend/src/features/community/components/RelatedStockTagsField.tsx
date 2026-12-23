import { useState } from "react";
import { useStockSearch } from "@/features/stock/hooks/useStockSearch";
import { LayoutIcon } from "@/shared/components/layout/LayoutIcon";
import type { StockTag } from "../types";
import { field } from "./communityStyles";

export default function RelatedStockTagsField({ tags, onChange }: {
  tags: StockTag[];
  onChange: (tags: StockTag[]) => void;
}) {
  const [query, setQuery] = useState("");
  const limitReached = tags.length >= 3;
  const searchQuery = limitReached ? "" : query.trim();
  const result = useStockSearch(searchQuery);
  const matches = result?.status === "success"
    ? result.stocks.filter((stock) => !tags.some((tag) => tag.stockId === stock.stockId))
    : [];

  return (
    <fieldset className="space-y-2 rounded-xl border border-border bg-surface-subtle p-4">
      <legend className="px-1 text-sm font-semibold">관련 종목 태그</legend>
      <label className="relative block">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-secondary">
          <LayoutIcon name="sell" />
        </span>
        <input type="search" aria-label="관련 종목 검색" className={`${field} pl-10 disabled:opacity-60`}
          autoComplete="off" placeholder="종목명 또는 티커 검색" value={query} disabled={limitReached}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} />
      </label>
      {searchQuery && (
        matches.length > 0 ? (
          <ul aria-label="검색 결과" className="max-h-48 divide-y divide-border overflow-y-auto rounded-lg border border-border bg-surface">
            {matches.map((stock) => (
              <li key={stock.stockId}>
                <button type="button" className="flex w-full flex-wrap items-center gap-2 px-3 py-2 text-left text-sm hover:bg-primary-tint focus-visible:bg-primary-tint"
                  onClick={() => {
                    onChange([...tags, { stockId: stock.stockId, name: stock.nameKo || stock.name, ticker: stock.ticker }]);
                    setQuery("");
                  }}>
                  <span>{stock.nameKo || stock.name}</span>
                  <span className="text-xs text-ink-secondary">{stock.ticker}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p role="status" className="text-xs text-ink-secondary">
            {result?.status === "error" ? "종목 검색에 실패했습니다." : result ? "추가할 수 있는 종목이 없습니다." : "종목을 검색하는 중…"}
          </p>
        )
      )}
      {tags.length > 0 && (
        <ul aria-label="선택한 종목" className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <li key={tag.stockId} className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-primary-tint py-1 pl-3 pr-1.5 text-xs text-primary">
              <span>{tag.name} {tag.ticker}</span>
              <button type="button" aria-label={`${tag.name} 태그 삭제`} className="inline-flex size-6 shrink-0 items-center justify-center rounded-full hover:bg-surface"
                onClick={() => onChange(tags.filter((current) => current.stockId !== tag.stockId))}>
                <LayoutIcon name="close" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p aria-live="polite" className="text-xs tabular-nums text-ink-secondary">{tags.length} / 3개</p>
    </fieldset>
  );
}
