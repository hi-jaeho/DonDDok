import type {
  ApiResponse,
  DailyReportBundle,
  DailyReportCalendarResponse,
  MarketReportDetail,
  PortfolioReportDetail,
} from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`API 요청 실패 (${response.status})`);
  }
  const json = (await response.json()) as ApiResponse<T>;
  if (!json.success || json.data === undefined) {
    throw new Error("응답 데이터를 불러올 수 없습니다.");
  }
  return json.data;
}

/**
 * FS-DR-001~004, FS-DR-024~025
 * 특정 날짜(기본: 최신 발행일)의 공통 시장 + 개인화 리포트 메타·오디오 조회
 */
export async function fetchDailyReport(
  date?: string
): Promise<DailyReportBundle> {
  const query = date ? `?date=${encodeURIComponent(date)}` : "";
  return fetchJson<DailyReportBundle>(`/api/v1/reports/daily${query}`);
}

/**
 * FS-DR-024~025
 * 월별 리포트 발행 날짜 목록 조회 (달력 선택용)
 */
export async function fetchDailyReportCalendar(
  month: string
): Promise<DailyReportCalendarResponse> {
  return fetchJson<DailyReportCalendarResponse>(
    `/api/v1/reports/daily/calendar?month=${encodeURIComponent(month)}`
  );
}

/**
 * FS-DR-006~012
 * 시장 동향 분석 상세 조회
 */
export async function fetchMarketReportDetail(
  reportDate: string
): Promise<MarketReportDetail> {
  return fetchJson<MarketReportDetail>(
    `/api/v1/reports/daily/${encodeURIComponent(reportDate)}/market`
  );
}

/**
 * FS-DR-013~024
 * 내 포트폴리오 맞춤 요약 상세 조회
 */
export async function fetchPortfolioReportDetail(
  reportDate: string
): Promise<PortfolioReportDetail | null> {
  return fetchJson<PortfolioReportDetail | null>(
    `/api/v1/reports/daily/${encodeURIComponent(reportDate)}/portfolio`
  );
}
