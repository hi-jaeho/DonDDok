"use client";

import Link from "next/link";
import type { PortfolioReportDetail } from "../types";

interface PortfolioEmptyStateProps {
  compact?: boolean;
}

export function PortfolioEmptyState({ compact = false }: PortfolioEmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center gap-4 ${
        compact ? "py-6" : "py-14 bg-surface border border-border rounded-xl p-6 shadow-sm"
      }`}
    >
      <div className="w-12 h-12 rounded-full bg-primary-tint text-primary flex items-center justify-center">
        <svg
          className="w-6 h-6"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
          <path d="M22 12A10 10 0 0 0 12 2v10z" />
        </svg>
      </div>
      <div className="flex flex-col gap-1 max-w-xs">
        <h3 className="text-base font-semibold text-ink">
          포트폴리오가 존재하지 않습니다
        </h3>
        <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
          보유 종목을 등록하면 매일 아침 맞춤 요약 리포트와 개인화 오디오 브리핑을 받아볼 수 있습니다.
        </p>
      </div>
      <Link
        href="/portfolio"
        className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition-colors"
      >
        <span>+</span>
        <span>포트폴리오 등록하기</span>
      </Link>
    </div>
  );
}

export function PortfolioReportPendingState({ compact = false }: PortfolioEmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center gap-4 ${
        compact ? "py-6" : "py-14 bg-surface border border-border rounded-xl p-6 shadow-sm"
      }`}
    >
      <div className="w-12 h-12 rounded-full bg-primary-tint text-primary flex items-center justify-center">
        <svg
          className="w-6 h-6"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      </div>
      <div className="flex flex-col gap-1 max-w-xs">
        <h3 className="text-base font-semibold text-ink">
          오전 6시에 내 포트폴리오 맞춤 요약이 생성됩니다
        </h3>
        <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
          오늘 개인 리포트가 아직 생성되지 않았습니다. 생성되면 이곳에서 확인할 수 있습니다.
        </p>
      </div>
    </div>
  );
}

interface PortfolioReportDetailViewProps {
  report: PortfolioReportDetail | null;
  hasPortfolio: boolean;
}

function formatValuationCurrency(amount: number, currency?: string | null): string {
  const code = (currency ?? "KRW").trim().toUpperCase() || "KRW";
  const sign = amount >= 0 ? "+" : "-";
  const abs = Math.abs(amount);
  try {
    const formatted = new Intl.NumberFormat("ko-KR", {
      style: "currency",
      currency: code,
      maximumFractionDigits: code === "KRW" || code === "JPY" ? 0 : 2,
    }).format(abs);
    return `${sign}${formatted}`;
  } catch {
    return `${sign}${code} ${abs.toLocaleString("ko-KR", { maximumFractionDigits: 2 })}`;
  }
}

function renderMetricTitle(title: string) {
  const match = title.match(/^(.*?)(\s*\([+-]?\d+(?:\.\d+)?%\))$/);
  if (!match) {
    return title;
  }
  const [, label, pctPart] = match;
  const isNeg = pctPart.includes("-");
  return (
    <>
      <span>{label}</span>
      <span className={isNeg ? "text-danger" : "text-success"}>{pctPart}</span>
    </>
  );
}

