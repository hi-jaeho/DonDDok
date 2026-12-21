package com.donddok.reports.notification;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.LocalDate;
import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@EnabledIfEnvironmentVariable(named = "RUN_MAIL_INTEGRATION_TEST", matches = "true")
class ReportNotificationMailManualTest {

    private static final ZoneId KST = ZoneId.of("Asia/Seoul");

    @Autowired
    private ReportNotificationService notificationService;

    @Autowired
    private ReportNotificationRepository notificationRepository;

    @Test
    void sendDailyReportEmailOnly_toFirstEnabledUser() throws InterruptedException {
        var userIds = notificationService.findNotificationEnabledUserIds();
        assertThat(userIds).isNotEmpty();

        Long targetUserId = userIds.get(0);
        LocalDate todayKst = LocalDate.now(KST);

        notificationService.sendDailyReportNotificationAsync(targetUserId, todayKst);

        // Wait for @Async mail sending and DB logging to finish
        boolean sent = false;
        for (int i = 0; i < 30; i++) {
            if (notificationRepository.existsSentLogOnDate(targetUserId, NotificationType.DAILY_REPORT, todayKst)) {
                sent = true;
                break;
            }
            Thread.sleep(500);
        }

        assertThat(sent).isTrue();
    }
}
