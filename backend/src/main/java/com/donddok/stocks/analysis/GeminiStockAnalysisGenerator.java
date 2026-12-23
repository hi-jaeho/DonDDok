package com.donddok.stocks.analysis;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class GeminiStockAnalysisGenerator {
    private static final Set<String> TREND_STATUSES = Set.of("IMPROVING", "STABLE", "WEAKENING");
    private static final Set<String> RISK_STATUSES = Set.of("LOW", "MEDIUM", "HIGH");
    private static final Set<String> SUMMARY_STATUSES = Set.of("POSITIVE", "NEUTRAL", "CAUTIOUS");

    private final String apiKey;
    private final String model;
    private final ObjectMapper mapper;
    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(15))
        .build();

    public GeminiStockAnalysisGenerator(
        @Value("${donddok.ai.gemini-api-key:}") String apiKey,
        @Value("${donddok.ai.gemini-model:gemini-3.5-flash-lite}") String model,
        ObjectMapper mapper
    ) {
        this.apiKey = apiKey;
        this.model = model;
        this.mapper = mapper;
    }

    public Generated generate(String stockLabel, String dataContext) {
        if (apiKey.isBlank()) {
            throw new IllegalStateException("GEMINI_API_KEY가 설정되지 않았습니다.");
        }
        String prompt = """
            당신은 주식 투자자를 위한 기업 분석가입니다. 아래 데이터만 근거로 %s를 분석하세요.

            원칙:
            - 이 분석의 중심은 재무 수치가 아니라 회사의 비전과 사업 방향, 사업 계획,
              속한 업종의 전망입니다. 재무 수치는 방향을 뒷받침하는 보조 근거로만 짧게 쓰세요.
            - 기업 개요와 뉴스 헤드라인에 있는 내용만 근거로 삼고, 공시되지 않은 사업 계획이나
              비전을 지어내지 마세요. 근거가 부족하면 부족하다고 밝히세요.
            - 회사가 밝힌 계획과 뉴스·애널리스트의 전망을 구분해서 쓰세요.
            - 뉴스 헤드라인 중 이 회사와 관련 없는 기사는 무시하세요.
            - 매수·매도 추천, 목표주가 예측, 수익 보장 표현을 쓰지 마세요.
            - summary는 카드에서 가볍게 보여줄 2문장 이내 요약으로, 회사가 어디로 가려는지 담으세요.
            - profitability에는 사업 방향과 비전, 추진 중인 사업 계획을 3~5문장으로 쓰세요.
            - growth에는 업종 전망과 그 안에서 회사의 성장 동력을 3~5문장으로 쓰세요.
            - risks에는 사업·업종 관점의 위험 요소를 3~5문장으로 쓰세요.
            - strengths는 경쟁 우위 2~3문장, checkpoints는 앞으로 확인할 사업 일정·계획 4개를 쓰세요.
            - 데이터가 부족한 항목은 부족하다고 밝히세요.

            데이터:
            %s

            아래 JSON 스키마로만 응답하세요:
            {
              "summary": "종합 요약 2문장 이내",
              "summaryStatus": "POSITIVE | NEUTRAL | CAUTIOUS 중 택1",
              "profitabilityStatus": "IMPROVING | STABLE | WEAKENING 중 택1",
              "profitability": "사업 방향·비전과 사업 계획 분석",
              "growthStatus": "IMPROVING | STABLE | WEAKENING 중 택1",
              "growth": "업종 전망과 성장 동력 분석",
              "riskStatus": "LOW | MEDIUM | HIGH 중 택1",
              "risks": "사업·업종 관점의 주요 위험 요소",
              "strengths": "경쟁 우위 2~3문장",
              "checkpoints": ["확인할 사업 일정·계획 1", "확인할 점 2", "확인할 점 3", "확인할 점 4"]
            }
            """.formatted(stockLabel, dataContext);

        try {
            Map<String, Object> payload = Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of(
                    "responseMimeType", "application/json",
                    "temperature", 0.3
                )
            );
            HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(
                    "https://generativelanguage.googleapis.com/v1beta/models/"
                        + model + ":generateContent"))
                .timeout(Duration.ofSeconds(60))
                .header("Content-Type", "application/json")
                .header("x-goog-api-key", apiKey)
                .POST(HttpRequest.BodyPublishers.ofByteArray(mapper.writeValueAsBytes(payload)))
                .build();
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("Gemini API HTTP " + response.statusCode());
            }
            JsonNode root = mapper.readTree(response.body());
            String text = root.path("candidates").path(0)
                .path("content").path("parts").path(0).path("text").asText("");
            JsonNode json = mapper.readTree(text);
            return validate(json);
        } catch (IllegalStateException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new IllegalStateException("AI 분석 생성에 실패했습니다.", exception);
        }
    }

    private Generated validate(JsonNode json) {
        String summary = requiredText(json, "summary");
        String profitability = requiredText(json, "profitability");
        String growth = requiredText(json, "growth");
        String risks = requiredText(json, "risks");
        String strengths = requiredText(json, "strengths");
        List<String> checkpoints = new ArrayList<>();
        for (JsonNode item : json.path("checkpoints")) {
            String value = item.asText("").strip();
            if (!value.isBlank()) checkpoints.add(value);
            if (checkpoints.size() >= 4) break;
        }
        if (checkpoints.isEmpty()) {
            throw new IllegalStateException("AI 분석 체크포인트가 비어 있습니다.");
        }
        return new Generated(
            summary,
            status(json, "summaryStatus", SUMMARY_STATUSES, "NEUTRAL"),
            status(json, "profitabilityStatus", TREND_STATUSES, "STABLE"),
            profitability,
            status(json, "growthStatus", TREND_STATUSES, "STABLE"),
            growth,
            status(json, "riskStatus", RISK_STATUSES, "MEDIUM"),
            risks,
            strengths,
            List.copyOf(checkpoints)
        );
    }

    private String requiredText(JsonNode json, String field) {
        String value = json.path(field).asText("").strip();
        if (value.isBlank()) {
            throw new IllegalStateException("AI 분석 응답에 " + field + "가 없습니다.");
        }
        return value;
    }

    private String status(JsonNode json, String field, Set<String> allowed, String fallback) {
        String value = json.path(field).asText("").strip().toUpperCase();
        return allowed.contains(value) ? value : fallback;
    }

    public record Generated(
        String summary,
        String summaryStatus,
        String profitabilityStatus,
        String profitability,
        String growthStatus,
        String growth,
        String riskStatus,
        String risks,
        String strengths,
        List<String> checkpoints
    ) {
    }
}
