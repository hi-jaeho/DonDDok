package com.donddok.reports.controller;

import com.donddok.common.GlobalExceptionHandler;
import com.donddok.reports.dto.DailyReportDtos.*;
import com.donddok.reports.service.DailyReportService;
import com.donddok.users.security.JwtTokenProvider;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(DailyReportController.class)
@Import({GlobalExceptionHandler.class, ReportUserResolver.class})
class DailyReportControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DailyReportService dailyReportService;

    @MockitoBean
    private JwtTokenProvider jwtTokenProvider;

    @Test
    void getDailyReport_returnsSuccessBundle() throws Exception {
        var market = new MarketReportDetail(
                1L, "2026-12-15", "2026-12-15T08:00:00+09:00",
                "시장 리포트", "MILDLY_BULLISH", "완만한 강세",
                List.of("요약 1"), "요약 1", "시장 분석", "거시 지표", "금융 데이터 API",
                List.of(new MarketIndexItem("KOSPI", "KOSPI", 2680.0, 14.2, 0.53)),
                List.of(),
                List.of(),
                new ReportAudioTrack("MARKET", "시황 브리핑", "1. 시황 오디오", "/audio/market-briefing.wav", 28)
        );
        var portfolio = new PortfolioReportDetail(
                10L, 12L, "회원", "포트폴리오 리포트", "KRW",
                1, 10000, 1.0, "기준 평가액", "삼성전자", "핵심 종목", "반도체", "핵심 업종",
                "맞춤 요약", "영향 분석", "긍정 요인", "유의 사항",
                List.of("체크리스트 1"), "2026-12-15T08:00:00+09:00",
                List.of(), null
        );
        var bundle = new DailyReportBundle(
                "2026-12-15", "화", true, "2026-12-15T08:00:00+09:00",
                "2026.12.15 08:00 KST", true, market, portfolio
        );

        when(dailyReportService.getDailyReport(eq("2026-12-15"), any())).thenReturn(bundle);

        mockMvc.perform(get("/api/v1/reports/daily").param("date", "2026-12-15"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.reportDate").value("2026-12-15"))
                .andExpect(jsonPath("$.data.hasPortfolio").value(true))
                .andExpect(jsonPath("$.data.marketReport.indices[0].indexCode").value("KOSPI"));
    }

    @Test
    void getCalendar_returnsAvailableDates() throws Exception {
        var cal = new DailyReportCalendarResponse(
                "2026-12",
                List.of("2026-12-14", "2026-12-15"),
                "2026-12-15"
        );
        when(dailyReportService.getCalendar("2026-12")).thenReturn(cal);

        mockMvc.perform(get("/api/v1/reports/daily/calendar").param("month", "2026-12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.month").value("2026-12"))
                .andExpect(jsonPath("$.data.latestDate").value("2026-12-15"));
    }

    @Test
    void getMarketReport_invalidDate_returns400() throws Exception {
        when(dailyReportService.getMarketReportDetail("invalid-date"))
                .thenThrow(new IllegalArgumentException("날짜 형식이 올바르지 않습니다. (YYYY-MM-DD)"));

        mockMvc.perform(get("/api/v1/reports/daily/invalid-date/market"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("COMMON_VALIDATION_ERROR"));
    }
}
