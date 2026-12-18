import { useEffect, useRef, type ReactNode } from "react";

// 1. 부모 컴포넌트에서 전달받는 데이터 및 기능
interface AddHoldingModalProps {
  isOpen: boolean;
  portfolioName: string;
  holdingCount: number;
  onClose: () => void;
  children: ReactNode;
}

// 보유 종목 추가 팝업
export default function AddHoldingModal({
  isOpen,
  portfolioName,
  holdingCount,
  onClose,
  children,
}: AddHoldingModalProps) {
  // 2. 팝업 요소 관리
  const dialogRef = useRef<HTMLDialogElement>(null);

  // 3. 팝업 열기 및 닫기 관리
  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    }

    if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // 4. 팝업이 열려 있는 동안 배경 스크롤 제한
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="add-holding-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto border-none bg-transparent p-0 backdrop:bg-slate-100/95"
    >
      <div className="flex flex-col gap-4">
        {/* 1. 포트폴리오 조회 화면으로 돌아가기 */}
        <button
          type="button"
          onClick={onClose}
          className="inline-flex w-fit items-center gap-2 text-sm text-gray-600 transition hover:text-blue-600"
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
            <path d="M19 12H5" />
            <path d="M12 19l-7-7 7-7" />
          </svg>

          내 포트폴리오로 돌아가기
        </button>

        {/* 2. 보유 종목 추가 팝업 카드 */}
        <section className="flex w-full flex-col gap-6 rounded-2xl border border-gray-200 bg-white p-6 md:p-8">
          {/* 2-1. 팝업 제목 및 설명 */}
          <header className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="add-holding-title"
                className="text-xl font-bold text-gray-900"
              >
                보유 종목 추가
              </h2>

              <p className="mt-2 break-keep text-sm text-gray-500">
                포트폴리오에 편입할 종목을 검색하고 매수 정보를
                입력하세요.
              </p>
            </div>

            {/* 2-2. 팝업 닫기 버튼 */}
            <button
              type="button"
              onClick={onClose}
              aria-label="팝업 닫기"
              className="shrink-0 rounded-lg p-1 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6L18 18" />
                <path d="M18 6L6 18" />
              </svg>
            </button>
          </header>

          {/* 3. 대상 포트폴리오 정보 */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
            <span className="text-sm font-medium text-gray-500">
              대상 포트폴리오
            </span>

            <span className="break-all text-right text-sm font-semibold text-gray-900">
              {portfolioName} (보유 {holdingCount}종목)
            </span>
          </div>

          {/* 4. 보유 종목 입력 영역 */}
          {/* 기존 HoldingForm 컴포넌트 재사용 */}
          {/* 종목 검색 및 선택 */}
          {/* 보유 수량 및 평균 매입 단가 입력 */}
          {/* 예상 매입 총액 표시 */}
          {/* 취소 및 포트폴리오 추가 버튼 */}
          {isOpen && children}
        </section>
      </div>
    </dialog>
  );
}