package com.donddok.reports.service;

import com.donddok.reports.dto.DailyReportDtos.*;
import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Component
public class DailyReportFallbackProvider {

    public static final LocalDate DEFAULT_LATEST_DATE = LocalDate.of(2026, 12, 15);
    private static final DateTimeFormatter ISO_KST = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss'+09:00'");

    public String dayOfWeekLabel(LocalDate date) {
        return switch (date.getDayOfWeek()) {
            case MONDAY -> "월";
            case TUESDAY -> "화";
            case WEDNESDAY -> "수";
            case THURSDAY -> "목";
            case FRIDAY -> "금";
            case SATURDAY -> "토";
            case SUNDAY -> "일";
        };
    }

    public boolean isWeekday(LocalDate date) {
        DayOfWeek dow = date.getDayOfWeek();
        return dow != DayOfWeek.SATURDAY && dow != DayOfWeek.SUNDAY;
    }

    public String formatIsoKst(LocalDateTime dt) {
        return dt.format(ISO_KST);
    }

    public List<String> defaultAvailableDates(String month) {
        List<String> dates = List.of(
                "2026-12-04",
                "2026-12-07",
                "2026-12-08",
                "2026-12-09",
                "2026-12-10",
                "2026-12-11",
                "2026-12-14",
                "2026-12-15"
        );
        return dates.stream().filter(d -> d.startsWith(month)).toList();
    }

    public List<MarketIndexItem> defaultIndices(LocalDate date) {
        int seed = date.getDayOfMonth();
        double kospi = 2640.0 + (seed % 10) * 4.5;
        double kospiDiff = (seed % 2 == 0) ? 14.2 : 18.4;
        double kospiPct = Math.round((kospiDiff / kospi) * 10000.0) / 100.0;

        return List.of(
                new MarketIndexItem("KOSPI", "KOSPI", kospi, kospiDiff, kospiPct),
                new MarketIndexItem("KOSDAQ", "KOSDAQ", 862.45, 6.32, 0.74),
                new MarketIndexItem("SP500", "S&P 500", 6090.27, 15.16, 0.25),
                new MarketIndexItem("NASDAQ", "NASDAQ", 19842.10, 112.30, 0.57)
        );
    }

    public List<SectorTrendItem> defaultSectors() {
        return List.of(
                new SectorTrendItem(
                        "KOSPI",
                        "반도체 · AI 인프라",
                        2.45,
                        "북미 빅테크 설비투자 확대 전망과 HBM3E 출하 증가 기대감으로 외국인 매수세가 집중되었습니다."
                ),
                new SectorTrendItem(
                        "KOSPI",
                        "금융 · 밸류업",
                        1.12,
                        "배당 기준일 도래 및 자사주 소각 등 주주환원 강화 기대감에 은행·보험주가 강세를 보였습니다."
                ),
                new SectorTrendItem(
                        "KOSPI",
                        "2차전지 · 소재",
                        -0.94,
                        "유럽 전기차 판매 둔화 우려가 남아 있어 단기 차익 실현 매물이 출회되었습니다."
                )
        );
    }

    public List<ReportNewsItem> defaultNews(LocalDate date) {
        String dateStr = date.toString();
        return List.of(
                new ReportNewsItem(
                        1L,
                        "외국인, 코스피 반도체 대형주 이틀 연속 순매수",
                        "한국경제",
                        dateStr + "T07:40:00+09:00",
                        "https://www.hankyung.com"
                ),
                new ReportNewsItem(
                        2L,
                        "AI 서버용 고대역폭메모리(HBM) 수출 전년 대비 +28.4% 증가",
                        "매일경제",
                        dateStr + "T07:15:00+09:00",
                        "https://www.mk.co.kr"
                ),
                new ReportNewsItem(
                        3L,
                        "미 나스닥 강세 마감… 빅테크 AI 인프라 투자 확대 재확인",
                        "서울경제",
                        dateStr + "T06:50:00+09:00",
                        "https://www.sedaily.com"
                )
        );
    }

    public List<String> defaultSummaryLines() {
        return List.of(
                "미국 기술주 반등과 원/달러 환율 안정에 힘입어 외국인·기관 동반 순매수가 유입되었습니다.",
                "HBM 공급 확대 기대감이 반영된 반도체 대형주와 저PBR 금융·자동차 업종이 지수 상승을 주도했습니다.",
                "이번 주 미국 FOMC 의사록 공개를 앞두고 업종별 순환매 장세가 이어질 가능성이 높습니다."
        );
    }

