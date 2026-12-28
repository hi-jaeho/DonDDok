package com.donddok.reports.batch;

import com.donddok.reports.batch.ReportBatchContracts.*;
import com.donddok.reports.notification.ReportNotificationService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;

/**
 * 매일 오전 6시(KST) 데일리 리포트 생성 배치 오케스트레이터.
 *
 * <p>트랜잭션 경계 원칙:
 * 1) 외부 뉴스 API, 시세 API, LLM 호출은 DB 트랜잭션 밖에서 먼저 완료한다.
 * 2) 공통 시황 리포트와 개인 포트폴리오 리포트는 각각 단일 트랜잭션으로 커밋한다.
 * 3) 커밋이 완료된 이후의 published_at 기준으로만 사용자 조회에 노출된다.
 */
@Service
public class DailyReportBatchService {

    private static final Logger log = LoggerFactory.getLogger(DailyReportBatchService.class);
    private static final ZoneId KST = ZoneId.of("Asia/Seoul");

    private final JdbcTemplate jdbcTemplate;
    private final TransactionTemplate transactionTemplate;
    private final ObjectMapper objectMapper;
    private final Optional<NewsCollector> newsCollector;
    private final Optional<MarketDataCollector> marketDataCollector;
    private final Optional<ReportAiGenerator> aiGenerator;
    private final Optional<ReportAudioGenerator> audioGenerator;
    private final Optional<ReportNotificationService> notificationService;

    public DailyReportBatchService(
            JdbcTemplate jdbcTemplate,
            TransactionTemplate transactionTemplate,
            ObjectMapper objectMapper,
            Optional<NewsCollector> newsCollector,
            Optional<MarketDataCollector> marketDataCollector,
            Optional<ReportAiGenerator> aiGenerator,
            Optional<ReportAudioGenerator> audioGenerator,
            Optional<ReportNotificationService> notificationService
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.transactionTemplate = transactionTemplate;
        this.objectMapper = objectMapper;
        this.newsCollector = newsCollector;
        this.marketDataCollector = marketDataCollector;
        this.aiGenerator = aiGenerator;
        this.audioGenerator = audioGenerator;
        this.notificationService = notificationService;
    }

