"use client";

import type { MarketReportDetail, MarketSentiment } from "../types";

interface MarketReportDetailViewProps {
  report: MarketReportDetail;
}

function getSentimentBadgeClass(sentiment: MarketSentiment | null): string {
  switch (sentiment) {
    case "BULLISH":
    case "MILDLY_BULLISH":
      return "bg-success-tint text-success";
    case "MILDLY_BEARISH":
    case "BEARISH":
      return "bg-danger-tint text-danger";
    default:
      return "bg-surface-subtle text-ink-secondary border border-border";
  }
}

function formatPublishedTime(iso: string): string {
  const datePart = iso.slice(0, 10).replaceAll("-", ".");
  const timePart = iso.slice(11, 16);
  return `${datePart} ${timePart}`;
}

export function MarketReportDetailView({
  report,
}: MarketReportDetailViewProps) {
  return (
    <div className="flex flex-col gap-6">
      {/* Headline, Sentiment & 3-Line Summary */}
      <article className="bg-surface border border-border rounded-xl p-6 flex flex-col gap-5 shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-primary">
              AI 시장 브리핑 · 전체 사용자 공통
            </span>
            <h2 className="text-xl font-bold text-ink">{report.title}</h2>
          </div>
          {report.marketSentiment && report.sentimentLabel ? (
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full ${getSentimentBadgeClass(
                report.marketSentiment
              )}`}
            >
              시장 심리 · {report.sentimentLabel}
            </span>
          ) : null}
        </header>

        {/* 3-Line Summary */}
        <div className="bg-surface-subtle border border-border rounded-lg p-4 flex flex-col gap-2.5">
          <span className="text-sm font-semibold text-ink">핵심 3줄 요약</span>
          <ul className="flex flex-col gap-2 text-sm text-ink">
            {report.summaryLines.slice(0, 3).map((line, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-semibold text-primary shrink-0">
                  {idx + 1}.
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Full Market Trend Analysis */}
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-ink">시장 종합 분석</h3>
          <p className="text-sm text-ink-secondary leading-relaxed">
            {report.marketTrendReport}
          </p>
          {report.macroHighlights ? (
            <div className="mt-1 px-3 py-2 rounded-lg bg-primary-tint/60 border border-primary/20 text-xs text-primary font-medium">
              거시 지표 하이라이트: {report.macroHighlights}
            </div>
          ) : null}
        </div>
      </article>

      {/* Major Indices (KPI Grid) */}
      <section
        aria-label="주요 주가지수"
        className={`grid grid-cols-2 gap-4 ${
          report.indices.length >= 5 ? "lg:grid-cols-5" : "lg:grid-cols-4"
        }`}
      >
        {report.indices.map((idx) => {
          const isPositive = idx.changePercent >= 0;
          return (
            <article
              key={idx.indexCode}
              className="bg-surface border border-border rounded-xl p-4 flex flex-col gap-1 shadow-sm"
            >
              <span className="text-xs font-medium text-ink-secondary">
                {idx.label}
              </span>
              <span className="text-lg font-bold text-ink tabular-nums">
                {idx.indexValue.toLocaleString("ko-KR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
              <span
                className={`text-xs font-semibold tabular-nums ${
                  isPositive ? "text-success" : "text-danger"
                }`}
              >
                {isPositive ? "+" : ""}
                {idx.changePercent.toFixed(2)}% ({isPositive ? "+" : ""}
                {idx.changePoints.toFixed(2)})
              </span>
            </article>
          );
        })}
      </section>

      {/* Sector Flows & Reference News */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <article className="lg:col-span-7 bg-surface border border-border rounded-xl p-6 flex flex-col gap-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">
              주요 업종별 동향
            </h3>
            <span className="text-xs text-ink-secondary">
              전일 대비 등락률 기준
            </span>
          </div>
          <div className="divide-y divide-border">
            {report.sectors.map((sector) => {
              const isPositive = sector.changePercent >= 0;
              return (
                <div
                  key={`${sector.market}-${sector.sectorName}`}
                  className="py-3 first:pt-0 last:pb-0 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink">
                      {sector.sectorName}
                    </span>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        isPositive ? "text-success" : "text-danger"
                      }`}
                    >
                      {isPositive ? "+" : ""}
                      {sector.changePercent.toFixed(2)}%
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {sector.summary}
                  </p>
                </div>
              );
            })}
          </div>
        </article>

        <article className="lg:col-span-5 bg-surface border border-border rounded-xl p-6 flex flex-col gap-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">참고 주요 뉴스</h3>
            <span className="text-xs text-ink-secondary">
              {report.news.length}건
            </span>
          </div>
          <div className="divide-y divide-border">
            {report.news.map((item) => (
              <a
                key={item.newsId}
                href={item.newsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 first:pt-0 last:pb-0 flex flex-col gap-1 group"
              >
                <span className="text-sm font-semibold text-ink group-hover:text-primary transition-colors">
                  {item.title}
                </span>
                <span className="text-xs text-ink-secondary tabular-nums">
                  {item.publisher} · {formatPublishedTime(item.publishedAt)}
                </span>
              </a>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
