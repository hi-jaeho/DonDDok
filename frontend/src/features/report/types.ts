export type MarketSentiment =
  | "BULLISH"
  | "MILDLY_BULLISH"
  | "NEUTRAL"
  | "MILDLY_BEARISH"
  | "BEARISH";

export type AudioSpeed = 1.0 | 1.2 | 1.5;

export interface ReportAudioTrack {
  trackType: "MARKET" | "PORTFOLIO";
  title: string;
  subtitle: string;
  audioUrl: string;
  durationSec: number;
}

export interface MarketIndexItem {
  indexCode: string;
  label: string;
  indexValue: number;
  changePoints: number;
  changePercent: number;
}

export interface SectorTrendItem {
  market: string;
  sectorName: string;
  changePercent: number;
  summary: string;
}

export interface ReportNewsItem {
  newsId: number;
  title: string;
  publisher: string;
  publishedAt: string;
  newsUrl: string;
}

export interface MarketReportDetail {
  marketReportId: number;
  reportDate: string;
  publishedAt: string;
  title: string;
  marketSentiment: MarketSentiment | null;
  sentimentLabel: string | null;
  summaryLines: string[];
  marketSummary: string;
  marketTrendReport: string;
  macroHighlights: string | null;
  sourceLabel: string;
  indices: MarketIndexItem[];
  sectors: SectorTrendItem[];
  news: ReportNewsItem[];
  audio: ReportAudioTrack;
}

export interface PortfolioContributionItem {
  stockId: number;
  ticker: string;
  companyName: string;
  weightPercent: number;
  changeAmount: number;
  changePercent: number;
  summary: string;
}

export interface PortfolioReportDetail {
  portfolioReportId: number;
  portfolioId: number;
  userName: string;
  title: string;
  valuationCurrency: string;
  holdingCount: number;
  dailyProfitLoss: number;
  dailyReturnRate: number;
  benchmarkComparison: string;
  keyContributingStocksTitle: string;
  keyContributingStocksSummary: string;
  keyContributingSectorsTitle: string;
  keyContributingSectorsSummary: string;
  personalizedSummary: string;
  impactAnalysis: string;
  positiveFactors: string;
  cautions: string;
  checklist: string[];
  generatedAt: string;
  contributions: PortfolioContributionItem[];
  audio: ReportAudioTrack | null;
}

export interface DailyReportBundle {
  reportDate: string;
  dayOfWeekLabel: string;
  isWeekdayReport: boolean;
  publishedAt: string | null;
  baseAsOf: string | null;
  hasPortfolio: boolean;
  marketReport: MarketReportDetail | null;
  portfolioReport: PortfolioReportDetail | null;
}

export interface DailyReportCalendarResponse {
  month: string; // YYYY-MM
  availableDates: string[];
  latestDate: string | null;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp?: string;
}

export interface ReportNotificationSetting {
  enabled: boolean;
}
