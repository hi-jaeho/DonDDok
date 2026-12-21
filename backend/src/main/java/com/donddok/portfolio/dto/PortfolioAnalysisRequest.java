package com.donddok.portfolio.dto;

import java.math.BigDecimal;
import java.util.Map;

// 포트폴리오 자산 분석에 필요한 시세 및 환율 정보
public record PortfolioAnalysisRequest(

        // 종목 ID별 현재가
        Map<Long, BigDecimal> currentPrices,

        // 통화별 원화 환율
        Map<String, BigDecimal> exchangeRates

) {
}