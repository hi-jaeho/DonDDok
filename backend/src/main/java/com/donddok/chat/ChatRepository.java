package com.donddok.chat;

import java.sql.Statement;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class ChatRepository {
    private final JdbcTemplate jdbc;

    public ChatRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Map<String, Object>> findSessions(long userId) {
        return jdbc.queryForList("""
            SELECT session_id AS sessionId, title, created_at AS createdAt, updated_at AS updatedAt
            FROM chat_sessions
            WHERE user_id = ? AND is_deleted = 0
            ORDER BY created_at DESC
            """, userId);
    }

    public Optional<Map<String, Object>> findOwnedSession(long userId, long sessionId) {
        return jdbc.query("""
            SELECT session_id AS sessionId, title, created_at AS createdAt, updated_at AS updatedAt
            FROM chat_sessions
            WHERE user_id = ? AND session_id = ? AND is_deleted = 0
            """, (rs, rowNum) -> Map.<String, Object>of(
                "sessionId", rs.getLong("sessionId"),
                "title", rs.getString("title"),
                "createdAt", rs.getTimestamp("createdAt").toLocalDateTime(),
                "updatedAt", rs.getTimestamp("updatedAt").toLocalDateTime()
            ), userId, sessionId).stream().findFirst();
    }

    public List<Map<String, Object>> findMessages(long sessionId) {
        return jdbc.query("""
            SELECT message_id AS messageId, role, content, created_at AS createdAt
            FROM chat_messages
            WHERE session_id = ? AND is_deleted = 0
            ORDER BY created_at ASC, message_id ASC
            """, (rs, rowNum) -> Map.<String, Object>of(
                "messageId", rs.getLong("messageId"),
                "role", rs.getString("role"),
                "content", rs.getString("content"),
                "createdAt", rs.getTimestamp("createdAt").toLocalDateTime()
            ), sessionId);
    }

    public long createSession(long userId, String title) {
        return insert("INSERT INTO chat_sessions (user_id, title) VALUES (?, ?)", userId, title);
    }

    public long addMessage(long sessionId, String role, String content) {
        return insert("INSERT INTO chat_messages (session_id, role, content) VALUES (?, ?, ?)", sessionId, role, content);
    }

    private long insert(String sql, Object... values) {
        var keyHolder = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
            for (int i = 0; i < values.length; i++) {
                statement.setObject(i + 1, values[i]);
            }
            return statement;
        }, keyHolder);
        return keyHolder.getKey().longValue();
    }

    public List<Map<String, Object>> findRecentMessages(long sessionId, int limit) {
        return jdbc.query("""
            SELECT role, content FROM (
              SELECT role, content, message_id
              FROM chat_messages
              WHERE session_id = ? AND is_deleted = 0
              ORDER BY message_id DESC LIMIT ?
            ) recent
            ORDER BY message_id ASC
            """, (rs, rowNum) -> Map.<String, Object>of("role", rs.getString("role"), "content", rs.getString("content")), sessionId, limit);
    }

    public boolean rename(long userId, long sessionId, String title) {
        return jdbc.update("UPDATE chat_sessions SET title = ? WHERE user_id = ? AND session_id = ? AND is_deleted = 0",
            title, userId, sessionId) > 0;
    }

    public boolean softDelete(long userId, long sessionId) {
        return jdbc.update("UPDATE chat_sessions SET is_deleted = 1, deleted_at = CURRENT_TIMESTAMP WHERE user_id = ? AND session_id = ? AND is_deleted = 0",
            userId, sessionId) > 0;
    }
}
