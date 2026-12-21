package com.donddok.portfolio.service;


import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.donddok.portfolio.dto.HoldingAnalysisResponse;
import com.donddok.portfolio.dto.HoldingResponse;
import com.donddok.portfolio.dto.PortfolioAnalysisResponse;
import com.donddok.portfolio.dto.PortfolioResponse;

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

    // 8. 포트폴리오 전체 자산 분석
    public PortfolioAnalysisResponse analyzePortfolio(
        PortfolioResponse portfolio,
        Map<Long, BigDecimal> currentPrices,
        Map<String, BigDecimal> exchangeRates) {

        // 8-1. 전체 매입금액 및 평가금액 초기화
        BigDecimal totalPurchaseAmount = BigDecimal.ZERO;
        BigDecimal totalEvaluationAmount = BigDecimal.ZERO;

        // 8-2. 종목별 매입금액 및 평가금액 계산
        for (HoldingResponse holding : portfolio.holdings()) {

            BigDecimal currentPrice =
                    currentPrices.get(holding.stockId());

            // 현재가 누락 및 유효성 확인
            if (currentPrice == null || currentPrice.signum() <= 0) {
                throw new IllegalArgumentException(
                        "현재가를 확인할 수 없는 종목이 있습니다.");
            }

            // 포트폴리오 기준 통화에 맞는 환율 조회
            BigDecimal exchangeRate = getExchangeRate(
                    holding.currency(),
                    portfolio.baseCurrency(),
                    exchangeRates
            );

            // 기준 통화로 환산한 매입금액
            BigDecimal purchaseAmount = convertCurrency(
                    calculatePurchaseAmount(
                            holding.quantity(),
                            holding.avgBuyPrice()
                    ),
                    exchangeRate
            );

            // 기준 통화로 환산한 평가금액
            BigDecimal evaluationAmount = convertCurrency(
                    calculateEvaluationAmount(
                            holding.quantity(),
                            currentPrice
                    ),
                    exchangeRate
            );

            // 전체 매입금액 및 평가금액 합산
            totalPurchaseAmount =
                    totalPurchaseAmount.add(purchaseAmount);

            totalEvaluationAmount =
                    totalEvaluationAmount.add(evaluationAmount);
        }

        // 8-3. 전체 평가손익 계산
        BigDecimal totalProfitLoss = calculateProfitLoss(
                totalEvaluationAmount,
                totalPurchaseAmount
        );

        // 8-4. 전체 수익률 계산
        BigDecimal totalReturnRate = calculateReturnRate(
                totalProfitLoss,
                totalPurchaseAmount
        );

        // 8-5. 종목별 자산 분석 결과 관리
        List<HoldingAnalysisResponse> analysisHoldings =
                new ArrayList<>();

        for (HoldingResponse holding : portfolio.holdings()) {

            BigDecimal currentPrice =
                    currentPrices.get(holding.stockId());

            // 포트폴리오 기준 통화에 맞는 환율 조회
            BigDecimal exchangeRate = getExchangeRate(
                    holding.currency(),
                    portfolio.baseCurrency(),
                    exchangeRates
            );

            // 기준 통화로 환산한 매입금액
            BigDecimal purchaseAmount = convertCurrency(
                    calculatePurchaseAmount(
                            holding.quantity(),
                            holding.avgBuyPrice()
                    ),
                    exchangeRate
            );

            // 기준 통화로 환산한 평가금액
            BigDecimal evaluationAmount = convertCurrency(
                    calculateEvaluationAmount(
                            holding.quantity(),
                            currentPrice
                    ),
                    exchangeRate
            );

            // 종목별 평가손익 계산
            BigDecimal profitLoss = calculateProfitLoss(
                    evaluationAmount,
                    purchaseAmount
            );

            // 종목별 수익률 계산
            BigDecimal returnRate = calculateReturnRate(
                    profitLoss,
                    purchaseAmount
            );

            // 전체 평가금액 대비 종목별 투자 비중 계산
            BigDecimal assetWeight = calculateAssetWeight(
                    evaluationAmount,
                    totalEvaluationAmount
            );

            // 종목별 자산 분석 결과 저장
            analysisHoldings.add(
                    new HoldingAnalysisResponse(
                            holding.holdingId(),
                            holding.stockId(),
                            currentPrice,
                            holding.currency(),
                            purchaseAmount,
                            evaluationAmount,
                            profitLoss,
                            returnRate,
                            assetWeight
                    )
            );
        }

        // 8-6. 전체 포트폴리오 분석 결과 반환
        return new PortfolioAnalysisResponse(
                portfolio.portfolioId(),
                portfolio.baseCurrency(),
                totalPurchaseAmount,
                totalEvaluationAmount,
                totalProfitLoss,
                totalReturnRate,
                analysisHoldings
        );
    }
    // 9. 종목 거래 통화에서 포트폴리오 기준 통화로 환율 계산
    private BigDecimal getExchangeRate(
            String currency,
            String baseCurrency,
            Map<String, BigDecimal> exchangeRates) {

        // 동일한 통화는 환산 불필요
        if (currency.equals(baseCurrency)) {
            return BigDecimal.ONE;
        }

        // 각 통화 1단위의 원화 환율 조회
        BigDecimal sourceRate = "KRW".equals(currency)
                ? BigDecimal.ONE
                : exchangeRates.get(currency);

        BigDecimal targetRate = "KRW".equals(baseCurrency)
                ? BigDecimal.ONE
                : exchangeRates.get(baseCurrency);

        // 환율 누락 및 유효성 확인
        if (sourceRate == null || targetRate == null
                || sourceRate.signum() <= 0
                || targetRate.signum() <= 0) {
            throw new IllegalArgumentException(
                    "환율 정보를 확인할 수 없습니다.");
        }

        // 기준 통화에 맞는 환율 반환
        return sourceRate.divide(
                targetRate, 12, RoundingMode.HALF_UP);
    }
}