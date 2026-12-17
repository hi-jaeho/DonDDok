package com.donddok.reports.service;

import com.donddok.reports.dto.DailyReportDtos.*;
import com.donddok.reports.entity.DailyMarketReportEntity;
import com.donddok.reports.entity.DailyPortfolioReportEntity;
import com.donddok.reports.entity.DailyPortfolioReportHoldingEntity;
import com.donddok.reports.repository.DailyMarketReportRepository;
import com.donddok.reports.repository.DailyPortfolioReportHoldingRepository;
import com.donddok.reports.repository.DailyPortfolioReportRepository;
import com.donddok.reports.repository.ReportJdbcLookup;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@Transactional(readOnly = true)
public class DailyReportService {

    private static final ZoneId KST = ZoneId.of("Asia/Seoul");
    private static final Map<String, String> SENTIMENT_LABELS = Map.of(
            "BULLISH", "강세",
            "MILDLY_BULLISH", "완만한 강세",
            "NEUTRAL", "보합",
            "MILDLY_BEARISH", "완만한 약세",
            "BEARISH", "약세"
    );

    private final DailyMarketReportRepository marketReportRepository;
    private final DailyPortfolioReportRepository portfolioReportRepository;
    private final DailyPortfolioReportHoldingRepository holdingRepository;
    private final ReportJdbcLookup jdbcLookup;
    private final DailyReportFallbackProvider fallback;
    private final ObjectMapper objectMapper;

    public DailyReportService(
            DailyMarketReportRepository marketReportRepository,
            DailyPortfolioReportRepository portfolioReportRepository,
            DailyPortfolioReportHoldingRepository holdingRepository,
            ReportJdbcLookup jdbcLookup,
            DailyReportFallbackProvider fallback,
            ObjectMapper objectMapper
    ) {
        this.marketReportRepository = marketReportRepository;
        this.portfolioReportRepository = portfolioReportRepository;
        this.holdingRepository = holdingRepository;
        this.jdbcLookup = jdbcLookup;
        this.fallback = fallback;
        this.objectMapper = objectMapper;
    }

    public DailyReportBundle getDailyReport(String dateParam, Long userId) {
        LocalDate targetDate = resolveTargetDate(dateParam);
        Optional<DailyMarketReportEntity> dbMarketOpt =
                marketReportRepository.findByReportDateAndPublishedAtLessThanEqual(targetDate, nowKst());

        MarketReportDetail marketReport = dbMarketOpt
                .map(this::toMarketDetailFromEntity)
                .orElseGet(() -> fallback.defaultMarketReport(targetDate));

        Optional<ReportJdbcLookup.ActivePortfolioInfo> activePortfolio =
                userId != null ? jdbcLookup.findActivePortfolioByUserId(userId) : Optional.empty();

        // If DB has no users/portfolios yet, provide default portfolio view for demo/dev continuity
        boolean hasPortfolioInDb = activePortfolio.isPresent();
        boolean hasAnyMarketInDb = dbMarketOpt.isPresent();

        PortfolioReportDetail portfolioReport;
        boolean hasPortfolio;
        if (hasPortfolioInDb) {
            hasPortfolio = true;
            var pInfo = activePortfolio.get();
            if (dbMarketOpt.isPresent()) {
                var dbPortOpt = portfolioReportRepository.findByMarketReportIdAndPortfolioId(
                        dbMarketOpt.get().getMarketReportId(),
                        pInfo.portfolioId()
                );
                portfolioReport = dbPortOpt
                        .map(entity -> toPortfolioDetailFromEntity(entity, targetDate, pInfo))
                        .orElseGet(() -> fallback.defaultPortfolioReport(targetDate, pInfo.portfolioId(), pInfo.userName()));
            } else {
                portfolioReport = fallback.defaultPortfolioReport(targetDate, pInfo.portfolioId(), pInfo.userName());
            }
        } else if (!hasAnyMarketInDb) {
            // Empty DB fallback mode: return complete demo bundle
            hasPortfolio = true;
            portfolioReport = fallback.defaultPortfolioReport(targetDate, 12L, "김투자");
        } else {
            // DB has market report, and this user genuinely has no active portfolio
            hasPortfolio = false;
            portfolioReport = null;
        }

        String publishedAt = marketReport.publishedAt();
        String baseAsOf = targetDate.toString().replace("-", ".") + " " + publishedAt.substring(11, 16) + " KST";

        return new DailyReportBundle(
                targetDate.toString(),
                fallback.dayOfWeekLabel(targetDate),
                fallback.isWeekday(targetDate),
                publishedAt,
                baseAsOf,
                hasPortfolio,
                marketReport,
                portfolioReport
        );
    }

