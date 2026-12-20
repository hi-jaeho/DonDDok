"use client";
import {
    usePortfolioAnalysis,
    calculateDailyChange,
} from "../hooks/usePortfolioAnalysis";

import {
    useStockMarketData,
    yahooSymbol,
} from "@/features/stock/hooks/useStockMarketData";

import { useEffect, useState, type ComponentProps } from "react";
import Link from "next/link";

import {
    getMyPortfolio,
    searchAvailableStocks,
    addHolding,
    updateHolding,
    deleteHolding,
} from "../api";

import type { Holding, Stock } from "../types";

import PortfolioSummary from "./PortfolioSummary";
import PortfolioHoldingTable from "./PortfolioHoldingTable";
import PortfolioChart from "./PortfolioChart";
import AddHoldingModal from "./AddHoldingModal";
import EditHoldingModal from "./EditHoldingModal";
import HoldingForm from "./HoldingForm";

// 1. 포트폴리오 조회 화면 데이터 타입
type PortfolioView = {
    portfolioName: string;
    summary: ComponentProps<typeof PortfolioSummary>;
    chart: Pick<ComponentProps<typeof PortfolioChart>, "stockWeights">;
    holdings: ComponentProps<typeof PortfolioHoldingTable>["holdings"];
};

// 2. 포트폴리오 조회 화면 관리
export default function PortfolioPage() {
    // 조회한 포트폴리오 정보
    const [portfolio, setPortfolio] =
        useState<PortfolioView | null>(null);

    // 조회 중 상태 및 오류 메시지
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // 보유 종목 추가·수정·삭제 후 포트폴리오 재조회
    const [reloadKey, setReloadKey] = useState(0);

    // 3. 로그인한 사용자의 포트폴리오 조회
    useEffect(() => {
        let active = true;

        const loadPortfolio = async () => {
            try {
                const data = await getMyPortfolio();

                if (!active) return;

                setError("");

                // 3-1. 포트폴리오 미등록 사용자
                if (!data.hasPortfolio) {
                    setPortfolio(null);
                    return;
                }

                // 3-2. 포트폴리오 기본 정보 확인
                if (!data.portfolioName || !data.baseCurrency) {
                    throw new Error(
                        "포트폴리오 기본 정보를 확인할 수 없습니다."
                    );
                }

                // 3-3. 실제 조회 결과를 화면 데이터로 변환
                setPortfolio({
                    portfolioName: data.portfolioName,

                    summary: {
                        baseCurrency: data.baseCurrency,
                        totalInvestment: null,
                        totalEvaluation: null,
                        totalProfitLoss: null,
                        totalReturnRate: null,
                        dailyChange: null,
                        dailyChangeRate: null,
                    },

                    chart: {
                        stockWeights: null,
                    },

                    // 실제 보유 종목 정보 연결
                    holdings: data.holdings.map((holding) => ({
                        ...holding,

                        currentPrice: null,
                        evaluationAmount: null,
                        profitLoss: null,
                        returnRate: null,
                        weight: null,
                    })),
                });
            } catch (error) {
                // 3-4. 조회 실패 처리
                if (!active) return;

                setError(
                    error instanceof Error
                        ? error.message
                        : "포트폴리오 조회에 실패했습니다."
                );
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        loadPortfolio();

        // 화면 이동 후 불필요한 상태 변경 방지
        return () => {
            active = false;
        };
    }, [reloadKey]);

    // 4. 포트폴리오 조회 중
    if (loading) {
        return (
            <div className="p-8 text-center text-gray-500">
                포트폴리오를 불러오고 있습니다.
            </div>
        );
    }

    // 5. 로그인 필요 또는 조회 실패
    if (error) {
        return (
            <div className="p-8 text-center">
                <p role="alert" className="text-red-500">
                    {error}
                </p>
            </div>
        );
    }

    // 6. 포트폴리오 등록 여부에 따른 화면 출력
    return portfolio ? (
        <RegisteredPortfolio
            portfolio={portfolio}
            onRefresh={() => {
                setLoading(true);
                setReloadKey((prev) => prev + 1);
            }}
        />
    ) : (
        <EmptyPortfolio />
    );
}

// 7. 포트폴리오 등록 완료 사용자 화면
function RegisteredPortfolio({
    portfolio,
    onRefresh,
}: {
    portfolio: PortfolioView;
    onRefresh: () => void;
}) {
    // 7-1. 보유 종목 추가 팝업 열림 여부
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    // 7-2. 종목 검색어 관리
    const [keyword, setKeyword] = useState("");

    // 7-3. 사용자 안내 문구 관리
    const [notice, setNotice] = useState("");

    // 7-4. 보유 종목 추가 팝업 오류 안내 관리
    const [addError, setAddError] = useState("");

    // 7-5. 수정 및 삭제 대상 종목 관리
    const [selectedHolding, setSelectedHolding] = useState<
        PortfolioView["holdings"][number] | null
    >(null);

    // 7-6. 삭제 확인창 표시 여부
    const [deleteMode, setDeleteMode] = useState(false);

    // 7-7. 수정 및 삭제 오류 안내
    const [editError, setEditError] = useState("");

    // 7-8. 추가 가능한 종목 검색 결과 관리
    const [searchResult, setSearchResult] = useState<{
        keyword: string;
        stocks: Stock[];
        error: boolean;
    } | null>(null);

    // 7-9. 기존 보유 종목을 제외한 종목 검색
    const searchKeyword = keyword.trim();

    useEffect(() => {
        // 팝업이 닫혀 있거나 검색어가 없으면 요청 생략
        if (!isAddModalOpen || !searchKeyword) return;

        const controller = new AbortController();

        // 검색어 입력 후 300ms 뒤에 서버 요청
        const timer = window.setTimeout(async () => {
            try {
                const stocks = await searchAvailableStocks(
                    searchKeyword,
                    controller.signal
                );

                // 검색 성공 시 결과 저장
                if (!controller.signal.aborted) {
                    setSearchResult({
                        keyword: searchKeyword,
                        stocks,
                        error: false,
                    });
                }
            } catch {
                // 검색 실패 처리
                if (!controller.signal.aborted) {
                    setSearchResult({
                        keyword: searchKeyword,
                        stocks: [],
                        error: true,
                    });
                }
            }
        }, 300);

        // 검색어 변경 또는 팝업 종료 시 이전 요청 취소
        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [isAddModalOpen, searchKeyword]);

    // 7-10. 현재 검색어와 일치하는 결과만 사용
    const currentResult =
        searchResult?.keyword === searchKeyword
            ? searchResult
            : null;

    // 7-11. 보유 종목 추가 중 중복 요청 방지
    const [isAdding, setIsAdding] = useState(false);

    // 7-12. 보유 종목 수정 및 삭제 중 중복 요청 방지
    const [isEditing, setIsEditing] = useState(false);

    // 7-13. 보유 종목 정보를 공통 시세 조회 형식으로 변환
    const marketStocks = portfolio.holdings.map((holding) => ({
        stockId: holding.stockId,
        ticker: holding.ticker,
        name: holding.stockName,
        nameKo: null,
        country: holding.country,
        market: holding.market,
        sector: null,
        currency: holding.currency,
    }));

    // 7-14. 보유 종목 현재가 및 등락률 조회
    const quotes = useStockMarketData(marketStocks, "quotes");

        // 7-15. 기존 보유 종목 정보에 시세 데이터 연결
    const holdingsWithPrices = portfolio.holdings.map(
        (holding, index) => {
            const symbol = yahooSymbol(marketStocks[index]);
            const quote = quotes[symbol];

            return {
                ...holding,
                currentPrice: quote?.price ?? null,
                changeRate: quote?.changePercent ?? null,
                changeAmount: quote?.changeAmount ?? null,
            };
        }
    );

    // 7-16. 현재가 및 환율을 활용한 자산 분석
    const { analysis, analysisError } = usePortfolioAnalysis(
        holdingsWithPrices,
        portfolio.summary.baseCurrency
    );

    // 7-17. 종목별 자산 분석 결과 연결
    const analysisMap = new Map(
        analysis?.holdings.map((item) => [
            item.holdingId,
            item,
        ] as const)
    );

    const analyzedHoldings = holdingsWithPrices.map((holding) => {
        const data = analysisMap.get(holding.holdingId);

        return {
            ...holding,
            evaluationAmount: data?.evaluationAmount ?? null,
            profitLoss: data?.profitLoss ?? null,
            returnRate: data?.returnRate ?? null,
            weight: data?.assetWeight ?? null,
        };
    });

    // 7-18. 전체 자산 요약 정보 연결

    // 전일 대비 자산 변동 금액 및 변동률 계산
    const { dailyChange, dailyChangeRate } =
        calculateDailyChange(analyzedHoldings);

    const summary = {
        ...portfolio.summary,

        // 전체 투자 및 평가 정보
        totalInvestment: analysis?.totalPurchaseAmount ?? null,
        totalEvaluation: analysis?.totalEvaluationAmount ?? null,
        totalProfitLoss: analysis?.totalProfitLoss ?? null,

        // 현재 보유 종목 기준 누적 수익률
        totalReturnRate: analysis?.totalReturnRate ?? null,

        // 전일 대비 자산 변동 정보
        dailyChange,
        dailyChangeRate,
    };

        // 7-19. 종목별 투자 비중 차트 데이터 생성
        const stockWeights = analysis
            ? analyzedHoldings.map((holding) => ({
                name: holding.stockName,
                weight: holding.weight ?? 0,
                evaluationAmount: holding.evaluationAmount,
            }))
            : portfolio.holdings.length === 0
                ? []
                : null;

            // 7-20. 현재가 조회 실패 여부 확인
        const hasPriceError = marketStocks.some(
            (stock) => quotes[yahooSymbol(stock)] === null
        );

        // 7-21. 이전에 저장된 시세 사용 여부 확인
        const hasStalePrice = marketStocks.some(
            (stock) => quotes[yahooSymbol(stock)]?.stale === true
        );

    // 8. 보유 종목 추가 팝업 열기
    const handleOpenAddModal = () => {
        setKeyword("");
        setNotice("");
        setAddError("");
        setSearchResult(null);
        setIsAddModalOpen(true);
    };

    // 9. 보유 종목 추가 팝업 닫기
    const handleCloseAddModal = () => {
        setIsAddModalOpen(false);
        setKeyword("");
        setAddError("");
        setSearchResult(null);
    };

    // 10. 보유 종목 추가 요청
    const handleAddHolding = async (holding: Holding) => {
        // 10-1. 저장 중 중복 요청 방지
        if (isAdding) return;

        // 10-2. 기존 보유 종목 중복 등록 확인
        const isDuplicate = portfolio.holdings.some(
            (item) => item.stockId === holding.stockId
        );

        if (isDuplicate) {
            setAddError("이미 등록된 보유 종목입니다.");
            return;
        }

        // 10-3. 저장 시작 및 기존 오류 초기화
        setIsAdding(true);
        setAddError("");

        try {
            // 10-4. 서버에 보유 종목 등록 요청
            await addHolding({
                stockId: holding.stockId,
                quantity: holding.quantity,
                avgBuyPrice: holding.avgBuyPrice,
            });

            // 10-5. 등록 성공 시 팝업 닫기 및 목록 재조회
            handleCloseAddModal();
            onRefresh();
        } catch (error) {
            // 10-6. 등록 실패 시 입력값 유지 및 오류 안내
            setAddError(
                error instanceof Error
                    ? error.message
                    : "보유 종목 추가에 실패했습니다."
            );
        } finally {
            // 10-7. 저장 상태 해제
            setIsAdding(false);
        }
    };

    // 11. 보유 종목 수정 팝업 열기
    const handleEditHolding = (
        holding: PortfolioView["holdings"][number]
    ) => {
        setSelectedHolding(holding);
        setDeleteMode(false);
        setEditError("");
        setNotice("");
    };

    // 12. 보유 종목 삭제 확인 팝업 열기
    const handleDeleteHolding = (holdingId: number) => {
        // 삭제 대상 종목 정보 조회
        const holding = holdingsWithPrices.find(
            (item) => item.holdingId === holdingId
        );

        if (!holding) {
            setNotice("보유 종목 정보를 찾을 수 없습니다.");
            return;
        }

        setSelectedHolding(holding);
        setDeleteMode(true);
        setEditError("");
        setNotice("");
    };

    // 13. 수정 및 삭제 팝업 닫기
    const handleCloseEditModal = () => {
        setSelectedHolding(null);
        setDeleteMode(false);
        setEditError("");
    };

    // 14. 보유 종목 수정 및 삭제 공통 처리
    const executeHoldingChange = async (
        request: () => Promise<void>,
        errorMessage: string
    ) => {
        // 14-1. 중복 요청 방지
        if (isEditing) return;

        // 14-2. 요청 시작 및 기존 오류 초기화
        setIsEditing(true);
        setEditError("");

        try {
            // 14-3. 수정 또는 삭제 API 실행
            await request();

            // 14-4. 성공 시 팝업 닫기 및 목록 재조회
            handleCloseEditModal();
            onRefresh();
        } catch (error) {
            // 14-5. 실패 시 서버 오류 메시지 표시
            setEditError(
                error instanceof Error
                    ? error.message
                    : errorMessage
            );
        } finally {
            // 14-6. 요청 처리 상태 해제
            setIsEditing(false);
        }
    };

    // 15. 보유 종목 수정 요청
    const handleSaveHolding = (
        holdingId: number,
        quantity: number,
        avgBuyPrice: number
    ) => {
        return executeHoldingChange(
            () =>
                updateHolding(holdingId, {
                    quantity,
                    avgBuyPrice,
                }),
            "보유 종목 수정에 실패했습니다."
        );
    };

    // 16. 보유 종목 삭제 요청
    const handleConfirmDelete = (holdingId: number) => {
        return executeHoldingChange(
            () => deleteHolding(holdingId),
            "보유 종목 삭제에 실패했습니다."
        );
    };

    return (
        <div className="mx-auto max-w-[1200px] space-y-8 p-4 md:p-8">
            {/* 1. 포트폴리오 제목 및 보유 종목 추가 버튼 */}
            <header className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="break-words text-2xl font-bold text-gray-900">
                        {portfolio.portfolioName}
                    </h1>

                    <p className="mt-2 break-keep text-sm text-gray-500">
                        보유 종목별 평가 금액, 수익률, 자산 비중 및 매수 내역을
                        관리합니다.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleOpenAddModal}
                    aria-haspopup="dialog"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                    <span className="text-lg" aria-hidden="true">
                        +
                    </span>

                    보유 종목 추가
                </button>
            </header>

            {/* 2. 사용자 안내 문구 */}
            {notice && (
                <p
                    role="status"
                    className="rounded-lg bg-blue-50 p-4 text-sm text-blue-800"
                >
                    {notice}
                </p>
            )}
            {/* 현재가 조회 실패 안내 */}
            {hasPriceError && (
                <p
                    role="alert"
                    className="rounded-lg bg-red-50 p-4 text-sm text-red-600"
                >
                    일부 종목의 현재가를 불러오지 못했습니다.
                    잠시 후 다시 시도해주세요.
                </p>
            )}

            {/* 이전 시세 사용 안내 */}
            {hasStalePrice && (
                <p
                    role="status"
                    className="rounded-lg bg-yellow-50 p-4 text-sm text-yellow-700"
                >
                    일부 종목은 최신 시세를 불러오지 못해
                    이전에 저장된 시세로 표시됩니다.
                </p>
            )}

            {/* 자산 분석 오류 안내 */}
            {analysisError && (
                <p
                    role="alert"
                    className="rounded-lg bg-red-50 p-4 text-sm text-red-600"
                >
                    {analysisError}
                </p>
            )}

            {/* 3. 전체 자산 요약 정보 */}
            <PortfolioSummary {...summary} />

            {/* 4. 종목별 투자 비중 도넛 차트 */}
            <PortfolioChart
                stockWeights={stockWeights}
                baseCurrency={portfolio.summary.baseCurrency}
            />

            {/* 5. 보유 종목이 없는 경우 리포트 생성 제한 안내 */}
            {portfolio.holdings.length === 0 && (
                <p className="rounded-lg bg-blue-50 p-4 text-sm text-blue-700">
                    맞춤형 리포트를 받으려면 보유 종목을
                    1개 이상 추가해주세요.
                </p>
            )}

            {/* 6. 보유 종목 상세 목록 */}
            <PortfolioHoldingTable
            holdings={analyzedHoldings}
            baseCurrency={portfolio.summary.baseCurrency}
            onEdit={handleEditHolding}
            onDelete={handleDeleteHolding}
            />
            

            {/* 7. 보유 종목 추가 팝업 */}
            <AddHoldingModal
                isOpen={isAddModalOpen}
                portfolioName={portfolio.portfolioName}
                holdingCount={portfolio.holdings.length}
                onClose={() => {
                    if (!isAdding) handleCloseAddModal();
                }}
            >
                {/* 종목 검색 및 매입 정보 입력 */}
                <HoldingForm
                    mode="add"
                    isSubmitting={isAdding}
                    stocks={currentResult?.stocks}
                    searchLoading={!!searchKeyword && !currentResult}
                    searchError={currentResult?.error ?? false}
                    holdings={portfolio.holdings}
                    keyword={keyword}
                    onKeywordChange={(value) => {
                        if (value.trim() !== searchKeyword) {
                            setSearchResult(null);
                        }

                        setKeyword(value);
                        setAddError("");
                    }}
                    onAdd={handleAddHolding}
                    onCancel={() => {
                        if (!isAdding) handleCloseAddModal();
                    }}
                />

                {/* 종목 추가 요청 오류 안내 */}
                {addError && (
                    <p
                        role="alert"
                        className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
                    >
                        {addError}
                    </p>
                )}
            </AddHoldingModal>

            {/* 8. 보유 종목 수정 및 삭제 팝업 */}
            {selectedHolding && (
                <EditHoldingModal
                    key={selectedHolding.holdingId}
                    holding={selectedHolding}
                    portfolioName={portfolio.portfolioName}
                    initialDeleteMode={deleteMode}
                    onClose={handleCloseEditModal}
                    onSave={handleSaveHolding}
                    onDelete={handleConfirmDelete}
                    isSubmitting={isEditing}
                    serverError={editError}
                />
            )}
        </div>
    );
}

// 17. 포트폴리오 미등록 사용자 화면
function EmptyPortfolio() {
    return (
        <div className="mx-auto max-w-[1200px] space-y-8 p-4 md:p-8">
            {/* 1. 페이지 제목 및 설명 */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900">
                    포트폴리오 관리
                </h1>

                <p className="mt-2 break-keep text-sm text-gray-500">
                    보유 종목을 등록해 자산 비중, 평가 손익, 맞춤형 AI 리포트를
                    한눈에 관리하세요.
                </p>
            </div>

            {/* 2. 포트폴리오 미등록 안내 */}
            <section className="flex flex-col items-center rounded-2xl border border-gray-200 bg-white px-6 py-20 text-center">
                {/* 포트폴리오 아이콘 */}
                <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <svg
                        width="36"
                        height="36"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M20 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5" />
                        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                </div>

                <h2 className="mt-6 break-keep text-xl font-bold text-gray-900">
                    아직 등록된 포트폴리오가 없습니다
                </h2>

                <p className="mt-4 max-w-2xl break-keep text-sm leading-7 text-gray-500">
                    첫 포트폴리오를 등록하면 종목별 평가 손익과 투자 비중 분석은 물론,
                    <br className="hidden md:block" />
                    내 보유 종목에 맞춘 데일리·오디오 리포트를 매일 받아볼 수 있습니다.
                </p>

                {/* 3. 포트폴리오 등록 화면 이동 */}
                <Link
                    href="/portfolio/new"
                    className="mt-8 inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold !text-white transition-colors hover:bg-blue-700"
                >
                    <span className="text-xl" aria-hidden="true">
                        +
                    </span>

                    첫 포트폴리오 만들기
                </Link>
            </section>

            {/* 4. 포트폴리오 주요 기능 안내 */}
            <section className="grid gap-6 md:grid-cols-3">
                {/* 직접 종목 입력 */}
                <article className="rounded-2xl border border-gray-200 bg-white p-6">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                        </svg>
                    </div>

                    <h3 className="mt-5 text-base font-bold text-gray-900">
                        직접 종목 입력
                    </h3>

                    <p className="mt-2 break-keep text-sm leading-6 text-gray-500">
                        보유 중인 종목명과 수량, 평균 매입가를 직접 입력해
                        내 포트폴리오를 빠르게 구성합니다.
                    </p>
                </article>

                {/* 자산 비중 및 손익 분석 */}
                <article className="rounded-2xl border border-gray-200 bg-white p-6">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M21 12a9 9 0 1 1-9-9" />
                            <path d="M12 3v9h9A9 9 0 0 0 12 3Z" />
                        </svg>
                    </div>

                    <h3 className="mt-5 text-base font-bold text-gray-900">
                        자산 비중 · 손익 분석
                    </h3>

                    <p className="mt-2 break-keep text-sm leading-6 text-gray-500">
                        등록한 보유 종목의 평가 금액과 수익률,
                        종목별 투자 비중을 차트와 표로 한눈에 확인합니다.
                    </p>
                </article>

                {/* 맞춤 리포트 자동 연동 */}
                <article className="rounded-2xl border border-gray-200 bg-white p-6">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-600">
                        <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            aria-hidden="true"
                        >
                            <path d="M3 14v-2a9 9 0 0 1 18 0v2" />
                            <rect x="3" y="13" width="5" height="8" rx="2" />
                            <rect x="16" y="13" width="5" height="8" rx="2" />
                        </svg>
                    </div>

                    <h3 className="mt-5 text-base font-bold text-gray-900">
                        맞춤 리포트 자동 연동
                    </h3>

                    <p className="mt-2 break-keep text-sm leading-6 text-gray-500">
                        등록한 보유 종목을 기반으로 매일 장 마감 후
                        AI 요약과 오디오 리포트가 생성됩니다.
                    </p>
                </article>
            </section>
        </div>
    );
}