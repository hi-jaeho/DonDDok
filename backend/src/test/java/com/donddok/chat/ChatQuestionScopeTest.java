package com.donddok.chat;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ChatQuestionScopeTest {
    private static final String FOLLOW_UP = "오늘 기준으로 하면?";
    private static final String TOPIC = "단타 하고 싶은데 종목 추천좀";

    @Test
    void resolvesTodayFollowUpAcrossAnEarlierFollowUp() {
        var history = List.of(user(TOPIC), user("간단히 알려줘"), user(FOLLOW_UP));

        assertEquals(TOPIC + "\n" + FOLLOW_UP,
            ChatQuestionScope.marketQuestion(FOLLOW_UP, history).orElseThrow());
    }

    @Test
    void usesEarlierStockAndMetricForMarketLookup() {
        String priceQuestion = "삼성전자 주가 알려줘";
        var history = List.of(user(priceQuestion), user(FOLLOW_UP));

        assertEquals(priceQuestion + "\n" + FOLLOW_UP,
            ChatQuestionScope.marketQuestion(FOLLOW_UP, history).orElseThrow());
    }

    @Test
    void rejectsFollowUpWithoutAnInScopeTopic() {
        assertTrue(ChatQuestionScope.marketQuestion(FOLLOW_UP, List.of(user(FOLLOW_UP))).isEmpty());
        assertTrue(ChatQuestionScope.marketQuestion(FOLLOW_UP,
            List.of(user(TOPIC), user("영화 추천해 줘"), user(FOLLOW_UP))).isEmpty());
    }

    private static Map<String, Object> user(String text) {
        return Map.of("role", "USER", "content", text);
    }
}
