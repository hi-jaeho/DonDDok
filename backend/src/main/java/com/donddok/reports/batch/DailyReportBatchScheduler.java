package com.donddok.reports.batch;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.ZoneId;

/**
 * 매일 오전 6시(KST) 데일리 시황·포트폴리오 리포트 배치 스케줄러.
 * donddok.report.batch.enabled=true 설정 시 활성화됩니다.
 */
@Component
@EnableScheduling
@ConditionalOnProperty(name = "donddok.report.batch.enabled", havingValue = "true")
public class DailyReportBatchScheduler {

    private static final ZoneId KST = ZoneId.of("Asia/Seoul");

    private final DailyReportBatchService batchService;

    public DailyReportBatchScheduler(DailyReportBatchService batchService) {
        this.batchService = batchService;
    }

    @Scheduled(cron = "0 0 6 * * MON-FRI", zone = "Asia/Seoul")
    public void runMorningReportBatch() {
        batchService.runDailyBatch(LocalDate.now(KST));
    }
}
