package com.donddok.reports.batch.external;

import com.donddok.reports.batch.ReportBatchContracts.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

/**
 * Google Gemini API(Structured JSON Output)를 사용해 시황·개인화 포트폴리오 리포트를 생성합니다.
 */
@Component
public class GeminiReportAiGenerator implements ReportAiGenerator {

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String model;

    public GeminiReportAiGenerator(
            ObjectMapper objectMapper,
            @Value("${donddok.ai.gemini.api-key:}") String apiKey,
            @Value("${donddok.ai.gemini.model:gemini-3.1-flash-lite}") String model
    ) {
        this.restClient = RestClient.create();
        this.objectMapper = objectMapper;
        this.apiKey = apiKey;
        this.model = model;
    }

    @Override
    public GeneratedMarketReport generateMarketReport(
            LocalDate reportDate,
            List<CollectedNewsArticle> rawNews,
            List<CollectedIndex> indices,
            List<CollectedSector> sectors
    ) {
        if (apiKey.isBlank()) {
            throw new IllegalStateException("donddok.ai.gemini.api-key가 설정되지 않았습니다.");
        }

        String prompt = buildMarketPrompt(reportDate, rawNews, indices, sectors);
        JsonNode json = callGeminiJson(prompt);

        List<CollectedNewsArticle> selectedNews = new ArrayList<>();
        for (JsonNode idxNode : json.path("selectedNewsIndices")) {
            int idx = idxNode.asInt(-1);
            if (idx >= 0 && idx < rawNews.size()) {
                selectedNews.add(rawNews.get(idx));
                if (selectedNews.size() >= 5) {
                    break;
                }
            }
        }
        if (selectedNews.isEmpty() && !rawNews.isEmpty()) {
            selectedNews = rawNews.subList(0, Math.min(4, rawNews.size()));
        }

        Map<String, CollectedSector> sectorByName = new LinkedHashMap<>();
        for (CollectedSector s : sectors) {
            sectorByName.put(s.sectorName(), s);
        }

        List<GeneratedSectorSummary> sectorSummaries = new ArrayList<>();
        Set<String> addedSectors = new HashSet<>();
        for (JsonNode s : json.path("sectorSummaries")) {
            String name = s.path("sectorName").asText("").trim();
            String summary = s.path("summary").asText("").trim();
            CollectedSector matched = sectorByName.get(name);
            if (matched != null && addedSectors.add(matched.sectorName())) {
                sectorSummaries.add(new GeneratedSectorSummary(
                        matched.market(),
                        matched.sectorName(),
                        matched.changePercent(),
                        summary.isBlank() ? matched.sectorName() + " 업종 등락률 반영" : summary
                ));
                if (sectorSummaries.size() >= 4) {
                    break;
                }
            }
        }

        if (sectorSummaries.isEmpty()) {
            sectorSummaries = sectors.stream()
                    .sorted(Comparator.comparing((CollectedSector s) -> s.changePercent().abs()).reversed())
                    .limit(4)
                    .map(s -> new GeneratedSectorSummary(
                            s.market(),
                            s.sectorName(),
                            s.changePercent(),
                            s.sectorName() + " 업종 등락률 반영"
                    ))
                    .toList();
        }

        return new GeneratedMarketReport(
                json.path("title").asText(reportDate + " 글로벌 시장 동향 리포트"),
                json.path("marketSentiment").asText("NEUTRAL"),
                json.path("marketSummary").asText(""),
                json.path("marketTrendReport").asText(""),
                json.path("macroHighlights").asText(""),
                "Gemini AI · 주요 금융 뉴스",
                selectedNews,
                sectorSummaries
        );
    }

    @Override
    public GeneratedPortfolioReport generatePortfolioReport(
            LocalDate reportDate,
            GeneratedMarketReport marketReport,
            String valuationCurrency,
            List<PortfolioHoldingSnapshotInput> holdings
    ) {
        return generatePortfolioReport(reportDate, marketReport, valuationCurrency, holdings, Map.of());
    }

