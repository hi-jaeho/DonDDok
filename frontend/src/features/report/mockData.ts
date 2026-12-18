import type {
  DailyReportBundle,
  DailyReportCalendarResponse,
  MarketReportDetail,
} from "./types";

export const MOCK_AVAILABLE_DATES = [
  "2026-12-04",
  "2026-12-07",
  "2026-12-08",
  "2026-12-09",
  "2026-12-10",
  "2026-12-11",
  "2026-12-14",
  "2026-12-15",
];

export const LATEST_REPORT_DATE = "2026-12-15";

const REPORT_1215: DailyReportBundle & { marketReport: MarketReportDetail } = {
  reportDate: "2026-12-15",
  dayOfWeekLabel: "화",
  isWeekdayReport: true,
  publishedAt: "2026-12-15T08:00:00+09:00",
  baseAsOf: "2026.12.15 08:00 KST",
  hasPortfolio: true,
  marketReport: {
    marketReportId: 108,
    reportDate: "2026-12-15",
    publishedAt: "2026-12-15T08:00:00+09:00",
    title: "반도체 대형주 외국인 순매수 유입, 코스피 2,680선 안착",
    marketSentiment: "MILDLY_BULLISH",
    sentimentLabel: "완만한 강세",
    summaryLines: [
      "미국 기술주 반등과 원/달러 환율 안정에 힘입어 외국인·기관 동반 순매수가 유입되었습니다.",
      "HBM 공급 확대 기대감이 반영된 반도체 대형주와 저PBR 금융·자동차 업종이 지수 상승을 주도했습니다.",
      "이번 주 미국 FOMC 의사록 공개를 앞두고 업종별 순환매 장세가 이어질 가능성이 높습니다.",
    ],
    marketSummary:
      "코스피는 외국인 순매수 전환에 힘입어 2,684선으로 마감했습니다. 미국 증시는 연준 금리 동결 기대감이 유입되며 나스닥 중심 강세를 보였습니다.",
    marketTrendReport:
      "국내 증시는 장 초반 보합권에서 출발했으나 외국인 투자자의 전기·전자 업종 순매수 확대에 힘입어 상승폭을 키웠습니다. 특히 AI 서버용 고대역폭메모리(HBM3E) 출하량 증가 전망이 반도체 밸류체인 전반의 투자 심리를 개선했습니다. 미국 증시 역시 AI 인프라 투자 지속 확인과 국채 금리 안정세로 기술주 중심의 견조한 흐름을 이어갔습니다.",
    macroHighlights:
      "원/달러 환율 1,398.50원(-3.20원) 안정화 · 미 10년물 국채금리 4.18%(-4bp)",
    sourceLabel: "금융 데이터 API · OpenDART · 주요 경제지 종합",
    indices: [
      {
        indexCode: "KOSPI",
        label: "KOSPI",
        indexValue: 2684.52,
        changePoints: 18.4,
        changePercent: 0.69,
      },
      {
        indexCode: "KOSDAQ",
        label: "KOSDAQ",
        indexValue: 862.45,
        changePoints: 6.32,
        changePercent: 0.74,
      },
      {
        indexCode: "SP500",
        label: "S&P 500",
        indexValue: 6090.27,
        changePoints: 15.16,
        changePercent: 0.25,
      },
      {
        indexCode: "NASDAQ",
        label: "NASDAQ",
        indexValue: 19842.1,
        changePoints: 112.3,
        changePercent: 0.57,
      },
    ],
    sectors: [
      {
        market: "KOSPI",
        sectorName: "반도체 · AI 인프라",
        changePercent: 2.45,
        summary:
          "북미 빅테크 설비투자 확대 전망과 HBM3E 출하 증가 기대감으로 외국인 매수세가 집중되었습니다.",
      },
      {
        market: "KOSPI",
        sectorName: "금융 · 밸류업",
        changePercent: 1.12,
        summary:
          "배당 기준일 도래 및 자사주 소각 등 주주환원 강화 기대감에 은행·보험주가 강세를 보였습니다.",
      },
      {
        market: "KOSPI",
        sectorName: "2차전지 · 소재",
        changePercent: -0.94,
        summary:
          "유럽 전기차 판매 둔화 우려가 남아 있어 단기 차익 실현 매물이 출회되었습니다.",
      },
    ],
    news: [
      {
        newsId: 1,
        title: "외국인, 코스피 반도체 대형주 이틀 연속 순매수",
        publisher: "한국경제",
        publishedAt: "2026-12-15T07:40:00+09:00",
        newsUrl: "https://www.hankyung.com",
      },
      {
        newsId: 2,
        title: "AI 서버용 고대역폭메모리(HBM) 수출 전년 대비 +28.4% 증가",
        publisher: "매일경제",
        publishedAt: "2026-12-15T07:15:00+09:00",
        newsUrl: "https://www.mk.co.kr",
      },
      {
        newsId: 3,
        title: "미 나스닥 강세 마감… 빅테크 AI 인프라 투자 확대 재확인",
        publisher: "서울경제",
        publishedAt: "2026-12-15T06:50:00+09:00",
        newsUrl: "https://www.sedaily.com",
      },
    ],
    audio: {
      trackType: "MARKET",
      title: "2026년 12월 15일 시황 오디오 브리핑",
      subtitle: "1. 시황 오디오 리포트 (전체 공통)",
      audioUrl: "/audio/market-briefing.wav",
      durationSec: 28,
    },
  },
  portfolioReport: {
    portfolioReportId: 508,
    portfolioId: 12,
    userName: "김투자",
    title: "보유 반도체 비중 상승으로 오늘 포트폴리오 평가액 +1.43%",
    valuationCurrency: "KRW",
    holdingCount: 6,
    dailyProfitLoss: 684000,
    dailyReturnRate: 1.43,
    benchmarkComparison: "코스피(+0.69%) 대비 +0.74%p 초과",
    keyContributingStocksTitle: "삼성전자 · SK하이닉스",
    keyContributingStocksSummary: "일간 수익 +₩592,000 합산 기여",
    keyContributingSectorsTitle: "반도체 · AI 인프라",
    keyContributingSectorsSummary: "일간 수익 +₩475,600 · 비중 62.7%",
    personalizedSummary:
      "보유 중인 삼성전자(34.2%)와 SK하이닉스(18.5%)가 금일 시장 상승을 주도하며 포트폴리오 일간 수익에 +₩592,000 기여했습니다.",
    impactAnalysis:
      "반도체 업종 외국인 수급 유입이 보유 핵심 종목의 단기 모멘텀을 강화하고 있으나, 기술주 비중 집중에 따른 변동성 관리가 필요합니다.",
    positiveFactors:
      "반도체 업종 외국인 수급 유입과 HBM 수출 증가세가 보유 핵심 종목의 단기 모멘텀을 강화하고 있습니다.",
    cautions:
      "전체 자산의 62.7%가 반도체·AI 섹터에 집중되어 있어 글로벌 금리 및 빅테크 실적 발표 시 변동성 확대에 유의가 필요합니다.",
    checklist: [
      "삼성전자·SK하이닉스 외국인 순매수 연속성 및 환율(1,400원선) 추이 확인",
      "이번 주 미국 FOMC 의사록 및 물가 지표 발표 전 현금 비중 점검",
      "배당 기준일 도래 금융주(KB금융) 배당락 일정 체크",
    ],
    generatedAt: "2026-12-15T08:05:00+09:00",
    contributions: [
      {
        stockId: 1,
        ticker: "005930",
        companyName: "삼성전자",
        weightPercent: 34.2,
        changeAmount: 350760,
        changePercent: 2.15,
        summary:
          "외국인 순매수 유입과 HBM3E 공급 확대 기대감으로 상승하며 포트폴리오 수익을 견인했습니다.",
      },
      {
        stockId: 2,
        ticker: "NVDA",
        companyName: "NVIDIA",
        weightPercent: 28.5,
        changeAmount: -116400,
        changePercent: -0.84,
        summary:
          "연준 회의 경계감에 따른 단기 차익 실현 매물로 소폭 조정받았습니다.",
      },
      {
        stockId: 3,
        ticker: "000660",
        companyName: "SK하이닉스",
        weightPercent: 18.5,
        changeAmount: 241240,
        changePercent: 2.72,
        summary:
          "북미 AI 데이터센터향 메모리 수요 견조 확인으로 업종 내 가장 높은 상승률을 기록했습니다.",
      },
      {
        stockId: 4,
        ticker: "105560",
        companyName: "KB금융",
        weightPercent: 10.3,
        changeAmount: 132000,
        changePercent: 1.38,
        summary:
          "밸류업 프로그램 기반 주주환원 확대 기대감으로 안정적인 상승 흐름을 보였습니다.",
      },
      {
        stockId: 5,
        ticker: "035420",
        companyName: "NAVER",
        weightPercent: 8.5,
        changeAmount: 76400,
        changePercent: 0.92,
        summary:
          "클라우드·커머스 수익성 개선 전망이 반영되며 완만한 반등을 기록했습니다.",
      },
    ],
    audio: {
      trackType: "PORTFOLIO",
      title: "김투자님 포트폴리오 맞춤 브리핑",
      subtitle: "2. 내 포트폴리오 맞춤 오디오 (개인화)",
      audioUrl: "/audio/portfolio-briefing.wav",
      durationSec: 24,
    },
  },
};

