"use client";

import { useId } from "react";

import type {
  CenterCompany,
  CompanyRelation,
  RelationType,
} from "../types";

// 1. 기업 관계도 그래프 전달 데이터
interface CompanyRelationGraphProps {
  centerCompany: CenterCompany;
  relations: CompanyRelation[];
  selectedRelation: CompanyRelation | null;
  onSelect: (relation: CompanyRelation) => void;
  preview?: boolean; // 종목 상세 화면 미리보기 여부
}

// 2. 그래프 좌표 타입
interface Position {
  x: number;
  y: number;
}

// 3. 중심 기업 위치
const CENTER = {
  x: 340,
  y: 270,
};

// 4. 관계 유형별 색상 및 명칭
const RELATION_CONFIG = {
  SHAREHOLDER: {
    label: "지분 관계",
    color: "#2563EB",
  },
  INVESTMENT: {
    label: "출자 · 계열",
    color: "#2563EB",
  },
  SUPPLIER: {
    label: "공급 관계",
    color: "#64748B",
  },
  CUSTOMER: {
    label: "판매 관계",
    color: "#16A34A",
  },
};

// 5. 추정 관계 색상
const ESTIMATED_COLOR = "#D97706";

// 6. 관계 유형별 기업 위치 계산
function getPosition(
  type: RelationType,
  index: number,
  count: number
): Position {
  switch (type) {
    // 주요 주주: 상단
    case "SHAREHOLDER":
      return {
        x: count === 1 ? 340 : index === 0 ? 220 : 460,
        y: 54,
      };

    // 출자 기업: 하단
    case "INVESTMENT":
      return {
        x: count === 1 ? 340 : index === 0 ? 220 : 460,
        y: 486,
      };

    // 공급사: 좌측
    case "SUPPLIER":
      return {
        x: 94,
        y: count === 1 ? 270 : index === 0 ? 205 : 335,
      };

    // 고객사: 우측
    case "CUSTOMER":
      return {
        x: 586,
        y: count === 1 ? 270 : index === 0 ? 205 : 335,
      };
  }
}

// 7. 기업별 보조 설명 생성
function getDescription(relation: CompanyRelation): string {
  const estimated =
    relation.verificationStatus === "ESTIMATED";

  const suffix = estimated ? " (추정)" : "";

  switch (relation.relationType) {
    case "SHAREHOLDER":
      return relation.ownershipRatio !== null
        ? `주요 주주 · ${relation.ownershipRatio}%${suffix}`
        : `주요 주주${suffix}`;

    case "INVESTMENT":
      return relation.ownershipRatio !== null
        ? `출자 지분 ${relation.ownershipRatio}%${suffix}`
        : `출자 기업${suffix}`;

    case "SUPPLIER":
      return (relation.tradeItems || "공급사") + suffix;

    case "CUSTOMER":
      return (relation.tradeItems || "주요 고객사") + suffix;
  }
}

// 8. 중심 기업과 관계 기업 사이의 연결선 좌표 계산
function getLinePosition(position: Position) {
  const dx = position.x - CENTER.x;
  const dy = position.y - CENTER.y;

  const distance = Math.hypot(dx, dy);

  const unitX = dx / distance;
  const unitY = dy / distance;

  // 중심 기업 원의 반지름
  const centerRadius = 66;

  // 관계 기업 카드의 경계까지 거리 계산
  const cardDistance = Math.min(
    78 / Math.abs(unitX),
    32 / Math.abs(unitY)
  );

  return {
    centerX: CENTER.x + unitX * centerRadius,
    centerY: CENTER.y + unitY * centerRadius,
    nodeX: position.x - unitX * (cardDistance + 4),
    nodeY: position.y - unitY * (cardDistance + 4),
  };
}