    public MarketReportDetail defaultMarketReport(LocalDate date) {
        String dateStr = date.toString();
        return new MarketReportDetail(
                100L + date.getDayOfMonth(),
                dateStr,
                dateStr + "T08:00:00+09:00",
                "반도체 대형주 외국인 순매수 유입, 코스피 2,680선 안착",
                "MILDLY_BULLISH",
                "완만한 강세",
                defaultSummaryLines(),
                "코스피는 외국인 순매수 전환에 힘입어 2,684선으로 마감했습니다. 미국 증시는 연준 금리 동결 기대감이 유입되며 나스닥 중심 강세를 보였습니다.",
                "국내 증시는 장 초반 보합권에서 출발했으나 외국인 투자자의 전기·전자 업종 순매수 확대에 힘입어 상승폭을 키웠습니다. 특히 AI 서버용 고대역폭메모리(HBM3E) 출하량 증가 전망이 반도체 밸류체인 전반의 투자 심리를 개선했습니다.",
                "원/달러 환율 1,398.50원(-3.20원) 안정화 · 미 10년물 국채금리 4.18%(-4bp)",
                "금융 데이터 API · OpenDART · 주요 경제지 종합",
                defaultIndices(date),
                defaultSectors(),
                defaultNews(date),
                new ReportAudioTrack(
                        "MARKET",
                        String.format("%d년 %d월 %d일 시황 오디오 브리핑", date.getYear(), date.getMonthValue(), date.getDayOfMonth()),
                        "1. 시황 오디오 리포트 (전체 공통)",
                        "/audio/market-briefing.wav",
                        28
                )
        );
    }

    public List<PortfolioContributionItem> defaultContributions() {
        return List.of(
                new PortfolioContributionItem(
                        1L, "005930", "삼성전자", 34.2, 350760, 2.15,
                        "외국인 순매수 유입과 HBM3E 공급 확대 기대감으로 상승하며 포트폴리오 수익을 견인했습니다."
                ),
                new PortfolioContributionItem(
                        2L, "NVDA", "NVIDIA", 28.5, -116400, -0.84,
                        "연준 회의 경계감에 따른 단기 차익 실현 매물로 소폭 조정받았습니다."
                ),
                new PortfolioContributionItem(
                        3L, "000660", "SK하이닉스", 18.5, 241240, 2.72,
                        "북미 AI 데이터센터향 메모리 수요 견조 확인으로 업종 내 가장 높은 상승률을 기록했습니다."
                ),
                new PortfolioContributionItem(
                        4L, "105560", "KB금융", 10.3, 132000, 1.38,
                        "밸류업 프로그램 기반 주주환원 확대 기대감으로 안정적인 상승 흐름을 보였습니다."
                ),
                new PortfolioContributionItem(
                        5L, "035420", "NAVER", 8.5, 76400, 0.92,
                        "클라우드·커머스 수익성 개선 전망이 반영되며 완만한 반등을 기록했습니다."
                )
        );
    }

    public List<String> defaultChecklist() {
        return List.of(
                "삼성전자·SK하이닉스 외국인 순매수 연속성 및 환율(1,400원선) 추이 확인",
                "이번 주 미국 FOMC 의사록 및 물가 지표 발표 전 현금 비중 점검",
                "배당 기준일 도래 금융주(KB금융) 배당락 일정 체크"
        );
    }

    public PortfolioReportDetail defaultPortfolioReport(LocalDate date, Long portfolioId, String userName) {
        String dateStr = date.toString();
        return new PortfolioReportDetail(
                500L + date.getDayOfMonth(),
                portfolioId != null ? portfolioId : 12L,
                userName != null ? userName : "김투자",
                "보유 반도체 비중 상승으로 오늘 포트폴리오 평가액 +1.43%",
                "KRW",
                5,
                684000,
                1.43,
                "코스피(+0.69%) 대비 +0.74%p 초과",
                "삼성전자 · SK하이닉스",
                "일간 수익 +₩592,000 합산 기여",
                "반도체 · AI 인프라",
                "일간 수익 +₩475,600 · 비중 62.7%",
                "보유 중인 삼성전자(34.2%)와 SK하이닉스(18.5%)가 금일 시장 상승을 주도하며 포트폴리오 일간 수익에 +₩592,000 기여했습니다.",
                "반도체 업종 외국인 수급 유입이 보유 핵심 종목의 단기 모멘텀을 강화하고 있으나, 기술주 비중 집중에 따른 변동성 관리가 필요합니다.",
                "반도체 업종 외국인 수급 유입과 HBM 수출 증가세가 보유 핵심 종목의 단기 모멘텀을 강화하고 있습니다.",
                "전체 자산의 62.7%가 반도체·AI 섹터에 집중되어 있어 글로벌 금리 및 빅테크 실적 발표 시 변동성 확대에 유의가 필요합니다.",
                defaultChecklist(),
                dateStr + "T08:05:00+09:00",
                defaultContributions(),
                new ReportAudioTrack(
                        "PORTFOLIO",
                        (userName != null ? userName : "김투자") + "님 포트폴리오 맞춤 브리핑",
                        "2. 내 포트폴리오 맞춤 오디오 (개인화)",
                        "/audio/portfolio-briefing.wav",
                        24
                )
        );
    }
}
