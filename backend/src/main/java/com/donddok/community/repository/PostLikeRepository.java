package com.donddok.community.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PostLikeRepository {
    private final JdbcTemplate jdbc;

    public PostLikeRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public boolean exists(Long postId, Long userId) {
        return jdbc.queryForObject("""
                SELECT EXISTS(SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ? AND is_deleted = 0)
                """, Boolean.class, postId, userId);
    }

    public long countByPostId(Long postId) {
        return jdbc.queryForObject(
                "SELECT COUNT(*) FROM post_likes WHERE post_id = ? AND is_deleted = 0", Long.class, postId);
    }

    public boolean toggle(Long postId, Long userId) {
        jdbc.update("""
                INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)
                ON DUPLICATE KEY UPDATE
                    deleted_at = IF(is_deleted = 0, CURRENT_TIMESTAMP, NULL),
                    is_deleted = IF(is_deleted = 0, 1, 0)
                """, postId, userId);
        long count = countByPostId(postId);
        jdbc.update("UPDATE community_posts SET like_count = ? WHERE post_id = ?", count, postId);
        return exists(postId, userId);
    }
}
