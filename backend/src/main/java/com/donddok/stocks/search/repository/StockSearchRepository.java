package com.donddok.stocks.search.repository;

import com.donddok.stocks.search.dto.response.StockSummary;

import java.util.List;
import java.util.Locale;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class StockSearchRepository {
    private static final RowMapper<StockSummary> STOCK = (row, index) -> new StockSummary(
        row.getLong("stock_id"),
        row.getString("ticker"),
        row.getString("name"),
        row.getString("name_ko"),
        row.getString("country"),
        row.getString("market"),
        row.getString("sector"),
        row.getString("currency")
    );

    private final JdbcTemplate jdbc;

    public StockSearchRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<StockSummary> search(String keyword, int limit) {
        String normalized = keyword == null ? "" : keyword.trim().toLowerCase(Locale.ROOT);
        if (normalized.isEmpty()) {
            return List.of();
        }

        int safeLimit = Math.max(1, limit);

        return jdbc.query("""
            SELECT stock_id, ticker, name, name_ko, country, market, sector, currency
            FROM stocks
            WHERE is_active = 1
              AND (
                LOCATE(?, LOWER(ticker)) > 0
                OR LOCATE(?, LOWER(name)) > 0
                OR LOCATE(?, LOWER(COALESCE(name_ko, ''))) > 0
              )
            ORDER BY CASE
                WHEN LOWER(ticker) = ? THEN 0
                WHEN LOWER(name) = ? OR LOWER(COALESCE(name_ko, '')) = ? THEN 1
                WHEN LOCATE(?, LOWER(ticker)) = 1
                  OR LOCATE(?, LOWER(name)) = 1
                  OR LOCATE(?, LOWER(COALESCE(name_ko, ''))) = 1 THEN 2
                ELSE 3
            END,
            CASE country
                WHEN 'KR' THEN 0
                WHEN 'US' THEN 1
                WHEN 'JP' THEN 2
                ELSE 3
            END,
            name, ticker, stock_id
            LIMIT ?
            """,
            STOCK,
            normalized, normalized, normalized,
            normalized, normalized, normalized,
            normalized, normalized, normalized,
            safeLimit
        );
    }

    public List<StockSummary> findAllActive() {
        return jdbc.query("""
            SELECT stock_id, ticker, name, name_ko, country, market, sector, currency
            FROM stocks
            WHERE is_active = 1
            ORDER BY
                CASE country
                    WHEN 'KR' THEN 0
                    WHEN 'US' THEN 1
                    WHEN 'JP' THEN 2
                    ELSE 3
                END,
                name, ticker, stock_id
            """, STOCK);
    }

    public Optional<StockSummary> findActive(long stockId) {
        return jdbc.query("""
            SELECT stock_id, ticker, name, name_ko, country, market, sector, currency
            FROM stocks
            WHERE is_active = 1 AND stock_id = ?
            """, STOCK, stockId).stream().findFirst();
    }
}