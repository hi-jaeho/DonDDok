"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

export type StockTagItem = {
  code: string;
  name: string;
  market?: string;
};

const DEFAULT_STOCKS: StockTagItem[] = [
  { code: "005930", name: "삼성전자", market: "KOSPI" },
  { code: "000660", name: "SK하이닉스", market: "KOSPI" },
  { code: "035420", name: "NAVER", market: "KOSPI" },
  { code: "035720", name: "카카오", market: "KOSPI" },
  { code: "006400", name: "삼성SDI", market: "KOSPI" },
  { code: "207940", name: "삼성바이오로직스", market: "KOSPI" },
  { code: "005380", name: "현대차", market: "KOSPI" },
  { code: "000270", name: "기아", market: "KOSPI" },
  { code: "068270", name: "셀트리온", market: "KOSPI" },
  { code: "051910", name: "LG화학", market: "KOSPI" },
  { code: "373220", name: "LG에너지솔루션", market: "KOSPI" },
  { code: "012330", name: "현대모비스", market: "KOSPI" },
  { code: "028260", name: "삼성물산", market: "KOSPI" },
  { code: "032830", name: "삼성생명", market: "KOSPI" },
  { code: "247540", name: "에코프로비엠", market: "KOSDAQ" },
  { code: "086520", name: "에코프로", market: "KOSDAQ" },
];

type StockTagSelectorProps = {
  selected: StockTagItem[];
  onChange: (next: StockTagItem[]) => void;
  maxCount?: number;
  searchStocks?: (query: string) => Promise<StockTagItem[]>;
};

export function StockTagSelector({
  selected,
  onChange,
  maxCount = 3,
  searchStocks,
}: StockTagSelectorProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [remoteResults, setRemoteResults] = useState<StockTagItem[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const isMaxReached = selected.length >= maxCount;

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();

    if (!searchStocks) {
      setRemoteResults([]);
      return;
    }

    if (!trimmed) {
      setRemoteResults([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const list = await searchStocks(trimmed);
        if (!cancelled) setRemoteResults(list);
      } catch {
        if (!cancelled) setRemoteResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, searchStocks]);

  const candidates = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const base = searchStocks ? remoteResults : DEFAULT_STOCKS;

    const filtered = !trimmed
      ? base
      : base.filter(
          (item) =>
            item.name.toLowerCase().includes(trimmed) ||
            item.code.toLowerCase().includes(trimmed)
        );

    const selectedCodes = new Set(selected.map((s) => s.code));
    return filtered.filter((item) => !selectedCodes.has(item.code)).slice(0, 8);
  }, [query, searchStocks, remoteResults, selected]);

  function handleSelect(item: StockTagItem) {
    if (isMaxReached) return;
    if (selected.some((s) => s.code === item.code)) return;
    onChange([...selected, item]);
    setQuery("");
    setOpen(false);
  }

  function handleRemove(code: string) {
    onChange(selected.filter((s) => s.code !== code));
  }

  return (
    <div ref={containerRef} className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-medium text-slate-700">
          관련 종목 태그{" "}
          <span className="text-slate-400">
            (최대 {maxCount}개 · {selected.length}/{maxCount})
          </span>
        </div>
      </div>

      {/* 선택된 종목 칩 */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((item) => (
            <span
              key={item.code}
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700"
            >
              <span>{item.name}</span>
              <span className="text-[11px] text-blue-500">{item.code}</span>
              <button
                type="button"
                onClick={() => handleRemove(item.code)}
                aria-label={`${item.name} 태그 삭제`}
                className="ml-0.5 rounded-full px-1 text-blue-600 hover:bg-blue-100"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {/* 검색 입력 + 드롭다운 */}
      <div className="relative">
        <input
          type="text"
          value={query}
          disabled={isMaxReached}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={
            isMaxReached
              ? `최대 ${maxCount}개까지 선택할 수 있습니다.`
              : "종목명 또는 코드 검색 (예: 삼성, 005930)"
          }
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400"
        />

        {open && !isMaxReached && (
          <div className="absolute z-30 mt-1.5 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
            {loading ? (
              <div className="px-3.5 py-2.5 text-xs text-slate-500">검색 중...</div>
            ) : candidates.length === 0 ? (
              <div className="px-3.5 py-2.5 text-xs text-slate-500">
                일치하는 종목이 없습니다.
              </div>
            ) : (
              candidates.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleSelect(item)}
                  className="flex w-full items-center justify-between px-3.5 py-2 text-left text-sm hover:bg-slate-50"
                >
                  <span className="font-medium text-slate-900">{item.name}</span>
                  <span className="flex items-center gap-2 text-xs text-slate-500">
                    {item.market && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px]">
                        {item.market}
                      </span>
                    )}
                    <span>{item.code}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}