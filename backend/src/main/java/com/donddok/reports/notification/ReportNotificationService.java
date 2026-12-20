package com.donddok.reports.notification;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
public class ReportNotificationService {

    private static final Logger log = LoggerFactory.getLogger(ReportNotificationService.class);
    private static final ZoneId KST = ZoneId.of("Asia/Seoul");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}");

    private final ReportNotificationRepository repository;
    private final Optional<JavaMailSender> mailSender;
    private final String mailHost;
    private final String mailUsername;
    private final String mailFrom;
    private final String reportBaseUrl;

    public ReportNotificationService(
            ReportNotificationRepository repository,
            Optional<JavaMailSender> mailSender,
            @Value("${spring.mail.host:}") String mailHost,
            @Value("${spring.mail.username:}") String mailUsername,
            @Value("${donddok.report.mail.from:}") String mailFrom,
            @Value("${donddok.report.base-url:http://localhost:3000}") String reportBaseUrl
    ) {
        this.repository = repository;
        this.mailSender = mailSender;
        this.mailHost = mailHost;
        this.mailUsername = mailUsername;
        this.mailFrom = mailFrom;
        this.reportBaseUrl = reportBaseUrl;
    }

    public boolean getNotificationEnabled(Long userId) {
        return repository.findActiveUserNotificationInfo(userId)
                .map(ReportNotificationRepository.UserNotificationInfo::enabled)
                .orElse(false);
    }

    public boolean updateNotificationEnabled(Long userId, boolean enabled) {
        var userInfo = repository.findActiveUserNotificationInfo(userId)
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));
        if (enabled && (userInfo.email() == null || userInfo.email().isBlank())) {
            throw new IllegalArgumentException("이메일이 등록되어 있지 않아요.");
        }
        repository.updateReportNotificationEnabled(userId, enabled);
        return enabled;
    }

    public List<Long> findNotificationEnabledUserIds() {
        return repository.findNotificationEnabledUserIds();
    }

    @Async
    public void sendDailyReportNotificationAsync(Long userId, LocalDate reportDate) {
        try {
            if (mailSender.isEmpty() || mailHost == null || mailHost.isBlank()) {
                log.info("SMTP 설정이 없어 데일리 리포트 메일 발송을 건너뜁니다. userId={}, date={}", userId, reportDate);
                return;
            }
            String fromAddress = resolveFromAddress();
            if (fromAddress == null) {
                log.info("발신 이메일 주소가 설정되지 않아 데일리 리포트 메일 발송을 건너뜁니다. userId={}, date={}", userId, reportDate);
                return;
            }

            var userOpt = repository.findActiveUserNotificationInfo(userId);
            if (userOpt.isEmpty()) {
                return;
            }
            var user = userOpt.get();
            if (!user.enabled() || user.email() == null || user.email().isBlank()) {
                return;
            }

            LocalDate todayKst = LocalDate.now(KST);
            if (repository.existsSentLogOnDate(userId, NotificationType.DAILY_REPORT, todayKst)) {
                return;
            }

            String subject = ReportNotificationEmailTemplate.buildSubject(reportDate);
            String reportUrl = buildReportUrl(reportDate);
            String plainBody = ReportNotificationEmailTemplate.buildPlainText(reportDate, reportUrl);
            String htmlBody = ReportNotificationEmailTemplate.buildHtml(reportDate, reportUrl);

            MimeMessage mimeMessage = mailSender.get().createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, StandardCharsets.UTF_8.name());
            helper.setFrom(fromAddress, "돈독 DonDDok");
            helper.setTo(user.email().trim());
            helper.setSubject(subject);
            helper.setText(plainBody, htmlBody);

            mailSender.get().send(mimeMessage);
            repository.insertNotificationLog(
                    userId,
                    NotificationType.DAILY_REPORT,
                    NotificationStatus.SENT,
                    LocalDateTime.now(KST),
                    null
            );
        } catch (Exception ex) {
            log.error("데일리 리포트 메일 발송 실패: userId={}, date={}", userId, reportDate, ex);
            try {
                repository.insertNotificationLog(
                        userId,
                        NotificationType.DAILY_REPORT,
                        NotificationStatus.FAILED,
                        LocalDateTime.now(KST),
                        sanitizeErrorMessage(ex)
                );
            } catch (Exception logEx) {
                log.error("알림 실패 로그 저장 실패: userId={}, date={}", userId, reportDate, logEx);
            }
        }
    }

    private String resolveFromAddress() {
        if (mailFrom != null && !mailFrom.isBlank()) {
            return mailFrom.trim();
        }
        if (mailUsername != null && !mailUsername.isBlank()) {
            return mailUsername.trim();
        }
        return null;
    }

    private String buildReportUrl(LocalDate reportDate) {
        String base = reportBaseUrl != null ? reportBaseUrl.trim() : "";
        while (base.endsWith("/")) {
            base = base.substring(0, base.length() - 1);
        }
        return base + "/reports?date=" + reportDate;
    }

    private String sanitizeErrorMessage(Exception ex) {
        String msg = ex.getMessage();
        String combined = (msg != null && !msg.isBlank())
                ? ex.getClass().getSimpleName() + ": " + EMAIL_PATTERN.matcher(msg).replaceAll("***")
                : ex.getClass().getSimpleName();
        return combined.length() <= 500 ? combined : combined.substring(0, 500);
    }
}