function buildHistoricalReport(
  date: string,
  dayOfWeekLabel: string,
  title: string,
  sentiment: MarketReportDetail["marketSentiment"],
  sentimentLabel: string,
  kospiValue: number,
  kospiDiff: number,
  kospiPct: number,
  dailyPnl: number,
  dailyRet: number
): DailyReportBundle {
  return {
    ...REPORT_1215,
    reportDate: date,
    dayOfWeekLabel,
    isWeekdayReport: !["토", "일"].includes(dayOfWeekLabel),
    publishedAt: `${date}T08:00:00+09:00`,
    baseAsOf: `${date.replaceAll("-", ".")} 08:00 KST`,
    marketReport: {
      ...REPORT_1215.marketReport,
      reportDate: date,
      publishedAt: `${date}T08:00:00+09:00`,
      title,
      marketSentiment: sentiment,
      sentimentLabel,
      marketSummary: `${date.replaceAll("-", ".")} 기준 코스피는 ${kospiValue.toLocaleString("ko-KR")}선(${kospiPct >= 0 ? "+" : ""}${kospiPct.toFixed(2)}%)에서 마감했습니다. 주요 거시경제 지표와 업종별 수급 흐름에 따라 차별화 장세가 전개되었습니다.`,
      indices: [
        {
          indexCode: "KOSPI",
          label: "KOSPI",
          indexValue: kospiValue,
          changePoints: kospiDiff,
          changePercent: kospiPct,
        },
        ...REPORT_1215.marketReport.indices.slice(1),
      ],
      audio: {
        ...REPORT_1215.marketReport.audio,
        title: `${date.slice(0, 4)}년 ${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일 시황 오디오 브리핑`,
      },
    },
    portfolioReport: REPORT_1215.portfolioReport
      ? {
          ...REPORT_1215.portfolioReport,
          title:
            dailyPnl >= 0
              ? `반도체·금융 동반 강세로 포트폴리오 평가액 +${dailyRet.toFixed(2)}%`
              : `미국 기술주 차익실현 영향으로 포트폴리오 평가액 ${dailyRet.toFixed(2)}%`,
          dailyProfitLoss: dailyPnl,
          dailyReturnRate: dailyRet,
          generatedAt: `${date}T08:05:00+09:00`,
        }
      : null,
  };
}

