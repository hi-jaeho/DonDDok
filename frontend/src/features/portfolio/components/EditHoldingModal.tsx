import { useEffect, useRef, useState } from "react";

// 1. 수정 대상 보유 종목 정보
interface EditHolding {
  holdingId: number;
  stockName: string;
  ticker: string;
  market: string;
  currency: string;
  quantity: number;
  avgBuyPrice: number;
  currentPrice: number | null;
  changeRate?: number | null;
  weight: number | null;
}

// 2. 부모 컴포넌트에서 전달받는 데이터 및 기능
interface EditHoldingModalProps {
  holding: EditHolding;
  portfolioName: string;
  initialDeleteMode?: boolean;
  onClose: () => void;
  onSave: (
    holdingId: number,
    quantity: number,
    avgBuyPrice: number
  ) => void;
  onDelete: (holdingId: number) => void;
  isSubmitting?: boolean;
  serverError?: string;
}

export default function EditHoldingModal({
  holding,
  portfolioName,
  initialDeleteMode = false,
  onClose,
  onSave,
  onDelete,
  isSubmitting = false,
  serverError = "",
}: EditHoldingModalProps) {
  // 3. 팝업 및 입력 정보 관리
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [quantity, setQuantity] = useState(
    String(holding.quantity)
  );

  const [avgBuyPrice, setAvgBuyPrice] = useState(
    String(holding.avgBuyPrice)
  );

  const [error, setError] = useState("");

  // 4. 삭제 확인창 표시 여부
  const [showDeleteConfirm, setShowDeleteConfirm] =
    useState(initialDeleteMode);

  // 5. 팝업 열기 및 배경 스크롤 제한
  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    dialog.showModal();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // 6. 보유 수량 입력 제한
  const handleQuantityInput = (value: string) => {
    if (/^\d{0,14}$/.test(value)) {
      setQuantity(value);
      setError("");
    }
  };

  // 7. 평균 매입 단가 입력 제한
  const handlePriceInput = (value: string) => {
    if (value === "" || /^\d{1,14}(\.\d{0,4})?$/.test(value)) {
      setAvgBuyPrice(value);
      setError("");
    }
  };

  // 8. 입력값 유효성 검사
  const validQuantity =
    /^\d{1,14}$/.test(quantity) && Number(quantity) >= 1;

  const validPrice =
    /^\d{1,14}(\.\d{1,4})?$/.test(avgBuyPrice) &&
    Number(avgBuyPrice) > 0;

  // 9. 수정 후 총 매입 금액 계산
  const totalBuyAmount =
    validQuantity && validPrice
      ? Number(quantity) * Number(avgBuyPrice)
      : null;

  // 10. 예상 평가손익 계산
  const expectedProfit =
    totalBuyAmount !== null && holding.currentPrice !== null
      ? holding.currentPrice * Number(quantity) - totalBuyAmount
      : null;

  // 11. 예상 수익률 계산
  const expectedReturnRate =
    expectedProfit !== null &&
    totalBuyAmount !== null &&
    totalBuyAmount > 0
      ? (expectedProfit / totalBuyAmount) * 100
      : null;

  // 12. 종목 거래 통화에 따른 금액 표시
  const formatCurrency = (value: number | null) => {
    if (value === null) return "-";

    return new Intl.NumberFormat("ko-KR", {
      style: "currency",
      currency: holding.currency,
      maximumFractionDigits: 4,
    }).format(value);
  };

  // 13. 등락률 및 수익률 표시
  const formatPercent = (value?: number | null) => {
    if (value == null) return "-";

    return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
  };

  // 14. 수익 및 손실 색상 구분
  const getProfitColor = (value?: number | null) => {
    if (value == null || value === 0) {
      return "text-gray-700";
    }

    return value > 0 ? "text-green-600" : "text-red-500";
  };

  // 15. 보유 종목 수정 요청
  const handleSave = () => {
    if (isSubmitting) return;

    if (!validQuantity) {
      setError("보유 수량은 1주 이상의 정수로 입력해주세요.");
      return;
    }

    if (!validPrice) {
      setError(
        "평균 매입 단가는 0보다 큰 숫자로 소수점 이하 4자리까지 입력해주세요."
      );
      return;
    }

    setError("");

    onSave(
      holding.holdingId,
      Number(quantity),
      Number(avgBuyPrice)
    );
  };

  // 16. 보유 종목 삭제 요청
  const handleDelete = () => {
    if (isSubmitting) return;

    onDelete(holding.holdingId);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="edit-holding-title"
      onCancel={(e) => {
        e.preventDefault();

        if (!isSubmitting) {
          onClose();
        }
      }}
      className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto border-none bg-transparent p-0 backdrop:bg-slate-100/95"
    >
      <div className="flex flex-col gap-4">
        {/* 1. 포트폴리오 조회 화면으로 돌아가기 */}
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="w-fit text-sm text-gray-600 hover:text-blue-600"
        >
          ← 내 포트폴리오로 돌아가기
        </button>

        <section className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 md:p-8">
          {/* 2. 팝업 제목 및 닫기 버튼 */}
          <header className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="edit-holding-title"
                className="text-xl font-bold text-gray-900"
              >
                보유 종목 수정
              </h2>

              <p className="mt-2 break-keep text-sm text-gray-500">
                보유 수량과 평균 매입 단가를 수정하거나
                포트폴리오에서 삭제할 수 있습니다.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="팝업 닫기"
              className="text-xl text-gray-400 hover:text-gray-800"
            >
              ✕
            </button>
          </header>

          {/* 3. 수정 대상 종목 정보 */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
            <div>
              <p className="font-bold text-gray-900">
                {holding.stockName}
              </p>

              <p className="mt-1 text-xs text-gray-500">
                {holding.ticker} · {holding.market}
              </p>

              <p className="mt-2 text-xs text-gray-500">
                {portfolioName} · 비중{" "}
                {holding.weight === null
                  ? "-"
                  : `${holding.weight.toFixed(2)}%`}
              </p>
            </div>

            {/* TODO: 현재가 및 등락률 API 연동 */}
            <div className="text-right">
              <p className="font-bold text-gray-900">
                {formatCurrency(holding.currentPrice)}
              </p>

              <p
                className={`mt-1 text-sm ${getProfitColor(
                  holding.changeRate
                )}`}
              >
                {formatPercent(holding.changeRate)}
              </p>
            </div>
          </div>

          {/* 4. 보유 수량 및 평균 매입 단가 수정 */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="editQuantity"
                className="mb-2 block text-sm font-semibold"
              >
                보유 수량 (주)
              </label>

              <input
                id="editQuantity"
                type="text"
                inputMode="numeric"
                value={quantity}
                disabled={isSubmitting}
                onChange={(e) =>
                  handleQuantityInput(e.target.value)
                }
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="editAvgBuyPrice"
                className="mb-2 block text-sm font-semibold"
              >
                평균 매입 단가 ({holding.currency})
              </label>

              <input
                id="editAvgBuyPrice"
                type="text"
                inputMode="decimal"
                value={avgBuyPrice}
                disabled={isSubmitting}
                onChange={(e) =>
                  handlePriceInput(e.target.value)
                }
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* 5. 수정 후 예상 매입 금액 및 평가손익 */}
          <div className="space-y-4 rounded-xl border border-blue-100 bg-blue-50 p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-sm text-gray-700">
                수정 후 총 매입 금액
              </span>

              <span className="font-bold text-gray-900">
                {formatCurrency(totalBuyAmount)}
              </span>
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-sm text-gray-700">
                예상 평가 손익 (수익률)
              </span>

              <span
                className={`font-semibold ${getProfitColor(
                  expectedProfit
                )}`}
              >
                {expectedProfit !== null && expectedProfit > 0
                  ? "+"
                  : ""}
                {formatCurrency(expectedProfit)}
                {" "}({formatPercent(expectedReturnRate)})
              </span>
            </div>
          </div>

          {/* 6. 입력 및 서버 오류 안내 */}
          {(error || serverError) && (
            <p role="alert" className="text-sm text-red-500">
              {error || serverError}
            </p>
          )}

          {/* 7. 수정 취소 및 저장 버튼 */}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              취소
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSubmitting || showDeleteConfirm}
              className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              ✓ 변경 사항 저장
            </button>
          </div>

          {/* 8. 보유 종목 삭제 영역 */}
          <section className="border-t border-gray-200 pt-6">
            <h3 className="font-semibold text-gray-900">
              보유 종목 삭제
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              포트폴리오에서 {holding.stockName} 보유 내역을
              삭제합니다.
            </p>

            {!showDeleteConfirm ? (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                disabled={isSubmitting}
                className="mt-4 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
              >
                종목 삭제
              </button>
            ) : (
              // 9. 실수로 삭제하는 것을 방지하기 위한 확인창
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4">
                <p className="text-sm font-medium text-red-700">
                  정말 {holding.stockName} 종목을 포트폴리오에서
                  삭제하시겠습니까?
                </p>

                <div className="mt-4 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    disabled={isSubmitting}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700"
                  >
                    유지
                  </button>

                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isSubmitting}
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    삭제 확인
                  </button>
                </div>
              </div>
            )}
          </section>
        </section>
      </div>
    </dialog>
  );
}