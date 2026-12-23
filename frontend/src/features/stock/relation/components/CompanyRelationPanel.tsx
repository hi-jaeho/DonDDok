import type {
  CenterCompany,
  CompanyRelation,
  RelationType,
} from "../types";

// 1. 기업 관계 상세 패널 전달 데이터
interface CompanyRelationPanelProps {
  centerCompany: CenterCompany;
  selectedRelation: CompanyRelation | null;
}

// 2. 관계 유형별 표시 정보
const RELATION_CONFIG: Record<
  RelationType,
  {
    title: string;
    description: string;
    badge: string;
    color: string;
  }
> = {
  SHAREHOLDER: {
    title: "지분 관계",
    description: "주요 주주",
    badge: "주주",
    color: "bg-blue-50 text-blue-700",
  },
  INVESTMENT: {
    title: "출자 · 계열 관계",
    description: "출자 관계",
    badge: "출자 기업",
    color: "bg-indigo-50 text-indigo-700",
  },
  SUPPLIER: {
    title: "공급 관계",
    description: "공급 관계 (공급사)",
    badge: "공급사",
    color: "bg-slate-100 text-slate-700",
  },
  CUSTOMER: {
    title: "판매 관계",
    description: "판매 관계 (고객사)",
    badge: "고객사",
    color: "bg-green-50 text-green-700",
  },
};

// 3. 지분율 및 매출 비중 표시 형식
function formatRatio(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return "미공개";
  }

  return `${value.toLocaleString("ko-KR", {
    maximumFractionDigits: 4,
  })}%`;
}

