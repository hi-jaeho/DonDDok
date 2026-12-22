package com.donddok.settings.controller;

import com.donddok.users.security.JwtTokenProvider;
import com.donddok.users.security.JwtTokenProvider.UnauthorizedTokenException;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AccountSettingsController {

    private static final Logger log = LoggerFactory.getLogger(AccountSettingsController.class);

    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    public AccountSettingsController(
            JdbcTemplate jdbc,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider
    ) {
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    public record SettingsPayload(
        Boolean allAlerts,
        Boolean reportAlerts,
        Boolean disclosureAlerts,
        Boolean autoPlayNextAudio,
        Double playbackSpeed
    ) {}

    public record PasswordChangeRequest(String currentPassword, String newPassword) {}

    public record WithdrawRequest(String password) {}

    @GetMapping("/api/v1/settings")
    public ResponseEntity<?> getSettings(
        @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
        @RequestHeader(value = "X-User-Id", required = false) Long headerUserId
    ) {
        Long userId = resolveUserId(authHeader, headerUserId);
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "인증이 필요합니다."));
        }

        var rows = jdbc.queryForList("""
            SELECT all_alerts, report_alerts, disclosure_alerts, auto_play_next_audio, playback_speed
            FROM user_settings WHERE user_id = ?
            """, userId);

        if (rows.isEmpty()) {
            return ResponseEntity.ok(Map.of(
                "allAlerts", true,
                "reportAlerts", true,
                "disclosureAlerts", true,
                "autoPlayNextAudio", true,
                "playbackSpeed", 1.2
            ));
        }

        var row = rows.get(0);
        return ResponseEntity.ok(Map.of(
            "allAlerts", toBool(row.get("all_alerts")),
            "reportAlerts", toBool(row.get("report_alerts")),
            "disclosureAlerts", toBool(row.get("disclosure_alerts")),
            "autoPlayNextAudio", toBool(row.get("auto_play_next_audio")),
            "playbackSpeed", row.get("playback_speed") != null ? row.get("playback_speed") : 1.2
        ));
    }

    @PatchMapping("/api/v1/settings")
    public ResponseEntity<?> patchSettings(
        @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
        @RequestHeader(value = "X-User-Id", required = false) Long headerUserId,
        @RequestBody SettingsPayload body
    ) {
        Long userId = resolveUserId(authHeader, headerUserId);
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "인증이 필요합니다."));
        }

        double speed = (body.playbackSpeed() != null
            && (body.playbackSpeed() == 1.0 || body.playbackSpeed() == 1.2 || body.playbackSpeed() == 1.5))
            ? body.playbackSpeed()
            : 1.2;

        jdbc.update("""
            INSERT INTO user_settings
              (user_id, all_alerts, report_alerts, disclosure_alerts, auto_play_next_audio, playback_speed)
            VALUES (?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
              all_alerts = VALUES(all_alerts),
              report_alerts = VALUES(report_alerts),
              disclosure_alerts = VALUES(disclosure_alerts),
              auto_play_next_audio = VALUES(auto_play_next_audio),
              playback_speed = VALUES(playback_speed)
            """,
            userId,
            boolToInt(body.allAlerts(), true),
            boolToInt(body.reportAlerts(), true),
            boolToInt(body.disclosureAlerts(), true),
            boolToInt(body.autoPlayNextAudio(), true),
            speed
        );

        return ResponseEntity.ok(Map.of("updated", true));
    }

    @PatchMapping("/api/v1/settings/password")
    public ResponseEntity<?> changePassword(
        @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
        @RequestHeader(value = "X-User-Id", required = false) Long headerUserId,
        @RequestBody PasswordChangeRequest body
    ) {
        Long userId = resolveUserId(authHeader, headerUserId);
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "인증이 필요합니다."));
        }
        if (body.newPassword() == null || body.newPassword().length() < 8) {
            return ResponseEntity.badRequest().body(Map.of("message", "새 비밀번호는 8자 이상이어야 합니다."));
        }

        var rows = jdbc.queryForList("SELECT * FROM users WHERE user_id = ?", userId);
        if (rows.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "사용자를 찾을 수 없습니다."));
        }

        String storedHash = extractPasswordHash(rows.get(0));
        if (storedHash == null || body.currentPassword() == null || !matchesPassword(body.currentPassword(), storedHash)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", "현재 비밀번호가 일치하지 않습니다."));
        }

        jdbc.update("UPDATE users SET password_hash = ? WHERE user_id = ?", passwordEncoder.encode(body.newPassword()), userId);
        return ResponseEntity.ok(Map.of("updated", true));
    }

    @DeleteMapping("/api/v1/users/me")
    public ResponseEntity<?> deleteUserMe(
        @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
        @RequestHeader(value = "X-User-Id", required = false) Long headerUserId,
        @RequestBody(required = false) WithdrawRequest body
    ) {
        return handleWithdraw(authHeader, headerUserId, body);
    }

    @PostMapping("/api/v1/settings/withdraw")
    public ResponseEntity<?> withdrawSettings(
        @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
        @RequestHeader(value = "X-User-Id", required = false) Long headerUserId,
        @RequestBody(required = false) WithdrawRequest body
    ) {
        return handleWithdraw(authHeader, headerUserId, body);
    }

    private ResponseEntity<?> handleWithdraw(
        String authHeader,
        Long headerUserId,
        WithdrawRequest body
    ) {
        Long userId = resolveUserId(authHeader, headerUserId);
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "인증이 필요합니다."));
        }

        if (body == null || body.password() == null || body.password().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "현재 비밀번호를 입력해 주세요."));
        }

        var rows = jdbc.queryForList("SELECT * FROM users WHERE user_id = ?", userId);
        if (rows.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "사용자를 찾을 수 없습니다."));
        }

        String storedHash = extractPasswordHash(rows.get(0));
        if (storedHash == null) {
            log.warn("Withdraw failed: password hash column not found for userId={}", userId);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", "비밀번호가 일치하지 않습니다."));
        }

        if (!matchesPassword(body.password(), storedHash)) {
            log.warn("Withdraw password mismatch for userId={}, prefix={}",
                    userId, storedHash.substring(0, Math.min(6, storedHash.length())));
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", "비밀번호가 일치하지 않습니다."));
        }

        try {
            int updated = jdbc.update(
                "UPDATE users SET is_deleted = 1, deleted_at = NOW() WHERE user_id = ?",
                userId
            );
            if (updated == 0) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "대상 계정을 찾을 수 없습니다."));
            }
            return ResponseEntity.ok(Map.of("withdrawn", true));
        } catch (Exception e) {
            log.error("Withdraw update failed for userId={}", userId, e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("message", "회원탈퇴 처리 중 오류가 발생했습니다."));
        }
    }

    private boolean matchesPassword(String rawPassword, String storedHash) {
        String normalized = storedHash.trim();
        try {
            if (normalized.startsWith("{")) {
                return passwordEncoder.matches(rawPassword, normalized);
            }
            if (normalized.startsWith("$2a$") || normalized.startsWith("$2b$") || normalized.startsWith("$2y$")) {
                return passwordEncoder.matches(rawPassword, "{bcrypt}" + normalized);
            }
            return passwordEncoder.matches(rawPassword, normalized) || rawPassword.equals(normalized);
        } catch (Exception e) {
            log.warn("Password match fallback failed: {}", e.getMessage());
            return false;
        }
    }

    private String extractPasswordHash(Map<String, Object> row) {
        for (String key : new String[]{"password_hash", "passwordHash", "password"}) {
            Object val = row.get(key);
            if (val != null && !String.valueOf(val).isBlank()) {
                return String.valueOf(val);
            }
        }
        return null;
    }

    private Long resolveUserId(String authHeader, Long headerUserId) {
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7).trim();
            if (!token.isEmpty()) {
                try {
                    return jwtTokenProvider.parseUserId(token);
                } catch (UnauthorizedTokenException ignored) {
                    return null;
                }
            }
        }
        return headerUserId;
    }

    private static boolean toBool(Object val) {
        if (val instanceof Boolean b) return b;
        if (val instanceof Number n) return n.intValue() != 0;
        return true;
    }

    private static int boolToInt(Boolean val, boolean defaultValue) {
        return (val != null ? val : defaultValue) ? 1 : 0;
    }
}