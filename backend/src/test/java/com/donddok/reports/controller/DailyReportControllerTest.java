package com.donddok.reports.controller;

import com.donddok.common.GlobalExceptionHandler;
import com.donddok.reports.service.DailyReportFallbackProvider;
import com.donddok.reports.service.DailyReportService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(DailyReportController.class)
@Import({GlobalExceptionHandler.class, DailyReportFallbackProvider.class})
class DailyReportControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DailyReportService dailyReportService;

    private final DailyReportFallbackProvider fallback = new DailyReportFallbackProvider();

    @Test
    void getDailyReport_returnsSuccessBundle() throws Exception {
        LocalDate date = LocalDate.of(2026, 12, 15);
        var market = fallback.defaultMarketReport(date);
        var portfolio = fallback.defaultPortfolioReport(date, 12L, "김투자");
        var bundle = new com.donddok.reports.dto.DailyReportDtos.DailyReportBundle(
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
        var cal = new com.donddok.reports.dto.DailyReportDtos.DailyReportCalendarResponse(
                "2026-12",
                fallback.defaultAvailableDates("2026-12"),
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
