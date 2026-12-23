package com.donddok.users.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "user_settings")
public class UserSetting {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "setting_id")
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "push_enabled", nullable = false)
    private boolean pushEnabled = true;

    @Column(name = "community_alert_enabled", nullable = false)
    private boolean communityAlertEnabled = true;

    @Column(name = "portfolio_alert_enabled", nullable = false)
    private boolean portfolioAlertEnabled = true;

    @Column(name = "sound_enabled", nullable = false)
    private boolean soundEnabled = true;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    protected UserSetting() {
    }

    public UserSetting(User user) {
        this.user = user;
        this.pushEnabled = true;
        this.communityAlertEnabled = true;
        this.portfolioAlertEnabled = true;
        this.soundEnabled = true;
    }

    @PrePersist
    protected void onCreate() {
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public boolean isPushEnabled() {
        return pushEnabled;
    }

    public boolean isCommunityAlertEnabled() {
        return communityAlertEnabled;
    }

    public boolean isPortfolioAlertEnabled() {
        return portfolioAlertEnabled;
    }

    public boolean isSoundEnabled() {
        return soundEnabled;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void updateSettings(
            Boolean pushEnabled,
            Boolean communityAlertEnabled,
            Boolean portfolioAlertEnabled,
            Boolean soundEnabled
    ) {
        if (pushEnabled != null) {
            this.pushEnabled = pushEnabled;
        }
        if (communityAlertEnabled != null) {
            this.communityAlertEnabled = communityAlertEnabled;
        }
        if (portfolioAlertEnabled != null) {
            this.portfolioAlertEnabled = portfolioAlertEnabled;
        }
        if (soundEnabled != null) {
            this.soundEnabled = soundEnabled;
        }
    }
}