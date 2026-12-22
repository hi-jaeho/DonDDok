package com.donddok.community.dto;

import java.math.BigDecimal;
import java.util.List;

public record PortfolioSnapshot(
        Scope scope,
        BigDecimal totalReturnRate,
        List<Holding> holdings
) {
    public enum Scope {
        HOLDINGS,
        PERFORMANCE
    }

    public record Holding(String name, String ticker, BigDecimal weight, BigDecimal returnRate) {
    }
}
