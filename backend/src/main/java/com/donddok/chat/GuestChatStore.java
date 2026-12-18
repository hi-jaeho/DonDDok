package com.donddok.chat;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

import org.springframework.stereotype.Component;

/** Temporary, in-memory conversations for local testing before login is merged. */
@Component
public class GuestChatStore {
    private final AtomicLong ids = new AtomicLong(-1);
    private final ConcurrentHashMap<String, ConcurrentHashMap<Long, GuestSession>> guests = new ConcurrentHashMap<>();

    public List<Map<String, Object>> listSessions(String guestKey) {
        return sessionsFor(guestKey).values().stream()
            .sorted(Comparator.comparing((GuestSession session) -> session.updatedAt).reversed())
            .map(GuestSession::toMap)
            .toList();
    }

    public long createSession(String guestKey, String title) {
        long id = ids.getAndDecrement();
        sessionsFor(guestKey).put(id, new GuestSession(id, title));
        return id;
    }

    public boolean contains(String guestKey, long sessionId) {
        return sessionsFor(guestKey).containsKey(sessionId);
    }

    public String title(String guestKey, long sessionId) {
        GuestSession session = sessionsFor(guestKey).get(sessionId);
        return session == null ? "" : session.title;
    }

    public long addMessage(String guestKey, long sessionId, String role, String content) {
        GuestSession session = sessionsFor(guestKey).get(sessionId);
        if (session == null) throw new IllegalArgumentException("대화방을 찾을 수 없습니다.");
        return session.addMessage(ids.getAndDecrement(), role, content);
    }

    public List<Map<String, Object>> messages(String guestKey, long sessionId) {
        GuestSession session = sessionsFor(guestKey).get(sessionId);
        return session == null ? List.of() : session.messages();
    }

    public List<Map<String, Object>> recentMessages(String guestKey, long sessionId, int limit) {
        GuestSession session = sessionsFor(guestKey).get(sessionId);
        return session == null ? List.of() : session.recentMessages(limit);
    }

    public boolean rename(String guestKey, long sessionId, String title) {
        GuestSession session = sessionsFor(guestKey).get(sessionId);
        if (session == null) return false;
        synchronized (session) {
            session.title = title;
            session.updatedAt = LocalDateTime.now();
        }
        return true;
    }

    public boolean delete(String guestKey, long sessionId) {
        return sessionsFor(guestKey).remove(sessionId) != null;
    }

    private ConcurrentHashMap<Long, GuestSession> sessionsFor(String guestKey) {
        return guests.computeIfAbsent(guestKey, ignored -> new ConcurrentHashMap<>());
    }

    private static final class GuestSession {
        private final long sessionId;
        private final LocalDateTime createdAt = LocalDateTime.now();
        private volatile LocalDateTime updatedAt = createdAt;
        private volatile String title;
        private final List<Map<String, Object>> messages = new ArrayList<>();

        private GuestSession(long sessionId, String title) {
            this.sessionId = sessionId;
            this.title = title;
        }

        private synchronized long addMessage(long messageId, String role, String content) {
            LocalDateTime now = LocalDateTime.now();
            messages.add(Map.of("messageId", messageId, "role", role, "content", content, "createdAt", now));
            updatedAt = now;
            return messageId;
        }

        private synchronized List<Map<String, Object>> messages() {
            return List.copyOf(messages);
        }

        private synchronized List<Map<String, Object>> recentMessages(int limit) {
            return List.copyOf(messages.subList(Math.max(0, messages.size() - limit), messages.size()));
        }

        private Map<String, Object> toMap() {
            return Map.of("sessionId", sessionId, "title", title, "createdAt", createdAt, "updatedAt", updatedAt);
        }
    }
}
