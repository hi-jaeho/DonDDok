"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { getCompanyRelations } from "../api";
import CompanyRelationGraph from "./CompanyRelationGraph";

import type {
  CompanyRelation,
  CompanyRelationResponse,
} from "../types";

// 1. 기업 관계도 미리보기 전달 데이터
interface CompanyRelationPreviewProps {
  stockId: number;
}

// 2. 종목 상세 화면용 기업 관계도 미리보기
export default function CompanyRelationPreview({
  stockId,
}: CompanyRelationPreviewProps) {

  // 2-1. 관계도 데이터 관리
  const [data, setData] =
    useState<CompanyRelationResponse | null>(null);

  // 2-2. 선택 기업 관리
  const [selectedRelation, setSelectedRelation] =
    useState<CompanyRelation | null>(null);

  // 2-3. 로딩 및 오류 상태 관리
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // 3. 기업 관계도 API 조회
  useEffect(() => {
    const controller = new AbortController();

    const loadRelations = async () => {
      setLoading(true);
      setError(false);
      setData(null);
      setSelectedRelation(null);

      try {
        const result = await getCompanyRelations(
          stockId,
          controller.signal
        );

        if (controller.signal.aborted) return;

        setData(result);

      } catch {
        if (!controller.signal.aborted) {
          setError(true);
        }

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadRelations();

    return () => {
      controller.abort();
    };
  }, [stockId]);

  // 4. 기업 관계도 미리보기 화면
  return (
    <section className="min-w-0 rounded-[14px] border border-border bg-surface p-5 sm:p-6 lg:col-span-7">

      {/* 4-1. 제목 및 추정 관계 안내 */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">
          기업 관계 그래프
        </h2>

        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
          추정 관계 구분 표시
        </span>
      </div>

      {/* 4-2. 관계 데이터 조회 상태 */}
      {loading ? (
        <div className="flex min-h-48 items-center justify-center">
          <p className="text-sm text-gray-500">
            기업 관계도를 불러오고 있습니다.
          </p>
        </div>
      ) : error ? (
        <div className="flex min-h-48 items-center justify-center">
          <p className="text-sm text-gray-500">
            기업 관계 정보를 불러올 수 없습니다.
          </p>
        </div>
      ) : data && data.relations.length > 0 ? (

        // 4-3. 기존 기업 관계도 그래프 재사용
        <CompanyRelationGraph
          centerCompany={data.centerCompany}
          relations={data.relations}
          selectedRelation={selectedRelation}
          onSelect={setSelectedRelation}
          preview
        />

      ) : (
        <div className="flex min-h-48 items-center justify-center">
          <p className="text-sm text-gray-500">
            등록된 기업 관계 정보가 없습니다.
          </p>
        </div>
      )}

      {/* 4-4. 탐색 깊이 안내 및 상세 페이지 이동 */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">

        <p className="text-xs text-gray-500">
          탐색 깊이 1단계 · 공급/판매/지분 관계 구분
        </p>

        <Link
          href={`/stocks/${stockId}/relations`}
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800"
        >
          상세 보기
          <span aria-hidden="true">→</span>
        </Link>

      </div>
    </section>
  );
}