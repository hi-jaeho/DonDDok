package com.donddok.reports.batch.external;

import com.donddok.reports.batch.ReportBatchContracts.CollectedIndex;
import com.donddok.reports.batch.ReportBatchContracts.CollectedSector;
import com.donddok.reports.batch.ReportBatchContracts.MarketDataCollector;
import com.donddok.reports.batch.ReportBatchContracts.FxRateToKrw;
import com.donddok.reports.batch.ReportBatchContracts.StockQuote;
import com.donddok.reports.batch.ReportBatchContracts.StockQuoteRequest;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Yahoo Finance Chart API를 이용해 주요 주가지수 및 대표 업종 ETF 등락률을 수집합니다.
 */
@Component
public class YahooFinanceMarketDataCollector implements MarketDataCollector {

    private static final Logger log = LoggerFactory.getLogger(YahooFinanceMarketDataCollector.class);

    private static final Map<String, String> INDEX_SYMBOLS = Map.of(
            "KOSPI", "^KS11",
            "KOSDAQ", "^KQ11",
            "SP500", "^GSPC",
            "NASDAQ", "^IXIC",
            "NIKKEI", "^N225"
    );

    private record SectorDef(String market, String sectorName, String symbol) {}

    private static final List<SectorDef> SECTOR_SYMBOLS = List.of(
            new SectorDef("KR", "국내 반도체", "091160.KS"),
            new SectorDef("KR", "국내 2차전지", "305720.KS"),
            new SectorDef("KR", "국내 은행·금융", "091170.KS"),
            new SectorDef("KR", "국내 자동차", "091180.KS"),
            new SectorDef("KR", "국내 바이오", "244580.KS"),
            new SectorDef("KR", "국내 대형주", "069500.KS"),
            new SectorDef("US", "미국 기술·반도체", "XLK"),
            new SectorDef("US", "미국 금융", "XLF"),
            new SectorDef("US", "미국 헬스케어", "XLV"),
            new SectorDef("US", "미국 에너지", "XLE"),
            new SectorDef("US", "미국 산업재·방산", "XLI"),
            new SectorDef("US", "미국 경기소비재", "XLY")
    );

    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    public YahooFinanceMarketDataCollector(ObjectMapper objectMapper) {
        this.restClient = RestClient.builder()
                .defaultHeader("User-Agent", "Mozilla/5.0")
                .build();
        this.objectMapper = objectMapper;
    }

    @Override
    public List<CollectedIndex> collectIndices(LocalDate reportDate) {
        List<CollectedIndex> list = new ArrayList<>();
        for (var entry : INDEX_SYMBOLS.entrySet()) {
            QuotePair pair = fetchLastTwoCloses(entry.getValue());
            if (pair != null) {
                BigDecimal changePoints = pair.latest().subtract(pair.previous()).setScale(4, RoundingMode.HALF_UP);
                list.add(new CollectedIndex(entry.getKey(), pair.latest().setScale(4, RoundingMode.HALF_UP), changePoints));
            }
        }
        return list;
    }

    @Override
    public List<CollectedSector> collectSectors(LocalDate reportDate) {
        List<CollectedSector> list = new ArrayList<>();
        for (SectorDef def : SECTOR_SYMBOLS) {
            QuotePair pair = fetchLastTwoCloses(def.symbol());
            if (pair != null && pair.previous().compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal pct = pair.latest().subtract(pair.previous())
                        .multiply(BigDecimal.valueOf(100))
                        .divide(pair.previous(), 4, RoundingMode.HALF_UP);
                list.add(new CollectedSector(def.market(), def.sectorName(), pct));
            }
        }
        return list;
    }

    /* 기준통화 환산에 필요한 통화별 KRW 환율(전일/당일)을 수집한다. */
    @Override
    public Map<String, FxRateToKrw> collectFxRatesToKrw(LocalDate reportDate, Collection<String> currencies) {
        if (currencies == null || currencies.isEmpty()) {
            return Map.of();
        }
        Map<String, FxRateToKrw> result = new HashMap<>();
        for (String currencyInput : currencies) {
            String currency = currencyInput == null || currencyInput.isBlank()
                    ? "KRW" : currencyInput.trim().toUpperCase(Locale.ROOT);
            if (result.containsKey(currency)) {
                continue;
            }
            if ("KRW".equals(currency)) {
                result.put(currency, new FxRateToKrw(BigDecimal.ONE, BigDecimal.ONE));
                continue;
            }
            QuotePair fxPair = fetchFxRatePairToKrw(currency);
            if (fxPair != null && fxPair.latest() != null) {
                result.put(currency, new FxRateToKrw(fxPair.previous(), fxPair.latest()));
            }
        }
        return result;
    }

