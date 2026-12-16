package com.donddok.stocks.search;

public record StockSummary(
    long stockId,
    String ticker,
    String name,
    String nameKo,
    String country,
    String market,
    String sector,
    String currency
) {}
