"use client";

import { useEffect, useState } from "react";

import {
    analyzePortfolio,
    getExchangeRates,
} from "../api";

import type {
    Currency,
    PortfolioAnalysisResponse,
} from "../types";

// 1. 자산 분석에 필요한 보유 종목 정보
interface AnalysisHolding {
    stockId: number;
    currency: string;
    currentPrice: number | null;
}

// 2. 포트폴리오 자산 분석 관리
export function usePortfolioAnalysis(
    holdings: AnalysisHolding[],
    baseCurrency: Currency
) {
    // 자산 분석 결과 및 오류 관리
    const [result, setResult] = useState<{
        key: string;
        data: PortfolioAnalysisResponse | null;
        error: string;
    } | null>(null);

    // 3. 현재가 및 통화 정보 변경 여부 확인
    const requestKey = JSON.stringify(
        holdings.map((holding) => ({
            stockId: holding.stockId,
            currency: holding.currency,
            currentPrice: holding.currentPrice,
        }))
    );

    const analysisKey = `${baseCurrency}:${requestKey}`;

    // 4. 보유 종목 및 현재가 조회 완료 후 자산 분석 요청
    useEffect(() => {
        const items: AnalysisHolding[] = JSON.parse(requestKey);

        // 보유 종목이 없는 경우 분석 생략
        if (items.length === 0) return;

        // 현재가가 모두 조회될 때까지 대기
        if (items.some((item) => item.currentPrice === null)) {
            return;
        }

        const controller = new AbortController();

        const loadAnalysis = async () => {
            try {
                // 4-1. 종목 ID별 현재가 정리
                const currentPrices: Record<number, number> = {};

                for (const item of items) {
                    if (item.currentPrice !== null) {
                        currentPrices[item.stockId] =
                            item.currentPrice;
                    }
                }

                // 4-2. 환율 적용 필요 여부 확인
                const needsExchangeRate = items.some(
                    (item) => item.currency !== baseCurrency
                );

                // 4-3. 필요한 경우에만 환율 조회
                const exchangeRates = needsExchangeRate
                    ? await getExchangeRates(controller.signal)
                    : { KRW: 1 };

                // 4-4. 백엔드 자산 분석 요청
                const data = await analyzePortfolio(
                    {
                        currentPrices,
                        exchangeRates,
                    },
                    controller.signal
                );

                // 4-5. 자산 분석 결과 저장
                if (!controller.signal.aborted) {
                    setResult({
                        key: analysisKey,
                        data,
                        error: "",
                    });
                }
            } catch (error) {
                // 4-6. 자산 분석 실패 처리
                if (controller.signal.aborted) return;

                setResult({
                    key: analysisKey,
                    data: null,
                    error:
                        error instanceof Error
                            ? error.message
                            : "자산 분석에 실패했습니다.",
                });
            }
        };

        loadAnalysis();

        // 화면 이동 및 데이터 변경 시 기존 요청 취소
        return () => {
            controller.abort();
        };
    }, [requestKey, baseCurrency, analysisKey]);

    // 5. 현재 보유 종목과 일치하는 분석 결과 반환
    const currentResult =
        result?.key === analysisKey ? result : null;

    return {
        analysis: currentResult?.data ?? null,
        analysisError: currentResult?.error ?? "",
    };
}

    // 6. 전일 대비 전체 자산 변동 금액 및 변동률 계산
    export function calculateDailyChange(
        rows: readonly {
            currentPrice: number | null;
            changeAmount: number | null;
            evaluationAmount: number | null;
        }[]
    ) {
        // 시세 정보가 부족한 경우 반환할 기본값
        const empty = {
            dailyChange: null,
            dailyChangeRate: null,
        };

        let total = 0;
        let change = 0;

        // 6-1. 종목별 평가금액 및 일간 변동 금액 합산
        for (const {
            currentPrice,
            changeAmount,
            evaluationAmount,
        } of rows) {
            // 현재가 또는 전일 대비 정보 누락 확인
            if (
                currentPrice == null ||
                changeAmount == null ||
                evaluationAmount == null ||
                currentPrice <= 0 ||
                currentPrice <= changeAmount
            ) {
                return empty;
            }

            // 현재 전체 평가금액
            total += evaluationAmount;

            // 기준 통화로 환산된 종목별 변동 금액
            change += evaluationAmount * (changeAmount / currentPrice);
        }

        // 6-2. 전일 종가 기준 전체 평가금액
        const previous = total - change;

        // 보유 종목이 없거나 계산이 불가능한 경우
        if (!Number.isFinite(previous) || previous <= 0) {
            return empty;
        }

        // 6-3. 일간 변동 금액 및 변동률 반환
        return {
            dailyChange: change,
            dailyChangeRate: (change / previous) * 100,
        };
    }