export const MOCK_REPORTS_BY_DATE: Record<string, DailyReportBundle> = {
  "2026-12-15": REPORT_1215,
  "2026-12-14": buildHistoricalReport(
    "2026-12-14",
    "월",
    "반도체 업황 반등과 미 금리 동결 기대감, 코스피 +0.69%",
    "MILDLY_BULLISH",
    "완만한 강세",
    2666.12,
    18.1,
    0.68,
    512000,
    1.07
  ),
  "2026-12-11": buildHistoricalReport(
    "2026-12-11",
    "금",
    "미국 CPI 경계감 속 관망세 유입, 업종별 순환매 장세",
    "NEUTRAL",
    "중립",
    2648.02,
    -4.35,
    -0.16,
    -148000,
    -0.31
  ),
  "2026-12-10": buildHistoricalReport(
    "2026-12-10",
    "목",
    "금융·자동차 밸류업 수급 유입으로 코스피 강보합 마감",
    "MILDLY_BULLISH",
    "완만한 강세",
    2652.37,
    11.8,
    0.45,
    295000,
    0.62
  ),
  "2026-12-09": buildHistoricalReport(
    "2026-12-09",
    "수",
    "외국인 선물 매도 출회로 대형주 중심 단기 숨고르기",
    "MILDLY_BEARISH",
    "완만한 약세",
    2640.57,
    -16.2,
    -0.61,
    -312000,
    -0.65
  ),
  "2026-12-08": buildHistoricalReport(
    "2026-12-08",
    "화",
    "AI 인프라 투자 확대 재확인, 나스닥·반도체 동반 상승",
    "BULLISH",
    "강세",
    2656.77,
    29.4,
    1.12,
    740000,
    1.56
  ),
  "2026-12-07": buildHistoricalReport(
    "2026-12-07",
    "월",
    "주초 외국인 현물 매수 전환, 코스피 2,620선 회복",
    "MILDLY_BULLISH",
    "완만한 강세",
    2627.37,
    14.5,
    0.55,
    380000,
    0.8
  ),
  "2026-12-04": buildHistoricalReport(
    "2026-12-04",
    "금",
    "고용지표 대기 속 제한적 등락, 방어주·금융주 선방",
    "NEUTRAL",
    "중립",
    2612.87,
    3.1,
    0.12,
    125000,
    0.26
  ),
};

export function getMockCalendar(month: string): DailyReportCalendarResponse {
  return {
    month,
    availableDates: MOCK_AVAILABLE_DATES.filter((d) => d.startsWith(month)),
    latestDate: LATEST_REPORT_DATE,
  };
}
