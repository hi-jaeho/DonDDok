"use client";

import { useEffect, useState } from "react";
import type { StockSummary } from "../types";

type AiAnalysis = {
  stockId: number;
  periodEnd: string;
  generatedAt: string | null;
  summary: string;
  summaryStatus: string | null;
  profitabilityStatus: string | null;
  profitability: string;
  growthStatus: string | null;
  growth: string;
  riskStatus: string | null;
  risks: string;
  strengths: string;
  checkpoints: string[];
  sources: string[];
};

const trendLabels: Record<string, { label: string; className: string }> = {
  IMPROVING: { label: "개선", className: "bg-success-tint text-success" },
  STABLE: { label: "유지", className: "bg-surface-subtle text-ink-secondary" },
  WEAKENING: { label: "악화", className: "bg-danger-tint text-danger" },
};
const riskLabels: Record<string, { label: string; className: string }> = {
  LOW: { label: "위험 낮음", className: "bg-success-tint text-success" },
  MEDIUM: { label: "위험 보통", className: "bg-surface-subtle text-ink-secondary" },
  HIGH: { label: "위험 높음", className: "bg-danger-tint text-danger" },
};
const summaryLabels: Record<string, { label: string; className: string }> = {
  POSITIVE: { label: "긍정적", className: "bg-success-tint text-success" },
  NEUTRAL: { label: "중립", className: "bg-surface-subtle text-ink-secondary" },
  CAUTIOUS: { label: "부정적", className: "bg-danger-tint text-danger" },
};

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeZone: "Asia/Seoul",
});

function StatusBadge({ status, labels }: {
  status: string | null;
  labels: Record<string, { label: string; className: string }>;
}) {
  const entry = status ? labels[status] : undefined;
  if (!entry) return null;
  return (
    <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium leading-5 ${entry.className}`}>
      {entry.label}
    </span>
  );
}

function AnalysisBox({ title, status, labels, text, warning = false }: {
  title: string;
  status: string | null;
  labels: Record<string, { label: string; className: string }>;
  text: string;
  warning?: boolean;
}) {
  return (
    <div className={`rounded-[9px] border border-border p-3 ${warning ? "bg-danger-tint/50" : "bg-surface-subtle"}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-medium text-ink-secondary">{title}</h3>
        <StatusBadge status={status} labels={labels} />
      </div>
      <p className="mt-1.5 text-sm leading-relaxed">{text}</p>
    </div>
  );
}

export function StockAiAnalysis({ stock }: { stock: StockSummary }) {
  const [attempt, setAttempt] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [result, setResult] = useState<{
    stockId: number;
    attempt: number;
    data: AiAnalysis | null;
  }>();
  const data = result?.stockId === stock.stockId && result.attempt === attempt
    ? result.data
    : undefined;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/v1/stocks/${stock.stockId}/ai-analysis`, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(90000)]),
        });
        if (!response.ok) throw new Error("AI 분석 조회 실패");
        const body: { data: AiAnalysis } = await response.json();
        if (!controller.signal.aborted) {
          setResult({ stockId: stock.stockId, attempt, data: body.data });
        }
      } catch {
        if (!controller.signal.aborted) {
          setResult({ stockId: stock.stockId, attempt, data: null });
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [stock.stockId, attempt]);

  return (
    <section className="rounded-[14px] border border-border bg-surface p-5 sm:p-6 lg:col-span-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">AI 기업 종합 분석</h2>
        {data?.generatedAt && (
          <span className="rounded-full bg-primary-tint px-3 py-1 text-xs font-medium text-primary">
            {dateFormat.format(new Date(data.generatedAt))} 생성 · {data.periodEnd} 실적 기준
          </span>
        )}
      </header>

      {data === undefined ? (
        <p role="status" className="mt-4 text-sm text-ink-secondary">
          AI 분석을 불러오는 중… 처음 조회하는 종목은 생성에 수 초 걸릴 수 있습니다.
        </p>
      ) : data === null ? (
        <div className="mt-4">
          <p role="alert" className="text-sm text-ink-secondary">
            AI 분석을 불러오지 못했습니다.
          </p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="mt-3 rounded-[9px] border border-border px-3 py-1.5 text-sm font-medium hover:text-primary focus-visible:outline-primary"
          >
            다시 시도
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="flex items-start gap-2">
            <span className="mt-px shrink-0">
              <StatusBadge status={data.summaryStatus} labels={summaryLabels} />
            </span>
            <p className="min-w-0 flex-1 text-sm leading-relaxed">{data.summary}</p>
          </div>
          {!expanded && (
            <>
              <dl className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-[9px] bg-surface-subtle px-2 py-2">
                  <dt className="text-xs text-ink-secondary">사업 방향</dt>
                  <dd className="mt-1">
                    <StatusBadge status={data.profitabilityStatus} labels={trendLabels} />
                  </dd>
                </div>
                <div className="rounded-[9px] bg-surface-subtle px-2 py-2">
                  <dt className="text-xs text-ink-secondary">업종 전망</dt>
                  <dd className="mt-1">
                    <StatusBadge status={data.growthStatus} labels={trendLabels} />
                  </dd>
                </div>
                <div className="rounded-[9px] bg-surface-subtle px-2 py-2">
                  <dt className="text-xs text-ink-secondary">위험 요소</dt>
                  <dd className="mt-1">
                    <StatusBadge status={data.riskStatus} labels={riskLabels} />
                  </dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => setExpanded(true)}
                aria-expanded={expanded}
                className="w-full rounded-[9px] border border-border px-3 py-2 text-sm font-medium hover:text-primary focus-visible:outline-primary"
              >
                자세히 보기
              </button>
            </>
          )}
          {expanded && (
            <>
          <AnalysisBox
            title="사업 방향 · 비전"
            status={data.profitabilityStatus}
            labels={trendLabels}
            text={data.profitability}
          />
          <AnalysisBox
            title="업종 전망 · 성장 동력"
            status={data.growthStatus}
            labels={trendLabels}
            text={data.growth}
          />
          <AnalysisBox
            title="주요 위험 요소"
            status={data.riskStatus}
            labels={riskLabels}
            text={data.risks}
            warning
          />
          <div className="border-t border-border pt-3">
            <h3 className="text-xs font-medium text-ink-secondary">경쟁 우위</h3>
            <p className="mt-1.5 text-sm leading-relaxed">{data.strengths}</p>
          </div>
          {data.checkpoints.length > 0 && (
            <div className="border-t border-border pt-3">
              <h3 className="text-xs font-medium text-ink-secondary">확인할 사업 일정 · 계획</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed">
                {data.checkpoints.map((checkpoint) => (
                  <li key={checkpoint}>{checkpoint}</li>
                ))}
              </ul>
            </div>
          )}
          <footer className="border-t border-border pt-3 text-xs leading-relaxed text-ink-secondary">
            <p>근거: {data.sources.join(" · ")}</p>
            <p className="mt-1">
              AI가 생성한 분석으로 오류가 있을 수 있으며, 투자 조언이 아닙니다.
            </p>
          </footer>
          <button
            type="button"
            onClick={() => setExpanded(false)}
            aria-expanded={expanded}
            className="w-full rounded-[9px] border border-border px-3 py-2 text-sm font-medium hover:text-primary focus-visible:outline-primary"
          >
            접기
          </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
