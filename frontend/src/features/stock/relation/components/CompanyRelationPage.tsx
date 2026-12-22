"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { useRelationImpact } from "../useRelationImpact";
import { getCompanyRelations } from "../api";

import CompanyRelationGraph from "./CompanyRelationGraph";
import CompanyRelationPanel from "./CompanyRelationPanel";

import type {
  CompanyRelation,
  CompanyRelationResponse,
} from "../types";

// 1. 기업 관계도 페이지 전달 데이터
interface CompanyRelationPageProps {
  stockId: number;
}

// 2. 기업 관계도 전체 화면 관리
export default function CompanyRelationPage({
  stockId,
}: CompanyRelationPageProps) {

  // 2-1. 기업 관계도 조회 데이터
  const [data, setData] =
    useState<CompanyRelationResponse | null>(null);

  // 2-2. 사용자가 선택한 관계 기업
  const [selectedRelation, setSelectedRelation] =
    useState<CompanyRelation | null>(null);

  // 2-3. 데이터 로딩 상태
  const [loading, setLoading] = useState(true);

  // 2-4. 오류 메시지 관리
  const [error, setError] = useState("");

  // 2-5. 조회 실패 시 재시도 관리
  const [retryCount, setRetryCount] = useState(0);

  // 3. 기업 관계도 API 조회
  useEffect(() => {
    const controller = new AbortController();

    const loadRelations = async () => {
      setLoading(true);
      setError("");
      setData(null);
      setSelectedRelation(null);

      try {
        // 3-1. 선택한 종목의 관계도 조회
        const result = await getCompanyRelations(
          stockId,
          controller.signal
        );

        if (controller.signal.aborted) return;

        // 3-2. 전체 관계 데이터 저장
        setData(result);

        // 3-3. 최초 화면에서 고객사 우선 선택
        // 고객사가 없는 경우 첫 번째 관계 기업 선택
        const defaultRelation =
          result.relations.find(
            (item) => item.relationType === "CUSTOMER"
          ) ??
          result.relations[0] ??
          null;

        setSelectedRelation(defaultRelation);

      } catch (error) {
        // 3-4. 화면 이동으로 취소된 요청 제외
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error
            ? error.message
            : "기업 관계도 조회에 실패했습니다."
        );

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadRelations();

    // 3-5. 페이지 이동 시 이전 요청 취소
    return () => {
      controller.abort();
    };
  }, [stockId, retryCount]);

  // 4. 관계 기업 선택 시 상세 패널 변경
  const impact = useRelationImpact(stockId, selectedRelation);

  const handleSelectRelation = (
    relation: CompanyRelation
  ) => {
    setSelectedRelation(relation);
    void impact.request(relation);
  };

  // 5. 기업 관계도 조회 재시도
  const handleRetry = () => {
    setRetryCount((prev) => prev + 1);
  };

  // 6. 데이터 조회 중 화면
  if (loading) {
    return (
      <div
        role="status"
        className="flex min-h-96 flex-col items-center justify-center gap-4"
      >
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

        <p className="text-sm text-gray-500">
          기업 관계도를 불러오고 있습니다.
        </p>
      </div>
    );
  }

  // 7. 데이터 조회 실패 화면
  if (error || !data) {
    return (
      <div className="flex min-h-96 flex-col items-center justify-center gap-5 p-6">

        <p
          role="alert"
          className="text-center text-sm text-red-500"
        >
          {error || "기업 관계 정보를 불러올 수 없습니다."}
        </p>

        <button
          type="button"
          onClick={handleRetry}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          다시 시도
        </button>

        <Link
          href={`/stocks/${stockId}`}
          className="text-sm text-gray-500 hover:text-blue-600"
        >
          종목 상세로 돌아가기
        </Link>
      </div>
    );
  }

  // 8. 중심 기업 및 관계 기업 목록
  const { centerCompany, relations } = data;

  // 9. 기업 관계도 전체 화면 출력
  return (
    <div className="mx-auto max-w-[1440px] space-y-6 p-4 md:p-8">

      {/* 9-1. 이전 종목 상세 화면 이동 */}
      <Link
        href={`/stocks/${stockId}`}
        className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition hover:text-blue-600"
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

        {centerCompany.name} 상세로 돌아가기
      </Link>

      {/* 9-2. 페이지 제목 */}
      <header>
        <h1 className="text-2xl font-bold text-gray-900">
          기업 관계도 상세 분석
        </h1>
      </header>

      {/* 9-3. 관계 그래프 및 상세 패널 배치 */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">

        {/* 좌측 기업 관계도 그래프 */}
        <div className="min-w-0 xl:col-span-8">
          <CompanyRelationGraph
            centerCompany={centerCompany}
            relations={relations}
            selectedRelation={selectedRelation}
            onSelect={handleSelectRelation}
          />
        </div>

        {/* 우측 선택 기업 상세 패널 */}
        <div className="min-w-0 xl:col-span-4">
          {selectedRelation && !impact.relation?.aiImpactSummary?.trim()
            && selectedRelation.verificationStatus === "VERIFIED" && (
            <div className="mb-3 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm">
              {impact.status?.loading ? (
                <p role="status">AI가 공시 자료를 분석하고 있어요…</p>
              ) : (
                <>
                  {impact.status?.error && (
                    <p role="alert" className="mb-2">{impact.status.error}</p>
                  )}
                  <button type="button" className="font-semibold text-blue-700 underline"
                    onClick={() => void impact.request(selectedRelation)}>
                    {impact.status?.error ? "AI 분석 다시 시도" : "AI 분석 보기"}
                  </button>
                </>
              )}
            </div>
          )}
          <CompanyRelationPanel
            centerCompany={centerCompany}
            selectedRelation={impact.relation}
          />
        </div>
      </div>
    </div>
  );
}