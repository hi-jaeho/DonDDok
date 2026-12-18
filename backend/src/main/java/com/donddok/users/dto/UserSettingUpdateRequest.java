package com.donddok.users.dto;

public record UserSettingUpdateRequest(
        Boolean pushEnabled,
        Boolean communityAlertEnabled,
        Boolean portfolioAlertEnabled,
        Boolean soundEnabled
) {
}