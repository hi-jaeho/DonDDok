import Link from "next/link";
import type { HoldingResponse } from "../types";

// 1. 보유 종목 조회 및 자산 분석 정보
interface HoldingDetail extends HoldingResponse {
  currentPrice: number | null;
  evaluationAmount: number | null;
  profitLoss: number | null;
  returnRate: number | null;
  weight: number | null;
}

// 2. 부모 컴포넌트에서 전달받는 데이터 및 기능
interface PortfolioHoldingTableProps {
  holdings: HoldingDetail[];
  onEdit: (holding: HoldingDetail) => void;
  onDelete: (holdingId: number) => void;
  baseCurrency: string; // 포트폴리오 기준 통화
}

// 등록된 보유 종목의 상세 정보 및 관리 버튼 표시
export default function PortfolioHoldingTable({
    holdings,
    baseCurrency,
    onEdit,
    onDelete,
}: PortfolioHoldingTableProps) {
  // 3. 숫자에 천 단위 구분 기호 적용
  const formatNumber = (value: number | null) => {
    if (value === null) return "-";

    return value.toLocaleString("ko-KR", {
      maximumFractionDigits: 4,
    });
  };

  // 4. 종목별 거래 통화에 따라 금액 표시
  const formatCurrency = (
    value: number | null,
    currency: string
  ) => {
    if (value === null) return "-";

    return new Intl.NumberFormat("ko-KR", {
      style: "currency",
      currency,
      maximumFractionDigits: 4,
    }).format(value);
  };

  // 5. 수익률 및 투자 비중 표시
  const formatPercent = (value: number | null) => {
    if (value === null) return "-";

    return `${value.toFixed(2)}%`;
  };

  // 6. 수익 및 손실에 따른 색상 구분
  const getProfitColor = (value: number | null) => {
    if (value === null || value === 0) {
      return "text-gray-700";
    }

    return value > 0 ? "text-red-500" : "text-blue-500";
  };

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 md:p-8">
      {/* 1. 보유 종목 제목 및 종목 추가 버튼 */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-bold text-gray-900">
            보유 종목
          </h2>

          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
            {holdings.length}개
          </span>
        </div>

     
      </div>

      {/* 2. 보유 종목이 없는 경우 */}
      {holdings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 py-12 text-center">
          <p className="font-semibold text-gray-700">
            현재 보유 중인 종목이 없습니다.
          </p>

          <p className="mt-2 text-sm text-gray-500">
            맞춤형 리포트를 받으려면 보유 종목을 추가해주세요.
          </p>
        </div>
      ) : (
        // 3. 보유 종목 상세 목록
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] whitespace-nowrap text-sm">
            {/* 테이블 항목 */}
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-gray-600">
                <th className="px-4 py-4 text-left">
                  종목명
                </th>

                <th className="px-4 py-4 text-right">
                  보유 수량
                </th>

                <th className="px-4 py-4 text-right">
                  평균 매입가
                </th>

                <th className="px-4 py-4 text-right">
                  현재가
                </th>

                <th className="px-4 py-4 text-right">
                  평가금액
                </th>

                <th className="px-4 py-4 text-right">
                  평가손익
                </th>

                <th className="px-4 py-4 text-right">
                  수익률
                </th>

                <th className="px-4 py-4 text-right">
                  비중
                </th>

                <th className="px-4 py-4 text-center">
                  관리
                </th>
              </tr>
            </thead>

            {/* 보유 종목별 상세 정보 출력 */}
            <tbody>
              {holdings.map((holding) => (
                <tr
                  key={holding.holdingId}
                  className="border-b border-gray-100 transition hover:bg-gray-50"
                >
                  {/* 종목명, 티커 및 거래소 */}
                  <td className="px-4 py-5">
                    <Link
                      href={`/stocks/${holding.stockId}`}
                      className="rounded font-semibold text-primary hover:underline focus-visible:outline-primary"
                    >
                      {holding.stockName}
                    </Link>

                    <p className="mt-1 text-xs text-gray-400">
                      {holding.ticker} · {holding.market}
                    </p>
                  </td>

                  {/* 보유 수량 */}
                  <td className="px-4 py-5 text-right text-gray-700">
                    {formatNumber(holding.quantity)}주
                  </td>

                  {/* 평균 매입가 */}
                  <td className="px-4 py-5 text-right text-gray-700">
                    {formatCurrency(
                      holding.avgBuyPrice,
                      holding.currency
                    )}
                  </td>

                  {/* 현재가 */}
                  <td className="px-4 py-5 text-right text-gray-700">
                    {formatCurrency(
                      holding.currentPrice,
                      holding.currency
                    )}
                  </td>

                  {/* 평가금액 */}
                  <td className="px-4 py-5 text-right font-semibold text-gray-900">
                    {formatCurrency(
                    holding.evaluationAmount,
                    baseCurrency
                    )}
                  </td>

                  {/* 평가손익 */}
                  <td
                    className={`px-4 py-5 text-right font-semibold ${getProfitColor(
                      holding.profitLoss
                    )}`}
                  >
                    {formatCurrency(
                    holding.profitLoss,
                    baseCurrency
                    )}
                  </td>

                  {/* 수익률 */}
                  <td
                    className={`px-4 py-5 text-right font-semibold ${getProfitColor(
                      holding.returnRate
                    )}`}
                  >
                    {formatPercent(holding.returnRate)}
                  </td>

                  {/* 종목별 투자 비중 */}
                  <td className="px-4 py-5 text-right text-gray-700">
                    {formatPercent(holding.weight)}
                  </td>

                  {/* 보유 종목 수정 및 삭제 아이콘 */}
                    <td className="px-4 py-5">
                    <div className="flex items-center justify-center gap-2">

                        {/* 보유 종목 수정 */}
                        <button
                        type="button"
                        onClick={() => onEdit(holding)}
                        aria-label={`${holding.stockName} 수정`}
                        title="수정"
                        className="rounded-lg p-2 text-gray-500 transition hover:bg-blue-50 hover:text-blue-600"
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
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                        </svg>
                        </button>

                        {/* 보유 종목 삭제 */}
                        <button
                        type="button"
                        onClick={() => onDelete(holding.holdingId)}
                        aria-label={`${holding.stockName} 삭제`}
                        title="삭제"
                        className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-500"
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
                            <path d="M3 6h18" />
                            <path d="M9 6V4h6v2" />
                            <path d="M5 6l1 14h12l1-14" />
                            <path d="M10 10v6" />
                            <path d="M14 10v6" />
                        </svg>
                        </button>

                    </div>
                    </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
