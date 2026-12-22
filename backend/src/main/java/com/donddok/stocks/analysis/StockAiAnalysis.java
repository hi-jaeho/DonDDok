package com.donddok.stocks.analysis;

import java.util.List;

public record StockAiAnalysis(
    long stockId,
    String periodEnd,
    String generatedAt,
    String summary,
    String summaryStatus,
    String profitabilityStatus,
    String profitability,
    String growthStatus,
    String growth,
    String riskStatus,
    String risks,
    String strengths,
    List<String> checkpoints,
    List<String> sources
) {
}