    @Override
    public Map<Long, StockQuote> collectStockQuotes(LocalDate reportDate, List<StockQuoteRequest> stocks) {
        if (stocks == null || stocks.isEmpty()) {
            return Map.of();
        }
        Map<String, QuotePair> fxRates = new HashMap<>();
        fxRates.put("KRW", new QuotePair(BigDecimal.ONE, BigDecimal.ONE));

        Map<Long, StockQuote> result = new HashMap<>();
        for (StockQuoteRequest stock : stocks) {
            String currency = stock.currency() != null
                    ? stock.currency().trim().toUpperCase(Locale.ROOT)
                    : "KRW";
            QuotePair fxPair = fxRates.computeIfAbsent(currency, this::fetchFxRatePairToKrw);
            if (fxPair == null) {
                continue;
            }
            String yahooSymbol = toYahooSymbol(stock.ticker(), stock.market(), currency);
            if (yahooSymbol == null) {
                continue;
            }
            QuotePair pair = fetchLastTwoCloses(yahooSymbol);
            if (pair == null && "KRX".equalsIgnoreCase(stock.market()) && yahooSymbol.endsWith(".KS")) {
                pair = fetchLastTwoCloses(stock.ticker().trim() + ".KQ");
            }
            if (pair != null) {
                BigDecimal prevFx = (fxPair.previous() != null && fxPair.previous().compareTo(BigDecimal.ZERO) > 0)
                        ? fxPair.previous()
                        : null;
                result.put(stock.stockId(), new StockQuote(pair.previous(), pair.latest(), fxPair.latest(), prevFx));
            }
        }
        return result;
    }

    private QuotePair fetchFxRatePairToKrw(String currency) {
        String fxSymbol = switch (currency) {
            case "USD" -> "USDKRW=X";
            case "JPY" -> "JPYKRW=X";
            case "EUR" -> "EURKRW=X";
            case "HKD" -> "HKDKRW=X";
            case "CNY" -> "CNYKRW=X";
            default -> currency + "KRW=X";
        };
        QuotePair pair = fetchLastTwoCloses(fxSymbol);
        if (pair != null && pair.latest().compareTo(BigDecimal.ZERO) > 0) {
            return pair;
        }
        log.warn("환율 조회 실패(currency={}, symbol={})", currency, fxSymbol);
        return null;
    }

    static String toYahooSymbol(String ticker, String market, String currency) {
        if (ticker == null || ticker.isBlank()) {
            return null;
        }
        String t = ticker.trim();
        String m = market != null ? market.trim().toUpperCase(Locale.ROOT) : "";
        String c = currency != null ? currency.trim().toUpperCase(Locale.ROOT) : "";
        if (t.contains(".")) {
            // 미국 클래스주(BRK.B, BF.B 등)는 Yahoo에서 하이픈 표기(BRK-B)로 조회해야 한다.
            // 한국(.KS/.KQ)·일본(.T) 등 거래소 접미사의 점은 그대로 둔다.
            boolean usClassShare = t.matches("[A-Za-z]+\\.[A-Za-z]")
                    && ("USD".equals(c)
                        || m.contains("NYSE") || m.contains("NASDAQ")
                        || m.contains("AMEX") || "US".equals(m) || "USA".equals(m));
            return usClassShare ? t.replace('.', '-') : t;
        }
        return switch (m) {
            case "KOSPI", "KRX" -> t + ".KS";
            case "KOSDAQ", "KONEX" -> t + ".KQ";
            case "TSE", "JPX" -> t + ".T";
            default -> "JPY".equals(c) ? t + ".T" : t;
        };
    }

    private QuotePair fetchLastTwoCloses(String symbol) {
        try {
            String body = restClient.get()
                    .uri("https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?range=5d&interval=1d", symbol)
                    .retrieve()
                    .body(String.class);

            JsonNode closes = objectMapper.readTree(body)
                    .path("chart").path("result").path(0)
                    .path("indicators").path("quote").path(0).path("close");

            List<BigDecimal> valid = new ArrayList<>();
            for (JsonNode node : closes) {
                if (!node.isNull() && node.isNumber()) {
                    valid.add(node.decimalValue());
                }
            }
            if (valid.size() < 2) {
                return null;
            }
            return new QuotePair(valid.get(valid.size() - 2), valid.get(valid.size() - 1));
        } catch (Exception ex) {
            log.warn("Yahoo Finance 시세 조회 실패(symbol={}): {}", symbol, ex.getMessage());
            return null;
        }
    }

    private record QuotePair(BigDecimal previous, BigDecimal latest) {}
}
