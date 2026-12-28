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
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@Service
@Transactional(readOnly = true)
public class DailyReportService {

    private static final ZoneId KST = ZoneId.of("Asia/Seoul");
    private static final DateTimeFormatter ISO_KST = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss'+09:00'");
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
    private final ObjectMapper objectMapper;
    private final Optional<S3AudioStorageService> s3AudioStorageService;

    public DailyReportService(
            DailyMarketReportRepository marketReportRepository,
            DailyPortfolioReportRepository portfolioReportRepository,
            DailyPortfolioReportHoldingRepository holdingRepository,
            ReportJdbcLookup jdbcLookup,
            ObjectMapper objectMapper,
            Optional<S3AudioStorageService> s3AudioStorageService
    ) {
        this.marketReportRepository = marketReportRepository;
        this.portfolioReportRepository = portfolioReportRepository;
        this.holdingRepository = holdingRepository;
        this.jdbcLookup = jdbcLookup;
        this.objectMapper = objectMapper;
        this.s3AudioStorageService = s3AudioStorageService != null ? s3AudioStorageService : Optional.empty();
    }

    public DailyReportBundle getDailyReport(String dateParam, Long userId) {
        LocalDate targetDate = resolveTargetDate(dateParam);
        Optional<DailyMarketReportEntity> dbMarketOpt =
                marketReportRepository.findByReportDateAndPublishedAtLessThanEqual(targetDate, nowKst());

        MarketReportDetail marketReport = dbMarketOpt
                .map(this::toMarketDetailFromEntity)
                .orElse(null);

        Optional<ReportJdbcLookup.ActivePortfolioInfo> activePortfolio =
                userId != null ? jdbcLookup.findActivePortfolioByUserId(userId) : Optional.empty();

        boolean hasPortfolio = activePortfolio.isPresent();
        PortfolioReportDetail portfolioReport = null;
        if (hasPortfolio && dbMarketOpt.isPresent()) {
            var pInfo = activePortfolio.get();
            portfolioReport = portfolioReportRepository.findByMarketReportIdAndPortfolioId(
                            dbMarketOpt.get().getMarketReportId(),
                            pInfo.portfolioId()
                    )
                    .map(entity -> toPortfolioDetailFromEntity(entity, targetDate, pInfo))
                    .orElse(null);
        }

        String publishedAt = marketReport != null ? marketReport.publishedAt() : null;
        String baseAsOf = (publishedAt != null && publishedAt.length() >= 16)
                ? targetDate.toString().replace("-", ".") + " " + publishedAt.substring(11, 16) + " KST"
                : null;

        return new DailyReportBundle(
                targetDate.toString(),
                dayOfWeekLabel(targetDate),
                isWeekday(targetDate),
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

        List<String> availableDates = rows.stream().map(r -> r.getReportDate().toString()).toList();
        String latestDate = marketReportRepository
                .findTopByPublishedAtLessThanEqualOrderByReportDateDesc(nowKst())
                .map(r -> r.getReportDate().toString())
                .orElse(null);

        return new DailyReportCalendarResponse(ym.toString(), availableDates, latestDate);
    }

    public MarketReportDetail getMarketReportDetail(String reportDateStr) {
        LocalDate date = parseLocalDate(reportDateStr);
        return marketReportRepository.findByReportDateAndPublishedAtLessThanEqual(date, nowKst())
                .map(this::toMarketDetailFromEntity)
                .orElse(null);
    }

    public PortfolioReportDetail getPortfolioReportDetail(String reportDateStr, Long userId) {
        LocalDate date = parseLocalDate(reportDateStr);
        Optional<DailyMarketReportEntity> dbMarketOpt =
                marketReportRepository.findByReportDateAndPublishedAtLessThanEqual(date, nowKst());
        Optional<ReportJdbcLookup.ActivePortfolioInfo> activePortfolio =
                userId != null ? jdbcLookup.findActivePortfolioByUserId(userId) : Optional.empty();

        if (activePortfolio.isPresent() && dbMarketOpt.isPresent()) {
            var pInfo = activePortfolio.get();
            return portfolioReportRepository.findByMarketReportIdAndPortfolioId(
                            dbMarketOpt.get().getMarketReportId(),
                            pInfo.portfolioId()
                    )
                    .map(entity -> toPortfolioDetailFromEntity(entity, date, pInfo))
                    .orElse(null);
        }
        return null;
    }

    private String resolveAudioUrl(String storedAudioUrl) {
        return s3AudioStorageService
                .filter(S3AudioStorageService::isEnabled)
                .map(s3 -> s3.generatePresignedUrl(storedAudioUrl))
                .orElse(storedAudioUrl);
    }

    private MarketReportDetail toMarketDetailFromEntity(DailyMarketReportEntity entity) {
        LocalDate date = entity.getReportDate();
        List<String> summaryLines = splitLines(entity.getMarketSummary());

        String sentiment = entity.getMarketSentiment();
        String sentimentLabel = sentiment != null ? SENTIMENT_LABELS.get(sentiment) : null;
        String trendReport = (entity.getMarketTrendReport() != null && !entity.getMarketTrendReport().isBlank())
                ? entity.getMarketTrendReport()
                : entity.getMarketSummary();

        List<MarketIndexItem> indices = jdbcLookup.findMarketIndices(entity.getMarketReportId());
        List<SectorTrendItem> sectors = jdbcLookup.findMarketSectors(entity.getMarketReportId());
        List<ReportNewsItem> news = jdbcLookup.findMarketNews(entity.getMarketReportId());

        String audioTitle = entity.getAudioTitle() != null
                ? entity.getAudioTitle()
                : String.format("%d년 %d월 %d일 시황 오디오 브리핑", date.getYear(), date.getMonthValue(), date.getDayOfMonth());
        String audioUrl = entity.getAudioUrl() != null
                ? resolveAudioUrl(entity.getAudioUrl())
                : "/audio/market-briefing.wav";
        int durationSec = entity.getAudioDurationSec() != null ? entity.getAudioDurationSec() : 28;
        String sourceLabel = entity.getSourceLabel() != null ? entity.getSourceLabel() : "금융 데이터 API";

        return new MarketReportDetail(
                entity.getMarketReportId(),
                date.toString(),
                formatIsoKst(entity.getPublishedAt()),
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
        String currency = (entity.getValuationCurrency() != null && !entity.getValuationCurrency().isBlank())
                ? entity.getValuationCurrency()
                : pInfo.baseCurrency();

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

            String itemSummary = String.format("보유 비중 %.1f%% · 평가금액 %s (%s)",
                    weight, formatMoney(marketVal, currency), stockInfo.sector());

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
                : computedContributions;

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

        // 저장된 key_contributing_stocks 라벨은 생성 시점 종목명(영문/원어명일 수 있음)이 박혀 있어
        // 조회 시점 기여도 목록(name_ko 우선)의 한글명으로 다시 만든다. 과거 리포트도 한글로 표시된다.
        String topStock = contributions.stream()
                .max(Comparator.comparingDouble(c -> Math.abs(c.changeAmount())))
                .map(c -> String.format(Locale.US, "%s (%s%.2f%%)",
                        c.companyName(),
                        c.changePercent() >= 0 ? "+" : "",
                        c.changePercent()))
                .orElseGet(() -> (entity.getKeyContributingStocks() != null
                        && !entity.getKeyContributingStocks().isBlank())
                        ? entity.getKeyContributingStocks() : null);

        String topSector = (entity.getKeyContributingSectors() != null && !entity.getKeyContributingSectors().isBlank())
                ? entity.getKeyContributingSectors()
                : sectorWeights.entrySet().stream()
                        .max(Map.Entry.comparingByValue())
                        .map(Map.Entry::getKey)
                        .orElse("주요 보유 업종");

        String benchmarkText = hasPrevBaseline
                ? String.format("전일 대비 평가액 %s (총 %s)",
                        formatSignedMoney(dailyReturnAmount, currency),
                        formatMoney(totalCurrentValue, currency))
                : String.format("기준 평가액 총 %s", formatMoney(totalCurrentValue, currency));

        List<String> checklist = parseChecklist(entity.getChecklist(), entity.getActionItems());
        String reportTitle = (entity.getTitle() != null && !entity.getTitle().isBlank())
                ? entity.getTitle()
                : pInfo.userName() + "님의 포트폴리오 맞춤 리포트";
        String positiveFactors = (entity.getPositiveFactors() != null && !entity.getPositiveFactors().isBlank())
                ? entity.getPositiveFactors()
                : entity.getPersonalizedSummary();
        String cautions = (entity.getCautions() != null && !entity.getCautions().isBlank())
                ? entity.getCautions()
                : entity.getImpactAnalysis();

        String portfolioAudioTitle = (entity.getAudioTitle() != null && !entity.getAudioTitle().isBlank())
                ? entity.getAudioTitle()
                : pInfo.userName() + "님 포트폴리오 맞춤 브리핑";
        ReportAudioTrack portfolioAudio = null;
        if (entity.getAudioUrl() != null && !entity.getAudioUrl().isBlank()
                && entity.getAudioDurationSec() != null) {
            portfolioAudio = new ReportAudioTrack(
                    "PORTFOLIO",
                    portfolioAudioTitle,
                    "2. 내 포트폴리오 맞춤 오디오 (개인화)",
                    resolveAudioUrl(entity.getAudioUrl()),
                    entity.getAudioDurationSec()
            );
        }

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
                formatIsoKst(entity.getGeneratedAt()),
                contributions,
                portfolioAudio
        );
    }

    // 금액 값은 기준통화(valuation_currency) 금액이다. 프론트 formatValuationCurrency와 같은 표기 규칙을 쓴다.
    private String formatMoney(double amount, String currency) {
        String code = (currency == null || currency.isBlank())
                ? "KRW" : currency.trim().toUpperCase(Locale.ROOT);
        return switch (code) {
            case "USD" -> String.format(Locale.US, "US$%,.2f", amount);
            case "JPY" -> String.format(Locale.US, "%,.0f엔", amount);
            case "KRW" -> String.format(Locale.US, "%,.0f원", amount);
            default -> String.format(Locale.US, "%s %,.2f", code, amount);
        };
    }

    private String formatSignedMoney(double amount, String currency) {
        return (amount >= 0 ? "+" : "-") + formatMoney(Math.abs(amount), currency);
    }

    private LocalDate resolveTargetDate(String dateParam) {
        if (dateParam != null && !dateParam.isBlank()) {
            return parseLocalDate(dateParam);
        }
        return marketReportRepository.findTopByPublishedAtLessThanEqualOrderByReportDateDesc(nowKst())
                .map(DailyMarketReportEntity::getReportDate)
                .orElse(LocalDate.now(KST));
    }

    private LocalDateTime nowKst() {
        return LocalDateTime.now(KST);
    }

    private String dayOfWeekLabel(LocalDate date) {
        return switch (date.getDayOfWeek()) {
            case MONDAY -> "월";
            case TUESDAY -> "화";
            case WEDNESDAY -> "수";
            case THURSDAY -> "목";
            case FRIDAY -> "금";
            case SATURDAY -> "토";
            case SUNDAY -> "일";
        };
    }

    private boolean isWeekday(LocalDate date) {
        DayOfWeek dow = date.getDayOfWeek();
        return dow != DayOfWeek.SATURDAY && dow != DayOfWeek.SUNDAY;
    }

    private String formatIsoKst(LocalDateTime dt) {
        return dt != null ? dt.format(ISO_KST) : null;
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
        return splitLines(actionItemsFallback);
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
            return YearMonth.now(KST);
        }
        try {
            return YearMonth.parse(value, DateTimeFormatter.ofPattern("yyyy-MM"));
        } catch (DateTimeParseException ex) {
            throw new IllegalArgumentException("월 형식이 올바르지 않습니다. (YYYY-MM)");
        }
    }
}
