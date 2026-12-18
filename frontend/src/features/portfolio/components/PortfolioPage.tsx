"use client";

import { useEffect, useState, type ComponentProps } from "react";
import Link from "next/link";

import PortfolioSummary from "./PortfolioSummary";
import PortfolioHoldingTable from "./PortfolioHoldingTable";
import PortfolioChart from "./PortfolioChart";

// 1. 포트폴리오 조회 화면 데이터 타입
// 각 컴포넌트에서 정의한 데이터 타입 재사용
type PortfolioView = {
  portfolioName: string;
  summary: ComponentProps<typeof PortfolioSummary>;
  chart: Pick<ComponentProps<typeof PortfolioChart>, "stockWeights">;
  holdings: ComponentProps<typeof PortfolioHoldingTable>["holdings"];
};

// 2. 개발용 포트폴리오 조회 화면 기본값
// 실제 종목 및 자산 데이터는 API 연동 후 전달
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
  // 5. 포트폴리오가 존재하면 RegisteredPortfolio 화면 표시
  // 6. 포트폴리오가 없으면 EmptyPortfolio 화면 표시
  // 7. 보유 종목이 0개여도 기존 포트폴리오는 유지
  // 8. 로딩, 로그인 필요, 조회 실패 상태 처리

  // 4. 개발 환경에서만 조회 화면 미리보기 허용
  // TODO: 실제 API 연동 완료 후 해당 useEffect 및 preview 상태 삭제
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
  // 기능 연동 전 안내 문구 관리
  const [notice, setNotice] = useState("");

  // 7-1. 보유 종목 추가
  const handleAddHolding = () => {
    // TODO [보유 종목 추가 기능 연동]
    // 보유 종목 추가 화면 연결
    // 추가 가능한 종목 검색 API 연결
    // POST /api/v1/portfolios/me/holdings 요청
    // 추가 완료 후 포트폴리오 재조회

    setNotice("보유 종목 추가 기능은 연결 예정입니다.");
  };

  // 7-2. 보유 종목 수정
  const handleEditHolding = (
    holding: PortfolioView["holdings"][number]
  ) => {
    // TODO [보유 종목 수정 기능 연동]
    // 선택한 보유 종목의 기존 수량 및 평균 매입가 표시
    // 보유 종목 수정 화면 연결
    // PATCH /api/v1/portfolios/me/holdings/{holdingId} 요청
    // 수정 완료 후 포트폴리오 재조회

    setNotice(`${holding.stockName} 수정 기능은 연결 예정입니다.`);
  };

  // 7-3. 보유 종목 삭제
  const handleDeleteHolding = (holdingId: number) => {
    // TODO [보유 종목 삭제 기능 연동]
    // 삭제 확인 팝업 표시
    // 사용자가 삭제를 확인한 경우에만 삭제 요청
    // DELETE /api/v1/portfolios/me/holdings/{holdingId} 요청
    // 삭제 완료 후 포트폴리오 재조회
    // 마지막 종목 삭제 시 리포트 생성 제한 안내

    if (holdingId <= 0) {
      setNotice("보유 종목 정보를 확인할 수 없습니다.");
      return;
    }

    setNotice("보유 종목 삭제 기능은 연결 예정입니다.");
  };

  return (
    <div className="mx-auto max-w-[1200px] space-y-8 p-4 md:p-8">
      {/* 개발용 미리보기 안내 */}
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

      {/* 7-4. 포트폴리오 제목 및 보유 종목 추가 버튼 */}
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
          onClick={handleAddHolding}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          <span className="text-lg" aria-hidden="true">
            +
          </span>

          보유 종목 추가
        </button>
      </header>

      {/* 7-5. 기능 연동 전 임시 안내 문구 */}
      {/* TODO: 보유 종목 관리 기능 연동 완료 후 제거 */}
      {notice && (
        <p
          role="status"
          className="rounded-lg bg-blue-50 p-4 text-sm text-blue-800"
        >
          {notice}
        </p>
      )}

      {/* 7-6. 전체 자산 요약 정보 */}
      {/* 총 평가 금액, 총 평가 손익, 일간 변동 */}
      <PortfolioSummary {...portfolio.summary} />

      {/* 7-7. 종목별 투자 비중 도넛 차트 */}
      <PortfolioChart
        stockWeights={portfolio.chart.stockWeights}
        baseCurrency={portfolio.summary.baseCurrency}
      />

      {/* 7-8. 보유 종목 상세 목록 */}
      <PortfolioHoldingTable
        holdings={portfolio.holdings}
        onEdit={handleEditHolding}
        onDelete={handleDeleteHolding}
      />
    </div>
  );
}

// 8. 포트폴리오 미등록 사용자 화면
function EmptyPortfolio() {
  return (
    <div className="mx-auto max-w-[1200px] space-y-8 p-4 md:p-8">
      {/* 8-1. 페이지 제목 및 설명 */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          포트폴리오 관리
        </h1>

        <p className="mt-2 break-keep text-sm text-gray-500">
          보유 종목을 등록해 자산 비중, 평가 손익, 맞춤형 AI 리포트를
          한눈에 관리하세요.
        </p>
      </div>

      {/* 8-2. 포트폴리오 미등록 안내 */}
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

        {/* 미등록 안내 문구 */}
        <h2 className="mt-6 break-keep text-xl font-bold text-gray-900">
          아직 등록된 포트폴리오가 없습니다
        </h2>

        <p className="mt-4 max-w-2xl break-keep text-sm leading-7 text-gray-500">
          첫 포트폴리오를 등록하면 종목별 평가 손익과 투자 비중 분석은 물론,
          <br className="hidden md:block" />
          내 보유 종목에 맞춘 데일리·오디오 리포트를 매일 받아볼 수 있습니다.
        </p>

        {/* 8-3. 포트폴리오 등록 화면 이동 */}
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

      {/* 8-4. 포트폴리오 주요 기능 안내 */}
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