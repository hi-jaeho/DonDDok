package com.donddok.chat;

import com.donddok.users.security.JwtTokenProvider;
import com.donddok.users.security.JwtTokenProvider.UnauthorizedTokenException;
import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.function.Consumer;

import org.springframework.beans.factory.annotation.Value;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
public class ChatController {
    private static final Logger log = LoggerFactory.getLogger(ChatController.class);
    private final ChatRepository chats;
    private final GeminiClient gemini;
    private final ChatMarketData marketData;
    private final ChatUserContext userContext;
    private final GuestChatStore guestChats;
    private final JwtTokenProvider jwtTokenProvider;
    private final boolean guestMode;

    public ChatController(ChatRepository chats, GeminiClient gemini, ChatMarketData marketData,
                          ChatUserContext userContext, GuestChatStore guestChats,
                          JwtTokenProvider jwtTokenProvider,
                          @Value("${donddok.chat.guest-mode:false}") boolean guestMode) {
        this.chats = chats;
        this.gemini = gemini;
        this.marketData = marketData;
        this.userContext = userContext;
        this.guestChats = guestChats;
        this.jwtTokenProvider = jwtTokenProvider;
        this.guestMode = guestMode;
    }

    @GetMapping("/api/v1/chat/sessions")
    public ResponseEntity<?> sessions(HttpServletRequest request) {
        Long userId = authenticatedUserId(request);
        String guestKey = guestKey(userId, request);
        if (userId == null && guestKey == null) return unauthorized();
        if (guestKey != null) return ok(guestChats.listSessions(guestKey));
        return ok(chats.findSessions(userId));
    }

    @GetMapping("/api/v1/chat/sessions/{sessionId}/messages")
    public ResponseEntity<?> messages(@PathVariable long sessionId, HttpServletRequest request) {
        Long userId = authenticatedUserId(request);
        String guestKey = guestKey(userId, request);
        if (userId == null && guestKey == null) return unauthorized();
        if (guestKey != null) {
            if (!guestChats.contains(guestKey, sessionId)) return notFound();
            return ok(guestChats.messages(guestKey, sessionId));
        }
        if (chats.findOwnedSession(userId, sessionId).isEmpty()) return notFound();
        return ok(chats.findMessages(sessionId));
    }

