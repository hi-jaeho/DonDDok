"use client";

import {
    useStockMarketData,
    yahooSymbol,
} from "@/features/stock/hooks/useStockMarketData";

import { useState } from "react";
import type { Stock, Holding } from "../types";

// 1. 종목 검색 결과 및 시세 정보
interface StockSearchResult extends Stock {
  currentPrice?: number | null;
  changeRate?: number | null;
}

// 2. 부모 컴포넌트에서 전달받는 데이터 및 기능
interface HoldingFormProps {
  mode?: "create" | "add";
  stocks?: StockSearchResult[];

  // 종목 검색 진행 및 실패 여부
  searchLoading?: boolean;
  searchError?: boolean;

  holdings: Pick<Holding, "stockId">[];
  keyword: string;
  onKeywordChange: (keyword: string) => void;
  onAdd: (holding: Holding) => void;
  onCancel?: () => void;
  isSubmitting?: boolean;
}

// 최초 등록 및 보유 종목 추가 공통 입력 화면
export default function HoldingForm({
  mode = "create",
  stocks,
  searchLoading = false,
  searchError = false,
  holdings,
  keyword,
  onKeywordChange,
  onAdd,
  onCancel,
  isSubmitting = false,
}: HoldingFormProps) {
  // 3. 현재 화면 구분
  const isAddMode = mode === "add";

  // 4. 보유 종목 입력 정보 관리
  const [selectedStock, setSelectedStock] =
    useState<StockSearchResult | null>(null);

  const [quantity, setQuantity] = useState("");
  const [avgBuyPrice, setAvgBuyPrice] = useState("");
  const [error, setError] = useState("");

  // 5. 이미 등록된 보유 종목을 검색 결과에서 제외
  const availableStocks = stocks?.filter(
    (stock) =>
      !holdings.some(
        (holding) => holding.stockId === stock.stockId
      )
  );

  // 6. 검색어 변경 시 기존 선택 정보 초기화
  const handleKeywordChange = (value: string) => {
    onKeywordChange(value);
    setSelectedStock(null);
    setQuantity("");
    setAvgBuyPrice("");
    setError("");
  };

  // 7. 검색 결과에서 종목 선택
  const handleSelectStock = (stock: StockSearchResult) => {
    if (selectedStock?.stockId !== stock.stockId) {
      setQuantity("");
      setAvgBuyPrice("");
    }

    setSelectedStock(stock);
    setError("");

    // 최초 등록 화면에서는 선택한 종목명을 검색창에 표시
    if (!isAddMode) {
      onKeywordChange(stock.stockName);
    }
  };

  // 8. 보유 수량 입력 제한
  // 숫자만 허용하며 최대 14자리까지 입력 가능
  const handleQuantityInput = (value: string) => {
    if (/^\d{0,14}$/.test(value)) {
      setQuantity(value);
      setError("");
    }
  };

  // 9. 평균 매입 단가 입력 제한
  // 정수 최대 14자리, 소수점 이하 최대 4자리 허용
  const handlePriceInput = (value: string) => {
    const pattern = /^\d{1,14}(\.\d{0,4})?$/;

    if (value === "" || pattern.test(value)) {
      setAvgBuyPrice(value);
      setError("");
    }
  };

  // 10. 보유 수량 최종 유효성 검사
  // 1주 이상의 정수만 등록 가능
  const isValidQuantity = (value: string) => {
    return /^\d{1,14}$/.test(value) && Number(value) >= 1;
  };

  // 11. 평균 매입 단가 최종 유효성 검사
  // 0보다 큰 숫자만 등록 가능
  const isValidPrice = (value: string) => {
    return (
      /^\d{1,14}(\.\d{1,4})?$/.test(value) &&
      Number(value) > 0
    );
  };

  // 12. 검색 결과 및 선택 종목의 시세 조회

    // 12-1. 검색 종목을 공통 시세 조회 형식으로 변환
    const toMarketStock = (stock: Stock) => ({
        stockId: stock.stockId,
        ticker: stock.ticker,
        name: stock.stockName,
        nameKo: null,
        country: stock.country,
        market: stock.market,
        sector: null,
        currency: stock.currency,
    });

    // 12-2. 검색 결과 및 선택 종목 목록 구성
    const marketStocks = (availableStocks ?? []).map(toMarketStock);

    // 선택한 종목이 검색 결과에서 사라져도 시세 조회 유지
    if (
        selectedStock &&
        !marketStocks.some(
            (stock) => stock.stockId === selectedStock.stockId
        )
    ) {
        marketStocks.push(toMarketStock(selectedStock));
    }

    // 12-3. 공통 시세 API를 통한 현재가 및 등락률 조회
    const quotes = useStockMarketData(marketStocks, "quotes");

    // 12-4. 선택한 종목의 현재가 확인
    const selectedPrice = selectedStock
        ? quotes[yahooSymbol(toMarketStock(selectedStock))]?.price
        : undefined;

    // 12-5. 검색 결과에 현재가 및 등락률 연결
    const stocksWithPrices = availableStocks?.map((stock) => {
        const symbol = yahooSymbol(toMarketStock(stock));
        const quote = quotes[symbol];

        return {
            ...stock,
            currentPrice: quote?.price ?? null,
            changeRate: quote?.changePercent ?? null,
        };
    });
  // 13. 현재가를 평균 매입 단가에 적용
    const handleApplyCurrentPrice = () => {
        // 현재가 조회 여부 확인
        if (
            selectedPrice == null ||
            !Number.isFinite(selectedPrice) ||
            selectedPrice <= 0
        ) {
            setError("현재가를 불러올 수 없습니다.");
            return;
        }

        // 소수점 이하 최대 4자리로 정리
        const price = String(Number(selectedPrice.toFixed(4)));

        // 평균 매입 단가 유효성 검증
        if (!isValidPrice(price)) {
            setError("현재가가 입력 가능한 범위를 벗어났습니다.");
            return;
        }

        // 평균 매입 단가에 현재가 자동 입력
        setAvgBuyPrice(price);
        setError("");
    };

  // 14. 예상 매입 총액 실시간 계산
  // 화면 표시용 계산이며 실제 자산 분석은 백엔드에서 처리
  const estimatedAmount =
    selectedStock &&
    isValidQuantity(quantity) &&
    isValidPrice(avgBuyPrice)
      ? Number(quantity) * Number(avgBuyPrice)
      : null;

  // 15. 종목별 거래 통화에 따른 금액 표시
  const formatCurrency = (
    value: number | null | undefined,
    currency: string
  ) => {
    if (value == null || !Number.isFinite(value)) {
      return "-";
    }

    return new Intl.NumberFormat("ko-KR", {
      style: "currency",
      currency,
      maximumFractionDigits: 4,
    }).format(value);
  };

  // 16. 거래 통화별 단위 표시
  const getCurrencyLabel = (currency: string) => {
    switch (currency) {
      case "KRW":
        return "원";
      case "USD":
        return "달러";
      case "JPY":
        return "엔";
      default:
        return currency;
    }
  };

  // 17. 종목 등락률 표시
  const formatChangeRate = (rate?: number | null) => {
    if (rate == null) return "-";

    return `${rate > 0 ? "+" : ""}${rate.toFixed(2)}%`;
  };

  // 18. 종목 등락률 색상 구분
  const getChangeColor = (rate?: number | null) => {
    if (rate == null || rate === 0) {
      return "text-gray-500";
    }

    return rate > 0 ? "text-green-600" : "text-red-500";
  };

  // 19. 보유 종목 추가
  const handleAddHolding = () => {
    // 중복 요청 방지
    if (isSubmitting) return;

    // 종목 선택 여부 확인
    if (!selectedStock) {
      setError("종목을 선택해주세요.");
      return;
    }

    // 동일 종목 중복 등록 방지
    if (
      holdings.some(
        (holding) => holding.stockId === selectedStock.stockId
      )
    ) {
      setError("이미 추가한 종목입니다.");
      return;
    }

    // 보유 수량 확인
    if (!isValidQuantity(quantity)) {
      setError("보유 수량은 1주 이상의 정수로 입력해주세요.");
      return;
    }

    // 평균 매입 단가 확인
    if (!isValidPrice(avgBuyPrice)) {
      setError(
        "평균 매입 단가는 0보다 큰 숫자로 입력해주세요. 소수점 이하 4자리까지 가능합니다."
      );
      return;
    }

    // 선택한 종목과 매입 정보를 부모 컴포넌트에 전달
    onAdd({
      ...selectedStock,
      quantity: Number(quantity),
      avgBuyPrice: Number(avgBuyPrice),
    });

    // 최초 등록 화면에서는 목록 추가 후 입력값 초기화
    if (!isAddMode) {
      setSelectedStock(null);
      onKeywordChange("");
      setQuantity("");
      setAvgBuyPrice("");
      setError("");
    }

    // 추가 팝업에서는 부모 컴포넌트가 서버 저장 성공 여부 확인
    // 저장 성공 시 팝업 닫기 및 포트폴리오 재조회
    // 저장 실패 시 입력값 유지 및 오류 메시지 표시
  };

  return (
    <section
      className={
        isAddMode
          ? "space-y-5"
          : "rounded-2xl border border-gray-200 bg-white p-6 md:p-8"
      }
    >
      {/* 1. 최초 포트폴리오 등록 화면에서만 표시 */}
      {!isAddMode && (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                2
              </span>

              <h2 className="text-lg font-bold text-gray-900">
                보유 종목 추가
              </h2>
            </div>

            <span className="text-xs text-gray-500">
              등록 후 언제든 추가·수정 가능
            </span>
          </div>

          <p className="mb-6 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-700">
            맞춤형 리포트를 받으려면 보유 종목을 1개 이상 등록해주세요.
          </p>
        </>
      )}

      {/* 2. 종목 검색 및 선택 */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <label
            htmlFor="stockSearch"
            className="text-sm font-semibold text-gray-700"
          >
            종목 검색 및 선택
          </label>

          {isAddMode && (
            <span className="text-xs text-gray-500">
              기존 보유 종목 제외됨
            </span>
          )}
        </div>

        <div className="relative">
          {/* 검색 아이콘 */}
          <svg
            className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" strokeWidth="2" />
            <path
              d="M16 16L21 21"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>

          {/* 종목 검색어 입력 */}
          <input
            id="stockSearch"
            type="search"
            placeholder="종목명 또는 티커를 검색하세요."
            value={keyword}
            onChange={(e) => handleKeywordChange(e.target.value)}
            autoComplete="off"
            disabled={isSubmitting}
            className="w-full rounded-lg border border-gray-300 py-3 pl-12 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {/* 3. 종목 검색 결과 및 검색 상태 처리 */}
        {/* 최초 등록 화면은 팀원의 종목 검색 API 사용 */}
        {/* GET /api/v1/portfolios/me/searchable-stocks */}

        {keyword.trim() && (isAddMode || !selectedStock) && (
          <div
            className="mt-3 max-h-60 overflow-y-auto rounded-lg border border-gray-200 bg-white"
            aria-live="polite"
          >
            {searchLoading ? (
              // 3-1. 종목 검색 중
              <p className="p-4 text-sm text-gray-500">
                종목을 검색하고 있습니다.
              </p>
            ) : searchError ? (
              // 3-2. 종목 검색 실패
              <p role="alert" className="p-4 text-sm text-red-500">
                종목 검색에 실패했습니다. 다시 시도해주세요.
              </p>
            ) : availableStocks === undefined ? (
              // 3-3. 종목 검색 API가 아직 연결되지 않은 화면
              <p className="p-4 text-sm text-gray-500">
                종목 검색 기능 연동 예정입니다.
              </p>
            ) : availableStocks.length === 0 ? (
              // 3-4. 검색 결과가 없거나 이미 추가한 종목인 경우
              <p className="p-4 text-sm text-gray-500">
                추가 가능한 종목이 없습니다.
              </p>
            ) : (
              // 3-5. 검색에 성공한 종목 목록 출력
              stocksWithPrices?.map((stock) => {
                const isSelected =
                  selectedStock?.stockId === stock.stockId;

                return (
                  <button
                    key={stock.stockId}
                    type="button"
                    onClick={() => handleSelectStock(stock)}
                    disabled={isSubmitting}
                    aria-pressed={isSelected}
                    className={`flex w-full items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 text-left transition last:border-0 ${
                      isSelected
                        ? "bg-blue-50"
                        : "hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {/* 종목 선택 여부 표시 */}
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          isSelected
                            ? "border-blue-600 bg-blue-600"
                            : "border-gray-300"
                        }`}
                      >
                        {isSelected && (
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="white"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M5 12l4 4L19 6" />
                          </svg>
                        )}
                      </span>

                      {/* 종목명, 티커 및 거래소 */}
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          {stock.stockName}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {stock.ticker} · {stock.market}
                        </p>
                      </div>
                    </div>

                    
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold text-gray-900">
                        {formatCurrency(
                          stock.currentPrice,
                          stock.currency
                        )}
                      </p>

                      <p
                        className={`mt-1 text-xs ${getChangeColor(
                          stock.changeRate
                        )}`}
                      >
                        {formatChangeRate(stock.changeRate)}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* 4. 최초 등록 화면에서 선택한 종목 정보 표시 */}
      {!isAddMode && selectedStock && (
        <div className="mt-3 rounded-lg bg-gray-50 px-4 py-3">
          <p className="text-sm font-semibold text-gray-900">
            {selectedStock.stockName}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            {selectedStock.ticker} · {selectedStock.market} ·{" "}
            {selectedStock.currency}
          </p>
        </div>
      )}

      {/* 5. 보유 수량 및 평균 매입 단가 입력 */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* 5-1. 보유 수량 */}
        <div>
          <label
            htmlFor="quantity"
            className="mb-2 block text-sm font-semibold text-gray-700"
          >
            보유 수량 (주)
          </label>

          <input
            id="quantity"
            type="text"
            inputMode="numeric"
            placeholder="예: 10"
            value={quantity}
            disabled={isSubmitting}
            onChange={(e) => handleQuantityInput(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {/* 5-2. 평균 매입 단가 */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
            <label
              htmlFor="avgBuyPrice"
              className="text-sm font-semibold text-gray-700"
            >
              평균 매입 단가
              {selectedStock &&
                ` (${getCurrencyLabel(selectedStock.currency)})`}
            </label>

            <button
              type="button"
              onClick={handleApplyCurrentPrice}
              disabled={
                isSubmitting ||
                !selectedStock ||
                selectedPrice == null ||
                selectedPrice <= 0
              }
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 disabled:cursor-not-allowed disabled:text-gray-400"
            >
              현재가 적용
            </button>
          </div>

          <input
            id="avgBuyPrice"
            type="text"
            inputMode="decimal"
            placeholder="예: 70000"
            value={avgBuyPrice}
            disabled={isSubmitting}
            onChange={(e) => handlePriceInput(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>

      {/* 6. 보유 종목 추가 팝업의 예상 매입 총액 */}
      {isAddMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-100 bg-blue-50 p-4">
          <div>
            <p className="text-sm font-semibold text-gray-900">
              예상 매입 총액
            </p>

            <p className="mt-1 text-xs text-gray-600">
              선택 종목: {selectedStock?.stockName ?? "-"}
            </p>
          </div>

          <p className="break-all text-lg font-bold text-blue-600">
            {selectedStock
              ? formatCurrency(
                  estimatedAmount,
                  selectedStock.currency
                )
              : "-"}
          </p>
        </div>
      )}

      {/* 7. 입력 오류 안내 */}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-500">
          {error}
        </p>
      )}

      {/* 8. 화면별 하단 버튼 */}
      {isAddMode ? (
        // 보유 종목 추가 팝업
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            취소
          </button>

          <button
            type="button"
            onClick={handleAddHolding}
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12l4 4L19 6" />
            </svg>

            {isSubmitting ? "추가 중..." : "포트폴리오에 추가"}
          </button>
        </div>
      ) : (
        // 포트폴리오 최초 등록 화면
        <button
          type="button"
          onClick={handleAddHolding}
          disabled={isSubmitting}
          className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          + 목록에 추가
        </button>
      )}
    </section>
  );
}