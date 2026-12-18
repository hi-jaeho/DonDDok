import { useState } from "react";
import type { Stock, Holding } from "../types";

// 1. 부모 컴포넌트에서 전달받는 데이터 및 기능
interface HoldingFormProps {
  stocks?: Stock[];
  holdings: Holding[];
  keyword: string;
  onKeywordChange: (keyword: string) => void;
  onAdd: (holding: Holding) => void;
  currentPrice?: number;
}

export default function HoldingForm({
  stocks,
  holdings,
  keyword,
  onKeywordChange,
  onAdd,
  currentPrice,
}: HoldingFormProps) {
  // 2. 보유 종목 입력 정보 관리
  const [selectedStock, setSelectedStock] = useState<Stock | null>(null);
  const [quantity, setQuantity] = useState("");
  const [avgBuyPrice, setAvgBuyPrice] = useState("");
  const [error, setError] = useState("");

  // 3. 이미 추가한 종목을 검색 결과에서 제외
  const availableStocks = stocks?.filter(
    (stock) =>
      !holdings.some((holding) => holding.stockId === stock.stockId)
  );

  // 4. 검색어 변경 시 기존 선택 정보 초기화
  const handleKeywordChange = (value: string) => {
    onKeywordChange(value);
    setSelectedStock(null);
    setQuantity("");
    setAvgBuyPrice("");
    setError("");
  };

  // 5. 검색 결과에서 종목 선택
  const handleSelectStock = (stock: Stock) => {
    setSelectedStock(stock);
    onKeywordChange(stock.stockName);
    setError("");
  };

  // 6. 현재가를 평균 매입 단가에 적용
  // TODO: 현재가 API 연동 후 선택한 종목의 현재가 전달
  const handleApplyCurrentPrice = () => {
    if (currentPrice != null && currentPrice > 0) {
      const price = String(currentPrice);

      // 현재가도 평균 매입 단가 입력 정책에 맞는지 확인
      if (!isValidPrice(price)) {
        setError("현재가가 평균 매입 단가의 입력 범위를 벗어났습니다.");
        return;
      }

      setAvgBuyPrice(price);
      setError("");
    }
  };

  // 7. 보유 수량 입력 제한
  // 숫자만 허용하며 최대 14자리까지 입력 가능
  // 빈 문자열은 입력값을 지울 수 있도록 허용
  const handleQuantityInput = (value: string) => {
    if (/^\d{0,14}$/.test(value)) {
      setQuantity(value);
      setError("");
    }
  };

  // 8. 평균 매입 단가 입력 제한
  // 숫자와 소수점 1개만 허용
  // 정수 최대 14자리, 소수점 이하 최대 4자리 허용
  const handlePriceInput = (value: string) => {
    const pattern = /^\d{1,14}(\.\d{0,4})?$/;

    // 빈 문자열은 입력값을 지울 수 있도록 허용
    if (value === "" || pattern.test(value)) {
      setAvgBuyPrice(value);
      setError("");
    }
  };

  // 9. 보유 수량 최종 유효성 검사
  // 1주 이상의 정수만 등록 가능
  const isValidQuantity = (value: string) => {
    return /^\d{1,14}$/.test(value) && Number(value) >= 1;
  };

  // 10. 평균 매입 단가 최종 유효성 검사
  // 0보다 큰 숫자만 등록 가능
  // 정수 최대 14자리, 소수점 이하 최대 4자리 허용
  const isValidPrice = (value: string) => {
    return (
      /^\d{1,14}(\.\d{1,4})?$/.test(value) &&
      Number(value) > 0
    );
  };

  // 11. 보유 종목 목록에 추가
  const handleAddHolding = () => {
    // 종목 선택 여부 확인
    if (!selectedStock) {
      setError("종목을 선택해주세요.");
      return;
    }

    // 동일 종목 중복 등록 방지
    if (holdings.some((item) => item.stockId === selectedStock.stockId)) {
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

    // 선택한 종목과 입력 정보를 부모 컴포넌트에 전달
    onAdd({
      ...selectedStock,
      quantity: Number(quantity),
      avgBuyPrice: Number(avgBuyPrice),
    });

    // 추가 완료 후 입력 정보 초기화
    setSelectedStock(null);
    onKeywordChange("");
    setQuantity("");
    setAvgBuyPrice("");
    setError("");
  };

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 md:p-8">
      {/* 1. 보유 종목 추가 제목 */}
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

      {/* 2. 보유 종목 필수 등록 안내 */}
      <p className="mb-6 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-700">
        맞춤형 리포트를 받으려면 보유 종목을 1개 이상 등록해주세요.
      </p>

      {/* 3. 종목 검색 및 선택 */}
      <div className="relative">
        <label
          htmlFor="stockSearch"
          className="mb-2 block text-sm font-semibold text-gray-700"
        >
          종목 검색 및 선택
        </label>

        <div className="relative">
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

          <input
            id="stockSearch"
            type="text"
            placeholder="종목명 또는 티커를 검색하세요."
            value={keyword}
            onChange={(e) => handleKeywordChange(e.target.value)}
            autoComplete="off"
            className="w-full rounded-lg border border-gray-300 py-3 pl-12 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {/* TODO: 팀원 종목 검색 API 연동 후 실제 검색 결과 전달 */}
        {keyword.trim() && !selectedStock && (
          <div className="mt-2 max-h-60 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-sm">
            {availableStocks === undefined ? (
              <p className="p-4 text-sm text-gray-500">
                종목 검색 기능 연동 예정입니다.
              </p>
            ) : availableStocks.length === 0 ? (
              <p className="p-4 text-sm text-gray-500">
                추가 가능한 종목이 없습니다.
              </p>
            ) : (
              availableStocks.map((stock) => (
                <button
                  key={stock.stockId}
                  type="button"
                  onClick={() => handleSelectStock(stock)}
                  className="flex w-full items-center justify-between border-b border-gray-100 px-4 py-3 text-left last:border-0 hover:bg-blue-50"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      {stock.stockName}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {stock.ticker} · {stock.market}
                    </p>
                  </div>

                  <span className="text-xs text-gray-500">
                    {stock.currency}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* 4. 선택한 종목 정보 */}
      {selectedStock && (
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
      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* 보유 수량 */}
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
            onChange={(e) => handleQuantityInput(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {/* 평균 매입 단가 */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="avgBuyPrice"
              className="text-sm font-semibold text-gray-700"
            >
              평균 매입 단가
              {selectedStock && ` (${selectedStock.currency})`}
            </label>

            {/* TODO: 현재가 API 연동 후 사용 */}
            <button
              type="button"
              onClick={handleApplyCurrentPrice}
              disabled={!selectedStock || !currentPrice || currentPrice <= 0}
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
            onChange={(e) => handlePriceInput(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>

      {/* 6. 입력 오류 안내 */}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-500">
          {error}
        </p>
      )}

      {/* 7. 보유 종목 목록 추가 버튼 */}
      <button
        type="button"
        onClick={handleAddHolding}
        className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
      >
        + 목록에 추가
      </button>
    </section>
  );
}