    public void runDailyBatch(LocalDate reportDate) {
        if (newsCollector.isEmpty() || marketDataCollector.isEmpty() || aiGenerator.isEmpty()) {
            log.info("데일리 리포트 배치 외부 연동 빈(NewsCollector/MarketDataCollector/ReportAiGenerator)이 미등록되어 건너뜁니다. date={}", reportDate);
            return;
        }

        // 1. 트랜잭션 밖에서 시황 데이터·뉴스 수집 및 AI 생성 완료
        List<CollectedNewsArticle> rawNews = deduplicateNews(newsCollector.get().collectDailyMarketNews(reportDate));
        List<CollectedIndex> indices = marketDataCollector.get().collectIndices(reportDate);
        List<CollectedSector> sectors = marketDataCollector.get().collectSectors(reportDate);
        GeneratedMarketReport generatedMarket = aiGenerator.get().generateMarketReport(reportDate, rawNews, indices, sectors);

        LocalDateTime publishedAt = LocalDateTime.now(KST);

        // 2. [트랜잭션 1] 공통 시황 리포트 + 뉴스 + 지수 + 업종 원자적 저장
        Long marketReportId = transactionTemplate.execute(status ->
                saveMarketReportTransaction(reportDate, publishedAt, generatedMarket, indices, null)
        );
        if (marketReportId == null || marketReportId <= 0) {
            throw new IllegalStateException("공통 시황 리포트 저장에 실패했습니다. date=" + reportDate);
        }

        AudioSynthesisResult audio = audioGenerator
                .map(gen -> gen.synthesizeMarketBriefing(reportDate, marketReportId, generatedMarket))
                .orElse(null);
        if (audio != null) {
            jdbcTemplate.update(
                    "UPDATE daily_market_reports SET audio_title = ?, audio_url = ?, audio_duration_sec = ? WHERE market_report_id = ?",
                    audio.audioTitle(),
                    audio.audioUrl(),
                    audio.durationSec(),
                    marketReportId
            );
        }

        // 3. 활성 포트폴리오별 개인 리포트 생성 (공통 리포트·뉴스 재사용으로 AI 비용 절감)
        List<ActivePortfolioRow> portfolios = findActivePortfolios();
/* 기준통화가 KRW가 아닌 포트폴리오의 환율(기준통화→KRW)을 미리 수집한다. */
        Set<String> nonKrwBaseCurrencies = new HashSet<>();
        for (ActivePortfolioRow activePortfolio : portfolios) {
            String baseCurrency = normalizeCurrency(activePortfolio.baseCurrency());
            if (!"KRW".equals(baseCurrency)) {
                nonKrwBaseCurrencies.add(baseCurrency);
            }
        }
        Map<String, FxRateToKrw> baseFxRatesToKrw = nonKrwBaseCurrencies.isEmpty()
                ? Map.of()
                : marketDataCollector.get().collectFxRatesToKrw(reportDate, nonKrwBaseCurrencies);
        Map<Long, StockQuote> quoteCache = new HashMap<>();   // 이 줄 추가
        Set<Long> notifiedUserIds = new HashSet<>();
for (ActivePortfolioRow portfolio : portfolios) {
            try {
                List<PortfolioHoldingSnapshotInput> holdingInputs =
                        buildHoldingSnapshots(portfolio.portfolioId(), portfolio.baseCurrency(), reportDate, quoteCache, baseFxRatesToKrw);   // 인자 추가
                if (holdingInputs.isEmpty()) {
                    continue;
                }
                List<StockNewsRequest> stockNewsRequests = holdingInputs.stream()
                        .map(h -> new StockNewsRequest(h.stockId(), h.ticker(), h.companyName(), null))
                        .toList();
                Map<Long, List<CollectedNewsArticle>> stockNewsByStockId =
                        newsCollector.get().collectStockNews(reportDate, stockNewsRequests);
                GeneratedPortfolioReport generatedPortfolio = aiGenerator.get().generatePortfolioReport(
                        reportDate, generatedMarket, portfolio.baseCurrency(), holdingInputs, stockNewsByStockId
                );
                String topStockLabel = computeKeyContributingStock(holdingInputs, generatedPortfolio.keyContributingStocks());
                String topSectorLabel = computeKeyContributingSector(holdingInputs, generatedPortfolio.keyContributingSectors());
                GeneratedPortfolioReport enrichedPortfolio = new GeneratedPortfolioReport(
                        generatedPortfolio.title(),
                        topStockLabel,
                        topSectorLabel,
                        generatedPortfolio.positiveFactors(),
                        generatedPortfolio.cautions(),
                        generatedPortfolio.checklist(),
                        generatedPortfolio.personalizedSummary(),
                        generatedPortfolio.impactAnalysis(),
                        generatedPortfolio.contributionSummaries()
                );
                LocalDateTime generatedAt = LocalDateTime.now(KST);

                // [트랜잭션 2] 개인 리포트 + 보유 사본 + 기여도 원자적 저장
                Long portfolioReportId = transactionTemplate.execute(status ->
                        savePortfolioReportTransaction(marketReportId, portfolio, generatedAt, holdingInputs, enrichedPortfolio, null, stockNewsByStockId)
                );
                if (portfolioReportId != null && portfolioReportId > 0) {
                    AudioSynthesisResult portfolioAudio = audioGenerator
                            .map(gen -> gen.synthesizePortfolioBriefing(reportDate, portfolioReportId, portfolio.portfolioId(), enrichedPortfolio))
                            .orElse(null);
                    if (portfolioAudio != null) {
                        jdbcTemplate.update(
                                "UPDATE daily_portfolio_reports SET audio_title = ?, audio_url = ?, audio_duration_sec = ? WHERE portfolio_report_id = ?",
                                portfolioAudio.audioTitle(),
                                portfolioAudio.audioUrl(),
                                portfolioAudio.durationSec(),
                                portfolioReportId
                        );
                    }
                }
                if (notifiedUserIds.add(portfolio.userId())) {
                    notificationService.ifPresent(svc -> svc.sendDailyReportNotificationAsync(portfolio.userId(), reportDate));
                }
            } catch (Exception ex) {
                log.error("포트폴리오 리포트 생성 실패: date={}, portfolioId={}", reportDate, portfolio.portfolioId(), ex);
            }
        }

        notificationService.ifPresent(svc -> {
            for (Long userId : svc.findNotificationEnabledUserIds()) {
                if (notifiedUserIds.add(userId)) {
                    svc.sendDailyReportNotificationAsync(userId, reportDate);
                }
            }
        });

        log.info("데일리 리포트 배치 완료: date={}, marketReportId={}, portfolios={}",
                reportDate, marketReportId, portfolios.size());
    }