    public DailyReportCalendarResponse getCalendar(String monthParam) {
        YearMonth ym = parseYearMonth(monthParam);
        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();

        List<DailyMarketReportEntity> rows =
                marketReportRepository.findByReportDateBetweenAndPublishedAtLessThanEqualOrderByReportDateAsc(
                        start, end, nowKst());

        List<String> availableDates;
        String latestDate;
        if (!rows.isEmpty()) {
            availableDates = rows.stream().map(r -> r.getReportDate().toString()).toList();
            latestDate = marketReportRepository
                    .findTopByPublishedAtLessThanEqualOrderByReportDateDesc(nowKst())
                    .map(r -> r.getReportDate().toString())
                    .orElse(availableDates.get(availableDates.size() - 1));
        } else {
            availableDates = fallback.defaultAvailableDates(ym.toString());
            latestDate = DailyReportFallbackProvider.DEFAULT_LATEST_DATE.toString();
        }

        return new DailyReportCalendarResponse(ym.toString(), availableDates, latestDate);
    }

    public MarketReportDetail getMarketReportDetail(String reportDateStr) {
        LocalDate date = parseLocalDate(reportDateStr);
        return marketReportRepository.findByReportDateAndPublishedAtLessThanEqual(date, nowKst())
                .map(this::toMarketDetailFromEntity)
                .orElseGet(() -> fallback.defaultMarketReport(date));
    }

    public PortfolioReportDetail getPortfolioReportDetail(String reportDateStr, Long userId) {
        LocalDate date = parseLocalDate(reportDateStr);
        Optional<DailyMarketReportEntity> dbMarketOpt =
                marketReportRepository.findByReportDateAndPublishedAtLessThanEqual(date, nowKst());
        Optional<ReportJdbcLookup.ActivePortfolioInfo> activePortfolio =
                userId != null ? jdbcLookup.findActivePortfolioByUserId(userId) : Optional.empty();

        if (activePortfolio.isPresent()) {
            var pInfo = activePortfolio.get();
            if (dbMarketOpt.isPresent()) {
                return portfolioReportRepository.findByMarketReportIdAndPortfolioId(
                                dbMarketOpt.get().getMarketReportId(),
                                pInfo.portfolioId()
                        )
                        .map(entity -> toPortfolioDetailFromEntity(entity, date, pInfo))
                        .orElseGet(() -> fallback.defaultPortfolioReport(date, pInfo.portfolioId(), pInfo.userName()));
            }
            return fallback.defaultPortfolioReport(date, pInfo.portfolioId(), pInfo.userName());
        }

        if (dbMarketOpt.isEmpty()) {
            return fallback.defaultPortfolioReport(date, 12L, "김투자");
        }
        return null;
    }

    private MarketReportDetail toMarketDetailFromEntity(DailyMarketReportEntity entity) {
        LocalDate date = entity.getReportDate();
        List<String> summaryLines = splitLines(entity.getMarketSummary());
        if (summaryLines.isEmpty()) {
            summaryLines = fallback.defaultSummaryLines();
        }

        String sentiment = entity.getMarketSentiment() != null ? entity.getMarketSentiment() : "MILDLY_BULLISH";
        String sentimentLabel = SENTIMENT_LABELS.getOrDefault(sentiment, "완만한 강세");
        String trendReport = (entity.getMarketTrendReport() != null && !entity.getMarketTrendReport().isBlank())
                ? entity.getMarketTrendReport()
                : entity.getMarketSummary();

        List<MarketIndexItem> indices = jdbcLookup.findMarketIndices(entity.getMarketReportId());
        if (indices.isEmpty()) {
            indices = fallback.defaultIndices(date);
        }
        List<SectorTrendItem> sectors = jdbcLookup.findMarketSectors(entity.getMarketReportId());
        if (sectors.isEmpty()) {
            sectors = fallback.defaultSectors();
        }
        List<ReportNewsItem> news = jdbcLookup.findMarketNews(entity.getMarketReportId());
        if (news.isEmpty()) {
            news = fallback.defaultNews(date);
        }

        String audioTitle = entity.getAudioTitle() != null
                ? entity.getAudioTitle()
                : String.format("%d년 %d월 %d일 시황 오디오 브리핑", date.getYear(), date.getMonthValue(), date.getDayOfMonth());
        String audioUrl = entity.getAudioUrl() != null ? entity.getAudioUrl() : "/audio/market-briefing.wav";
        int durationSec = entity.getAudioDurationSec() != null ? entity.getAudioDurationSec() : 28;
        String sourceLabel = entity.getSourceLabel() != null ? entity.getSourceLabel() : "금융 데이터 API";

        return new MarketReportDetail(
                entity.getMarketReportId(),
                date.toString(),
                fallback.formatIsoKst(entity.getPublishedAt()),
                entity.getTitle(),
                sentiment,
                sentimentLabel,
                summaryLines.stream().limit(3).toList(),
                entity.getMarketSummary(),
                trendReport,
                entity.getMacroHighlights(),
                sourceLabel,
                indices,
                sectors,
                news,
                new ReportAudioTrack(
                        "MARKET",
                        audioTitle,
                        "1. 시황 오디오 리포트 (전체 공통)",
                        audioUrl,
                        durationSec
                )
        );
    }

