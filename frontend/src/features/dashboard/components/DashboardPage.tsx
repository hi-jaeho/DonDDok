"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { getMyPortfolio } from "@/features/portfolio/api";
import { usePortfolioAnalysis } from "@/features/portfolio/hooks/usePortfolioAnalysis";
import type { PortfolioResponse } from "@/features/portfolio/types";
import { fetchDailyReport } from "@/features/report/api";
import type { DailyReportBundle } from "@/features/report/types";
import { useStockMarketData, yahooSymbol } from "@/features/stock/hooks/useStockMarketData";
import type { StockSummary } from "@/features/stock/types";
import { LoadingState } from "@/shared/components/layout/LoadingState";
import { LayoutIcon } from "@/shared/components/layout/LayoutIcon";

type IndexQuote = {
  price: number;
  changePercent: number | null;
  changeAmount: number | null;
};

const INDICES = [
  { symbol: "^KS11", label: "KOSPI", unit: "pt" },
  { symbol: "^IXIC", label: "NASDAQ", unit: "pt" },
  { symbol: "KRW=X", label: "USD / KRW", unit: "원" },
] as const;

const ALLOCATION_COLORS = ["#3157D5", "#3977C9", "#159A70", "#98A2B3"];
const number = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });

function signed(value: number | null | undefined, suffix = "%") {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value > 0 ? "+" : ""}${number.format(value)}${suffix}`;
}

function changeClass(value: number | null | undefined) {
  if (value == null || value === 0) return "text-ink-secondary";
  return value > 0 ? "text-success" : "text-danger";
}

function KpiCard({ label, value, detail, changePercent }: {
  label: string;
  value: string;
  detail: string;
  changePercent?: number | null;
}) {
  return (
    <article className="flex h-full flex-col justify-between gap-3 rounded-[14px] border border-border bg-surface p-5 sm:p-6">
      <header className="flex items-center justify-between gap-2">
        <span className="text-[13px] text-ink-secondary">{label}</span>
        {changePercent !== undefined && (
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
            changePercent == null || changePercent === 0
              ? "bg-surface-subtle text-ink-secondary"
              : changePercent > 0
                ? "bg-success-tint text-success"
                : "bg-danger-tint text-danger"
          }`}>
            {signed(changePercent)}
          </span>
        )}
      </header>
      <div>
        <p className="text-[28px] font-bold leading-9 tracking-tight tabular-nums">{value}</p>
        <p className={`mt-1 text-[13px] tabular-nums ${changeClass(changePercent)}`}>{detail}</p>
      </div>
    </article>
  );
}

