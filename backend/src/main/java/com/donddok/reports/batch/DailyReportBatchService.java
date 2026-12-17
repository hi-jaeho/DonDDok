package com.donddok.reports.batch;

import com.donddok.reports.batch.ReportBatchContracts.*;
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

    public DailyReportBatchService(
            JdbcTemplate jdbcTemplate,
            TransactionTemplate transactionTemplate,
            ObjectMapper objectMapper,
            Optional<NewsCollector> newsCollector,
            Optional<MarketDataCollector> marketDataCollector,
            Optional<ReportAiGenerator> aiGenerator,
            Optional<ReportAudioGenerator> audioGenerator
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.transactionTemplate = transactionTemplate;
        this.objectMapper = objectMapper;
        this.newsCollector = newsCollector;
        this.marketDataCollector = marketDataCollector;
        this.aiGenerator = aiGenerator;
        this.audioGenerator = audioGenerator;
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

        AudioSynthesisResult audio = audioGenerator
                .map(gen -> gen.synthesizeMarketBriefing(reportDate, generatedMarket))
                .orElse(null);

        LocalDateTime publishedAt = LocalDateTime.now(KST);

        // 2. [트랜잭션 1] 공통 시황 리포트 + 뉴스 + 지수 + 업종 원자적 저장
        Long marketReportId = transactionTemplate.execute(status ->
                saveMarketReportTransaction(reportDate, publishedAt, generatedMarket, indices, audio)
        );
        if (marketReportId == null) {
            throw new IllegalStateException("공통 시황 리포트 저장에 실패했습니다. date=" + reportDate);
        }

        // 3. 활성 포트폴리오별 개인 리포트 생성 (공통 리포트·뉴스 재사용으로 AI 비용 절감)
        List<ActivePortfolioRow> portfolios = findActivePortfolios();
        for (ActivePortfolioRow portfolio : portfolios) {
            List<PortfolioHoldingSnapshotInput> holdingInputs = buildHoldingSnapshots(portfolio.portfolioId(), reportDate);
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
            AudioSynthesisResult portfolioAudio = audioGenerator
                    .map(gen -> gen.synthesizePortfolioBriefing(reportDate, portfolio.portfolioId(), enrichedPortfolio))
                    .orElse(null);
            LocalDateTime generatedAt = LocalDateTime.now(KST);

            // [트랜잭션 2] 개인 리포트 + 보유 사본 + 기여도 원자적 저장
            transactionTemplate.executeWithoutResult(status ->
                    savePortfolioReportTransaction(marketReportId, portfolio, generatedAt, holdingInputs, enrichedPortfolio, portfolioAudio)
            );
        }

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

    private void savePortfolioReportTransaction(
            Long marketReportId,
            ActivePortfolioRow portfolio,
            LocalDateTime generatedAt,
            List<PortfolioHoldingSnapshotInput> holdingInputs,
            GeneratedPortfolioReport generated,
            AudioSynthesisResult audio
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
            ps.setString(4, portfolio.baseCurrency());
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
        for (PortfolioHoldingSnapshotInput h : holdingInputs) {
            String summary = truncate(summaryByStock.getOrDefault(
                    h.stockId(),
                    String.format("보유 비중 %.1f%% 기준 당일 시장 흐름을 반영한 종목 요약입니다.", h.weightPercent())
            ), 500);
            jdbcTemplate.update(insertContributionSql, portfolioReportId, h.stockId(), h.companyName(),
                    h.weightPercent(), h.changeAmount(), h.changePercent(), summary);
        }
    }

    private List<ActivePortfolioRow> findActivePortfolios() {
        String sql = "SELECT portfolio_id, base_currency FROM portfolios WHERE is_deleted = 0";
        return jdbcTemplate.query(sql, (rs, rowNum) ->
                new ActivePortfolioRow(rs.getLong("portfolio_id"), rs.getString("base_currency")));
    }

    private List<PortfolioHoldingSnapshotInput> buildHoldingSnapshots(Long portfolioId, LocalDate reportDate) {
        String sql = """
                SELECT ph.stock_id, s.ticker, s.name, COALESCE(NULLIF(s.sector, ''), '기타') AS sector,
                       s.market, s.currency, ph.quantity, ph.avg_buy_price
                FROM portfolio_holdings ph
                JOIN stocks s ON s.stock_id = ph.stock_id
                WHERE ph.portfolio_id = ? AND ph.is_deleted = 0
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

        List<StockQuoteRequest> quoteRequests = rows.stream()
                .map(r -> new StockQuoteRequest(r.stockId(), r.ticker(), r.market(), r.currency()))
                .toList();
        Map<Long, StockQuote> quotes = marketDataCollector.get().collectStockQuotes(reportDate, quoteRequests);

        record PricedHolding(
                RawHolding raw,
                BigDecimal referencePriceKrw,
                BigDecimal marketValue,
                BigDecimal changeAmount,
                BigDecimal changePercent
        ) {}

        List<PricedHolding> priced = new ArrayList<>();
        BigDecimal totalValue = BigDecimal.ZERO;
        for (RawHolding r : rows) {
            StockQuote quote = quotes.get(r.stockId());
            BigDecimal refPriceKrw;
            BigDecimal marketValue;
            BigDecimal changeAmount;
            BigDecimal changePercent;
            if (quote != null && quote.latestClose() != null && quote.fxRateToKrw() != null) {
                BigDecimal fx = quote.fxRateToKrw();
                refPriceKrw = quote.latestClose().multiply(fx).setScale(4, RoundingMode.HALF_UP);
                marketValue = r.qty().multiply(refPriceKrw).setScale(4, RoundingMode.HALF_UP);
                if (quote.previousClose() != null && quote.previousClose().compareTo(BigDecimal.ZERO) > 0) {
                    BigDecimal prevPriceKrw = quote.previousClose().multiply(fx).setScale(4, RoundingMode.HALF_UP);
                    changeAmount = r.qty().multiply(refPriceKrw.subtract(prevPriceKrw)).setScale(4, RoundingMode.HALF_UP);
                    changePercent = quote.latestClose().subtract(quote.previousClose())
                            .multiply(BigDecimal.valueOf(100))
                            .divide(quote.previousClose(), 4, RoundingMode.HALF_UP);
                } else {
                    changeAmount = BigDecimal.ZERO;
                    changePercent = BigDecimal.ZERO;
                }
            } else {
                refPriceKrw = r.avgPrice();
                marketValue = r.qty().multiply(r.avgPrice()).setScale(4, RoundingMode.HALF_UP);
                changeAmount = BigDecimal.ZERO;
                changePercent = BigDecimal.ZERO;
            }
            totalValue = totalValue.add(marketValue);
            priced.add(new PricedHolding(r, refPriceKrw, marketValue, changeAmount, changePercent));
        }

        final BigDecimal totalValFinal = totalValue;
        return priced.stream().map(p -> {
            BigDecimal weight = totalValFinal.compareTo(BigDecimal.ZERO) > 0
                    ? p.marketValue().multiply(BigDecimal.valueOf(100)).divide(totalValFinal, 4, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            RawHolding r = p.raw();
            return new PortfolioHoldingSnapshotInput(
                    r.stockId(), r.ticker(), r.name(), r.sector(),
                    r.qty(), r.avgPrice(), p.referencePriceKrw(), p.marketValue(), weight,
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

    private record ActivePortfolioRow(Long portfolioId, String baseCurrency) {}
}