    @Override
    public GeneratedPortfolioReport generatePortfolioReport(
            LocalDate reportDate,
            GeneratedMarketReport marketReport,
            String valuationCurrency,
            List<PortfolioHoldingSnapshotInput> holdings,
            Map<Long, List<CollectedNewsArticle>> stockNewsByStockId
    ) {
        if (apiKey.isBlank()) {
            throw new IllegalStateException("donddok.ai.gemini.api-key가 설정되지 않았습니다.");
        }

        String prompt = buildPortfolioPrompt(reportDate, marketReport, valuationCurrency, holdings, stockNewsByStockId);
        JsonNode json = callGeminiJson(prompt);

        List<String> checklist = new ArrayList<>();
        for (JsonNode item : json.path("checklist")) {
            String text = item.asText("").trim();
            if (!text.isBlank()) {
                checklist.add(text);
            }
        }

        List<GeneratedContributionSummary> contributions = new ArrayList<>();
        for (JsonNode item : json.path("contributionSummaries")) {
            long stockId = item.path("stockId").asLong(-1L);
            String summary = item.path("summary").asText("").trim();
            List<CollectedNewsArticle> stockNews = stockNewsByStockId != null
                    ? stockNewsByStockId.getOrDefault(stockId, List.of())
                    : List.of();
            if (stockId > 0 && !summary.isBlank() && !stockNews.isEmpty()) {
                contributions.add(new GeneratedContributionSummary(stockId, summary));
            }
        }

        return new GeneratedPortfolioReport(
                json.path("title").asText(reportDate + " 맞춤 포트폴리오 리포트"),
                json.path("keyContributingStocks").asText(""),
                json.path("keyContributingSectors").asText(""),
                json.path("positiveFactors").asText(""),
                json.path("cautions").asText(""),
                checklist,
                json.path("personalizedSummary").asText(""),
                json.path("impactAnalysis").asText(""),
                contributions
        );
    }