    private PortfolioReportDetail toPortfolioDetailFromEntity(
            DailyPortfolioReportEntity entity,
            LocalDate date,
            ReportJdbcLookup.ActivePortfolioInfo pInfo
    ) {
        List<DailyPortfolioReportHoldingEntity> holdings =
                holdingRepository.findByPortfolioReportIdOrderByWeightPercentDesc(entity.getPortfolioReportId());

        Map<Long, BigDecimal> prevValues = jdbcLookup.findPreviousHoldingValues(entity.getPortfolioId(), date);
        Map<String, Double> sectorWeights = new HashMap<>();

        double totalCurrentValue = 0.0;
        double totalPrevValue = 0.0;
        double totalChangeAmount = 0.0;
        List<PortfolioContributionItem> computedContributions = new ArrayList<>();

        for (DailyPortfolioReportHoldingEntity h : holdings) {
            var stockInfo = jdbcLookup.findStockBasicInfo(h.getStockId())
                    .orElse(new ReportJdbcLookup.StockBasicInfo(String.valueOf(h.getStockId()), "종목 #" + h.getStockId(), "기타"));
            double weight = h.getWeightPercent() != null ? h.getWeightPercent().doubleValue() : 0.0;
            double marketVal = h.getMarketValueAtGeneration() != null ? h.getMarketValueAtGeneration().doubleValue() : 0.0;
            sectorWeights.merge(stockInfo.sector(), weight, Double::sum);

            BigDecimal prevValBd = prevValues.get(h.getStockId());
            double changeAmount = 0.0;
            double changePercent = 0.0;
            if (prevValBd != null && prevValBd.doubleValue() > 0.0) {
                double prevVal = prevValBd.doubleValue();
                changeAmount = Math.round(marketVal - prevVal);
                changePercent = Math.round(((marketVal - prevVal) / prevVal) * 10000.0) / 100.0;
                totalPrevValue += prevVal;
                totalChangeAmount += (marketVal - prevVal);
            }
            totalCurrentValue += marketVal;

            String itemSummary = String.format("보유 비중 %.1f%% · 평가금액 %,.0f원 (%s)",
                    weight, marketVal, stockInfo.sector());

            computedContributions.add(new PortfolioContributionItem(
                    h.getStockId(),
                    stockInfo.ticker(),
                    stockInfo.name(),
                    weight,
                    changeAmount,
                    changePercent,
                    itemSummary
            ));
        }

        List<PortfolioContributionItem> dbContributions =
                jdbcLookup.findPortfolioContributions(entity.getPortfolioReportId());

        List<PortfolioContributionItem> contributions = !dbContributions.isEmpty()
                ? dbContributions
                : (computedContributions.isEmpty() ? fallback.defaultContributions() : computedContributions);

        double dailyReturnAmount;
        double dailyReturnPercent;
        boolean hasPrevBaseline;
        if (!dbContributions.isEmpty()) {
            double dbChangeSum = dbContributions.stream()
                    .mapToDouble(PortfolioContributionItem::changeAmount)
                    .sum();
            double impliedPrevValue = totalCurrentValue - dbChangeSum;
            dailyReturnAmount = Math.round(dbChangeSum);
            dailyReturnPercent = impliedPrevValue > 0.0
                    ? Math.round((dbChangeSum / impliedPrevValue) * 10000.0) / 100.0
                    : 0.0;
            hasPrevBaseline = impliedPrevValue > 0.0;
        } else {
            dailyReturnAmount = totalPrevValue > 0.0 ? Math.round(totalChangeAmount) : 0.0;
            dailyReturnPercent = totalPrevValue > 0.0
                    ? Math.round((totalChangeAmount / totalPrevValue) * 10000.0) / 100.0
                    : 0.0;
            hasPrevBaseline = totalPrevValue > 0.0;
        }

        String topStock = (entity.getKeyContributingStocks() != null && !entity.getKeyContributingStocks().isBlank())
                ? entity.getKeyContributingStocks()
                : contributions.get(0).companyName();

        String topSector = (entity.getKeyContributingSectors() != null && !entity.getKeyContributingSectors().isBlank())
                ? entity.getKeyContributingSectors()
                : sectorWeights.entrySet().stream()
                        .max(Map.Entry.comparingByValue())
                        .map(Map.Entry::getKey)
                        .orElse("주요 보유 업종");

        String benchmarkText = hasPrevBaseline
                ? String.format("전일 대비 평가액 %s%,.0f원 (총 %,.0f원)",
                        dailyReturnAmount >= 0 ? "+" : "", dailyReturnAmount, totalCurrentValue)
                : String.format("기준 평가액 총 %,.0f원", totalCurrentValue);

        List<String> checklist = parseChecklist(entity.getChecklist(), entity.getActionItems());
        String reportTitle = (entity.getTitle() != null && !entity.getTitle().isBlank())
                ? entity.getTitle()
                : pInfo.userName() + "님의 포트폴리오 맞춤 리포트";
        String currency = (entity.getValuationCurrency() != null && !entity.getValuationCurrency().isBlank())
                ? entity.getValuationCurrency()
                : pInfo.baseCurrency();
        String positiveFactors = (entity.getPositiveFactors() != null && !entity.getPositiveFactors().isBlank())
                ? entity.getPositiveFactors()
                : entity.getPersonalizedSummary();
        String cautions = (entity.getCautions() != null && !entity.getCautions().isBlank())
                ? entity.getCautions()
                : entity.getImpactAnalysis();

        String portfolioAudioTitle = (entity.getAudioTitle() != null && !entity.getAudioTitle().isBlank())
                ? entity.getAudioTitle()
                : pInfo.userName() + "님 포트폴리오 맞춤 브리핑";
        String portfolioAudioUrl = (entity.getAudioUrl() != null && !entity.getAudioUrl().isBlank())
                ? entity.getAudioUrl()
                : "/audio/portfolio-briefing.wav";
        int portfolioAudioDuration = entity.getAudioDurationSec() != null ? entity.getAudioDurationSec() : 24;

        return new PortfolioReportDetail(
                entity.getPortfolioReportId(),
                entity.getPortfolioId(),
                pInfo.userName(),
                reportTitle,
                currency,
                contributions.size(),
                dailyReturnAmount,
                dailyReturnPercent,
                benchmarkText,
                topStock,
                "포트폴리오 핵심 비중 종목",
                topSector,
                "주요 기여 업종",
                entity.getPersonalizedSummary(),
                entity.getImpactAnalysis(),
                positiveFactors,
                cautions,
                checklist,
                fallback.formatIsoKst(entity.getGeneratedAt()),
                contributions,
                new ReportAudioTrack(
                        "PORTFOLIO",
                        portfolioAudioTitle,
                        "2. 내 포트폴리오 맞춤 오디오 (개인화)",
                        portfolioAudioUrl,
                        portfolioAudioDuration
                )
        );
    }

