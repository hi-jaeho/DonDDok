package com.donddok.reports.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "daily_portfolio_reports")
public class DailyPortfolioReportEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "portfolio_report_id")
    private Long portfolioReportId;

    @Column(name = "market_report_id", nullable = false)
    private Long marketReportId;

    @Column(name = "portfolio_id", nullable = false)
    private Long portfolioId;

    @Column(name = "title", nullable = false, length = 200)
    private String title;

    @Column(name = "valuation_currency", nullable = false, length = 3)
    private String valuationCurrency;

    @Column(name = "key_contributing_stocks", columnDefinition = "TEXT")
    private String keyContributingStocks;

    @Column(name = "key_contributing_sectors", columnDefinition = "TEXT")
    private String keyContributingSectors;

    @Column(name = "positive_factors", columnDefinition = "TEXT")
    private String positiveFactors;

    @Column(name = "cautions", columnDefinition = "TEXT")
    private String cautions;

    @Column(name = "checklist", columnDefinition = "JSON")
    private String checklist;

    @Column(name = "personalized_summary", nullable = false, columnDefinition = "TEXT")
    private String personalizedSummary;

    @Column(name = "impact_analysis", nullable = false, columnDefinition = "TEXT")
    private String impactAnalysis;

    @Column(name = "action_items", columnDefinition = "TEXT")
    private String actionItems;

    @Column(name = "audio_title", length = 200)
    private String audioTitle;

    @Column(name = "audio_url", length = 500)
    private String audioUrl;

    @Column(name = "audio_duration_sec")
    private Integer audioDurationSec;

    @Column(name = "generated_at", nullable = false)
    private LocalDateTime generatedAt;

    public Long getPortfolioReportId() { return portfolioReportId; }
    public Long getMarketReportId() { return marketReportId; }
    public Long getPortfolioId() { return portfolioId; }
    public String getTitle() { return title; }
    public String getValuationCurrency() { return valuationCurrency; }
    public String getKeyContributingStocks() { return keyContributingStocks; }
    public String getKeyContributingSectors() { return keyContributingSectors; }
    public String getPositiveFactors() { return positiveFactors; }
    public String getCautions() { return cautions; }
    public String getChecklist() { return checklist; }
    public String getPersonalizedSummary() { return personalizedSummary; }
    public String getImpactAnalysis() { return impactAnalysis; }
    public String getActionItems() { return actionItems; }
    public String getAudioTitle() { return audioTitle; }
    public String getAudioUrl() { return audioUrl; }
    public Integer getAudioDurationSec() { return audioDurationSec; }
    public LocalDateTime getGeneratedAt() { return generatedAt; }
}
