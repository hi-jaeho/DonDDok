    
// 개별 종목의 자산 분석 결과

package com.donddok.portfolio.dto;

import java.math.BigDecimal;

// 개별 보유 종목의 자산 분석 결과
// 각 종목 평가금액, 평가손익, 자산 비중 ...
public record HoldingAnalysisResponse(

        // 1. 종목 식별 정보
        Long holdingId,              // 보유 종목 등록 ID
        Long stockId,                // 종목 고유 ID

        // 2. 현재 주가 정보
        BigDecimal currentPrice,     // 현재 주가 (종목 거래 통화 기준)
        String currency,             // 종목 거래 통화

        // 3. 매입 및 평가 금액 (포트폴리오 기준 통화)
        BigDecimal purchaseAmount,   // 총 매입 금액
        BigDecimal evaluationAmount, // 현재 평가 금액

        // 4. 손익 및 수익률
        BigDecimal profitLoss,       // 평가 손익 (기준 통화)
        BigDecimal returnRate,       // 수익률 (%)

        // 5. 자산 비중
        BigDecimal assetWeight       // 전체 자산 대비 종목 비중 (%)

) {
}