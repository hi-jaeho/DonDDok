package com.donddok.reports.notification;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public class ReportNotificationRepository {

    private final JdbcTemplate jdbcTemplate;

    public ReportNotificationRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public record UserNotificationInfo(Long userId, String email, boolean enabled) {}

    public Optional<UserNotificationInfo> findActiveUserNotificationInfo(Long userId) {
        String sql = """
                SELECT user_id, email, report_notification_enabled
                FROM users
                WHERE user_id = ? AND is_deleted = 0
                LIMIT 1
                """;
        var rows = jdbcTemplate.query(sql, (rs, rowNum) -> new UserNotificationInfo(
                rs.getLong("user_id"),
                rs.getString("email"),
                rs.getBoolean("report_notification_enabled")
        ), userId);
        return rows.stream().findFirst();
    }

    public void updateReportNotificationEnabled(Long userId, boolean enabled) {
        String sql = """
                UPDATE users
                SET report_notification_enabled = ?
                WHERE user_id = ? AND is_deleted = 0
                """;
        jdbcTemplate.update(sql, enabled ? 1 : 0, userId);
    }

    public List<Long> findNotificationEnabledUserIds() {
        String sql = """
                SELECT user_id
                FROM users
                WHERE is_deleted = 0
                  AND report_notification_enabled = 1
                  AND email IS NOT NULL
                  AND TRIM(email) <> ''
                """;
        return jdbcTemplate.queryForList(sql, Long.class);
    }

    public boolean existsSentLogOnDate(Long userId, NotificationType type, LocalDate dateKst) {
        LocalDateTime start = dateKst.atStartOfDay();
        LocalDateTime end = dateKst.plusDays(1).atStartOfDay();
        String sql = """
                SELECT COUNT(*)
                FROM notification_logs
                WHERE user_id = ?
                  AND notification_type = ?
                  AND status = ?
                  AND sent_at >= ?
                  AND sent_at < ?
                """;
        Integer count = jdbcTemplate.queryForObject(
                sql,
                Integer.class,
                userId,
                type.name(),
                NotificationStatus.SENT.name(),
                Timestamp.valueOf(start),
                Timestamp.valueOf(end)
        );
        return count != null && count > 0;
    }

    public void insertNotificationLog(
            Long userId,
            NotificationType type,
            NotificationStatus status,
            LocalDateTime sentAt,
            String errorMessage
    ) {
        String sql = """
                INSERT INTO notification_logs (user_id, notification_type, status, sent_at, error_message)
                VALUES (?, ?, ?, ?, ?)
                """;
        jdbcTemplate.update(
                sql,
                userId,
                type.name(),
                status.name(),
                Timestamp.valueOf(sentAt),
                errorMessage
        );
    }
}