    private LocalDate resolveTargetDate(String dateParam) {
        if (dateParam != null && !dateParam.isBlank()) {
            return parseLocalDate(dateParam);
        }
        return marketReportRepository.findTopByPublishedAtLessThanEqualOrderByReportDateDesc(nowKst())
                .map(DailyMarketReportEntity::getReportDate)
                .orElse(DailyReportFallbackProvider.DEFAULT_LATEST_DATE);
    }

    private LocalDateTime nowKst() {
        return LocalDateTime.now(KST);
    }

    private List<String> splitLines(String text) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        return Arrays.stream(text.split("\\r?\\n"))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    private List<String> parseChecklist(String checklistJson, String actionItemsFallback) {
        if (checklistJson != null && !checklistJson.isBlank()) {
            try {
                List<String> parsed = objectMapper.readValue(checklistJson, new TypeReference<>() {});
                if (parsed != null && !parsed.isEmpty()) {
                    return parsed;
                }
            } catch (Exception ignored) {
                // Fall back to actionItems line splitting below
            }
        }
        List<String> lines = splitLines(actionItemsFallback);
        return lines.isEmpty() ? fallback.defaultChecklist() : lines;
    }

    private LocalDate parseLocalDate(String value) {
        try {
            return LocalDate.parse(value, DateTimeFormatter.ISO_LOCAL_DATE);
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("날짜 형식이 올바르지 않습니다. (YYYY-MM-DD)");
        }
    }

    private YearMonth parseYearMonth(String value) {
        if (value == null || value.isBlank()) {
            return YearMonth.from(DailyReportFallbackProvider.DEFAULT_LATEST_DATE);
        }
        try {
            return YearMonth.parse(value, DateTimeFormatter.ofPattern("yyyy-MM"));
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("월 형식이 올바르지 않습니다. (YYYY-MM)");
        }
    }
}
