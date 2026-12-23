package com.donddok.stocks.relation.service;

import static org.junit.jupiter.api.Assertions.*;
import java.util.*;
import java.util.function.Consumer;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;
import com.donddok.chat.GeminiClient;
import com.donddok.stocks.relation.dto.CompanyRelationResponse;
import com.fasterxml.jackson.databind.ObjectMapper;

class RelationImpactServiceTest {
    final ObjectMapper json = new ObjectMapper();
    int calls, writes;
    String cached;
    boolean busy, reverse;
    Runnable during = () -> {};

    final JdbcTemplate db = new JdbcTemplate() {
        @Override public List<Map<String,Object>> queryForList(String sql, Object... args) {
            var row = new HashMap<String,Object>();
            row.put("company_id", 1L);
            row.put("center", "A");
            row.put("partner", "B");
            row.put("ai_impact_summary", cached);
            row.put("role_type", "CUSTOMER");
            row.put("revenue_ratio", 27.04);
            row.put("evidence_text", "B 매출 비중 27.04%");
            row.put("updated_at", "2025-12-31");
            return List.of(row);
        }
        @Override public int update(String sql, Object... args) {
            writes++;
            cached = args[0].toString();
            return 1;
        }
    };
    final GeminiClient ai = new GeminiClient("", "", json) {
        @Override public void stream(List<Map<String,Object>> history, String context,
                Consumer<String> callback) {
            calls++;
            during.run();
            if (busy) throw new IllegalStateException("Gemini API HTTP 503: busy");
            callback.accept("{\"summary\":\"B 물량이 A 매출에 영향을 줄 수 있다.\",\"dependency\":\"높음\"}");
        }
    };
    final CompanyRelationService graph = new CompanyRelationService(null) {
        @Override public CompanyRelationResponse getCompanyRelations(Long id) {
            var node = new CompanyRelationResponse.CenterCompany(reverse ? 2L : 1L, "A", "A");
            var edge = new CompanyRelationResponse.Relation(7L, 2L, "B", "CUSTOMER", "VERIFIED",
                    null, null, null, null, null, null, null, null);
            return new CompanyRelationResponse(node, List.of(edge));
        }
    };
    final RelationImpactService service = new RelationImpactService(db, ai, json, graph, 2, 5);

    @Test void cacheAndConcurrentClick() {
        during = () -> assertEquals(409, assertThrows(ResponseStatusException.class,
                () -> service.getOrCreate(1,7)).getStatusCode().value());
        var first = service.getOrCreate(1,7);
        assertTrue(first.summary().startsWith("[AI 추정 높음]"));
        reverse = true;
        assertTrue(service.getOrCreate(2,7).reverse());
        assertEquals(1, calls);
        assertEquals(1, writes);
    }

    @Test void failedRequestCanRetry() {
        busy = true;
        assertEquals(503, assertThrows(ResponseStatusException.class,
                () -> service.getOrCreate(1,7)).getStatusCode().value());
        assertEquals(0, writes);
        busy = false;
        service.getOrCreate(1,7);
        assertEquals(1, writes);
        assertEquals(2, calls);
    }

    @Test void rejectUnknownAndEnforceLimit() {
        assertEquals(404, assertThrows(ResponseStatusException.class,
                () -> service.getOrCreate(1,9)).getStatusCode().value());
        assertEquals(0, calls);
        var limited = new RelationImpactService(db, ai, json, graph, 0, 5);
        assertEquals(429, assertThrows(ResponseStatusException.class,
                () -> limited.getOrCreate(1,7)).getStatusCode().value());
        assertEquals(0, calls);
    }
}