// 9. 기업 관계도 그래프
export default function CompanyRelationGraph({

  centerCompany,
  relations,
  selectedRelation,
  onSelect,
  preview = false,
}: CompanyRelationGraphProps) {

    // 그래프별 화살표 ID 중복 방지
    const graphId = useId().replace(/:/g, "");


  // 9-1. 관계 유형별 기업 분류
  const relationTypes: RelationType[] = [
    "SHAREHOLDER",
    "INVESTMENT",
    "SUPPLIER",
    "CUSTOMER",
  ];

  // 9-2. 관계 유형별 최대 2개 기업 배치
  const nodes = relationTypes.flatMap((type) => {
    const group = relations
      .filter((item) => item.relationType === type)
      .slice(0, 2);

    return group.map((relation, index) => ({
      relation,
      position: getPosition(type, index, group.length),
    }));
  });

  return (
    <section className={
        preview
            ? "min-w-0"
            : "min-w-0 rounded-2xl border border-gray-200 bg-white p-5"
        }
    >


      {/* 10. 기업 관계도 제목 */}
      <h2 className="mb-5 text-lg font-bold text-gray-900">
        {centerCompany.name} 기업 관계도
      </h2>

      {/* 11. 관계 데이터가 없는 경우 */}
      {nodes.length === 0 ? (
        <div className="flex min-h-80 items-center justify-center">
          <p className="text-sm text-gray-500">
            현재 등록된 기업 관계 정보가 없습니다.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">

          {/* 12. 방사형 기업 관계 그래프 */}
          <svg
            viewBox="0 0 680 540"
            className={
                preview
                    ? "mx-auto h-auto w-full max-w-[600px]"
                    : "h-auto min-w-[600px] w-full"
            }
            role="group"
            aria-label={`${centerCompany.name} 기업 관계도`}
          >

            {/* 13. 관계 방향 화살표 정의 */}
            <defs>
              {[
                "#2563EB",
                "#64748B",
                "#16A34A",
                ESTIMATED_COLOR,
              ].map((color) => (
                <marker
                  key={color}
                  id={`${graphId}-arrow-${color.slice(1)}`}
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path
                    d="M 0 0 L 10 5 L 0 10 Z"
                    fill={color}
                  />
                </marker>
              ))}
            </defs>

            {/* 14. 기업 간 연결선 및 관계 유형 표시 */}
            {nodes.map(({ relation, position }) => {
              const config =
                RELATION_CONFIG[relation.relationType];

              const isEstimated =
                relation.verificationStatus === "ESTIMATED";

              const isSelected =
                selectedRelation?.relationId ===
                relation.relationId;

              const color = isEstimated
                ? ESTIMATED_COLOR
                : config.color;

              const line = getLinePosition(position);

              // 주주와 공급사는 중심 기업 방향
              const isIncoming =
                relation.relationType === "SHAREHOLDER" ||
                relation.relationType === "SUPPLIER";

              const x1 = isIncoming
                ? line.nodeX
                : line.centerX;

              const y1 = isIncoming
                ? line.nodeY
                : line.centerY;

              const x2 = isIncoming
                ? line.centerX
                : line.nodeX;

              const y2 = isIncoming
                ? line.centerY
                : line.nodeY;

              // 연결선 중앙의 관계 유형 표시 위치
              const labelX = (x1 + x2) / 2;
              const labelY = (y1 + y2) / 2;

              return (
                <g key={relation.relationId}>

                  {/* 기업 간 방향 표시 */}
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={color}
                    strokeWidth={isSelected ? 3 : 2}
                    strokeDasharray={
                      isEstimated ? "6 4" : undefined
                    }
                    markerEnd={
                      `url(#${graphId}-arrow-${color.slice(1)})`
                    }
                  />

                  {/* 관계 유형 배경 */}
                  <rect
                    x={labelX - 35}
                    y={labelY - 11}
                    width="70"
                    height="22"
                    rx="7"
                    fill="white"
                  />

                  {/* 관계 유형 명칭 */}
                  <text
                    x={labelX}
                    y={labelY + 4}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    fill={color}
                  >
                    {config.label}
                  </text>
                </g>
              );
            })}

            {/* 15. 중심 기업 표시 */}
            <circle
              cx={CENTER.x}
              cy={CENTER.y}
              r="65"
              fill="#2563EB"
              stroke="#DBEAFE"
              strokeWidth="6"
            />

            <foreignObject
              x={CENTER.x - 58}
              y={CENTER.y - 38}
              width="116"
              height="76"
            >
              <div className="flex h-full flex-col items-center justify-center text-center text-white">
                <p className="line-clamp-2 break-words text-base font-bold">
                  {centerCompany.name}
                </p>

                <p className="mt-1 text-xs text-blue-100">
                  ({centerCompany.ticker})
                </p>
              </div>
            </foreignObject>

            {/* 16. 관계 기업 카드 표시 */}
            {nodes.map(({ relation, position }) => {
              const config =
                RELATION_CONFIG[relation.relationType];

              const isSelected =
                selectedRelation?.relationId ===
                relation.relationId;

              const isEstimated =
                relation.verificationStatus === "ESTIMATED";

              const color = isEstimated
                ? ESTIMATED_COLOR
                : config.color;

              return (
                <foreignObject
                  key={relation.relationId}
                  x={position.x - 78}
                  y={position.y - 32}
                  width="156"
                  height="64"
                >
                  <button
                    type="button"
                    onClick={() => onSelect(relation)}
                    aria-pressed={isSelected}
                    aria-label={
                      `${relation.relatedCompanyName} ` +
                      `${config.label} 상세 보기`
                    }
                    className="flex h-full w-full items-center gap-2 rounded-xl bg-white px-2 text-left transition hover:brightness-95 focus-visible:outline-offset-[-4px]"
                    style={{
                      borderColor: color,
                      borderWidth: isSelected ? 3 : 1.5,
                      borderStyle: isEstimated
                        ? "dashed"
                        : "solid",
                      backgroundColor: isSelected
                        ? `${color}12`
                        : "#FFFFFF",
                    }}
                  >

                    {/* 기업명 앞 글자 아이콘 */}
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                      style={{
                        backgroundColor: `${color}15`,
                        color,
                      }}
                      aria-hidden="true"
                    >
                      {relation.relatedCompanyName.slice(0, 2)}
                    </span>

                    {/* 기업명 및 거래 정보 */}
                    <span className="min-w-0 flex-1">
                      <span
                        className="block truncate text-[13px] font-bold text-gray-900"
                        title={relation.relatedCompanyName}
                      >
                        {relation.relatedCompanyName}
                      </span>

                      <span
                        className="mt-1 block truncate text-[11px] text-gray-500"
                        title={getDescription(relation)}
                      >
                        {getDescription(relation)}
                      </span>
                    </span>
                  </button>
                </foreignObject>
              );
            })}
          </svg>
        </div>
      )}

      {/* 17. 실제 관계 및 추정 관계 범례 */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-5 border-t border-gray-100 pt-5">

        <div className="flex items-center gap-2">
          <span className="w-8 border-t-2 border-gray-500" />

          <span className="text-xs text-gray-600">
            실선: 공시 · 확인된 실제 관계
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-8 border-t-2 border-dashed border-amber-600" />

          <span className="text-xs text-gray-600">
            점선: AI · 리포트 기반 추정 관계
          </span>
        </div>
      </div>
    </section>
  );
}