export function PortfolioReportDetailView({
  report,
  hasPortfolio,
}: PortfolioReportDetailViewProps) {
  if (!hasPortfolio) {
    return <PortfolioEmptyState />;
  }
  if (!report) {
    return <PortfolioReportPendingState />;
  }

  const isPositive = report.dailyProfitLoss >= 0;
  const sortedContributions = [...report.contributions].sort(
    (a, b) => Math.abs(b.changeAmount) - Math.abs(a.changeAmount)
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Headline & 3 KPIs */}
      <article className="bg-surface border border-border rounded-xl p-6 flex flex-col gap-5 shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-primary">
              개인화 포트폴리오 브리핑 · {report.userName}님 전용
            </span>
            <h2 className="text-xl font-bold text-ink">{report.title}</h2>
          </div>
          <span
            className={`text-xs font-semibold px-3 py-1 rounded-full tabular-nums ${
              isPositive
                ? "bg-success-tint text-success"
                : "bg-danger-tint text-danger"
            }`}
          >
            일간 평가손익 {formatValuationCurrency(report.dailyProfitLoss, report.valuationCurrency)}
          </span>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-surface-subtle border border-border flex flex-col gap-1">
            <span className="text-xs font-medium text-ink-secondary">
              오늘 포트폴리오 변동
            </span>
            <span
              className={`text-base font-bold tabular-nums ${
                isPositive ? "text-success" : "text-danger"
              }`}
            >
              {formatValuationCurrency(report.dailyProfitLoss, report.valuationCurrency)} ({isPositive ? "+" : ""}
              {report.dailyReturnRate.toFixed(2)}%)
            </span>
            <span className="text-xs text-ink-secondary">
              {report.benchmarkComparison}
            </span>
          </div>

          <div className="p-4 rounded-lg bg-surface-subtle border border-border flex flex-col gap-1">
            <span className="text-xs font-medium text-ink-secondary">
              핵심 기여 종목
            </span>
            <span className="text-base font-bold text-ink">
              {renderMetricTitle(report.keyContributingStocksTitle)}
            </span>
            <span
              className={`text-xs font-medium tabular-nums ${
                report.keyContributingStocksTitle.includes("(-")
                  ? "text-danger"
                  : "text-success"
              }`}
            >
              {report.keyContributingStocksSummary}
            </span>
          </div>

          <div className="p-4 rounded-lg bg-surface-subtle border border-border flex flex-col gap-1">
            <span className="text-xs font-medium text-ink-secondary">
              핵심 기여 섹터
            </span>
            <span className="text-base font-bold text-ink">
              {renderMetricTitle(report.keyContributingSectorsTitle)}
            </span>
            <span
              className={`text-xs font-medium tabular-nums ${
                report.keyContributingSectorsTitle.includes("(-")
                  ? "text-danger"
                  : "text-success"
              }`}
            >
              {report.keyContributingSectorsSummary}
            </span>
          </div>
        </div>
      </article>

      {/* Holdings Contributions & AI Diagnosis / Checkpoints */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Holdings Contributions (7 cols) */}
        <article className="lg:col-span-7 bg-surface border border-border rounded-xl p-6 flex flex-col gap-4 shadow-sm">
          <header className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-ink">
              보유 종목별 당일 기여도 · AI 이슈
            </h3>
            <span className="text-xs text-ink-secondary">기여 높은 순</span>
          </header>

          <div className="divide-y divide-border max-h-[420px] overflow-y-auto pr-1">
            {sortedContributions.map((item) => {
              const itemPos = item.changeAmount >= 0;
              return (
                <div
                  key={item.stockId}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm font-semibold text-ink truncate">
                        {item.companyName}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-surface-subtle border border-border text-ink-secondary tabular-nums shrink-0">
                        비중 {item.weightPercent.toFixed(1)}%
                      </span>
                    </div>
                    <span
                      className={`text-sm font-semibold tabular-nums shrink-0 ${
                        itemPos ? "text-success" : "text-danger"
                      }`}
                    >
                      {formatValuationCurrency(item.changeAmount, report.valuationCurrency)} (
                      {item.changePercent >= 0 ? "+" : ""}
                      {item.changePercent.toFixed(2)}%)
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                    {item.summary}
                  </p>
                </div>
              );
            })}
          </div>
        </article>

        {/* AI Diagnosis & Checkpoints (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <article className="bg-surface border border-border rounded-xl p-6 flex flex-col gap-3 shadow-sm">
            <h3 className="text-base font-semibold text-ink">
              AI 맞춤 진단 요약
            </h3>
            <div className="p-4 rounded-lg bg-success-tint border border-border flex flex-col gap-1">
              <span className="text-xs font-semibold text-success">
                긍정 요인
              </span>
              <p className="text-xs sm:text-sm text-ink leading-relaxed">
                {report.positiveFactors}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#FFF7E8] border border-border flex flex-col gap-1">
              <span className="text-xs font-semibold text-warning">
                유의 사항
              </span>
              <p className="text-xs sm:text-sm text-ink leading-relaxed">
                {report.cautions}
              </p>
            </div>
          </article>

          <article className="bg-surface border border-border rounded-xl p-6 flex flex-col gap-3 shadow-sm">
            <h3 className="text-base font-semibold text-ink">
              오늘의 맞춤 체크포인트
            </h3>
            <ul className="flex flex-col gap-2.5">
              {report.checklist.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <svg
                    className="w-4 h-4 text-primary mt-0.5 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M9 12l2 2 4-4" />
                  </svg>
                  <span className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                    {point}
                  </span>
                </li>
              ))}
            </ul>
            <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
              <span className="text-xs text-ink-secondary">
                투자 판단 참고용 요약
              </span>
              <Link
                href="/portfolio"
                className="text-xs sm:text-sm font-semibold text-primary hover:text-primary-hover transition-colors"
              >
                내 포트폴리오 보기 →
              </Link>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
