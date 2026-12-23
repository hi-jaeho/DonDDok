package com.donddok.chat;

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
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

@Component
public class ChatMarketData {
    private static final Logger log = LoggerFactory.getLogger(ChatMarketData.class);
    private static final Pattern PRICE = Pattern.compile(
        "현재가|현재 가격|주가(?!수익비율|순자산비율)|시세|현재 얼마|\\b(?:price|quote)\\b"
    );
    private static final Pattern VALUATION = Pattern.compile(
        "주가수익비율|주가순자산비율|(?<![a-z])(?:per|pbr|p/e|p/b)(?![a-z])"
    );
    private static final Pattern METRIC_EXPLANATION = Pattern.compile(
        "어떻게\\s*(?:달라|다르|계산|구해|해석)|뭐야|무엇|뜻|의미|정의|차이|계산법|공식"
            + "|\\b(?:what is|what are|difference between|how to calculate|define|meaning of)\\b"
    );
    private static final Pattern VALUE_REQUEST = Pattern.compile("현재|최신|오늘|얼마|몇\\s*배|수치|\\b(?:current|latest|today)\\b");
    private static final int MAX_STOCKS = 8;
    private static final String SOURCE = "Yahoo Finance";

    private final StockSearchRepository stocks;
    private final ObjectMapper mapper;
    private final URI baseUrl;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();

    public ChatMarketData(StockSearchRepository stocks, ObjectMapper mapper,
                          @Value("${donddok.chat.market-data-url}") URI baseUrl) {
        this.stocks = stocks;
        this.mapper = mapper;
        this.baseUrl = baseUrl;
    }

    public Context lookup(String question) throws InterruptedException {
        String lower = question.toLowerCase(Locale.ROOT);
        boolean quote = PRICE.matcher(lower).find();
        boolean valuation = VALUATION.matcher(lower).find();
        if (!quote && !valuation) return new Context("", false);
        boolean metricExplanation = valuation && METRIC_EXPLANATION.matcher(lower).find()
            && !VALUE_REQUEST.matcher(lower).find();

        List<StockSummary> matches;
        try {
            matches = resolveStocks(question);
        } catch (DataAccessException exception) {
            log.warn("챗봇 종목 조회 실패: {}", exception.getClass().getSimpleName());
            if (metricExplanation) return new Context("", false);
            return new Context("지금은 종목 정보를 조회할 수 없습니다.", false);
        }
        if (matches.isEmpty()) {
            if (metricExplanation) return new Context("", false);
            return new Context("종목을 확인할 수 없습니다. 종목명이나 티커를 포함해 질문해 주세요.", false);
        }
        if (matches.size() > MAX_STOCKS) {
            return new Context("한 번에 최대 8개 종목의 시세를 확인할 수 있습니다.", false);
        }

        List<String> symbols = matches.stream().map(ChatMarketData::yahooSymbol).distinct().toList();
        JsonNode quotes = quote ? fetch("quotes", symbols) : MissingNode.getInstance();
        JsonNode valuations = valuation ? fetch("valuations", symbols) : MissingNode.getInstance();
        List<String> lines = new ArrayList<>();
        boolean hasData = false;
        for (StockSummary stock : matches) {
            String symbol = yahooSymbol(stock);
            String name = stock.nameKo() == null || stock.nameKo().isBlank() ? stock.name() : stock.nameKo();
            String label = name + " (" + symbol + ")";
            if (quote) {
                JsonNode entry = quotes.path(symbol);
                JsonNode price = entry.path("price");
                hasData |= price.isNumber();
                lines.add("- **" + label + "** 현재가: " + metric(price, " " + stock.currency()) + attribution(entry));
            }
            if (valuation) {
                JsonNode entry = valuations.path(symbol);
                JsonNode per = entry.path("trailingPe");
                JsonNode pbr = entry.path("priceToBook");
                hasData |= per.isNumber() || pbr.isNumber();
                lines.add("- **" + label + "** PER: " + metric(per, "배") + ", PBR: " + metric(pbr, "배") + attribution(entry));
            }
        }
        return new Context(String.join("\n", lines), hasData);
    }

    private List<StockSummary> resolveStocks(String question) {
        List<Mention> mentions = new ArrayList<>();
        for (StockSummary stock : stocks.findMentionedCandidates(question)) {
            addMentions(mentions, question, stock, stock.ticker(), true);
            addMentions(mentions, question, stock, stock.name(), false);
            addMentions(mentions, question, stock, stock.nameKo(), false);
        }
        mentions.sort(Comparator.comparingInt(Mention::length).reversed());
        boolean[] occupied = new boolean[question.length()];
        List<Mention> accepted = new ArrayList<>();
        for (Mention mention : mentions) {
            int index = mention.start();
            while (index < mention.end() && !occupied[index]) index++;
            if (index == mention.end()) {
                Arrays.fill(occupied, mention.start(), mention.end(), true);
                accepted.add(mention);
            }
        }
        Map<Long, StockSummary> matched = new LinkedHashMap<>();
        accepted.sort(Comparator.comparingInt(Mention::start));
        for (Mention mention : accepted) {
            matched.putIfAbsent(mention.stock().stockId(), mention.stock());
        }
        return List.copyOf(matched.values());
    }

    private static void addMentions(List<Mention> mentions, String question, StockSummary stock, String alias,
                                    boolean ticker) {
        if (alias == null || alias.isBlank()) return;
        String term = Pattern.quote(alias);
        int flags = Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE;
        if (ticker && alias.matches("[A-Za-z]{1,2}")) flags = 0;
        if (ticker || alias.matches("[\\x00-\\x7F]+")) {
            term = "(?<![A-Za-z0-9])" + term + "(?![A-Za-z0-9])";
        }
        var matcher = Pattern.compile(term, flags).matcher(question);
        while (matcher.find()) mentions.add(new Mention(stock, matcher.start(), matcher.end()));
    }

    private JsonNode fetch(String kind, List<String> symbols) throws InterruptedException {
        URI url = UriComponentsBuilder.fromUri(baseUrl)
            .pathSegment("prices", kind)
            .queryParam("symbols", symbols)
            .build().encode().toUri();
        var request = HttpRequest.newBuilder(url).timeout(Duration.ofSeconds(8)).GET().build();
        try {
            var response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200) {
                JsonNode data = mapper.readTree(response.body());
                if (data != null && data.isObject()) return data;
            }
            log.warn("챗봇 마켓데이터 응답 확인 필요: {} HTTP {}", kind, response.statusCode());
        } catch (IOException exception) {
            log.warn("챗봇 마켓데이터 조회 실패: {} {}", kind, exception.getClass().getSimpleName());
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

    private static String metric(JsonNode value, String unit) {
        return value.isNumber() ? value.asText() + unit : "조회 불가";
    }

    private static String attribution(JsonNode entry) {
        String fetchedAt = entry.path("fetchedAt").asText("");
        if (fetchedAt.isBlank()) return "";
        return " · " + SOURCE + " 조회 " + fetchedAt + (entry.path("stale").asBoolean() ? " (이전 조회값)" : "");
    }

    public record Context(String text, boolean hasData) {
        public List<String> sources() {
            return hasData ? List.of(SOURCE) : List.of();
        }
    }

    private record Mention(StockSummary stock, int start, int end) {
        int length() {
            return end - start;
        }
    }
}
