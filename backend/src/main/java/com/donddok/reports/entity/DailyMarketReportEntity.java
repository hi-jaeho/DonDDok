package com.donddok.reports.entity;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "daily_market_reports")
public class DailyMarketReportEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "market_report_id")
    private Long marketReportId;

    @Column(name = "report_date", nullable = false, unique = true)
    private LocalDate reportDate;

    @Column(name = "published_at", nullable = false)
    private LocalDateTime publishedAt;

    @Column(name = "title", nullable = false, length = 200)
    private String title;

    @Column(name = "market_summary", nullable = false, columnDefinition = "TEXT")
    private String marketSummary;

    @Column(name = "market_trend_report", nullable = false, columnDefinition = "TEXT")
    private String marketTrendReport;

    @Column(name = "market_sentiment", nullable = false, length = 30)
    private String marketSentiment;

    @Column(name = "macro_highlights", columnDefinition = "TEXT")
    private String macroHighlights;

    @Column(name = "audio_title", length = 150)
    private String audioTitle;

    @Column(name = "audio_url", length = 500)
    private String audioUrl;

    @Column(name = "audio_duration_sec")
    private Integer audioDurationSec;

    @Column(name = "source_label", length = 120)
    private String sourceLabel;

    public Long getMarketReportId() { return marketReportId; }
    public LocalDate getReportDate() { return reportDate; }
    public LocalDateTime getPublishedAt() { return publishedAt; }
    public String getTitle() { return title; }
    public String getMarketSummary() { return marketSummary; }
    public String getMarketTrendReport() { return marketTrendReport; }
    public String getMarketSentiment() { return marketSentiment; }
    public String getMacroHighlights() { return macroHighlights; }
    public String getAudioTitle() { return audioTitle; }
    public String getAudioUrl() { return audioUrl; }
    public Integer getAudioDurationSec() { return audioDurationSec; }
    public String getSourceLabel() { return sourceLabel; }
}
