package com.donddok.reports.batch.external;

import com.donddok.reports.batch.ReportBatchContracts.CollectedNewsArticle;
import com.donddok.reports.batch.ReportBatchContracts.NewsCollector;
import com.donddok.reports.batch.ReportBatchContracts.StockNewsRequest;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;

import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Marketaux API(우선) 및 Google News RSS(폴백) 기반 시장 뉴스 수집기.
 */
@Component
public class MarketauxAndRssNewsCollector implements NewsCollector {

    private static final Logger log = LoggerFactory.getLogger(MarketauxAndRssNewsCollector.class);
    private static final ZoneId KST = ZoneId.of("Asia/Seoul");
    private static final String MARKETAUX_ENDPOINT = "https://api.marketaux.com/v1/news/all";

    private record MarketauxQuery(String countries, String language) {}

    private static final List<MarketauxQuery> MARKET_QUERIES = List.of(
            new MarketauxQuery("kr,jp", "ko,en"),
            new MarketauxQuery("us", "en")
    );

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String marketauxApiToken;

    public MarketauxAndRssNewsCollector(
            ObjectMapper objectMapper,
            @Value("${donddok.news.marketaux.api-token:}") String marketauxApiToken
    ) {
        this.restClient = RestClient.create();
        this.objectMapper = objectMapper;
        this.marketauxApiToken = marketauxApiToken;
    }

    @Override
    public List<CollectedNewsArticle> collectDailyMarketNews(LocalDate reportDate) {
        if (!marketauxApiToken.isBlank()) {
            List<CollectedNewsArticle> marketauxArticles = fetchFromMarketaux(reportDate);
            if (!marketauxArticles.isEmpty()) {
                return marketauxArticles;
            }
        }
        return fetchFromGoogleRss(newsCutoff(reportDate));
    }

    private List<CollectedNewsArticle> fetchFromMarketaux(LocalDate reportDate) {
        List<CollectedNewsArticle> results = new ArrayList<>();
        String publishedAfter = newsCutoff(reportDate)
                .atZone(KST)
                .withZoneSameInstant(ZoneOffset.UTC)
                .format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm"));
        String token = marketauxApiToken.trim();

        for (MarketauxQuery query : MARKET_QUERIES) {
            try {
                String uri = UriComponentsBuilder.fromUriString(MARKETAUX_ENDPOINT)
                        .queryParam("api_token", token)
                        .queryParam("countries", query.countries())
                        .queryParam("language", query.language())
                        .queryParam("published_after", publishedAfter)
                        .queryParam("filter_entities", "true")
                        .toUriString();

                String body = restClient.get()
                        .uri(URI.create(uri))
                        .retrieve()
                        .body(String.class);

                JsonNode root = objectMapper.readTree(body);
                for (JsonNode item : root.path("data")) {
                    String title = item.path("title").asText("").trim();
                    String url = item.path("url").asText("").trim();
                    String source = item.path("source").asText("").trim();
                    if (source.isBlank()) {
                        source = "Marketaux";
                    }
                    String summary = item.path("description").asText("").trim();
                    if (summary.isBlank()) {
                        summary = item.path("snippet").asText("").trim();
                    }
                    LocalDateTime publishedAt = parseIsoUtc(item.path("published_at").asText(""));
                    if (!title.isBlank() && !url.isBlank()) {
                        results.add(new CollectedNewsArticle(title, source, publishedAt, url, summary));
                    }
                }
            } catch (Exception ex) {
                log.warn("Marketaux 뉴스 수집 실패(countries={}): {}", query.countries(), ex.getMessage());
            }
        }
        return results;
    }