// 4. 기업 관계 상세 패널
export default function CompanyRelationPanel({
  centerCompany,
  selectedRelation,
}: CompanyRelationPanelProps) {

  // 4-1. 선택된 기업이 없는 경우
  if (!selectedRelation) {
    return (
      <aside className="flex min-h-80 items-center justify-center rounded-2xl border border-gray-200 bg-white p-6">
        <p className="text-center text-sm leading-6 text-gray-500">
          관계도에서 기업을 선택하면
          <br />
          상세 정보를 확인할 수 있습니다.
        </p>
      </aside>
    );
  }

  // 4-2. 선택 기업 정보
  const {
    relatedCompanyName,
    relationType,
    verificationStatus,
    tradeItems,
    ownershipRatio,
    revenueRatio,
    aiImpactSummary,
    sourceProvider,
    sourceUrl,
    evidenceText,
    referenceDate,
  } = selectedRelation;

  const config = RELATION_CONFIG[relationType];

  // 4-3. 실제 관계 및 추정 관계 구분
  const isEstimated = verificationStatus === "ESTIMATED";

  // 4-4. 지분 및 출자 관계 여부
  const isOwnership =
    relationType === "SHAREHOLDER" ||
    relationType === "INVESTMENT";
            // 4-4-1. AI 거래 의존도 등급 추출
            const dependencyMatch = aiImpactSummary?.match(
                /^\[AI 추정 (높음|보통|낮음)\]\s*/
            );

            const dependencyLevel = dependencyMatch?.[1] ?? null;

            // 4-4-2. AI 영향 분석에서 의존도 등급 문구 제거
            const impactSummary = aiImpactSummary
                ?.replace(/^\[AI 추정 (높음|보통|낮음)\]\s*/, "")
                .trim();

            // 4-4-3. 거래 의존도별 표시 색상
            const dependencyColor =
                dependencyLevel === "높음"
                ? "text-red-600"
                : dependencyLevel === "보통"
                    ? "text-amber-600"
                    : dependencyLevel === "낮음"
                    ? "text-blue-600"
                    : "text-gray-900";
  // 4-5. 기업 간 관계 방향 설정
  const isIncoming =
    relationType === "SHAREHOLDER" ||
    relationType === "SUPPLIER";

  const fromCompany = isIncoming
    ? relatedCompanyName
    : centerCompany.name;

  const toCompany = isIncoming
    ? centerCompany.name
    : relatedCompanyName;

  return (
    <aside
      className="min-w-0 space-y-6 rounded-2xl border border-gray-200 bg-white p-6"
      aria-live="polite"
    >

      {/* 5. 선택된 기업 관계 제목 */}
      <div>
        <div className="flex flex-wrap items-center gap-2">

          <h2 className="text-sm font-semibold text-gray-600">
            선택된 관계 · {config.title}
          </h2>

          {/* 실제 및 추정 상태 표시 */}
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              isEstimated
                ? "bg-amber-50 text-amber-700"
                : "bg-blue-50 text-blue-700"
            }`}
          >
            {isEstimated ? "추정" : "실제"}
          </span>
        </div>

        {/* 기업 간 관계 방향 */}
        <h3 className="mt-4 flex flex-wrap items-center gap-2 break-words text-xl font-bold text-gray-900">
          <span>{fromCompany}</span>

          <span className="text-gray-400">
            →
          </span>

          <span>{toCompany}</span>
        </h3>

        {/* 관계 기업 분류 */}
        <span
          className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${config.color}`}
        >
          {config.badge}
        </span>
      </div>

      {/* 6. 주요 거래 정보 */}
      <div className="space-y-5 border-t border-gray-100 pt-5">

        {/* 6-1. 주요 거래 품목 */}
        <div>
          <h4 className="text-sm font-medium text-gray-500">
            주요 거래 품목
          </h4>

          <p className="mt-2 break-words text-sm font-semibold text-gray-900">
            {isOwnership
              ? "해당 없음"
              : tradeItems?.trim() || "미공개"}
          </p>
        </div>

        {/* 6-2. 관계 유형 */}
        <div>
          <h4 className="text-sm font-medium text-gray-500">
            관계 유형
          </h4>

          <p className="mt-2 text-sm font-semibold text-gray-900">
            {config.description}
          </p>
        </div>
      </div>

        {/* 7. 기업 관계 주요 수치 */}
        <div className="grid grid-cols-2 gap-3">

            {/* 7-1. 지분율 또는 매출 비중 */}
            <div className="rounded-xl bg-gray-50 p-4">
            <p className="text-xs font-medium text-gray-500">
                {isOwnership ? "지분율" : "매출 비중"}
            </p>

            <p className="mt-2 text-lg font-bold text-gray-900">
                {isOwnership
                ? formatRatio(ownershipRatio)
                : formatRatio(revenueRatio)}
            </p>
            </div>

            {/* 7-2. 거래 의존도 */}
            <div className="rounded-xl bg-gray-50 p-4">
            <p className="text-xs font-medium text-gray-500">
                거래 의존도
            </p>

            {isOwnership ? (
                <p className="mt-2 text-lg font-bold text-gray-900">
                해당 없음
                </p>
            ) : dependencyLevel ? (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className={`text-lg font-bold ${dependencyColor}`}>
                    {dependencyLevel}
                </span>

                <span className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-semibold text-indigo-700">
                    AI 추정
                </span>
                </div>
            ) : (
                <p className="mt-2 text-lg font-bold text-gray-900">
                미공개
                </p>
            )}
            </div>
        </div>

      {/* 7-3. AI 거래 의존도 추정 안내 */}
      {!isOwnership && dependencyLevel && (
        <p className="break-keep text-xs leading-6 text-gray-500">
          ⓘ 거래 의존도는 AI가 공개 자료를 바탕으로 추정한
          결과로, 실제 의존도와 다를 수 있습니다.
        </p>
      )}
      {/* 8. AI 거래 영향 요약 */}
      <section className="rounded-xl border border-blue-100 bg-blue-50 p-5">

        <div className="flex items-center gap-2">

          {/* AI 아이콘 */}
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-blue-600"
            aria-hidden="true"
          >
            <path d="M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" />
            <path d="M19 2v4M17 4h4" />
          </svg>

          <h4 className="text-sm font-bold text-blue-800">
            AI 거래 영향 요약
          </h4>
        </div>

        {/* TODO: AI 기업 관계 영향 분석 결과 연동 */}
        <p className="mt-3 break-keep text-sm leading-7 text-blue-900">
          {impactSummary ||
            "현재 제공되는 AI 분석 정보가 없습니다."}
        </p>
      </section>

      {/* 9. 기업 관계 데이터 출처 */}
      <section className="space-y-3 border-t border-gray-100 pt-5">

        <h4 className="text-sm font-semibold text-gray-900">
          관계 정보 출처
        </h4>

        {/* 9-1. 공시 확인 근거 */}
        {evidenceText && (
          <p className="break-keep text-xs leading-6 text-gray-500">
            {evidenceText}
          </p>
        )}

        {/* 9-2. 데이터 기준일 */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-gray-500">
            기준일
          </span>

          <span className="text-xs font-medium text-gray-700">
            {referenceDate}
          </span>
        </div>

        {/* 9-3. 공시 원문 이동 */}
        {sourceUrl && /^https?:\/\//i.test(sourceUrl) && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
          >
            {sourceProvider} 원문 보기

            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <path d="M15 3h6v6" />
              <path d="M10 14L21 3" />
            </svg>
          </a>
        )}
      </section>
    </aside>
  );
}