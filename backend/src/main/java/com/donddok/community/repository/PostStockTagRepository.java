package com.donddok.community.repository;

import com.donddok.community.dto.StockTagResponse;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PostStockTagRepository {
    private final JdbcTemplate jdbc;

    public PostStockTagRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<StockTagResponse> findByPostId(Long postId) {
        return jdbc.query("""
                SELECT s.stock_id, COALESCE(NULLIF(s.name_ko, ''), s.name) AS stock_name, s.ticker
                FROM post_stock_tags t
                JOIN stocks s ON s.stock_id = t.stock_id
                WHERE t.post_id = ? AND t.is_deleted = 0
                ORDER BY t.created_at, t.stock_id
                """, (rs, row) -> new StockTagResponse(
                rs.getLong("stock_id"), rs.getString("stock_name"), rs.getString("ticker")), postId);
    }

    public boolean add(Long postId, Long stockId) {
        return jdbc.update("""
                INSERT INTO post_stock_tags (post_id, stock_id)
                SELECT ?, stock_id FROM stocks WHERE stock_id = ? AND is_active = 1
                ON DUPLICATE KEY UPDATE is_deleted = 0, deleted_at = NULL
                """, postId, stockId) > 0;
    }

    public void remove(Long postId, Long stockId) {
        jdbc.update("""
                UPDATE post_stock_tags SET is_deleted = 1, deleted_at = CURRENT_TIMESTAMP
                WHERE post_id = ? AND stock_id = ? AND is_deleted = 0
                """, postId, stockId);
    }
}
