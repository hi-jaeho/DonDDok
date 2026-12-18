"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { LayoutIcon } from "@/shared/components/layout/LayoutIcon";
import { useStockSearch } from "../hooks/useStockSearch";
import { StockSearchResults } from "./StockSearchResults";

export function StockSearchBox() {
  const pathname = usePathname();
  return <SearchForm key={pathname} />;
}

function SearchForm() {
  const router = useRouter();
  const resultsId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);
  const query = input.trim();
  const resultsUrl = `/stocks?${new URLSearchParams({ q: query })}`;
  const showResults = open && Boolean(query);
  const result = useStockSearch(showResults ? query : "");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query) return;
    setOpen(false);
    router.push(resultsUrl);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.nativeEvent.isComposing || !showResults) return;

    if (event.key === "Escape") {
      event.preventDefault();
      inputRef.current?.focus();
      setOpen(false);
      return;
    }

    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;

    const links = Array.from(resultsRef.current?.querySelectorAll("a") ?? []);
    const focusable = inputRef.current ? [inputRef.current, ...links] : links;
    const current = focusable.findIndex((element) => element === event.target);
    const next = focusable[current + (event.key === "ArrowDown" ? 1 : -1)];
    if (next) {
      event.preventDefault();
      next.focus();
    }
  }

  return (
    <form
      role="search"
      className="relative w-full max-w-md"
      onSubmit={submit}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="relative rounded-[9px] border border-border bg-surface-subtle focus-within:border-primary focus-within:bg-surface focus-within:ring-1 focus-within:ring-primary">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-secondary">
          <LayoutIcon name="search" />
        </span>
        <input
          ref={inputRef}
          type="search"
          aria-label="종목 검색"
          aria-controls={showResults ? resultsId : undefined}
          placeholder="기업명 또는 티커 검색 (예: 삼성전자, NVDA)"
          autoComplete="off"
          maxLength={100}
          className="h-10 w-full rounded-md bg-transparent pl-10 pr-10 text-[13px] outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
          value={input}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setInput(event.target.value);
            setOpen(true);
          }}
        />
        {input && (
          <button
            type="button"
            aria-label="검색어 지우기"
            className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink-secondary hover:bg-primary-tint focus-visible:outline-primary"
            onClick={() => {
              setInput("");
              inputRef.current?.focus();
              setOpen(false);
            }}
          >
            <LayoutIcon name="close" />
          </button>
        )}
      </div>
      {showResults && (
        <div ref={resultsRef} id={resultsId} className="absolute inset-x-0 top-full z-20 mt-1 max-h-80 space-y-1 overflow-auto rounded-md border border-border bg-surface p-1.5 shadow-xl">
          <Link
            href={resultsUrl}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-md bg-primary-tint px-3 py-2 text-sm text-ink hover:text-primary focus-visible:outline-primary"
          >
            <span className="shrink-0 text-primary"><LayoutIcon name="search" /></span>
            <span className="min-w-0 flex-1 break-words">
              <strong>{query}</strong> <span className="text-ink-secondary">· 전체 검색 결과</span>
            </span>
            <kbd className="hidden shrink-0 font-sans text-xs text-primary sm:inline">Enter ↵</kbd>
          </Link>
          {!result ? (
            <p role="status" className="px-3 py-2">검색 중…</p>
          ) : result.status === "error" ? (
            <p role="alert" className="px-3 py-2">종목을 불러오지 못했습니다.</p>
          ) : (
            <StockSearchResults stocks={result.stocks} compact />
          )}
        </div>
      )}
    </form>
  );
}