    private JsonNode callGeminiJson(String prompt) {
        try {
            Map<String, Object> body = Map.of(
                    "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
                    "generationConfig", Map.of(
                            "responseMimeType", "application/json",
                            "temperature", 0.3
                    )
            );
            String uri = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + apiKey;
            String response = restClient.post()
                    .uri(uri)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);

            JsonNode root = objectMapper.readTree(response);
            String text = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
            return objectMapper.readTree(text);
        } catch (Exception ex) {
            throw new IllegalStateException("Gemini API 호출 또는 JSON 파싱에 실패했습니다.", ex);
        }
    }

    private String buildMarketPrompt(
            LocalDate reportDate,
            List<CollectedNewsArticle> rawNews,
            List<CollectedIndex> indices,
            List<CollectedSector> sectors
    ) {
        StringBuilder newsList = new StringBuilder();
        for (int i = 0; i < rawNews.size(); i++) {
            CollectedNewsArticle n = rawNews.get(i);
            newsList.append("[").append(i).append("] ").append(n.title())
                    .append(" (").append(n.publisher()).append(")\n");
        }
        return """
                당신은 주식 투자자를 위한 데일리 시황 애널리스트입니다.
                아래 순서와 원칙을 반드시 지켜 시장 전반을 균형 있게 요약하세요:
                1) 한국 증시(코스피·코스닥) → 뉴욕 증시(S&P500·나스닥) → 일본 증시(닛케이 225) 순으로 각 지수가 몇 %% 등락했는지 또는 보합권인지 간략히 짚으세요.
                2) 그 다음에는 금리 결정, 관세·정책 발표, 환율·물가 등 오늘 시장에 영향을 준 가장 중요한 거시/빅이슈 몇 가지만 핵심적으로 짚으세요.
                3) 마지막으로 가장 강세가 두드러진 업종과 가장 약세가 두드러진 업종 몇 개를 정리하세요.
                4) marketSentiment는 지수 등락률과 시장 분위기를 직접 판단하여 BULLISH(강세), MILDLY_BULLISH(완만한 강세), NEUTRAL(보합), MILDLY_BEARISH(완만한 약세), BEARISH(약세) 중 하나로 결정하세요.

                기준일: %s
                주요 지수: %s
                업종 등락: %s
                수집된 뉴스 목록(대표 뉴스 3~5개만 선별):
                %s

                아래 JSON 스키마로만 응답하세요:
                {
                  "title": "리포트 제목 (한국어, 40자 이내, 글로벌·국내 시황 핵심 반영)",
                  "marketSentiment": "BULLISH | MILDLY_BULLISH | NEUTRAL | MILDLY_BEARISH | BEARISH 중 택1",
                  "marketSummary": "핵심 3줄 요약 (1줄: 한·미·일 증시 흐름, 2줄: 핵심 거시·정책 이슈, 3줄: 강세·약세 업종 동향, \\n 으로 구분해 정확히 3줄)",
                  "marketTrendReport": "시장 종합 분석 본문 (한·미·일 증시 등락 → 핵심 거시/정책 이슈 → 강세·약세 업종 순으로 한국어 4~6문장)",
                  "macroHighlights": "거시 지표 하이라이트 (금리·환율·주요 정책 이슈 1~2문장)",
                  "selectedNewsIndices": [시장 전반을 대표하는 핵심 뉴스 인덱스 3~5개 정수 배열],
                  "sectorSummaries": [
                    {"sectorName": "위 업종 등락 목록에 있는 정확한 업종명 (오늘 강세 또는 약세가 가장 두드러진 핵심 업종 3~4개만 선별)", "summary": "오늘 시장을 주도하거나 하락한 이유 한 줄 요약"}
                  ]
                }
                """.formatted(reportDate, indices, sectors, newsList);
    }

    private String buildPortfolioPrompt(
            LocalDate reportDate,
            GeneratedMarketReport marketReport,
            String valuationCurrency,
            List<PortfolioHoldingSnapshotInput> holdings,
            Map<Long, List<CollectedNewsArticle>> stockNewsByStockId
    ) {
        StringBuilder holdingAndNews = new StringBuilder();
        for (PortfolioHoldingSnapshotInput h : holdings) {
            holdingAndNews.append(String.format("- stockId=%d, %s (%s, 섹터=%s, 비중=%.1f%%, 등락=%.2f%%)\n",
                    h.stockId(), h.companyName(), h.ticker(), h.sector(),
                    h.weightPercent() != null ? h.weightPercent().doubleValue() : 0.0,
                    h.changePercent() != null ? h.changePercent().doubleValue() : 0.0));
            List<CollectedNewsArticle> articles = stockNewsByStockId != null
                    ? stockNewsByStockId.getOrDefault(h.stockId(), List.of())
                    : List.of();
            if (!articles.isEmpty()) {
                holdingAndNews.append("  관련 뉴스: ");
                for (int i = 0; i < articles.size(); i++) {
                    if (i > 0) holdingAndNews.append(" / ");
                    holdingAndNews.append(articles.get(i).title());
                }
                holdingAndNews.append("\n");
            }
        }
        return """
                당신은 개인 투자자 맞춤 포트폴리오 애널리스트입니다.
                기준일: %s, 기준 통화: %s
                오늘 공통 시황 요약: %s
                보유 종목 및 종목별 최신 뉴스:
                %s

                작성 원칙:
                - contributionSummaries의 각 종목 summary는 반드시 해당 종목의 '관련 뉴스'를 근거로 오늘 주가 움직임·이슈를 1문장으로 요약하세요.
                - '포트폴리오 성과의 일등 공신', '높은 비중으로 기여'처럼 비중이나 성과 칭찬만 늘어놓는 표현은 금지합니다.
                - 관련 뉴스가 없는 종목은 contributionSummaries에서 제외하세요.
                - 뉴스가 있어도 등락의 이유를 뉴스로 설명할 수 없으면 '확인된 특별한 소식이 없습니다.'라고만 쓰고, 원인은 추측하지 말 것.

                아래 JSON 스키마로만 응답하세요:
                {
                  "title": "개인 포트폴리오 리포트 제목",
                  "keyContributingStocks": "핵심 기여 종목과 이유 1~2문장",
                  "keyContributingSectors": "핵심 기여 업종과 이유 1~2문장",
                  "personalizedSummary": "보유 종목 맞춤 요약 (2~3문장)",
                  "impactAnalysis": "오늘 시장 이슈가 보유 종목에 미치는 영향 (2~3문장)",
                  "positiveFactors": "긍정 요인 요약 (1~2문장)",
                  "cautions": "유의 사항 요약 (1~2문장)",
                  "checklist": ["체크포인트 1", "체크포인트 2", "체크포인트 3"],
                  "contributionSummaries": [{"stockId": 1, "summary": "해당 종목의 뉴스·이슈 기반 한 줄 요약"}]
                }
                """.formatted(reportDate, valuationCurrency, marketReport.marketSummary(), holdingAndNews);
    }
}
