

//  포트폴리오 전체 자산 분석 결과
//  총 매입금액, 평가금액, 평가손익 등등 ...

package com.donddok.portfolio.dto;

import java.math.BigDecimal;
import java.util.List;

// 포트폴리오 전체 자산 분석 결과
public record PortfolioAnalysisResponse(

        // 1. 포트폴리오 기본 정보
        Long portfolioId,                 // 포트폴리오 고유 ID
        String baseCurrency,              // 기준 통화

        // 2. 전체 자산 정보
        BigDecimal totalPurchaseAmount,   // 전체 매입 금액
        BigDecimal totalEvaluationAmount, // 전체 평가 금액

        // 3. 전체 손익 및 수익률
        BigDecimal totalProfitLoss,       // 전체 평가 손익
        BigDecimal totalReturnRate,       // 전체 수익률 (%)

        // 4. 종목별 자산 분석 결과
        List<HoldingAnalysisResponse> holdings

) {
}