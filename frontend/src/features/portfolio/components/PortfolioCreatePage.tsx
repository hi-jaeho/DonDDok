"use client";

import { useRouter } from "next/navigation";
import { createPortfolio } from "../api";
import { useStockSearch } from "@/features/stock/hooks/useStockSearch";
import { useState } from "react";
import Link from "next/link";

import PortfolioBasicForm from "./PortfolioBasicForm";
import HoldingForm from "./HoldingForm";
import HoldingList from "./HoldingList";

import type { PortfolioBasicInfo, Holding, PortfolioCreateRequest, } from "../types";

export default function PortfolioCreatePage() {
    // 페이지 이동 관리
    const router = useRouter();

    // 포트폴리오 생성 요청 중복 방지
    const [isSubmitting, setIsSubmitting] = useState(false);

  // 1. 포트폴리오 기본 정보 관리
  const [basicInfo, setBasicInfo] = useState<PortfolioBasicInfo>({
    portfolioName: "",
    description: "",
    baseCurrency: "KRW",
  });

  // 2. 보유 종목 목록 관리
  const [holdings, setHoldings] = useState<Holding[]>([]);

  // 3. 종목 검색어 관리
  const [keyword, setKeyword] = useState("");

  // 4. 오류 안내 문구 관리
  const [error, setError] = useState("");

    // 4.1 종목 검색 API를 통해 실제 DB 종목 조회
    const searchResult = useStockSearch(keyword.trim());

    // 4.2 검색 결과를 포트폴리오에서 사용하는 데이터 형식으로 변환
    const stocks =
    searchResult?.status === "success"
        ? searchResult.stocks.map((stock) => ({
            stockId: stock.stockId,
            stockName: stock.nameKo?.trim() || stock.name,
            ticker: stock.ticker,
            country: stock.country,
            market: stock.market,
            currency: stock.currency,
        }))
        : undefined;

  // 5. 보유 종목 목록에 추가
  const handleAddHolding = (holding: Holding) => {
    // 동일 종목 중복 등록 방지
    if (holdings.some((item) => item.stockId === holding.stockId)) {
      setError("이미 추가한 종목입니다.");
      return;
    }

    setHoldings((prev) => [...prev, holding]);
    setError("");
  };

  // 6. 보유 종목 목록에서 삭제
  const handleRemoveHolding = (stockId: number) => {
    setHoldings((prev) =>
      prev.filter((holding) => holding.stockId !== stockId)
    );

    setError("");
  };

  // 7. 포트폴리오 생성 요청
  const handleSubmit = async () => {
    // 7.1 중복 요청 방지
    if (isSubmitting) return;

    // 7.2 포트폴리오 이름 필수 입력 확인
    if (!basicInfo.portfolioName.trim()) {
      setError("포트폴리오 이름을 입력해주세요.");
      return;
    }

    // 7.3 보유 종목 최소 1개 이상 등록 여부 확인
    if (holdings.length === 0) {
      setError("보유 종목을 1개 이상 추가해주세요.");
      return;
    }

    // 7.4 백엔드 요청 형식에 맞게 데이터 변환
    const request: PortfolioCreateRequest = {
      portfolioName: basicInfo.portfolioName.trim(),
      description: basicInfo.description.trim(),
      baseCurrency: basicInfo.baseCurrency,

      holdings: holdings.map((holding) => ({
        stockId: holding.stockId,
        quantity: holding.quantity,
        avgBuyPrice: holding.avgBuyPrice,
      })),
    };

    // 7.5 포트폴리오 생성 API 호출
    try {
      setIsSubmitting(true);
      setError("");

      await createPortfolio(request);

      // 7.6 등록 성공 시 포트폴리오 조회 화면으로 이동
      router.replace("/portfolio");

    } catch (error) {
      // 7.7 등록 실패 시 오류 메시지 표시
      setError(
        error instanceof Error
          ? error.message
          : "포트폴리오 등록에 실패했습니다."
      );

      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 p-6 md:p-8">
      {/* 1. 페이지 제목 및 이전 화면 이동 */}
      <div>
        <Link
          href="/portfolio"
          className="text-sm text-gray-500 transition hover:text-blue-600"
        >
          ← 포트폴리오로 돌아가기
        </Link>

        <h1 className="mt-4 text-2xl font-bold text-gray-900">
          새 포트폴리오 등록
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          포트폴리오 이름과 기준 통화를 설정하고 초기 보유 종목을 추가하세요.
        </p>
      </div>

      {/* 2. 포트폴리오 기본 정보 입력 */}
      <PortfolioBasicForm
        value={basicInfo}
        onChange={(value) => {
          setBasicInfo(value);
          setError("");
        }}
      />

      {/* 3. 보유 종목 검색 및 입력 */}
      {/* TODO: 현재가 API 연동 후 currentPrice 전달 */}
      <HoldingForm
        stocks={stocks}
        searchLoading={!!keyword.trim() && !searchResult}
        searchError={searchResult?.status === "error"}
        holdings={holdings}
        keyword={keyword}
        onKeywordChange={setKeyword}
        onAdd={handleAddHolding}
        />

      {/* 4. 추가한 보유 종목 목록 */}
      <HoldingList
        holdings={holdings}
        onRemove={handleRemoveHolding}
      />

      {/* 5. 포트폴리오 등록 안내 */}
      <div className="rounded-xl border border-blue-100 bg-blue-50 p-5">
        <p className="text-sm font-semibold text-blue-700">
          포트폴리오 등록 안내
        </p>

        <p className="mt-2 text-sm leading-6 text-blue-600">
          포트폴리오를 등록하면 보유 종목을 기반으로 맞춤형
          데일리 리포트와 오디오 리포트를 받을 수 있습니다.
        </p>
      </div>

      {/* 6. 오류 안내 문구 */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3"
        >
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* 7. 취소 및 포트폴리오 생성 버튼 */}
      <div className="flex items-center justify-end gap-3 border-t border-gray-200 pt-6">
        <Link
          href="/portfolio"
          className="rounded-lg border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
        >
          취소
        </Link>

        <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
            {isSubmitting ? "등록 중..." : "포트폴리오 생성 완료"}
        </button>
      </div>
    </div>
  );
}