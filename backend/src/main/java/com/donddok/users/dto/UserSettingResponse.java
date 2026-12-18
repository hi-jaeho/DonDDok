package com.donddok.users.dto;

import com.donddok.users.domain.UserSetting;

public record UserSettingResponse(
        boolean pushEnabled,
        boolean communityAlertEnabled,
        boolean portfolioAlertEnabled,
        boolean soundEnabled
) {
    public static UserSettingResponse from(UserSetting setting) {
        return new UserSettingResponse(
                setting.isPushEnabled(),
                setting.isCommunityAlertEnabled(),
                setting.isPortfolioAlertEnabled(),
                setting.isSoundEnabled()
        );
    }
}