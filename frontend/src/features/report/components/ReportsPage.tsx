"use client";

import { useEffect, useState } from "react";
import {
  ApiRequestError,
  fetchDailyReport,
  fetchReportNotificationSetting,
  updateReportNotificationSetting,
} from "../api";
import type { DailyReportBundle, MarketReportDetail } from "../types";
import { useReportAudioPlayer } from "../hooks/useReportAudioPlayer";
import { CompactAudioBar, ReportAudioPlayer } from "./ReportAudioPlayer";
import { ReportDateSelector } from "./ReportDateSelector";
import { ReportNotificationButton } from "./ReportNotificationButton";
import { MarketReportDetailView } from "./MarketReportDetailView";
import {
  PortfolioEmptyState,
  PortfolioReportPendingState,
  PortfolioReportDetailView,
} from "./PortfolioReportDetailView";

type ViewMode = "HUB" | "DETAIL";
type ReportTab = "MARKET" | "PORTFOLIO";

export default function ReportsPage() {
  const [selectedDate, setSelectedDate] = useState<string | undefined>(undefined);
  const [bundle, setBundle] = useState<DailyReportBundle | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>("HUB");
  const [activeTab, setActiveTab] = useState<ReportTab>("MARKET");
  const [notificationEnabled, setNotificationEnabled] = useState<boolean>(false);
  const [notificationLoading, setNotificationLoading] = useState<boolean>(true);
  const [notificationError, setNotificationError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchReportNotificationSetting()
      .then((res) => {
        if (active) {
          setNotificationEnabled(res.enabled);
          setNotificationLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setNotificationLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleNotification = () => {
    if (notificationLoading) return;
    const prev = notificationEnabled;
    const next = !prev;
    setNotificationEnabled(next);
    setNotificationError(null);

    void updateReportNotificationSetting(next)
      .then((res) => {
        setNotificationEnabled(res.enabled);
      })
      .catch((err: unknown) => {
        setNotificationEnabled(prev);
        if (err instanceof ApiRequestError && err.status === 400 && err.message.includes("이메일")) {
          setNotificationError("이메일이 등록되어 있지 않아요");
        } else {
          setNotificationError(
            err instanceof Error
              ? err.message
              : "알림 설정을 변경하지 못했습니다."
          );
        }
      });
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void fetchDailyReport(selectedDate)
      .then((data) => {
        if (active) {
          setBundle(data);
          if (!selectedDate) {
            setSelectedDate(data.reportDate);
          }
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "리포트 데이터를 불러오는 중 오류가 발생했습니다."
          );
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedDate]);

  if (!bundle && loading) {
    return (
      <div className="flex flex-col gap-4 py-12 items-center justify-center text-ink-secondary">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        <span className="text-sm">데일리 리포트를 불러오는 중입니다...</span>
      </div>
    );
  }

  if (error && !bundle) {
    return (
      <div className="py-12 text-center text-sm text-red-600">
        {error}
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="py-12 text-center text-sm text-ink-secondary">
        리포트 데이터를 불러올 수 없습니다.
      </div>
    );
  }

  if (!bundle.marketReport) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              데일리 &amp; 오디오 리포트
            </h1>
            <p className="text-sm text-ink-secondary">
              매일 아침 생성되는 AI 시장 동향 요약과 내 포트폴리오 맞춤 분석을 텍스트와 음성으로 확인하세요.
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <ReportNotificationButton
                enabled={notificationEnabled}
                loading={notificationLoading}
                onToggle={handleToggleNotification}
              />
              <ReportDateSelector
                selectedDate={selectedDate ?? bundle.reportDate}
                dayOfWeekLabel={bundle.dayOfWeekLabel}
                onSelectDate={setSelectedDate}
              />
            </div>
            {notificationError ? (
              <span className="text-xs text-danger">{notificationError}</span>
            ) : null}
          </div>
        </div>

        <div className="bg-surface border border-border rounded-xl p-12 flex flex-col items-center justify-center text-center gap-2 shadow-sm">
          <p className="text-base font-semibold text-ink">
            아직 리포트가 없어요
          </p>
          <p className="text-sm text-ink-secondary">
            선택한 날짜({(selectedDate ?? bundle.reportDate).replaceAll("-", ".")})에 발행된 리포트가 아직 없습니다.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ReportsWorkspace
      bundle={bundle}
      marketReport={bundle.marketReport}
      hasPortfolio={bundle.hasPortfolio}
      portfolioReport={bundle.hasPortfolio ? bundle.portfolioReport : null}
      selectedDate={selectedDate ?? bundle.reportDate}
      onSelectDate={setSelectedDate}
      viewMode={viewMode}
      setViewMode={setViewMode}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      notificationEnabled={notificationEnabled}
      notificationLoading={notificationLoading}
      notificationError={notificationError}
      onToggleNotification={handleToggleNotification}
    />
  );
}

interface ReportsWorkspaceProps {
  bundle: DailyReportBundle;
  marketReport: MarketReportDetail;
  hasPortfolio: boolean;
  portfolioReport: DailyReportBundle["portfolioReport"];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  activeTab: ReportTab;
  setActiveTab: (tab: ReportTab) => void;
  notificationEnabled: boolean;
  notificationLoading: boolean;
  notificationError: string | null;
  onToggleNotification: () => void;
}

function ReportsWorkspace({
  bundle,
  marketReport,
  hasPortfolio,
  portfolioReport,
  selectedDate,
  onSelectDate,
  viewMode,
  setViewMode,
  activeTab,
  setActiveTab,
  notificationEnabled,
  notificationLoading,
  notificationError,
  onToggleNotification,
}: ReportsWorkspaceProps) {
  const marketAudio = marketReport.audio;
  const portfolioAudio = portfolioReport?.audio ?? null;

  const player = useReportAudioPlayer({
    marketAudio,
    portfolioAudio,
    reportDate: bundle.reportDate,
  });

  const openDetail = (tab: ReportTab) => {
    setActiveTab(tab);
    setViewMode("DETAIL");
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Persistent Audio Element across Hub & Detail views */}
      <audio
        ref={player.audioRef}
        src={player.activeTrack.audioUrl}
        preload="metadata"
        onTimeUpdate={(e) => player.setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          if (
            Number.isFinite(e.currentTarget.duration) &&
            e.currentTarget.duration > 0
          ) {
            player.setDuration(e.currentTarget.duration);
          }
        }}
        onEnded={player.handleEnded}
      />

      {viewMode === "HUB" ? (
        <>
          {/* Page Header with Date Selector (FS-DR-001, 002, 024, 025) */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                  데일리 &amp; 오디오 리포트
                </h1>
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-surface-subtle border border-border text-ink-secondary">
                  {bundle.isWeekdayReport ? "평일 리포트" : "주말 요약"}
                </span>
              </div>
              <p className="text-sm text-ink-secondary">
                매일 아침 생성되는 AI 시장 동향 요약과 내 포트폴리오 맞춤 분석을 텍스트와 음성으로 확인하세요.
              </p>
            </div>

            <div className="flex flex-col items-end gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <ReportNotificationButton
                  enabled={notificationEnabled}
                  loading={notificationLoading}
                  onToggle={onToggleNotification}
                />
                <ReportDateSelector
                  selectedDate={selectedDate}
                  dayOfWeekLabel={bundle.dayOfWeekLabel}
                  onSelectDate={onSelectDate}
                />
              </div>
              {notificationError ? (
                <span className="text-xs text-danger">{notificationError}</span>
              ) : null}
            </div>
          </div>

          {/* Full Audio Report Player (FS-DR-026~033) */}
          <ReportAudioPlayer
            player={player}
            marketAudio={marketAudio}
            portfolioAudio={portfolioAudio}
            hasPortfolio={hasPortfolio}
          />

          {/* Two-Column Summary Cards */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Market Analysis Summary Card (7 cols) */}
            <article className="lg:col-span-7 bg-surface border border-border rounded-xl p-6 flex flex-col justify-between gap-5 shadow-sm">
              <div className="flex flex-col gap-4">
                <header className="flex items-center justify-between pb-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <h2 className="text-lg font-bold text-ink">
                      시장 동향 분석 리포트
                    </h2>
                  </div>
                  <span className="text-xs font-medium text-ink-secondary">
                    전체 시장 기준
                  </span>
                </header>

                <div className="flex flex-col gap-1.5">
                  <h3 className="text-sm font-semibold text-ink">
                    1. 국내외 증시 핵심 요약
                  </h3>
                  <p className="text-sm text-ink-secondary leading-relaxed">
                    {marketReport.marketSummary}
                  </p>
                </div>

                {marketReport.news[0] ? (
                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-sm font-semibold text-ink">
                      2. 주요 금융 뉴스 및 이슈
                    </h3>
                    <div className="p-3.5 rounded-lg bg-surface-subtle border border-border flex flex-col gap-1">
                      <span className="text-sm font-semibold text-ink">
                        {marketReport.news[0].title}
                      </span>
                      <span className="text-xs text-ink-secondary">
                        {marketReport.news[0].publisher} ·{" "}
                        {marketReport.macroHighlights ??
                          marketReport.sourceLabel}
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>

              <footer className="pt-3 border-t border-border flex items-center justify-between gap-2">
                <span className="text-xs text-ink-secondary tabular-nums">
                  {bundle.baseAsOf ? `생성 시각: ${bundle.baseAsOf} · ` : ""}출처:{" "}
                  {marketReport.sourceLabel}
                </span>
                <button
                  type="button"
                  onClick={() => openDetail("MARKET")}
                  className="text-sm font-semibold text-primary hover:text-primary-hover shrink-0 transition-colors"
                >
                  자세히 보기 →
                </button>
              </footer>
            </article>

            {/* Personalized Portfolio Summary Card (5 cols) */}
            <article className="lg:col-span-5 bg-surface border border-border rounded-xl p-6 flex flex-col justify-between gap-5 shadow-sm">
              <div className="flex flex-col gap-4 flex-1">
                <header className="flex items-center justify-between pb-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        hasPortfolio ? "bg-primary" : "bg-ink-muted"
                      }`}
                    />
                    <h2 className="text-lg font-bold text-ink">
                      내 포트폴리오 맞춤 요약
                    </h2>
                  </div>
                  <span
                    className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                      hasPortfolio && portfolioReport
                        ? "bg-primary-tint text-primary"
                        : "bg-surface-subtle text-ink-secondary"
                    }`}
                  >
                    {hasPortfolio && portfolioReport
                      ? `보유 ${portfolioReport.holdingCount}종목 반영`
                      : hasPortfolio
                        ? "오늘 리포트 생성 대기"
                        : "보유 0종목"}
                  </span>
                </header>

                {hasPortfolio && portfolioReport ? (
                  <>
                    <p className="text-sm text-ink-secondary leading-relaxed">
                      {portfolioReport.personalizedSummary}
                    </p>

                    <div className="flex flex-col gap-2.5">
                      <div className="p-3 rounded-lg bg-success-tint border border-border flex flex-col gap-0.5">
                        <span className="text-xs font-semibold text-success">
                          긍정 요인
                        </span>
                        <span className="text-xs sm:text-sm text-ink">
                          {portfolioReport.positiveFactors}
                        </span>
                      </div>
                      <div className="p-3 rounded-lg bg-[#FFF7E8] border border-border flex flex-col gap-0.5">
                        <span className="text-xs font-semibold text-warning">
                          유의 사항
                        </span>
                        <span className="text-xs sm:text-sm text-ink">
                          {portfolioReport.cautions}
                        </span>
                      </div>
                    </div>
                  </>
                ) : hasPortfolio ? (
                  <PortfolioReportPendingState compact />
                ) : (
                  <PortfolioEmptyState compact />
                )}
              </div>

              <footer className="pt-3 border-t border-border flex items-center justify-between gap-2">
                <span className="text-xs text-ink-secondary">
                  {hasPortfolio
                    ? "투자 판단 참고용 요약"
                    : "포트폴리오 등록 시 매일 오전 6시 생성"}
                </span>
                {hasPortfolio ? (
                  <button
                    type="button"
                    onClick={() => openDetail("PORTFOLIO")}
                    className="text-sm font-semibold text-primary hover:text-primary-hover shrink-0 transition-colors"
                  >
                    자세히 보기 →
                  </button>
                ) : null}
              </footer>
            </article>
          </section>
        </>
      ) : (
        /* DETAIL VIEW (DR-02 & DR-03) */
        <>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setViewMode("HUB")}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-primary transition-colors"
              >
                <span>←</span>
                <span>데일리 &amp; 오디오 리포트로 돌아가기</span>
              </button>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium px-3 py-1 rounded-full bg-surface-subtle border border-border text-ink-secondary tabular-nums">
                  {bundle.reportDate.replaceAll("-", ".")} (
                  {bundle.dayOfWeekLabel}) 발행 ·{" "}
                  {bundle.isWeekdayReport ? "평일 리포트" : "주말 리포트"}
                </span>
              </div>
            </div>

            {/* Report Type Tabs (FS-DR-003) */}
            <div
              role="tablist"
              aria-label="리포트 유형 전환"
              className="flex items-center gap-6 border-b border-border"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "MARKET"}
                onClick={() => setActiveTab("MARKET")}
                className={`py-3 text-sm font-semibold border-b-2 transition-colors ${
                  activeTab === "MARKET"
                    ? "border-primary text-primary"
                    : "border-transparent text-ink-secondary hover:text-ink"
                }`}
              >
                시장 동향 분석 리포트 (전체 공통)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "PORTFOLIO"}
                onClick={() => setActiveTab("PORTFOLIO")}
                className={`py-3 text-sm font-semibold border-b-2 transition-colors ${
                  activeTab === "PORTFOLIO"
                    ? "border-primary text-primary"
                    : "border-transparent text-ink-secondary hover:text-ink"
                }`}
              >
                내 포트폴리오 맞춤 요약 (개인화)
              </button>
            </div>
          </div>

          {/* Compact Audio Sync Bar (FS-DR-026~033) */}
          <CompactAudioBar
            player={player}
            expectedTrack={activeTab}
            badgeText={
              activeTab === "MARKET"
                ? player.autoPlayNext && hasPortfolio
                  ? "종료 후 맞춤 오디오 자동 재생"
                  : "전체 공통 시황"
                : hasPortfolio && portfolioReport
                  ? `보유 ${portfolioReport.holdingCount}종목 반영`
                  : hasPortfolio
                        ? "오늘 리포트 생성 대기"
                        : "포트폴리오 미등록"
            }
          />

          {/* Detail Content */}
          {activeTab === "MARKET" ? (
            <MarketReportDetailView report={marketReport} />
          ) : (
            <PortfolioReportDetailView
              report={portfolioReport}
              hasPortfolio={hasPortfolio}
            />
          )}
        </>
      )}
    </div>
  );
}
