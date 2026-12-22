package com.donddok.stocks.analysis;

import com.donddok.stocks.search.dto.response.StockSummary;
import com.donddok.stocks.search.repository.StockSearchRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.MissingNode;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.util.UriComponentsBuilder;

@Service
public class StockAiAnalysisService {
    private static final Logger log = LoggerFactory.getLogger(StockAiAnalysisService.class);
    private static final long FRESH_DAYS = 7;
    private static final List<String> SOURCES = List.of(
        "Yahoo Finance 기업 개요·최근 뉴스 (yfinance)",
        "Yahoo Finance 분기 손익·애널리스트 전망 (보조 근거)"
    );

    private final StockSearchRepository stocks;
    private final StockAiAnalysisRepository analyses;
    private final GeminiStockAnalysisGenerator generator;
    private final ObjectMapper mapper;
    private final URI marketDataUrl;
    private final HttpClient http = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(3))
        .build();
    private final ConcurrentHashMap<Long, Object> locks = new ConcurrentHashMap<>();

    public StockAiAnalysisService(
        StockSearchRepository stocks,
        StockAiAnalysisRepository analyses,
        GeminiStockAnalysisGenerator generator,
        ObjectMapper mapper,
        @Value("${donddok.chat.market-data-url:http://127.0.0.1:8000}") URI marketDataUrl
    ) {
        this.stocks = stocks;
        this.analyses = analyses;
        this.generator = generator;
        this.mapper = mapper;
        this.marketDataUrl = marketDataUrl;
    }

    public StockAiAnalysis analyze(long stockId) {
        StockSummary stock = stocks.findActive(stockId)
            .orElseThrow(() -> new StockNotFoundException(stockId));
        String symbol = yahooSymbol(stock);
        JsonNode income = fetchIncome(symbol);
        String periodEnd = income.path("periodEnd").asText("");
        if (periodEnd.isBlank()) {
            return findLatestSafe(stockId)
                .orElseThrow(() -> new AnalysisUnavailableException("손익 데이터를 조회할 수 없습니다."));
        }

        var cached = findLatestSafe(stockId);
        if (cached.isPresent() && isFresh(cached.get(), periodEnd)) {
            return cached.get();
        }

        synchronized (locks.computeIfAbsent(stockId, id -> new Object())) {
            cached = findLatestSafe(stockId);
            if (cached.isPresent() && isFresh(cached.get(), periodEnd)) {
                return cached.get();
            }
            try {
                String context = buildContext(stock, symbol, income);
                String name = stock.nameKo() == null || stock.nameKo().isBlank()
                    ? stock.name() : stock.nameKo();
                var generated = generator.generate(name + " (" + symbol + ")", context);
                StockAiAnalysis analysis = new StockAiAnalysis(
                    stockId,
                    periodEnd,
                    Instant.now().toString(),
                    generated.summary(),
                    generated.summaryStatus(),
                    generated.profitabilityStatus(),
                    generated.profitability(),
                    generated.growthStatus(),
                    generated.growth(),
                    generated.riskStatus(),
                    generated.risks(),
                    generated.strengths(),
                    generated.checkpoints(),
                    SOURCES
                );
                try {
                    analyses.insert(analysis);
                } catch (RuntimeException exception) {
                    log.warn("AI 분석 저장 실패 stockId={}: {}", stockId,
                        exception.getClass().getSimpleName());
                }
                return analysis;
            } catch (RuntimeException exception) {
                log.warn("AI 분석 생성 실패 stockId={}: {}", stockId, exception.getMessage());
                return cached.orElseThrow(() ->
                    new AnalysisUnavailableException("AI 분석을 생성할 수 없습니다."));
            }
        }
    }

    private java.util.Optional<StockAiAnalysis> findLatestSafe(long stockId) {
        try {
            return analyses.findLatest(stockId);
        } catch (RuntimeException exception) {
            log.warn("AI 분석 캐시 조회 실패 stockId={}: {}", stockId,
                exception.getClass().getSimpleName());
            return java.util.Optional.empty();
        }
    }

    private boolean isFresh(StockAiAnalysis analysis, String periodEnd) {
        if (!periodEnd.equals(analysis.periodEnd()) || analysis.generatedAt() == null) {
            return false;
        }
        // 분석 초점이 사업·업종 중심으로 바뀐 뒤의 결과만 재사용합니다.
        if (analysis.sources() == null
            || analysis.sources().stream().noneMatch(source -> source.contains("기업 개요"))) {
            return false;
        }
        try {
            Instant generatedAt = Instant.parse(analysis.generatedAt());
            return generatedAt.isAfter(Instant.now().minus(FRESH_DAYS, ChronoUnit.DAYS));
        } catch (RuntimeException exception) {
            return false;
        }
    }

    private String buildContext(StockSummary stock, String symbol, JsonNode income) {
        String currency = income.path("currency").asText(stock.currency());
        StringBuilder context = new StringBuilder();
        context.append("종목: ").append(stock.name())
            .append(" (").append(symbol).append(", ").append(stock.market())
            .append(", 섹터 ").append(stock.sector() == null ? "미분류" : stock.sector())
            .append(", 재무 통화 ").append(currency).append(")\n");

        JsonNode profile = fetchProfile(symbol);
        if (profile.isObject()) {
            context.append("\n기업 개요 (Yahoo Finance):\n")
                .append("- 섹터: ").append(profile.path("sector").asText("조회 불가"))
                .append(", 업종: ").append(profile.path("industry").asText("조회 불가"))
                .append("\n- 사업 설명: ")
                .append(profile.path("businessSummary").asText("조회 불가"))
                .append("\n");
            JsonNode news = profile.path("news");
            if (news.isArray() && !news.isEmpty()) {
                context.append("\n최근 뉴스 헤드라인 (제목만 제공됨, 관련 없는 기사는 무시):\n");
                for (JsonNode item : news) {
                    context.append("- ").append(item.path("title").asText());
                    String publisher = item.path("publisher").asText("");
                    if (!publisher.isBlank()) context.append(" (").append(publisher).append(")");
                    context.append("\n");
                }
            }
        }

        context.append("\n보조 재무 근거 - 분기 손익 (최신순, 금액 단위는 ")
            .append(currency).append("):\n");
        JsonNode quarters = income.path("quarters");
        for (int index = 0; index < quarters.size(); index++) {
            JsonNode quarter = quarters.get(index);
            double revenue = number(quarter, "revenue");
            double operating = number(quarter, "operatingIncome");
            double net = number(quarter, "netIncome");
            context.append("- ").append(quarter.path("periodEnd").asText())
                .append(" 매출 ").append(amount(revenue))
                .append(", 영업이익 ").append(amount(operating))
                .append(" (영업이익률 ").append(margin(operating, revenue)).append(")")
                .append(", 순이익 ").append(amount(net));
            if (index + 4 < quarters.size()) {
                JsonNode prior = quarters.get(index + 4);
                context.append(", 매출 전년동기 ").append(change(revenue, number(prior, "revenue")))
                    .append(", 영업이익 전년동기 ")
                    .append(change(operating, number(prior, "operatingIncome")));
            }
            context.append("\n");
        }

        double revenue = number(income, "revenue");
        context.append("\n최신 분기 구조: 매출총이익률 ")
            .append(margin(number(income, "grossProfit"), revenue))
            .append(", 매출원가율 ").append(margin(number(income, "costOfRevenue"), revenue))
            .append(", 연구개발비 비중 ")
            .append(margin(number(income, "researchDevelopment"), revenue))
            .append(", 판관비 비중 ")
            .append(margin(number(income, "sellingGeneralAdministrative"), revenue))
            .append("\n");

        JsonNode valuation = fetchBatch("valuations", symbol);
        if (valuation.isObject()) {
            context.append("밸류에이션: PER ").append(metric(valuation, "trailingPe", "배"))
                .append(", PBR ").append(metric(valuation, "priceToBook", "배"))
                .append(", ROE ").append(metric(valuation, "returnOnEquityPercent", "%"))
                .append(", 배당수익률 ").append(metric(valuation, "dividendYieldPercent", "%"))
                .append("\n");
        }

        JsonNode quote = fetchBatch("quotes", symbol);
        JsonNode analyst = fetchBatch("analysis", symbol);
        double price = number(quote, "price");
        JsonNode targets = analyst.path("targets").path("data");
        if (targets.isObject()) {
            double mean = number(targets, "mean");
            context.append("애널리스트 목표주가 평균 ").append(amount(mean))
                .append(" ").append(stock.currency());
            if (price > 0 && mean > 0) {
                context.append(" (현재가 ").append(amount(price))
                    .append(" 대비 ").append(change(mean, price)).append(")");
            }
            context.append("\n");
        }
        appendEstimates(context, "EPS 전망", analyst.path("earnings").path("data"));
        appendEstimates(context, "매출 전망", analyst.path("revenue").path("data"));
        return context.toString();
    }

    private void appendEstimates(StringBuilder context, String label, JsonNode estimates) {
        if (!estimates.isArray() || estimates.isEmpty()) return;
        List<String> parts = new ArrayList<>();
        for (JsonNode estimate : estimates) {
            parts.add(estimate.path("period").asText() + " "
                + amount(number(estimate, "average")));
        }
        context.append(label).append(": ").append(String.join(", ", parts)).append("\n");
    }

    private JsonNode fetchIncome(String symbol) {
        URI url = UriComponentsBuilder.fromUri(marketDataUrl)
            .pathSegment("prices", "income-statement", symbol)
            .build().encode().toUri();
        return fetch(url);
    }

    private JsonNode fetchProfile(String symbol) {
        URI url = UriComponentsBuilder.fromUri(marketDataUrl)
            .pathSegment("prices", "company-profile", symbol)
            .build().encode().toUri();
        return fetch(url);
    }

    private JsonNode fetchBatch(String kind, String symbol) {
        URI url = UriComponentsBuilder.fromUri(marketDataUrl)
            .pathSegment("prices", kind)
            .queryParam("symbols", symbol)
            .build().encode().toUri();
        return fetch(url).path(symbol);
    }

    private JsonNode fetch(URI url) {
        HttpRequest request = HttpRequest.newBuilder(url)
            .timeout(Duration.ofSeconds(20))
            .GET()
            .build();
        try {
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200) {
                JsonNode data = mapper.readTree(response.body());
                if (data != null) return data;
            }
            log.warn("마켓데이터 응답 확인 필요 {} HTTP {}", url.getPath(), response.statusCode());
        } catch (IOException exception) {
            log.warn("마켓데이터 조회 실패 {}: {}", url.getPath(),
                exception.getClass().getSimpleName());
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
        }
        return MissingNode.getInstance();
    }

    private static String yahooSymbol(StockSummary stock) {
        String ticker = stock.ticker().toUpperCase(Locale.ROOT);
        return switch (stock.country()) {
            case "KR" -> ticker + ("KOSDAQ".equals(stock.market()) ? ".KQ" : ".KS");
            case "JP" -> ticker + ".T";
            default -> ticker.replace('.', '-');
        };
    }

    private static double number(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isNumber() ? value.asDouble() : Double.NaN;
    }

    private static String amount(double value) {
        if (!Double.isFinite(value)) return "조회 불가";
        double abs = Math.abs(value);
        if (abs >= 1e12) return String.format(Locale.KOREA, "%.2f조", value / 1e12);
        if (abs >= 1e8) return String.format(Locale.KOREA, "%.0f억", value / 1e8);
        if (abs >= 1e4) return String.format(Locale.KOREA, "%.0f만", value / 1e4);
        return String.format(Locale.KOREA, "%.2f", value);
    }

    private static String margin(double value, double revenue) {
        if (!Double.isFinite(value) || !Double.isFinite(revenue) || revenue == 0) {
            return "조회 불가";
        }
        return String.format(Locale.KOREA, "%.1f%%", value / revenue * 100);
    }

    private static String change(double current, double prior) {
        if (!Double.isFinite(current) || !Double.isFinite(prior) || prior == 0) {
            return "조회 불가";
        }
        return String.format(Locale.KOREA, "%+.1f%%", (current - prior) / Math.abs(prior) * 100);
    }

    private static String metric(JsonNode node, String field, String unit) {
        double value = number(node, field);
        return Double.isFinite(value)
            ? String.format(Locale.KOREA, "%.2f%s", value, unit)
            : "조회 불가";
    }

    public static class StockNotFoundException extends RuntimeException {
        public StockNotFoundException(long stockId) {
            super("종목을 찾을 수 없습니다: " + stockId);
        }
    }

    public static class AnalysisUnavailableException extends RuntimeException {
        public AnalysisUnavailableException(String message) {
            super(message);
        }
    }
}
