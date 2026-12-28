package com.donddok.reports.batch.external;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class YahooFinanceMarketDataCollectorTest {

    @Test
    void usClassShareTickerUsesHyphenForYahoo() {
        assertThat(YahooFinanceMarketDataCollector.toYahooSymbol("BRK.B", "NYSE", "USD"))
                .isEqualTo("BRK-B");
        assertThat(YahooFinanceMarketDataCollector.toYahooSymbol("BF.B", "NYSE", "USD"))
                .isEqualTo("BF-B");
    }

    @Test
    void plainUsTickerIsUnchanged() {
        assertThat(YahooFinanceMarketDataCollector.toYahooSymbol("JPM", "NYSE", "USD"))
                .isEqualTo("JPM");
    }

    @Test
    void exchangeSuffixDotIsKept() {
        assertThat(YahooFinanceMarketDataCollector.toYahooSymbol("005930.KS", "KRX", "KRW"))
                .isEqualTo("005930.KS");
        assertThat(YahooFinanceMarketDataCollector.toYahooSymbol("7203.T", "TSE", "JPY"))
                .isEqualTo("7203.T");
    }

    @Test
    void suffixIsAppendedWhenTickerHasNoDot() {
        assertThat(YahooFinanceMarketDataCollector.toYahooSymbol("005930", "KRX", "KRW"))
                .isEqualTo("005930.KS");
        assertThat(YahooFinanceMarketDataCollector.toYahooSymbol("7203", "TSE", "JPY"))
                .isEqualTo("7203.T");
    }

    @Test
    void blankTickerReturnsNull() {
        assertThat(YahooFinanceMarketDataCollector.toYahooSymbol(" ", "NYSE", "USD"))
                .isNull();
        assertThat(YahooFinanceMarketDataCollector.toYahooSymbol(null, "NYSE", "USD"))
                .isNull();
    }
}
