package com.donddok.reports.dto;

import java.util.List;

public final class DailyReportDtos {
    private DailyReportDtos() {}

    public record ReportAudioTrack(
            String trackType,
            String title,
            String subtitle,
            String audioUrl,
            int durationSec
    ) {}

    public record MarketIndexItem(
            String indexCode,
            String label,
            double indexValue,
            double changePoints,
            double changePercent
    ) {}

    public record SectorTrendItem(
            String market,
            String sectorName,
            double changePercent,
            String summary
    ) {}

    public record ReportNewsItem(
            long newsId,
            String title,
            String publisher,
            String publishedAt,
            String newsUrl
    ) {}

    public record MarketReportDetail(
            long marketReportId,
            String reportDate,
            String publishedAt,
            String title,
            String marketSentiment,
            String sentimentLabel,
            List<String> summaryLines,
            String marketSummary,
            String marketTrendReport,
            String macroHighlights,
            String sourceLabel,
            List<MarketIndexItem> indices,
            List<SectorTrendItem> sectors,
            List<ReportNewsItem> news,
            ReportAudioTrack audio
    ) {}

    public record PortfolioContributionItem(
            long stockId,
            String ticker,
            String companyName,
            double weightPercent,
            double changeAmount,
            double changePercent,
            String summary
    ) {}

    public record PortfolioReportDetail(
            long portfolioReportId,
            long portfolioId,
            String userName,
            String title,
            String valuationCurrency,
            int holdingCount,
            double dailyProfitLoss,
            double dailyReturnRate,
            String benchmarkComparison,
            String keyContributingStocksTitle,
            String keyContributingStocksSummary,
            String keyContributingSectorsTitle,
            String keyContributingSectorsSummary,
            String personalizedSummary,
            String impactAnalysis,
            String positiveFactors,
            String cautions,
            List<String> checklist,
            String generatedAt,
            List<PortfolioContributionItem> contributions,
            ReportAudioTrack audio
    ) {}

    public record DailyReportBundle(
            String reportDate,
            String dayOfWeekLabel,
            boolean isWeekdayReport,
            String publishedAt,
            String baseAsOf,
            boolean hasPortfolio,
            MarketReportDetail marketReport,
            PortfolioReportDetail portfolioReport
    ) {}

    public record DailyReportCalendarResponse(
            String month,
            List<String> availableDates,
            String latestDate
    ) {}
}