function AudioBriefing({ report }: { report: DailyReportBundle | null }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const market = report?.marketReport;
  const audio = market?.audio;

  function toggle() {
    const element = audioRef.current;
    if (!element) return;
    if (element.paused) void element.play();
    else element.pause();
  }

  return (
    <article className="flex flex-col justify-between gap-4 rounded-[14px] border border-border bg-surface p-5 sm:p-6 lg:col-span-7">
      <div className="flex flex-col gap-4">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-primary-tint px-3 py-1 text-xs font-medium text-primary">
              AI 데일리 브리핑
            </span>
            {report?.reportDate && (
              <span className="text-[13px] text-ink-secondary tabular-nums">
                {report.reportDate} 발행
              </span>
            )}
          </div>
          <Link href="/reports" className="text-[13px] font-medium text-primary hover:underline">
            전체 리포트 보기
          </Link>
        </header>

        {market ? (
          <>
            <div>
              <h2 className="text-xl font-bold leading-7 tracking-tight">{market.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                {market.summaryLines[0] ?? market.marketSummary}
              </p>
            </div>
            {audio?.audioUrl ? (
              <div className="flex items-center justify-between gap-4 rounded-[9px] border border-border bg-surface-subtle p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={toggle}
                    aria-label={playing ? "오디오 리포트 일시정지" : "오디오 리포트 재생"}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-white hover:bg-primary-hover focus-visible:outline-primary"
                  >
                    <LayoutIcon name={playing ? "pause" : "play_arrow"} />
                  </button>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{audio.title}</p>
                    <p className="text-xs text-ink-secondary tabular-nums">
                      {audio.subtitle}
                    </p>
                  </div>
                </div>
                <div className="hidden h-1.5 max-w-[200px] flex-1 overflow-hidden rounded-full bg-border sm:block">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <audio
                  ref={audioRef}
                  src={audio.audioUrl}
                  preload="metadata"
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onEnded={() => setPlaying(false)}
                  onTimeUpdate={(event) => {
                    const element = event.currentTarget;
                    setProgress(element.duration
                      ? (element.currentTime / element.duration) * 100
                      : 0);
                  }}
                />
              </div>
            ) : (
              <p className="text-sm text-ink-secondary">오늘의 오디오 브리핑이 아직 없습니다.</p>
            )}
          </>
        ) : (
          <p className="text-sm text-ink-secondary" role="status">
            {report === null
              ? "데일리 리포트를 불러오는 중…"
              : "아직 발행된 데일리 리포트가 없습니다."}
          </p>
        )}
      </div>
      <footer className="border-t border-border pt-3 text-xs text-ink-secondary">
        출처: Yahoo Finance, 금융뉴스 API · AI 요약은 투자 참고용입니다
      </footer>
    </article>
  );
}

export default function DashboardPage() {
  const [portfolio, setPortfolio] = useState<PortfolioResponse | null>(null);
  const [portfolioError, setPortfolioError] = useState<string | null>(null);
  const [report, setReport] = useState<DailyReportBundle | null>(null);
  const [reportLoaded, setReportLoaded] = useState(false);
  const [indices, setIndices] = useState<Record<string, IndexQuote | null> | null>(null);

  useEffect(() => {
    let mounted = true;
    getMyPortfolio()
      .then((data) => { if (mounted) setPortfolio(data); })
      .catch((error) => {
        if (mounted) {
          setPortfolioError(error instanceof Error ? error.message : "포트폴리오를 불러오지 못했습니다.");
        }
      });
    fetchDailyReport()
      .then((data) => { if (mounted) setReport(data); })
      .catch(() => { if (mounted) setReport(null); })
      .finally(() => { if (mounted) setReportLoaded(true); });

    const params = new URLSearchParams();
    for (const index of INDICES) params.append("symbols", index.symbol);
    fetch(`/api/market-data/quotes?${params}`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : {}))
      .then((data) => { if (mounted) setIndices(data); })
      .catch(() => { if (mounted) setIndices({}); });

    return () => { mounted = false; };
  }, []);

  const holdings = useMemo(() => portfolio?.holdings ?? [], [portfolio]);
  const stocks = useMemo<StockSummary[]>(() => holdings.map((holding) => ({
    stockId: holding.stockId,
    ticker: holding.ticker,
    name: holding.stockName,
    nameKo: holding.stockName,
    country: holding.country,
    market: holding.market,
    sector: null,
    currency: holding.currency,
  })), [holdings]);
  const quotes = useStockMarketData(stocks, "quotes");
  const baseCurrency = portfolio?.baseCurrency ?? "KRW";
  const { analysis, analysisError } = usePortfolioAnalysis(
    holdings.map((holding) => ({
      stockId: holding.stockId,
      currency: holding.currency,
      currentPrice: quotes[yahooSymbol(stocks.find((stock) => stock.stockId === holding.stockId)!)]?.price ?? null,
    })),
    baseCurrency,
  );

  const money = useMemo(() => new Intl.NumberFormat("ko-KR", {
    style: "currency",
    currency: baseCurrency,
    maximumFractionDigits: 0,
  }), [baseCurrency]);

  const portfolioLoaded = portfolio !== null || portfolioError !== null;
  if (indices === null || !portfolioLoaded || !reportLoaded) {
    return (
      <LoadingState
        description="시장 지수, 포트폴리오, AI 브리핑을 조회하고 있습니다."
        steps={[
          { label: "시장 지수 조회", done: indices !== null },
          { label: "포트폴리오 조회", done: portfolioLoaded },
          { label: "AI 데일리 브리핑 조회", done: reportLoaded },
        ]}
      />
    );
  }

  const rows = holdings.map((holding) => {
    const stock = stocks.find((item) => item.stockId === holding.stockId)!;
    const quote = quotes[yahooSymbol(stock)];
    const analyzed = analysis?.holdings.find((item) => item.stockId === holding.stockId);
    return { holding, quote, analyzed };
  }).sort((a, b) => (b.analyzed?.assetWeight ?? 0) - (a.analyzed?.assetWeight ?? 0));

  const allocation = rows.slice(0, 3).map((row) => ({
    label: `${row.holding.stockName} (${row.holding.ticker})`,
    weight: row.analyzed?.assetWeight ?? 0,
  }));
  if (rows.length > 3) {
    allocation.push({
      label: `${rows[3].holding.stockName} 외 ${rows.length - 3}종목`,
      weight: rows.slice(3).reduce((sum, row) => sum + (row.analyzed?.assetWeight ?? 0), 0),
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold leading-9 tracking-tight">시장 및 포트폴리오 요약</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            오늘의 주요 지수 흐름과 보유 포트폴리오 핵심 지표를 한눈에 확인하세요.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/chat"
            className="inline-flex h-10 items-center gap-2 rounded-[9px] border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-subtle focus-visible:outline-primary"
          >
            <LayoutIcon name="smart_toy" />
            AI 챗봇 질문
          </Link>
          <Link
            href="/portfolio"
            className="inline-flex h-10 items-center gap-2 rounded-[9px] bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover focus-visible:outline-primary"
          >
            <LayoutIcon name="add" />
            보유 종목 추가
          </Link>
        </div>
      </div>

      <section aria-label="핵심 지표" className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="총 평가 자산"
          value={analysis ? money.format(analysis.totalEvaluationAmount) : "—"}
          detail={portfolioError
            ?? (analysisError
              ? analysisError
              : portfolio && !portfolio.hasPortfolio
              ? "포트폴리오를 등록해 주세요"
              : analysis
                ? `${signed(analysis.totalProfitLoss, "")} 평가손익`
                : "평가금액 계산 중…")}
          changePercent={analysis?.totalReturnRate ?? null}
        />
        {INDICES.map((index) => {
          const quote = indices[index.symbol];
          return (
            <KpiCard
              key={index.symbol}
              label={index.label}
              value={quote ? number.format(quote.price) : "—"}
              detail={quote
                ? `${signed(quote.changeAmount, index.unit)} 전일 대비`
                : "지수 정보를 불러오지 못했습니다."}
              changePercent={quote?.changePercent ?? null}
            />
          );
        })}
      </section>

      <section className="grid items-stretch gap-6 lg:grid-cols-12">
        <AudioBriefing report={reportLoaded ? report : null} />

        <article className="flex flex-col justify-between gap-4 rounded-[14px] border border-border bg-surface p-5 sm:p-6 lg:col-span-5">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">보유 자산 비중</h2>
            <Link href="/portfolio" className="text-[13px] font-medium text-primary hover:underline">
              포트폴리오 관리
            </Link>
          </header>
          {holdings.length > 0 && !analysis ? (
            <p className="text-sm text-ink-secondary" role="status">
              {analysisError || "보유 비중을 계산하는 중…"}
            </p>
          ) : allocation.length > 0 ? (
            <div className="flex flex-col gap-4">
              {allocation.map((item, index) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{item.label}</span>
                    <span className="text-[13px] font-medium tabular-nums">
                      {number.format(item.weight)}%
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-subtle">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, Math.max(0, item.weight))}%`,
                        backgroundColor: ALLOCATION_COLORS[index],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink-secondary">
              {portfolioError ?? "보유 종목이 없습니다. 포트폴리오에서 종목을 추가해 주세요."}
            </p>
          )}
          <footer className="flex items-center justify-between border-t border-border pt-3 text-[13px] text-ink-secondary">
            <span>총 {holdings.length}개 종목 보유 중</span>
            <span>{baseCurrency} 환산 기준</span>
          </footer>
        </article>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold tracking-tight">주요 보유 종목</h2>
          <Link href="/stocks" className="text-[13px] font-medium text-primary hover:underline">
            전체 종목 보기
          </Link>
        </div>
        <div className="overflow-hidden rounded-[14px] border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-border bg-surface-subtle">
                <tr>
                  <th scope="col" className="px-4 py-3 text-[13px] font-medium text-ink-secondary">종목명</th>
                  <th scope="col" className="px-4 py-3 text-right text-[13px] font-medium text-ink-secondary">현재가</th>
                  <th scope="col" className="px-4 py-3 text-right text-[13px] font-medium text-ink-secondary">전일 대비</th>
                  <th scope="col" className="px-4 py-3 text-right text-[13px] font-medium text-ink-secondary">보유 비중</th>
                  <th scope="col" className="px-4 py-3 text-right text-[13px] font-medium text-ink-secondary">상세</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.slice(0, 5).map(({ holding, quote, analyzed }) => (
                  <tr key={holding.holdingId} className="hover:bg-surface-subtle">
                    <td className="px-4 py-4">
                      <p className="text-sm font-semibold">{holding.stockName}</p>
                      <p className="text-xs text-ink-secondary">
                        {holding.ticker} · {holding.market}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-right text-sm tabular-nums">
                      {quote
                        ? new Intl.NumberFormat("ko-KR", {
                            style: "currency",
                            currency: holding.currency,
                          }).format(quote.price)
                        : "—"}
                    </td>
                    <td className={`px-4 py-4 text-right text-[13px] font-medium tabular-nums ${changeClass(quote?.changePercent)}`}>
                      {signed(quote?.changePercent)}
                    </td>
                    <td className="px-4 py-4 text-right text-[13px] tabular-nums">
                      {analyzed ? `${number.format(analyzed.assetWeight)}%` : "—"}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Link
                        href={`/stocks/${holding.stockId}`}
                        className="text-[13px] font-medium text-primary hover:underline"
                      >
                        분석 보기
                      </Link>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-ink-secondary">
                      {portfolioError ?? "보유 종목이 없습니다."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

