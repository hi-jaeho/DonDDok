"use client";

import type { ReactNode } from "react";
import { Button } from "../Button/Button";

export function EmptyState({
  title = "조회 결과가 없습니다.",
  description = "검색 조건이나 필터를 변경해 주세요.",
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-12 text-center">
      <p className="text-base font-medium text-[var(--color-text)]">{title}</p>
      <p className="mt-1 text-sm text-[var(--color-text-muted)]">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "데이터를 불러오지 못했습니다.",
  description = "일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-red-200 bg-[var(--color-surface)] px-6 py-12 text-center"
      role="alert"
    >
      <p className="text-base font-semibold text-[var(--color-danger)]">{title}</p>
      <p className="mt-1 text-sm text-[var(--color-text-muted)]">{description}</p>
      {onRetry ? (
        <div className="mt-4">
          <Button variant="secondary" onClick={onRetry}>
            다시 시도
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="animate-pulse rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
      <div className="h-4 w-1/3 rounded bg-slate-200" />
      <div className="mt-4 space-y-2.5">
        {Array.from({ length: lines }).map((_, idx) => (
          <div key={idx} className="h-3.5 w-full rounded bg-slate-200" />
        ))}
      </div>
    </div>
  );
}