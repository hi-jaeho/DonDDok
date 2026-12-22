package com.donddok.reports.batch;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * 데일리 시황·포트폴리오 리포트 배치 파이프라인에서 사용하는 외부 연동(뉴스/시세/AI) 계약.
 * 실제 뉴스 API 및 LLM 클라이언트를 구현해 빈으로 등록하면 배치 서비스가 자동으로 사용합니다.
 */
public final class ReportBatchContracts {
    private ReportBatchContracts() {}

    public record CollectedNewsArticle(
            String title,
            String publisher,
            LocalDateTime publishedAt,
            String newsUrl,
            String summaryText
    ) {}

    public record CollectedIndex(
            String indexCode,
            BigDecimal indexValue,
            BigDecimal changePoints
    ) {}

    public record CollectedSector(
            String market,
            String sectorName,
            BigDecimal changePercent
    ) {}

    public record GeneratedSectorSummary(
            String market,
            String sectorName,
            BigDecimal changePercent,
            String summary
    ) {}

    public record GeneratedMarketReport(
            String title,
            String marketSentiment,
            String marketSummary,
            String marketTrendReport,
            String macroHighlights,
            String sourceLabel,
            List<CollectedNewsArticle> selectedNews,
            List<GeneratedSectorSummary> sectorSummaries
    ) {}

    public record PortfolioHoldingSnapshotInput(
            Long stockId,
            String ticker,
            String companyName,
            String sector,
            BigDecimal quantity,
            BigDecimal avgBuyPrice,
            BigDecimal referencePrice,
            BigDecimal marketValue,
            BigDecimal weightPercent,
            BigDecimal changeAmount,
            BigDecimal changePercent
    ) {}

    public record GeneratedContributionSummary(
            Long stockId,
            String summary
    ) {}

    public record GeneratedPortfolioReport(
            String title,
            String keyContributingStocks,
            String keyContributingSectors,
            String positiveFactors,
            String cautions,
            List<String> checklist,
            String personalizedSummary,
            String impactAnalysis,
            List<GeneratedContributionSummary> contributionSummaries
    ) {}

    public record AudioSynthesisResult(
            String audioTitle,
            String audioUrl,
            int durationSec
    ) {}

    public record StockNewsRequest(
            Long stockId,
            String ticker,
            String companyName,
            String market
    ) {}

    public interface NewsCollector {
        List<CollectedNewsArticle> collectDailyMarketNews(LocalDate reportDate);

        default java.util.Map<Long, List<CollectedNewsArticle>> collectStockNews(
                LocalDate reportDate,
                List<StockNewsRequest> stocks
        ) {
            return java.util.Map.of();
        }
    }

    public record StockQuoteRequest(
            Long stockId,
            String ticker,
            String market,
            String currency
    ) {}

    public record StockQuote(
            BigDecimal previousClose,
            BigDecimal latestClose,
            BigDecimal fxRateToKrw,
            BigDecimal previousFxRateToKrw
    ) {}

    /* 통화→KRW 환율. previous는 전일, latest는 당일 환율이다. */
    public record FxRateToKrw(
            BigDecimal previous,
            BigDecimal latest
    ) {}

    public interface MarketDataCollector {
        List<CollectedIndex> collectIndices(LocalDate reportDate);
        List<CollectedSector> collectSectors(LocalDate reportDate);

        default java.util.Map<Long, StockQuote> collectStockQuotes(
                LocalDate reportDate,
                List<StockQuoteRequest> stocks
        ) {
            return java.util.Map.of();
        }

        /* 기준통화 환산에 필요한 통화별 KRW 환율을 수집한다. */
        default java.util.Map<String, FxRateToKrw> collectFxRatesToKrw(
                LocalDate reportDate,
                java.util.Collection<String> currencies
        ) {
            return java.util.Map.of();
        }
    }

    public interface ReportAiGenerator {
        GeneratedMarketReport generateMarketReport(
                LocalDate reportDate,
                List<CollectedNewsArticle> rawNews,
                List<CollectedIndex> indices,
                List<CollectedSector> sectors
        );

        GeneratedPortfolioReport generatePortfolioReport(
                LocalDate reportDate,
                GeneratedMarketReport marketReport,
                String valuationCurrency,
                List<PortfolioHoldingSnapshotInput> holdings
        );

        default GeneratedPortfolioReport generatePortfolioReport(
                LocalDate reportDate,
                GeneratedMarketReport marketReport,
                String valuationCurrency,
                List<PortfolioHoldingSnapshotInput> holdings,
                java.util.Map<Long, List<CollectedNewsArticle>> stockNewsByStockId
        ) {
            return generatePortfolioReport(reportDate, marketReport, valuationCurrency, holdings);
        }
    }

    public interface ReportAudioGenerator {
        AudioSynthesisResult synthesizeMarketBriefing(
                LocalDate reportDate,
                GeneratedMarketReport marketReport
        );

        default AudioSynthesisResult synthesizeMarketBriefing(
                LocalDate reportDate,
                Long marketReportId,
                GeneratedMarketReport marketReport
        ) {
            return synthesizeMarketBriefing(reportDate, marketReport);
        }

        default AudioSynthesisResult synthesizePortfolioBriefing(
                LocalDate reportDate,
                Long portfolioId,
                GeneratedPortfolioReport portfolioReport
        ) {
            return null;
        }

        default AudioSynthesisResult synthesizePortfolioBriefing(
                LocalDate reportDate,
                Long portfolioReportId,
                Long portfolioId,
                GeneratedPortfolioReport portfolioReport
        ) {
            return synthesizePortfolioBriefing(reportDate, portfolioId, portfolioReport);
        }
    }
}