    @DeleteMapping("/api/v1/chat/sessions/{sessionId}")
    public ResponseEntity<?> delete(@PathVariable long sessionId, HttpServletRequest request) {
        Long userId = authenticatedUserId(request);
        String guestKey = guestKey(userId, request);
        if (userId == null && guestKey == null) return unauthorized();
        if (guestKey != null) {
            if (!guestChats.delete(guestKey, sessionId)) return notFound();
            return ResponseEntity.noContent().build();
        }
        if (!chats.softDelete(userId, sessionId)) return notFound();
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/api/v1/chat/sessions/{sessionId}")
    public ResponseEntity<?> rename(@PathVariable long sessionId, @RequestBody RenameRequest body, HttpServletRequest request) {
        Long userId = authenticatedUserId(request);
        String guestKey = guestKey(userId, request);
        if (userId == null && guestKey == null) return unauthorized();
        String title = body == null || body.title() == null ? "" : body.title().strip();
        if (title.isEmpty() || title.length() > 120) {
            return error(HttpStatus.BAD_REQUEST, "COMMON_VALIDATION_ERROR", "제목은 1~120자로 입력해 주세요.");
        }
        boolean updated = guestKey != null
            ? guestChats.rename(guestKey, sessionId, title)
            : chats.rename(userId, sessionId, title);
        if (!updated) return notFound();
        return ok(Map.of("sessionId", sessionId, "title", title));
    }

    @PostMapping(path = {"/ai/v1/chat/stream", "/api/v1/chat/stream"}, produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<?> stream(@RequestBody(required = false) ChatRequest body, HttpServletRequest request) {
        Long userId = authenticatedUserId(request);
        String guestKey = guestKey(userId, request);
        if (userId == null && guestKey == null) return unauthorized();
        String message = body == null || body.message() == null ? "" : body.message().strip();
        if (message.isEmpty() || message.length() > 2000) {
            return error(HttpStatus.BAD_REQUEST, "COMMON_VALIDATION_ERROR", "질문은 공백일 수 없고 2,000자 이하여야 합니다.");
        }
        Long requestedSessionId = body == null ? null : body.sessionId();
        if (requestedSessionId != null) {
            boolean exists = guestKey != null
                ? guestChats.contains(guestKey, requestedSessionId)
                : chats.findOwnedSession(userId, requestedSessionId).isPresent();
            if (!exists) return notFound();
        }

        boolean newSession = requestedSessionId == null;
        String title = newSession ? makeTitle(message) : null;
        long sessionId = newSession
            ? (guestKey != null ? guestChats.createSession(guestKey, title) : chats.createSession(userId, title))
            : requestedSessionId;
        long userMessageId = guestKey != null
            ? guestChats.addMessage(guestKey, sessionId, "USER", message)
            : chats.addMessage(sessionId, "USER", message);
        List<Map<String, Object>> history = guestKey != null
            ? guestChats.recentMessages(guestKey, sessionId, 20)
            : chats.findRecentMessages(sessionId, 20);
        boolean includeUserContext = userId != null && Boolean.TRUE.equals(body.includePortfolioContext());
        String sessionTitle = guestKey != null ? guestChats.title(guestKey, sessionId)
            : chats.findOwnedSession(userId, sessionId).map(s -> s.get("title").toString()).orElse("");
        SseEmitter emitter = new SseEmitter(120_000L);

        CompletableFuture.runAsync(() -> {
            StringBuilder answer = new StringBuilder();
            try {
                emitter.send(SseEmitter.event().name("meta").data(Map.of(
                    "sessionId", sessionId,
                    "userMessageId", userMessageId,
                    "title", sessionTitle
                )));
                Consumer<String> sendText = delta -> {
                    try {
                        emitter.send(SseEmitter.event().name("token").data(Map.of("delta", delta)));
                        answer.append(delta);
                    } catch (IOException exception) {
                        throw new RuntimeException(exception);
                    }
                };
                List<String> sources = List.of();
                var marketQuestion = ChatQuestionScope.marketQuestion(message, history);
                if (marketQuestion.isPresent()) {
                    ChatUserContext.Snapshot context = includeUserContext ? userContext.load(userId) : null;
                    ChatMarketData.Context market = marketData.lookup(marketQuestion.get());
                    if (market.text().isBlank() || market.hasData() || context != null) {
                        gemini.stream(history, market.text(), context, sendText);
                    }
                    if (!market.text().isBlank()) {
                        sendText.accept(answer.isEmpty() ? market.text() : "\n\n" + market.text());
                    }
                    sources = market.sources();
                } else {
                    sendText.accept(ChatQuestionScope.REFUSAL);
                }
                long assistantMessageId = guestKey != null
                    ? guestChats.addMessage(guestKey, sessionId, "ASSISTANT", answer.toString())
                    : chats.addMessage(sessionId, "ASSISTANT", answer.toString());
                emitter.send(SseEmitter.event().name("done").data(Map.of(
                    "assistantMessageId", assistantMessageId,
                    "sources", sources,
                    "disclaimer", "투자 판단의 참고 정보이며 투자 권유가 아닙니다."
                )));
                emitter.complete();
            } catch (Exception exception) {
                log.warn("Gemini 답변 생성 실패: {}", exception.getMessage());
                if (!answer.isEmpty()) {
                    if (guestKey != null) guestChats.addMessage(guestKey, sessionId, "ASSISTANT", answer.toString());
                    else chats.addMessage(sessionId, "ASSISTANT", answer.toString());
                }
                try {
                    emitter.send(SseEmitter.event().name("error").data(Map.of(
                        "code", "AI_GENERATION_FAILED",
                        "message", exception.getMessage() == null
                            ? "답변 생성에 실패했습니다. 서버 로그를 확인해 주세요."
                            : "답변 생성 실패: " + exception.getMessage()
                    )));
                } catch (IOException ignored) {
                    // The client may have already disconnected.
                }
                emitter.complete();
            }
        });
        return ResponseEntity.ok().contentType(MediaType.TEXT_EVENT_STREAM).body(emitter);
    }

    private static String makeTitle(String message) {
        String title = message.replaceAll("\\s+", " ").strip();
        return title.length() <= 120 ? title : title.substring(0, 117) + "...";
    }

    private Long authenticatedUserId(HttpServletRequest request) {
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authorization == null) return null;
        if (!authorization.regionMatches(true, 0, "Bearer ", 0, 7)) {
            throw new UnauthorizedTokenException("유효한 로그인 토큰이 필요합니다.");
        }
        return jwtTokenProvider.parseUserId(authorization.substring(7).trim());
    }

    @ExceptionHandler(UnauthorizedTokenException.class)
    public ResponseEntity<?> handleUnauthorized(UnauthorizedTokenException exception) {
        return error(HttpStatus.UNAUTHORIZED, "AUTH_UNAUTHORIZED", exception.getMessage());
    }

    private String guestKey(Long userId, HttpServletRequest request) {
        if (userId != null || !guestMode) return null;
        return request.getSession(true).getId();
    }

    private static ResponseEntity<?> ok(Object data) {
        return ResponseEntity.ok(Map.of("success", true, "data", data, "timestamp", OffsetDateTime.now()));
    }

    private static ResponseEntity<?> unauthorized() {
        return error(HttpStatus.UNAUTHORIZED, "AUTH_UNAUTHORIZED", "로그인이 필요합니다.");
    }

    private static ResponseEntity<?> notFound() {
        return error(HttpStatus.NOT_FOUND, "CHAT_SESSION_NOT_FOUND", "대화방을 찾을 수 없습니다.");
    }

    private static ResponseEntity<?> error(HttpStatus status, String code, String message) {
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_JSON).body(Map.of(
            "success", false,
            "error", Map.of("code", code, "message", message),
            "timestamp", OffsetDateTime.now()
        ));
    }

    public record ChatRequest(Long sessionId, String message, Boolean includePortfolioContext) {}
    public record RenameRequest(String title) {}
}
