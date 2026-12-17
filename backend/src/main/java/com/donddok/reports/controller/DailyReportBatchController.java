package com.donddok.reports.controller;

import com.donddok.common.ApiResponse;
import com.donddok.reports.batch.DailyReportBatchService;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;

/**
 * 개발/테스트용 데일리 리포트 배치 수동 실행 엔드포인트.
 * 운영 환경에서는 donddok.report.batch.manual-trigger-enabled=false로 비활성화할 수 있습니다.
 */
@RestController
@RequestMapping("/api/v1/reports/daily/batch")
@ConditionalOnProperty(
        name = "donddok.report.batch.manual-trigger-enabled",
        havingValue = "true",
        matchIfMissing = true
)
public class DailyReportBatchController {

    private static final ZoneId KST = ZoneId.of("Asia/Seoul");

    private final DailyReportBatchService batchService;

    public DailyReportBatchController(DailyReportBatchService batchService) {
        this.batchService = batchService;
    }

    @PostMapping("/run")
    public ApiResponse<Map<String, String>> runBatchManually(
            @RequestParam(required = false) String date
    ) {
        LocalDate targetDate = (date != null && !date.isBlank())
                ? LocalDate.parse(date)
                : LocalDate.now(KST);
        batchService.runDailyBatch(targetDate);
        return ApiResponse.ok(Map.of(
                "status", "COMPLETED",
                "reportDate", targetDate.toString()
        ));
    }
}
