import { getAccessToken } from "@/shared/lib/auth-token";
import type {
  ApiResponse,
  DailyReportBundle,
  DailyReportCalendarResponse,
  MarketReportDetail,
  PortfolioReportDetail,
  ReportNotificationSetting,
} from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export class ApiRequestError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAccessToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: "include",
    ...init,
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  if (!response.ok) {
    let message = `API 요청 실패 (${response.status})`;
    try {
      const errJson = (await response.json()) as {
        error?: { message?: string };
      };
      if (errJson.error?.message) {
        message = errJson.error.message;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new ApiRequestError(message, response.status);
  }
  const json = (await response.json()) as ApiResponse<T>;
  if (!json.success || json.data === undefined) {
    throw new ApiRequestError("응답 데이터를 불러올 수 없습니다.", response.status);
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

export async function fetchReportNotificationSetting(): Promise<ReportNotificationSetting> {
  return fetchJson<ReportNotificationSetting>("/api/v1/reports/notification");
}

export async function updateReportNotificationSetting(
  enabled: boolean
): Promise<ReportNotificationSetting> {
  return fetchJson<ReportNotificationSetting>("/api/v1/reports/notification", {
    method: "PUT",
    body: JSON.stringify({ enabled }),
  });
}
