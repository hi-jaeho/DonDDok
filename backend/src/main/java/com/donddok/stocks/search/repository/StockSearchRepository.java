package com.donddok.stocks.search.repository;

import com.donddok.stocks.search.dto.response.StockSummary;

import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class StockSearchRepository {
    private static final RowMapper<StockSummary> STOCK = (row, index) -> new StockSummary(
        row.getLong("stock_id"), row.getString("ticker"), row.getString("name"), row.getString("name_ko"),
        row.getString("country"), row.getString("market"), row.getString("sector"),
        row.getString("currency")
    );

    private final JdbcTemplate jdbc;

    public StockSearchRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<StockSummary> search(String keyword, int limit) {
        return jdbc.query("""
            SELECT stock_id, ticker, name, name_ko, country, market, sector, currency
            FROM stocks
            WHERE is_active = 1
              AND (LOCATE(?, ticker) > 0 OR LOCATE(?, name) > 0 OR LOCATE(?, name_ko) > 0)
            ORDER BY CASE
                WHEN ticker = ? THEN 0
                WHEN name = ? OR name_ko = ? THEN 1
                WHEN LOCATE(?, ticker) = 1 OR LOCATE(?, name) = 1 OR LOCATE(?, name_ko) = 1 THEN 2
                ELSE 3
            END, name, ticker, stock_id
            LIMIT ?
            """, STOCK,
            keyword, keyword, keyword,
            keyword, keyword, keyword,
            keyword, keyword, keyword,
            limit
        );
    }

    public List<StockSummary> findAllActive() {
        return jdbc.query("""
            SELECT stock_id, ticker, name, name_ko, country, market, sector, currency
            FROM stocks
            WHERE is_active = 1
            ORDER BY name, ticker, stock_id
            """, STOCK);
    }

    public List<StockSummary> findMentionedCandidates(String question) {
        return jdbc.query("""
            SELECT stock_id, ticker, name, name_ko, country, market, sector, currency
            FROM stocks
            WHERE is_active = 1
              AND (LOCATE(ticker, ?) > 0 OR LOCATE(name, ?) > 0 OR LOCATE(name_ko, ?) > 0)
            ORDER BY stock_id
            """, STOCK, question, question, question);
    }

    public Optional<StockSummary> findActive(long stockId) {
        return jdbc.query("""
            SELECT stock_id, ticker, name, name_ko, country, market, sector, currency
            FROM stocks
            WHERE is_active = 1 AND stock_id = ?
            """, STOCK, stockId).stream().findFirst();
    }
}
