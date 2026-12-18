"use client";
import EditHoldingModal from "./EditHoldingModal";
import { useEffect, useState, type ComponentProps } from "react";
import Link from "next/link";

import PortfolioSummary from "./PortfolioSummary";
import PortfolioHoldingTable from "./PortfolioHoldingTable";
import PortfolioChart from "./PortfolioChart";
import AddHoldingModal from "./AddHoldingModal";
import HoldingForm from "./HoldingForm";

import type { Holding } from "../types";

// 1. 포트폴리오 조회 화면 데이터 타입
type PortfolioView = {
  portfolioName: string;
  summary: ComponentProps<typeof PortfolioSummary>;
  chart: Pick<ComponentProps<typeof PortfolioChart>, "stockWeights">;
  holdings: ComponentProps<typeof PortfolioHoldingTable>["holdings"];
};

// 2. 개발용 포트폴리오 조회 화면 기본값
// TODO: 포트폴리오 조회 API 연동 완료 후 삭제
const previewPortfolio: PortfolioView = {
  portfolioName: "내 포트폴리오",

  summary: {
    baseCurrency: "KRW",
    totalInvestment: null,
    totalEvaluation: null,
    totalProfitLoss: null,
    totalReturnRate: null,
    dailyChange: null,
    dailyChangeRate: null,
  },

  chart: {
    stockWeights: [],
  },

  holdings: [],
};

// 3. 포트폴리오 등록 여부에 따른 화면 관리
export default function PortfolioPage() {
  // 개발용 조회 화면 미리보기 여부
  const [preview, setPreview] = useState(false);

  // TODO [포트폴리오 조회 API 연동]
  // 1. 로그인한 사용자의 포트폴리오 조회
  // 2. GET /api/v1/portfolios/me 요청
  // 3. 조회 결과를 portfolio 상태에 저장
  // 4. hasPortfolio 값에 따라 등록 여부 확인
  // 5. 등록된 경우 RegisteredPortfolio 화면 표시
  // 6. 미등록인 경우 EmptyPortfolio 화면 표시
  // 7. 보유 종목이 0개여도 기존 포트폴리오는 유지
  // 8. 로딩, 로그인 필요, 조회 실패 상태 처리

  // 4. 개발 환경에서만 조회 화면 미리보기 허용
  // TODO: 실제 API 연동 완료 후 미리보기 관련 코드 삭제
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;

    const updatePreview = () => {
      setPreview(window.location.hash === "#pf02");
    };

    updatePreview();

    window.addEventListener("hashchange", updatePreview);

    return () => {
      window.removeEventListener("hashchange", updatePreview);
    };
  }, []);

  // 5. 개발용 포트폴리오 조회 화면
  // TODO: API 연동 후 실제 포트폴리오 조회 결과로 교체
  if (preview) {
    return (
      <RegisteredPortfolio
        portfolio={previewPortfolio}
        preview
      />
    );
  }

  // 6. 포트폴리오 미등록 화면
  return <EmptyPortfolio />;
}

