package com.donddok.portfolio.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

import org.springframework.stereotype.Service;

// 포트폴리오 자산 분석 담당
// 종목별 매입 금액, 평가 금액, 손익, 수익률, 자산 비중 및 통화 환산
@Service
public class PortfolioAnalysisService {

    // 1. 종목별 총 매입 금액 계산
    // 보유 수량 × 평균 매수가
    public BigDecimal calculatePurchaseAmount(
            BigDecimal quantity, BigDecimal avgBuyPrice) {

        return quantity.multiply(avgBuyPrice);
    }

    // 2. 종목별 평가 금액 계산
    // 보유 수량 × 현재 주가
    public BigDecimal calculateEvaluationAmount(
            BigDecimal quantity, BigDecimal currentPrice) {

        return quantity.multiply(currentPrice);
    }

    // 3. 평가 손익 계산
    // 평가 금액 - 총 매입 금액
    public BigDecimal calculateProfitLoss(
            BigDecimal evaluationAmount, BigDecimal purchaseAmount) {

        return evaluationAmount.subtract(purchaseAmount);
    }

    // 4. 수익률 계산 (%)
    // (평가 손익 ÷ 총 매입 금액) × 100
    public BigDecimal calculateReturnRate(
            BigDecimal profitLoss, BigDecimal purchaseAmount) {

        // 0으로 나누는 오류 방지
        if (purchaseAmount.signum() == 0) {
            return BigDecimal.ZERO;
        }

        return profitLoss
                .multiply(BigDecimal.valueOf(100))
                .divide(purchaseAmount, 2, RoundingMode.HALF_UP);
    }

    // 5. 종목별 자산 비중 계산 (%)
    // (종목별 평가 금액 ÷ 전체 평가 금액) × 100
    public BigDecimal calculateAssetWeight(
            BigDecimal evaluationAmount, BigDecimal totalEvaluationAmount) {

        // 전체 평가 금액이 0인 경우 처리
        if (totalEvaluationAmount.signum() == 0) {
            return BigDecimal.ZERO;
        }

        return evaluationAmount
                .multiply(BigDecimal.valueOf(100))
                .divide(totalEvaluationAmount, 2, RoundingMode.HALF_UP);
    }

    // 6. 포트폴리오 전체 금액 합산
    // 동일한 기준 통화로 환산된 금액을 합산
    public BigDecimal calculateTotalAmount(List<BigDecimal> amounts) {

        BigDecimal total = BigDecimal.ZERO;

        for (BigDecimal amount : amounts) {

            // 금액 누락 여부 확인
            if (amount == null) {
                throw new IllegalArgumentException(
                        "합산할 금액이 누락되었습니다.");
            }

            total = total.add(amount);
        }

        return total;
    }

    // 7. 포트폴리오 기준 통화 환산
    // 종목 금액 × 환율 (종목 통화 1단위 기준)
    // 동일한 통화인 경우 환율 1 적용
    public BigDecimal convertCurrency(
            BigDecimal amount, BigDecimal exchangeRate) {

        // 환율 유효성 검증
        if (exchangeRate == null || exchangeRate.signum() <= 0) {
            throw new IllegalArgumentException(
                    "올바른 환율 정보가 필요합니다.");
        }

        return amount.multiply(exchangeRate);
    }
}