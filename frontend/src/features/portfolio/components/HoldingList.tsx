import type { Holding } from "../types";

// 1. 부모 컴포넌트에서 전달받는 데이터 및 기능
interface HoldingListProps {
  holdings: Holding[];
  onRemove: (stockId: number) => void;
}

export default function HoldingList({
  holdings,
  onRemove,
}: HoldingListProps) {
  // 2. 숫자에 천 단위 구분 기호 적용
  const formatNumber = (value: number) => {
    return value.toLocaleString("ko-KR", {
      maximumFractionDigits: 4,
    });
  };

  // 3. 종목별 매입 금액 계산
  const calculateBuyAmount = (holding: Holding) => {
    return holding.quantity * holding.avgBuyPrice;
  };

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 md:p-8">
      {/* 1. 보유 종목 목록 제목 및 종목 개수 */}
      <div className="mb-6 flex items-center gap-3">
        <h2 className="text-lg font-bold text-gray-900">
          보유 종목 목록
        </h2>

        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
          {holdings.length}개
        </span>
      </div>

      {/* 2. 추가된 보유 종목이 없는 경우 */}
      {holdings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 py-12 text-center">
          <p className="text-sm font-medium text-gray-500">
            추가된 보유 종목이 없습니다.
          </p>

          <p className="mt-2 text-xs text-gray-400">
            위에서 종목을 검색하고 보유 정보를 입력해주세요.
          </p>
        </div>
      ) : (
        // 3. 추가된 보유 종목 목록
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-4 text-left font-semibold text-gray-600">
                  종목명
                </th>

                <th className="px-4 py-4 text-right font-semibold text-gray-600">
                  보유 수량
                </th>

                <th className="px-4 py-4 text-right font-semibold text-gray-600">
                  평균 매입가
                </th>

                <th className="px-4 py-4 text-right font-semibold text-gray-600">
                  매입 금액
                </th>

                <th className="px-4 py-4 text-center font-semibold text-gray-600">
                  삭제
                </th>
              </tr>
            </thead>

            <tbody>
              {holdings.map((holding) => (
                <tr
                  key={holding.stockId}
                  className="border-b border-gray-100 transition hover:bg-gray-50"
                >
                  {/* 종목명, 티커 및 거래소 */}
                  <td className="px-4 py-5">
                    <p className="font-semibold text-gray-900">
                      {holding.stockName}
                    </p>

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
                    {formatNumber(holding.avgBuyPrice)}
                    <span className="ml-1 text-xs text-gray-400">
                      {holding.currency}
                    </span>
                  </td>

                  {/* 매입 금액 = 보유 수량 × 평균 매입가 */}
                  <td className="px-4 py-5 text-right font-semibold text-gray-900">
                    {formatNumber(calculateBuyAmount(holding))}
                    <span className="ml-1 text-xs font-normal text-gray-400">
                      {holding.currency}
                    </span>
                  </td>

                  {/* 포트폴리오 등록 전 목록에서 종목 삭제 */}
                  <td className="px-4 py-5 text-center">
                    <button
                      type="button"
                      onClick={() => onRemove(holding.stockId)}
                      aria-label={`${holding.stockName} 삭제`}
                      className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                    >
                      <svg
                        className="h-5 w-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.8"
                          d="M3 6h18M9 6V4h6v2M5 6l1 15h12l1-15M10 10v7M14 10v7"
                        />
                      </svg>
                    </button>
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