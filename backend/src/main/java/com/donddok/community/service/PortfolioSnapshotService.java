package com.donddok.community.service;

import com.donddok.community.dto.PortfolioSnapshot;
import com.donddok.community.dto.PortfolioSnapshot.Holding;
import com.donddok.community.dto.PortfolioSnapshot.Scope;
import com.donddok.portfolio.dto.HoldingResponse;
import com.donddok.portfolio.service.PortfolioAnalysisService;
import com.donddok.portfolio.service.PortfolioService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.util.UriComponentsBuilder;

@Service
public class PortfolioSnapshotService {
    private static final Map<String, String> FX_SYMBOLS = Map.of("USD", "USDKRW=X", "JPY", "JPYKRW=X");
    private final PortfolioService portfolios;
    private final PortfolioAnalysisService analysis;
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;
    private final URI marketDataUrl;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();

    public PortfolioSnapshotService(PortfolioService portfolios, PortfolioAnalysisService analysis,
                                    JdbcTemplate jdbc, ObjectMapper mapper,
                                    @Value("${donddok.chat.market-data-url}") URI marketDataUrl) {
        this.portfolios = portfolios;
        this.analysis = analysis;
        this.jdbc = jdbc;
        this.mapper = mapper;
        this.marketDataUrl = marketDataUrl;
    }

    public PortfolioSnapshot read(Long postId) {
        return jdbc.query("""
                SELECT holdings_snapshot FROM post_portfolio_snapshots WHERE active_post_id = ?
                """, (rs, row) -> decode(rs.getString(1)), postId).stream().findFirst().orElse(null);
    }

    public PortfolioSnapshot capture(Long postId, Long userId, Scope scope) {
        var portfolio = portfolios.getPortfolio(userId);
        if (!portfolio.hasHoldings()) {
            throw new IllegalArgumentException("포트폴리오에 보유 종목을 먼저 등록해 주세요.");
        }

        PortfolioSnapshot snapshot;
        if (scope == Scope.PERFORMANCE) {
            var symbols = new LinkedHashSet<String>();
            var currencies = new LinkedHashSet<String>();
            currencies.add(portfolio.baseCurrency());
            for (HoldingResponse holding : portfolio.holdings()) {
                symbols.add(symbol(holding));
                currencies.add(holding.currency());
            }
            if (currencies.size() > 1) {
                currencies.stream().filter(FX_SYMBOLS::containsKey).map(FX_SYMBOLS::get).forEach(symbols::add);
            }
            var quotes = fetchQuotes(List.copyOf(symbols));
            var prices = new HashMap<Long, BigDecimal>();
            for (HoldingResponse holding : portfolio.holdings()) {
                prices.put(holding.stockId(), requiredPrice(quotes, symbol(holding)));
            }
            var exchangeRates = new HashMap<String, BigDecimal>();
            if (currencies.size() > 1) {
                currencies.stream().filter(FX_SYMBOLS::containsKey).forEach(currency ->
                        exchangeRates.put(currency, requiredPrice(quotes, FX_SYMBOLS.get(currency))));
            }
            var result = analysis.analyzePortfolio(portfolio, prices, exchangeRates);
            var holdingsById = new HashMap<Long, HoldingResponse>();
            portfolio.holdings().forEach(holding -> holdingsById.put(holding.holdingId(), holding));
            snapshot = new PortfolioSnapshot(scope, result.totalReturnRate(), result.holdings().stream().map(row -> {
                var holding = holdingsById.get(row.holdingId());
                return new Holding(holding.stockName(), holding.ticker(), row.assetWeight(), row.returnRate());
            }).toList());
        } else {
            snapshot = new PortfolioSnapshot(scope, null, portfolio.holdings().stream()
                    .map(holding -> new Holding(holding.stockName(), holding.ticker(), null, null)).toList());
        }

        remove(postId);
        try {
            jdbc.update("""
                    INSERT INTO post_portfolio_snapshots (post_id, portfolio_id, privacy_scope, holdings_snapshot)
                    VALUES (?, ?, ?, ?)
                    """, postId, portfolio.portfolioId(), scope.name(), mapper.writeValueAsString(snapshot));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("포트폴리오 스냅샷을 저장할 수 없습니다.", e);
        }
        return snapshot;
    }

    public void remove(Long postId) {
        jdbc.update("""
                UPDATE post_portfolio_snapshots SET is_deleted = 1, deleted_at = CURRENT_TIMESTAMP
                WHERE active_post_id = ?
                """, postId);
    }

    private PortfolioSnapshot decode(String json) {
        try {
            return mapper.readValue(json, PortfolioSnapshot.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("포트폴리오 스냅샷을 읽을 수 없습니다.", e);
        }
    }

    private Map<String, BigDecimal> fetchQuotes(List<String> symbols) {
        var prices = new HashMap<String, BigDecimal>();
        for (int start = 0; start < symbols.size(); start += 16) {
            var batch = symbols.subList(start, Math.min(start + 16, symbols.size()));
            URI url = UriComponentsBuilder.fromUri(marketDataUrl).pathSegment("prices", "quotes")
                    .queryParam("symbols", batch).build().encode().toUri();
            try {
                var request = HttpRequest.newBuilder(url).timeout(Duration.ofSeconds(8)).GET().build();
                var response = http.send(request, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() != 200) throw quoteUnavailable();
                JsonNode data = mapper.readTree(response.body());
                for (String symbol : batch) {
                    JsonNode price = data.path(symbol).path("price");
                    if (price.isNumber() && price.decimalValue().signum() > 0) {
                        prices.put(symbol, price.decimalValue());
                    }
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw quoteUnavailable();
            } catch (IOException e) {
                throw quoteUnavailable();
            }
        }
        return prices;
    }

    private BigDecimal requiredPrice(Map<String, BigDecimal> quotes, String symbol) {
        BigDecimal price = quotes.get(symbol);
        if (price == null) throw quoteUnavailable();
        return price;
    }

    private IllegalArgumentException quoteUnavailable() {
        return new IllegalArgumentException("시세나 환율을 가져오지 못했습니다. 다시 시도하거나 종목만 공개해 주세요.");
    }

    private String symbol(HoldingResponse holding) {
        String ticker = holding.ticker().toUpperCase(Locale.ROOT);
        return switch (holding.country()) {
            case "KR" -> ticker + ("KOSDAQ".equals(holding.market()) ? ".KQ" : ".KS");
            case "JP" -> ticker + ".T";
            default -> ticker.replace('.', '-');
        };
    }
}