// 7. 포트폴리오 등록 완료 사용자 화면
function RegisteredPortfolio({
  portfolio,
  preview = false,
}: {
  portfolio: PortfolioView;
  preview?: boolean;
}) {
  // 7-1. 보유 종목 추가 팝업 열림 여부
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // 7-2. 종목 검색어 관리
  const [keyword, setKeyword] = useState("");

  // 7-3. 기능 연동 전 안내 문구 관리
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

  // TODO [보유 종목 검색 API 연동]
  // 1. 사용자가 입력한 keyword를 서버에 전달
  // 2. GET /api/v1/portfolios/me/searchable-stocks 요청
  // 3. 기존 보유 종목이 제외된 검색 결과 전달받기
  // 4. HoldingForm의 stocks 속성으로 검색 결과 전달
  // 5. 검색 중 로딩 및 검색 실패 상태 처리

  // TODO [현재가 API 연동]
  // 1. 팀원과 협의한 공통 현재가 API 사용
  // 2. 검색 결과의 현재가 및 등락률 표시
  // 3. 선택한 종목의 현재가를 평균 매입 단가에 적용

  // 8. 보유 종목 추가 팝업 열기
  const handleOpenAddModal = () => {
    setKeyword("");
    setNotice("");
    setAddError("");
    setIsAddModalOpen(true);
  };

  // 9. 보유 종목 추가 팝업 닫기
  const handleCloseAddModal = () => {
    setIsAddModalOpen(false);
    setKeyword("");
    setAddError("");
  };

  // 10. 보유 종목 추가 요청
  const handleAddHolding = (holding: Holding) => {
    // 기존 보유 종목 중복 등록 확인
    const isDuplicate = portfolio.holdings.some(
      (item) => item.stockId === holding.stockId
    );

    if (isDuplicate) {
      setAddError("이미 등록된 보유 종목입니다.");
      return;
    }

    // TODO [보유 종목 추가 API 연동]
    // 1. POST /api/v1/portfolios/me/holdings 요청
    // 2. stockId, quantity, avgBuyPrice만 서버에 전달
    // 3. 서버에서 기존 보유 종목 중복 여부 재확인
    // 4. 등록 성공 시 팝업 닫기
    // 5. 포트폴리오 및 자산 분석 데이터 재조회
    // 6. 등록 실패 시 오류 메시지 표시 및 입력값 유지
    // 7. 저장 중 중복 클릭 방지
    // 8. 아래 임시 안내 문구 삭제

    setAddError("보유 종목 추가 API 연동 예정입니다.");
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
		const holding = portfolio.holdings.find(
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

	// 14. 보유 종목 수정 저장
	const handleSaveHolding = () => {
		// TODO [보유 종목 수정 API 연동]
		// holdingId, quantity, avgBuyPrice를 매개변수로 전달받기
		// PATCH /api/v1/portfolios/me/holdings/{holdingId} 요청
		// 수정 성공 시 팝업 닫기 및 포트폴리오 재조회
		// 수정 실패 시 서버 오류 메시지 표시

		setEditError("보유 종목 수정 API 연동 예정입니다.");
	};

	// 15. 보유 종목 삭제 확정
	const handleConfirmDelete = () => {
		// TODO [보유 종목 삭제 API 연동]
		// holdingId를 매개변수로 전달받기
		// DELETE /api/v1/portfolios/me/holdings/{holdingId} 요청
		// 삭제 성공 시 팝업 닫기 및 포트폴리오 재조회
		// 마지막 종목 삭제 시 리포트 생성 제한 안내
		// 삭제 실패 시 서버 오류 메시지 표시

		setEditError("보유 종목 삭제 API 연동 예정입니다.");
	};

  return (
    <div className="mx-auto max-w-[1200px] space-y-8 p-4 md:p-8">
      {/* 1. 개발용 미리보기 안내 */}
      {/* TODO: 실제 API 연동 완료 후 제거 */}
      {preview && (
        <div className="flex flex-wrap justify-between gap-2 rounded-lg bg-blue-50 p-4 text-sm text-blue-800">
          <span>
            개발용 미리보기 · 실제 자산 정보는 표시되지 않습니다.
          </span>

          <Link
            href="/portfolio"
            onClick={() => {
              window.location.hash = "";
            }}
            className="underline"
          >
            등록 안내로 돌아가기
          </Link>
        </div>
      )}

      {/* 2. 포트폴리오 제목 및 보유 종목 추가 버튼 */}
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

      {/* 3. 기능 연동 전 임시 안내 문구 */}
      {/* TODO: 수정 및 삭제 기능 연동 완료 후 제거 */}
      {notice && (
        <p
          role="status"
          className="rounded-lg bg-blue-50 p-4 text-sm text-blue-800"
        >
          {notice}
        </p>
      )}

      {/* 4. 전체 자산 요약 정보 */}
      <PortfolioSummary {...portfolio.summary} />

      {/* 5. 종목별 투자 비중 도넛 차트 */}
      <PortfolioChart
        stockWeights={portfolio.chart.stockWeights}
        baseCurrency={portfolio.summary.baseCurrency}
      />

      {/* 6. 보유 종목 상세 목록 */}
      <PortfolioHoldingTable
        holdings={portfolio.holdings}
        onEdit={handleEditHolding}
        onDelete={handleDeleteHolding}
      />

      {/* 7. 보유 종목 추가 팝업 */}
      <AddHoldingModal
        isOpen={isAddModalOpen}
        portfolioName={portfolio.portfolioName}
        holdingCount={portfolio.holdings.length}
        onClose={handleCloseAddModal}
      >
        {/* 종목 검색 및 매입 정보 입력 */}
        {/* TODO: API 연동 후 stocks 및 시세 정보 전달 */}
        <HoldingForm
          mode="add"
          holdings={portfolio.holdings}
          keyword={keyword}
          onKeywordChange={(value) => {
            setKeyword(value);
            setAddError("");
          }}
          onAdd={handleAddHolding}
          onCancel={handleCloseAddModal}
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
					serverError={editError}
				/>
			)}
    </div>
  );
}

// 13. 포트폴리오 미등록 사용자 화면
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
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 text-blue-600">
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
            <path d="M22 12h-5a2 2 0 0 0 0 4h5" />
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
      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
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
            보유 종목을 등록하면 매일 장 마감 후 내 보유 종목 중심의
            AI 요약과 오디오 리포트가 생성됩니다.
          </p>
        </article>
      </section>
    </div>
  );
}