    private List<CollectedNewsArticle> deduplicateNews(List<CollectedNewsArticle> articles) {
        Map<String, CollectedNewsArticle> uniqueByTitle = new LinkedHashMap<>();
        for (CollectedNewsArticle article : articles) {
            String normalizedKey = article.title() == null ? "" : article.title().trim().toLowerCase(Locale.ROOT);
            uniqueByTitle.putIfAbsent(normalizedKey, article);
        }
        return List.copyOf(uniqueByTitle.values());
    }

    private Long saveMarketReportTransaction(
            LocalDate reportDate,
            LocalDateTime publishedAt,
            GeneratedMarketReport report,
            List<CollectedIndex> indices,
            AudioSynthesisResult audio
    ) {
        String trendReport = (report.marketTrendReport() != null && !report.marketTrendReport().isBlank())
                ? report.marketTrendReport()
                : report.marketSummary();
        String sentiment = (report.marketSentiment() != null && !report.marketSentiment().isBlank())
                ? report.marketSentiment()
                : "NEUTRAL";

        KeyHolder keyHolder = new GeneratedKeyHolder();
        String insertReportSql = """
                INSERT INTO daily_market_reports
                    (report_date, published_at, title, market_summary, market_trend_report, market_sentiment,
                     macro_highlights, audio_title, audio_url, audio_duration_sec, source_label)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    published_at = VALUES(published_at),
                    title = VALUES(title),
                    market_summary = VALUES(market_summary),
                    market_trend_report = VALUES(market_trend_report),
                    market_sentiment = VALUES(market_sentiment),
                    macro_highlights = VALUES(macro_highlights),
                    audio_title = VALUES(audio_title),
                    audio_url = VALUES(audio_url),
                    audio_duration_sec = VALUES(audio_duration_sec),
                    source_label = VALUES(source_label),
                    market_report_id = LAST_INSERT_ID(market_report_id)
                """;
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(insertReportSql);
            ps.setDate(1, java.sql.Date.valueOf(reportDate));
            ps.setTimestamp(2, Timestamp.valueOf(publishedAt));
            ps.setString(3, report.title());
            ps.setString(4, report.marketSummary());
            ps.setString(5, trendReport);
            ps.setString(6, sentiment);
            ps.setString(7, report.macroHighlights());
            ps.setString(8, audio != null ? audio.audioTitle() : null);
            ps.setString(9, audio != null ? audio.audioUrl() : null);
            if (audio != null) {
                ps.setInt(10, audio.durationSec());
            } else {
                ps.setNull(10, java.sql.Types.INTEGER);
            }
            ps.setString(11, report.sourceLabel());
            return ps;
        });

        Long marketReportIdObj = jdbcTemplate.queryForObject(
                "SELECT market_report_id FROM daily_market_reports WHERE report_date = ?",
                Long.class,
                java.sql.Date.valueOf(reportDate)
        );
        long marketReportId = marketReportIdObj != null ? marketReportIdObj : -1L;
        if (marketReportId <= 0) {
            return -1L;
        }

        jdbcTemplate.update("DELETE FROM daily_market_report_indices WHERE market_report_id = ?", marketReportId);
        if (indices != null) {
            String insertIndexSql = """
                    INSERT INTO daily_market_report_indices (market_report_id, index_code, index_value, change_points)
                    VALUES (?, ?, ?, ?)
                    """;
            for (CollectedIndex idx : indices) {
                jdbcTemplate.update(insertIndexSql, marketReportId, idx.indexCode(), idx.indexValue(), idx.changePoints());
            }
        }

        jdbcTemplate.update("DELETE FROM daily_market_report_sectors WHERE market_report_id = ?", marketReportId);
        if (report.sectorSummaries() != null) {
            String insertSectorSql = """
                    INSERT INTO daily_market_report_sectors (market_report_id, market, sector_name, change_percent, summary)
                    VALUES (?, ?, ?, ?, ?)
                    """;
            for (GeneratedSectorSummary sec : report.sectorSummaries()) {
                String summary = sec.summary() != null ? truncate(sec.summary(), 500) : "";
                jdbcTemplate.update(insertSectorSql, marketReportId, sec.market(), sec.sectorName(), sec.changePercent(), summary);
            }
        }

        jdbcTemplate.update("DELETE FROM daily_market_report_news WHERE market_report_id = ?", marketReportId);
        if (report.selectedNews() != null) {
            String insertNewsSql = """
                    INSERT INTO daily_market_report_news (market_report_id, title, publisher, published_at, news_url)
                    VALUES (?, ?, ?, ?, ?)
                    """;
            int count = 0;
            for (CollectedNewsArticle article : report.selectedNews()) {
                if (count >= 5) {
                    break;
                }
                LocalDateTime articleTime = article.publishedAt() != null ? article.publishedAt() : publishedAt;
                String title = truncate(article.title() != null ? article.title() : "", 500);
                String publisher = truncate(article.publisher() != null ? article.publisher() : "뉴스", 150);
                String url = truncate(article.newsUrl() != null ? article.newsUrl() : "", 1000);
                if (!title.isBlank() && !url.isBlank()) {
                    jdbcTemplate.update(insertNewsSql, marketReportId, title, publisher, Timestamp.valueOf(articleTime), url);
                    count++;
                }
            }
        }

        return marketReportId;
    }

    private Long savePortfolioReportTransaction(
            Long marketReportId,
            ActivePortfolioRow portfolio,
            LocalDateTime generatedAt,
            List<PortfolioHoldingSnapshotInput> holdingInputs,
            GeneratedPortfolioReport generated,
            AudioSynthesisResult audio,
            Map<Long, List<CollectedNewsArticle>> stockNewsByStockId
    ) {
        String actionItems = String.join("\n", generated.checklist());
        String checklistJson = toJson(generated.checklist());
        String portfolioTitle = generated.title() != null && !generated.title().isBlank()
                ? generated.title()
                : "내 포트폴리오 맞춤 리포트";

        String insertPortfolioSql = """
                INSERT INTO daily_portfolio_reports
                    (market_report_id, portfolio_id, title, valuation_currency,
                     key_contributing_stocks, key_contributing_sectors,
                     positive_factors, cautions, checklist,
                     personalized_summary, impact_analysis, action_items,
                     audio_title, audio_url, audio_duration_sec, generated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    title = VALUES(title),
                    valuation_currency = VALUES(valuation_currency),
                    key_contributing_stocks = VALUES(key_contributing_stocks),
                    key_contributing_sectors = VALUES(key_contributing_sectors),
                    positive_factors = VALUES(positive_factors),
                    cautions = VALUES(cautions),
                    checklist = VALUES(checklist),
                    personalized_summary = VALUES(personalized_summary),
                    impact_analysis = VALUES(impact_analysis),
                    action_items = VALUES(action_items),
                    audio_title = VALUES(audio_title),
                    audio_url = VALUES(audio_url),
                    audio_duration_sec = VALUES(audio_duration_sec),
                    generated_at = VALUES(generated_at),
                    portfolio_report_id = LAST_INSERT_ID(portfolio_report_id)
                """;
        jdbcTemplate.update(con -> {
            PreparedStatement ps = con.prepareStatement(insertPortfolioSql);
            ps.setLong(1, marketReportId);
            ps.setLong(2, portfolio.portfolioId());
            ps.setString(3, portfolioTitle);
            ps.setString(4, normalizeCurrency(portfolio.baseCurrency()));   // 평가액을 기준통화로 환산해 저장
            ps.setString(5, generated.keyContributingStocks());
            ps.setString(6, generated.keyContributingSectors());
            ps.setString(7, generated.positiveFactors());
            ps.setString(8, generated.cautions());
            ps.setString(9, checklistJson);
            ps.setString(10, generated.personalizedSummary());
            ps.setString(11, generated.impactAnalysis());
            ps.setString(12, actionItems);
            ps.setString(13, audio != null ? audio.audioTitle() : null);
            ps.setString(14, audio != null ? audio.audioUrl() : null);
            if (audio != null) {
                ps.setInt(15, audio.durationSec());
            } else {
                ps.setNull(15, java.sql.Types.INTEGER);
            }
            ps.setTimestamp(16, Timestamp.valueOf(generatedAt));
            return ps;
        });

        Long portfolioReportIdObj = jdbcTemplate.queryForObject(
                "SELECT portfolio_report_id FROM daily_portfolio_reports WHERE market_report_id = ? AND portfolio_id = ?",
                Long.class,
                marketReportId,
                portfolio.portfolioId()
        );
        long portfolioReportId = portfolioReportIdObj != null ? portfolioReportIdObj : -1L;

        jdbcTemplate.update("DELETE FROM daily_portfolio_report_contributions WHERE portfolio_report_id = ?", portfolioReportId);
        jdbcTemplate.update("DELETE FROM daily_portfolio_report_holdings WHERE portfolio_report_id = ?", portfolioReportId);

        String insertHoldingSql = """
                INSERT INTO daily_portfolio_report_holdings
                    (portfolio_report_id, stock_id, quantity, avg_buy_price,
                     reference_price, market_value_at_generation, weight_percent, captured_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """;
        for (PortfolioHoldingSnapshotInput h : holdingInputs) {
            jdbcTemplate.update(insertHoldingSql, portfolioReportId, h.stockId(), h.quantity(),
                    h.avgBuyPrice(), h.referencePrice(), h.marketValue(), h.weightPercent(),
                    Timestamp.valueOf(generatedAt));
        }

        Map<Long, String> summaryByStock = new HashMap<>();
        if (generated.contributionSummaries() != null) {
            for (GeneratedContributionSummary cs : generated.contributionSummaries()) {
                if (cs.stockId() != null && cs.summary() != null) {
                    summaryByStock.put(cs.stockId(), cs.summary());
                }
            }
        }
        String insertContributionSql = """
                INSERT INTO daily_portfolio_report_contributions
                    (portfolio_report_id, stock_id, company_name, weight_percent, change_amount, change_percent, summary)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """;
        final String noNewsSummary = "확인된 특별한 소식이 없습니다.";
        for (PortfolioHoldingSnapshotInput h : holdingInputs) {
            List<CollectedNewsArticle> newsForStock = stockNewsByStockId != null
                    ? stockNewsByStockId.getOrDefault(h.stockId(), List.of())
                    : List.of();
            String rawSummary = newsForStock.isEmpty()
                    ? noNewsSummary
                    : summaryByStock.getOrDefault(h.stockId(), noNewsSummary);
            String summary = truncate(rawSummary, 500);
            jdbcTemplate.update(insertContributionSql, portfolioReportId, h.stockId(), h.companyName(),
                    h.weightPercent(), h.changeAmount(), h.changePercent(), summary);
        }
        return portfolioReportId;
    }

    /* 통화 코드를 정규화한다. 비어 있으면 KRW로 간주한다. */
    private String normalizeCurrency(String currency) {
        return currency == null || currency.isBlank() ? "KRW" : currency.trim().toUpperCase(Locale.ROOT);
    }

    private List<ActivePortfolioRow> findActivePortfolios() {
        String sql = """
        SELECT p.portfolio_id, p.user_id, p.base_currency
        FROM portfolios p
        JOIN users u ON u.user_id = p.user_id
        WHERE p.is_deleted = 0 AND u.is_deleted = 0
        """; // 탈퇴 사용자 제외
        return jdbcTemplate.query(sql, (rs, rowNum) ->
                new ActivePortfolioRow(rs.getLong("portfolio_id"), rs.getLong("user_id"), rs.getString("base_currency")));
    }

    private List<PortfolioHoldingSnapshotInput> buildHoldingSnapshots(
        Long portfolioId, String baseCurrency, LocalDate reportDate,
            Map<Long, StockQuote> quoteCache, Map<String, FxRateToKrw> baseFxRatesToKrw) {
        String targetCurrency = normalizeCurrency(baseCurrency);
    String sql = """
            SELECT ph.stock_id, s.ticker,
                   COALESCE(NULLIF(s.name_ko, ''), s.name) AS name,
                   COALESCE(NULLIF(s.sector, ''), '기타') AS sector,
                   s.market, s.currency, ph.quantity, ph.avg_buy_price
            FROM portfolio_holdings ph
            JOIN stocks s ON s.stock_id = ph.stock_id
            WHERE ph.portfolio_id = ? AND ph.is_deleted = 0 AND ph.quantity > 0
            """;
    record RawHolding(
            Long stockId, String ticker, String name, String sector,
            String market, String currency, BigDecimal qty, BigDecimal avgPrice
    ) {}
    List<RawHolding> rows = jdbcTemplate.query(sql, (rs, rowNum) -> new RawHolding(
            rs.getLong("stock_id"),
            rs.getString("ticker"),
            rs.getString("name"),
            rs.getString("sector"),
            rs.getString("market"),
            rs.getString("currency"),
            rs.getBigDecimal("quantity"),
            rs.getBigDecimal("avg_buy_price")
    ), portfolioId);

    if (rows.isEmpty()) {
        return List.of();
    }

    // 다른 포트폴리오에서 이미 조회한 종목은 재사용 (실패한 종목도 null로 기억해 재시도하지 않음)
    List<RawHolding> missingRows = rows.stream()
            .filter(r -> !quoteCache.containsKey(r.stockId()))
            .toList();
    if (!missingRows.isEmpty()) {
        List<StockQuoteRequest> quoteRequests = missingRows.stream()
                .map(r -> new StockQuoteRequest(r.stockId(), r.ticker(), r.market(), r.currency()))
                .toList();
        Map<Long, StockQuote> fetched = marketDataCollector.get().collectStockQuotes(reportDate, quoteRequests);
        for (RawHolding r : missingRows) {
            quoteCache.put(r.stockId(), fetched.get(r.stockId()));
        }
    }

    record PricedHolding(
            RawHolding raw,
            BigDecimal referencePrice,
            BigDecimal marketValue,
            BigDecimal changeAmount,
            BigDecimal changePercent
    ) {}

    List<PricedHolding> priced = new ArrayList<>();
    BigDecimal totalValue = BigDecimal.ZERO;
    for (RawHolding r : rows) {
        StockQuote quote = quoteCache.get(r.stockId());
        if (quote == null || quote.latestClose() == null) {
            // 시세가 없으면 매수 단가로 대체하지 않고 리포트에서 제외
            log.warn("시세 없음으로 리포트에서 제외: portfolioId={}, ticker={}", portfolioId, r.ticker());
            continue;
        }
        /* 종목 통화를 기준통화로 환산하는 환율을 구한다. */
            String sourceCurrency = normalizeCurrency(r.currency());
            BigDecimal fxToBase;
            BigDecimal prevFxToBase;
            if (sourceCurrency.equals(targetCurrency)) {
                fxToBase = BigDecimal.ONE;
                prevFxToBase = BigDecimal.ONE;
            } else if (quote.fxRateToKrw() == null) {
                log.warn("환율 없음으로 리포트에서 제외: portfolioId={}, ticker={}, currency={}", portfolioId, r.ticker(), sourceCurrency);
                continue;
            } else if ("KRW".equals(targetCurrency)) {
                fxToBase = quote.fxRateToKrw();
                prevFxToBase = (quote.previousFxRateToKrw() != null && quote.previousFxRateToKrw().compareTo(BigDecimal.ZERO) > 0)
                        ? quote.previousFxRateToKrw() : fxToBase;
            } else {
                FxRateToKrw targetFx = baseFxRatesToKrw.get(targetCurrency);
                if (targetFx == null || targetFx.latest() == null || targetFx.latest().compareTo(BigDecimal.ZERO) <= 0) {
                    log.warn("기준통화 환율 없음으로 리포트에서 제외: portfolioId={}, ticker={}, baseCurrency={}", portfolioId, r.ticker(), targetCurrency);
                    continue;
                }
                fxToBase = quote.fxRateToKrw().divide(targetFx.latest(), 10, RoundingMode.HALF_UP);
                BigDecimal prevSourceFx = (quote.previousFxRateToKrw() != null && quote.previousFxRateToKrw().compareTo(BigDecimal.ZERO) > 0)
                        ? quote.previousFxRateToKrw() : quote.fxRateToKrw();
                BigDecimal prevTargetFx = (targetFx.previous() != null && targetFx.previous().compareTo(BigDecimal.ZERO) > 0)
                        ? targetFx.previous() : targetFx.latest();
                prevFxToBase = prevSourceFx.divide(prevTargetFx, 10, RoundingMode.HALF_UP);
            }
        /* 전일 가격도 전일 환율로 기준통화에 환산한다. */
        BigDecimal refPrice = quote.latestClose().multiply(fxToBase).setScale(4, RoundingMode.HALF_UP);
        BigDecimal marketValue = r.qty().multiply(refPrice).setScale(4, RoundingMode.HALF_UP);
        BigDecimal changeAmount = BigDecimal.ZERO;
        BigDecimal changePercent = BigDecimal.ZERO;
        if (quote.previousClose() != null && quote.previousClose().compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal prevPrice = quote.previousClose().multiply(prevFxToBase).setScale(4, RoundingMode.HALF_UP);
            changeAmount = r.qty().multiply(refPrice.subtract(prevPrice)).setScale(4, RoundingMode.HALF_UP);
            changePercent = quote.latestClose().subtract(quote.previousClose())
                    .multiply(BigDecimal.valueOf(100))
                    .divide(quote.previousClose(), 4, RoundingMode.HALF_UP);
        }
        totalValue = totalValue.add(marketValue);
        priced.add(new PricedHolding(r, refPrice, marketValue, changeAmount, changePercent));
    }

    final BigDecimal totalValFinal = totalValue;
    return priced.stream().map(p -> {
        BigDecimal weight = totalValFinal.compareTo(BigDecimal.ZERO) > 0
                ? p.marketValue().multiply(BigDecimal.valueOf(100)).divide(totalValFinal, 4, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;
        RawHolding r = p.raw();
        return new PortfolioHoldingSnapshotInput(
                r.stockId(), r.ticker(), r.name(), r.sector(),
                r.qty(), r.avgPrice(), p.referencePrice(), p.marketValue(), weight,
                p.changeAmount(), p.changePercent()
        );
    }).toList();
}

    private String computeKeyContributingStock(List<PortfolioHoldingSnapshotInput> holdings, String fallbackText) {
        return holdings.stream()
                .filter(h -> h.changeAmount() != null && h.changePercent() != null)
                .max(Comparator.comparing((PortfolioHoldingSnapshotInput h) -> h.changeAmount().abs()))
                .map(h -> String.format(Locale.US, "%s (%s%.2f%%)",
                        h.companyName(),
                        h.changePercent().compareTo(BigDecimal.ZERO) >= 0 ? "+" : "",
                        h.changePercent().doubleValue()))
                .orElse(fallbackText);
    }

    private String computeKeyContributingSector(List<PortfolioHoldingSnapshotInput> holdings, String fallbackText) {
        Map<String, BigDecimal> sectorContributions = new LinkedHashMap<>();
        for (PortfolioHoldingSnapshotInput h : holdings) {
            if (h.weightPercent() == null || h.changePercent() == null) {
                continue;
            }
            String sector = (h.sector() != null && !h.sector().isBlank()) ? h.sector() : "기타";
            BigDecimal contributionPct = h.weightPercent()
                    .divide(BigDecimal.valueOf(100), 6, RoundingMode.HALF_UP)
                    .multiply(h.changePercent());
            sectorContributions.merge(sector, contributionPct, BigDecimal::add);
        }
        return sectorContributions.entrySet().stream()
                .filter(e -> !"기타".equals(e.getKey()))
                .max(Comparator.comparing(e -> e.getValue().abs()))
                .or(() -> sectorContributions.entrySet().stream()
                        .max(Comparator.comparing(e -> e.getValue().abs())))
                .map(e -> String.format(Locale.US, "%s (%s%.2f%%)",
                        e.getKey(),
                        e.getValue().compareTo(BigDecimal.ZERO) >= 0 ? "+" : "",
                        e.getValue().doubleValue()))
                .orElse(fallbackText);
    }

    private String truncate(String value, int maxLen) {
        if (value == null) {
            return "";
        }
        return value.length() <= maxLen ? value : value.substring(0, maxLen);
    }

    private String toJson(List<String> checklist) {
        try {
            return objectMapper.writeValueAsString(checklist);
        } catch (JsonProcessingException ex) {
            return "[]";
        }
    }

    private record ActivePortfolioRow(Long portfolioId, Long userId, String baseCurrency) {}
}
