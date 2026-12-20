package com.donddok.reports.controller;

import com.donddok.common.ApiResponse;
import com.donddok.reports.notification.ReportNotificationService;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/reports/notification")
public class ReportNotificationController {

    private final ReportUserResolver userResolver;
    private final ReportNotificationService notificationService;

    public ReportNotificationController(
            ReportUserResolver userResolver,
            ReportNotificationService notificationService
    ) {
        this.userResolver = userResolver;
        this.notificationService = notificationService;
    }

    public record NotificationSettingResponse(boolean enabled) {}

    public record NotificationSettingRequest(Boolean enabled) {}

    @GetMapping
    public ApiResponse<NotificationSettingResponse> getNotificationSetting(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader
    ) {
        Long resolvedUserId = userResolver.extractRequiredUserId(authHeader);
        return ApiResponse.ok(new NotificationSettingResponse(notificationService.getNotificationEnabled(resolvedUserId)));
    }

    @PutMapping
    public ApiResponse<NotificationSettingResponse> updateNotificationSetting(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authHeader,
            @RequestBody NotificationSettingRequest request
    ) {
        if (request == null || request.enabled() == null) {
            throw new IllegalArgumentException("알림 설정값(enabled)이 필요합니다.");
        }
        Long resolvedUserId = userResolver.extractRequiredUserId(authHeader);
        boolean saved = notificationService.updateNotificationEnabled(resolvedUserId, request.enabled());
        return ApiResponse.ok(new NotificationSettingResponse(saved));
    }
}
