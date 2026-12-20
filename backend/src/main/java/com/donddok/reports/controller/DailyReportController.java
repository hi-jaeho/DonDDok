package com.donddok.reports.controller;

import com.donddok.common.ApiResponse;
import com.donddok.reports.dto.DailyReportDtos.*;
import com.donddok.reports.service.DailyReportService;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/reports/daily")
public class DailyReportController {

    private final DailyReportService dailyReportService;
    private final ReportUserResolver userResolver;

    public DailyReportController(DailyReportService dailyReportService, ReportUserResolver userResolver) {
        this.dailyReportService = dailyReportService;
        this.userResolver = userResolver;
    }

    /**
     * FS-DR-001~004, FS-DR-024~025
     * 특정 날짜(기본: 최신 발행일)의 공통 시장 + 개인화 리포트 메타·오디오 조회
     */
    @GetMapping
    public ApiResponse<DailyReportBundle> getDailyReport(
            @RequestParam(required = false) String date,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader
    ) {
        Long resolvedUserId = userResolver.extractOptionalUserId(authHeader);
        return ApiResponse.ok(dailyReportService.getDailyReport(date, resolvedUserId));
    }

    /**
     * FS-DR-024~025
     * 월별 리포트 발행 날짜 목록 조회 (달력 선택용)
     */
    @GetMapping("/calendar")
    public ApiResponse<DailyReportCalendarResponse> getCalendar(
            @RequestParam(required = false) String month
    ) {
        return ApiResponse.ok(dailyReportService.getCalendar(month));
    }

    /**
     * FS-DR-006~012
     * 시장 동향 분석 상세 조회
     */
    @GetMapping("/{reportDate}/market")
    public ApiResponse<MarketReportDetail> getMarketReport(
            @PathVariable String reportDate
    ) {
        return ApiResponse.ok(dailyReportService.getMarketReportDetail(reportDate));
    }

    /**
     * FS-DR-013~024
     * 내 포트폴리오 맞춤 요약 상세 조회
     */
    @GetMapping("/{reportDate}/portfolio")
    public ApiResponse<PortfolioReportDetail> getPortfolioReport(
            @PathVariable String reportDate,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader
    ) {
        Long resolvedUserId = userResolver.extractOptionalUserId(authHeader);
        return ApiResponse.ok(dailyReportService.getPortfolioReportDetail(reportDate, resolvedUserId));
    }
}
