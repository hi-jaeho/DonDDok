package com.donddok.reports.repository;

import com.donddok.reports.dto.DailyReportDtos.MarketIndexItem;
import com.donddok.reports.dto.DailyReportDtos.PortfolioContributionItem;
import com.donddok.reports.dto.DailyReportDtos.ReportNewsItem;
import com.donddok.reports.dto.DailyReportDtos.SectorTrendItem;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Repository
public class ReportJdbcLookup {

    private static final DateTimeFormatter ISO_KST =
            DateTimeFormatter.ISO_OFFSET_DATE_TIME.withZone(ZoneId.of("Asia/Seoul"));

    private static final Map<String, String> INDEX_LABELS = Map.of(
            "KOSPI", "코스피",
            "KOSDAQ", "코스닥",
            "SP500", "S&P 500",
            "NASDAQ", "나스닥",
            "NIKKEI", "닛케이 225",
            "TOPIX", "TOPIX",
            "USD_KRW", "원/달러 환율"
    );

    private final JdbcTemplate jdbcTemplate;

    public ReportJdbcLookup(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public record ActivePortfolioInfo(Long portfolioId, String baseCurrency, String userName) {}

    public record StockBasicInfo(String ticker, String name, String sector) {}

    public Optional<ActivePortfolioInfo> findActivePortfolioByUserId(Long userId) {
        String sql = """
                SELECT p.portfolio_id, p.base_currency, COALESCE(u.nickname, '회원') AS nickname
                FROM portfolios p
                LEFT JOIN users u ON u.user_id = p.user_id
                WHERE p.user_id = ? AND p.is_deleted = 0
                LIMIT 1
                """;
        var rows = jdbcTemplate.query(sql, (rs, rowNum) -> new ActivePortfolioInfo(
                rs.getLong("portfolio_id"),
                rs.getString("base_currency"),
                rs.getString("nickname")
        ), userId);
        return rows.stream().findFirst();
    }

    public Optional<StockBasicInfo> findStockBasicInfo(Long stockId) {
        String sql = "SELECT ticker, COALESCE(NULLIF(name_ko, ''), name) AS name, "
                + "COALESCE(sector, '기타') AS sector FROM stocks WHERE stock_id = ? LIMIT 1";
        var rows = jdbcTemplate.query(sql, (rs, rowNum) -> new StockBasicInfo(
                rs.getString("ticker"),
                rs.getString("name"),
                rs.getString("sector")
        ), stockId);
        return rows.stream().findFirst();
    }

    public Map<Long, BigDecimal> findPreviousHoldingValues(Long portfolioId, LocalDate currentReportDate) {
        String prevReportSql = """
                SELECT dpr.portfolio_report_id
                FROM daily_portfolio_reports dpr
                JOIN daily_market_reports dmr ON dmr.market_report_id = dpr.market_report_id
                WHERE dpr.portfolio_id = ?
                  AND dmr.report_date < ?
                ORDER BY dmr.report_date DESC
                LIMIT 1
                """;
        var prevIds = jdbcTemplate.query(prevReportSql, (rs, rowNum) -> rs.getLong("portfolio_report_id"),
                portfolioId, Date.valueOf(currentReportDate));
        if (prevIds.isEmpty()) {
            return Map.of();
        }
        Long prevPortfolioReportId = prevIds.get(0);
        String holdingsSql = """
                SELECT stock_id, market_value_at_generation
                FROM daily_portfolio_report_holdings
                WHERE portfolio_report_id = ?
                """;
        Map<Long, BigDecimal> result = new HashMap<>();
        jdbcTemplate.query(holdingsSql, rs -> {
            BigDecimal val = rs.getBigDecimal("market_value_at_generation");
            if (val != null) {
                result.put(rs.getLong("stock_id"), val);
            }
        }, prevPortfolioReportId);
        return result;
    }

    public List<MarketIndexItem> findMarketIndices(Long marketReportId) {
        String sql = """
                SELECT index_code, index_value, change_points
                FROM daily_market_report_indices
                WHERE market_report_id = ?
                ORDER BY index_code ASC
                """;
        return jdbcTemplate.query(sql, (rs, rowNum) -> {
            String code = rs.getString("index_code");
            double value = toDouble(rs.getBigDecimal("index_value"));
            double changePoints = toDouble(rs.getBigDecimal("change_points"));
            double prev = value - changePoints;
            double changePercent = prev != 0.0 ? (changePoints / prev) * 100.0 : 0.0;
            return new MarketIndexItem(
                    code,
                    INDEX_LABELS.getOrDefault(code, code),
                    value,
                    changePoints,
                    Math.round(changePercent * 100.0) / 100.0
            );
        }, marketReportId);
    }

    public List<SectorTrendItem> findMarketSectors(Long marketReportId) {
        String sql = """
                SELECT market, sector_name, change_percent, summary
                FROM daily_market_report_sectors
                WHERE market_report_id = ?
                ORDER BY ABS(change_percent) DESC
                """;
        return jdbcTemplate.query(sql, (rs, rowNum) -> new SectorTrendItem(
                rs.getString("market"),
                rs.getString("sector_name"),
                toDouble(rs.getBigDecimal("change_percent")),
                rs.getString("summary")
        ), marketReportId);
    }

    public List<ReportNewsItem> findMarketNews(Long marketReportId) {
        String sql = """
                SELECT news_id, title, publisher, published_at, news_url
                FROM daily_market_report_news
                WHERE market_report_id = ?
                ORDER BY published_at DESC
                """;
        return jdbcTemplate.query(sql, (rs, rowNum) -> {
            Timestamp ts = rs.getTimestamp("published_at");
            String isoPublishedAt = ts != null ? ISO_KST.format(ts.toInstant()) : "";
            return new ReportNewsItem(
                    rs.getLong("news_id"),
                    rs.getString("title"),
                    rs.getString("publisher"),
                    isoPublishedAt,
                    rs.getString("news_url")
            );
        }, marketReportId);
    }

    public List<PortfolioContributionItem> findPortfolioContributions(Long portfolioReportId) {
        String sql = """
                SELECT c.stock_id, COALESCE(s.ticker, CAST(c.stock_id AS CHAR)) AS ticker,
                       COALESCE(NULLIF(s.name_ko, ''), c.company_name) AS company_name,
                       c.weight_percent, c.change_amount, c.change_percent, c.summary
                FROM daily_portfolio_report_contributions c
                LEFT JOIN stocks s ON s.stock_id = c.stock_id
                WHERE c.portfolio_report_id = ?
                ORDER BY COALESCE(c.weight_percent, 0) DESC
                """;
        return jdbcTemplate.query(sql, (rs, rowNum) -> new PortfolioContributionItem(
                rs.getLong("stock_id"),
                rs.getString("ticker"),
                rs.getString("company_name"),
                toDouble(rs.getBigDecimal("weight_percent")),
                toDouble(rs.getBigDecimal("change_amount")),
                toDouble(rs.getBigDecimal("change_percent")),
                rs.getString("summary")
        ), portfolioReportId);
    }

    private static double toDouble(BigDecimal value) {
        return value != null ? value.doubleValue() : 0.0;
    }
}