    @Override
    public Map<Long, List<CollectedNewsArticle>> collectStockNews(
            LocalDate reportDate,
            List<StockNewsRequest> stocks
    ) {
        if (stocks == null || stocks.isEmpty()) {
            return Map.of();
        }
        Map<Long, List<CollectedNewsArticle>> result = new HashMap<>();
        for (StockNewsRequest stock : stocks) {
            String name = stock.companyName() != null ? stock.companyName().trim() : "";
            String ticker = stock.ticker() != null ? stock.ticker().trim() : "";
            String queryKo = !name.isBlank() ? name + " 주가" : ticker + " 주가";
            List<CollectedNewsArticle> articles = fetchGoogleRss(queryKo, "ko", "KR", "KR:ko", 3, newsCutoff(reportDate));
            if (articles.isEmpty() && !ticker.isBlank()) {
                articles = fetchGoogleRss(ticker + " stock", "en-US", "US", "US:en", 3, newsCutoff(reportDate));
            }
            if (!articles.isEmpty()) {
                result.put(stock.stockId(), articles);
            }
        }
        return result;
    }

    /** 뉴스 수집 시작 시점: 전날 0시, 월요일은 금요일 0시 */
    private static LocalDateTime newsCutoff(LocalDate reportDate) {
        int daysBack = reportDate.getDayOfWeek() == java.time.DayOfWeek.MONDAY ? 3 : 1;
        return reportDate.minusDays(daysBack).atStartOfDay();
    }

    private List<CollectedNewsArticle> fetchFromGoogleRss(LocalDateTime cutoff) {
        return fetchGoogleRss("코스피 OR 코스닥 OR 미국증시 OR 금리 OR 환율", "ko", "KR", "KR:ko", 20, cutoff);
    }

    private List<CollectedNewsArticle> fetchGoogleRss(
            String rawQuery,
            String hl,
            String gl,
            String ceid,
            int maxItems,
            LocalDateTime cutoff
    ) {
        List<CollectedNewsArticle> results = new ArrayList<>();
        try {
            String query = URLEncoder.encode(
                    "(" + rawQuery + ") after:" + cutoff.toLocalDate().minusDays(1), StandardCharsets.UTF_8);
            String url = String.format(
                    "https://news.google.com/rss/search?q=%s&hl=%s&gl=%s&ceid=%s",
                    query, hl, gl, ceid
            );
            String xml = restClient.get()
                    .uri(URI.create(url))
                    .retrieve()
                    .body(String.class);
            if (xml == null || xml.isBlank()) {
                return results;
            }

            Document doc = DocumentBuilderFactory.newInstance()
                    .newDocumentBuilder()
                    .parse(new ByteArrayInputStream(xml.getBytes(StandardCharsets.UTF_8)));
            NodeList items = doc.getElementsByTagName("item");
            for (int i = 0; i < items.getLength() && results.size() < maxItems; i++) {
                Element el = (Element) items.item(i);
                String rawTitle = textOf(el, "title");
                String link = textOf(el, "link");
                String publisher = textOf(el, "source");
                if (publisher.isBlank()) {
                    publisher = "Google News";
                }
                LocalDateTime pubDate = parseRfc1123(textOf(el, "pubDate"));
                if (!rawTitle.isBlank() && !link.isBlank()
                        && pubDate != null && !pubDate.isBefore(cutoff)) {
                    results.add(new CollectedNewsArticle(rawTitle, publisher, pubDate, link, rawTitle));
                }
            }
        } catch (Exception ex) {
            log.warn("Google News RSS 수집 실패(query={}): {}", rawQuery, ex.getMessage());
        }
        return results;
    }

    private static String textOf(Element parent, String tag) {
        NodeList list = parent.getElementsByTagName(tag);
        return list.getLength() > 0 ? list.item(0).getTextContent().trim() : "";
    }

    private static LocalDateTime parseIsoUtc(String value) {
        if (value == null || value.isBlank()) {
            return LocalDateTime.now(KST);
        }
        try {
            return Instant.parse(value)
                    .atZone(KST)
                    .toLocalDateTime();
        } catch (Exception ex) {
            try {
                return OffsetDateTime.parse(value)
                        .atZoneSameInstant(KST)
                        .toLocalDateTime();
            } catch (Exception ignored) {
                return LocalDateTime.now(KST);
            }
        }
    }

    private static LocalDateTime parseRfc1123(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return ZonedDateTime.parse(value, DateTimeFormatter.RFC_1123_DATE_TIME)
                    .withZoneSameInstant(KST)
                    .toLocalDateTime();
        } catch (Exception ex) {
            return null;
        }
    }
}
