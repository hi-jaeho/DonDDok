import type { Currency } from "../types";

// 1. 종목별 투자 비중 데이터 타입
interface ChartItem {
  name: string; // 종목명
  weight: number; // 투자 비중
  evaluationAmount: number | null; // 평가금액
}

// 2. 부모 컴포넌트에서 전달받는 데이터
interface PortfolioChartProps {
  stockWeights: ChartItem[] | null;
  baseCurrency?: Currency;
}

// 3. 종목별 차트 색상
const CHART_COLORS = [
  "#2563EB",
  "#60A5FA",
  "#818CF8",
  "#A78BFA",
  "#34D399",
  "#FBBF24",
  "#FB7185",
  "#22D3EE",
];

// 포트폴리오 종목별 투자 비중 차트
export default function PortfolioChart({
  stockWeights,
  baseCurrency = "KRW",
}: PortfolioChartProps) {
  // 4. 투자 비중이 높은 순서대로 정렬
  const sortedStocks = [...(stockWeights ?? [])].sort(
    (a, b) => b.weight - a.weight
  );

  // 5. 전체 보유 종목 개수
  const stockCount = sortedStocks.length;

  // 6. 전체 투자 비중 합계
  const totalWeight = sortedStocks.reduce(
    (sum, stock) => sum + stock.weight,
    0
  );

  // 7. 종목별 평가금액 표시
  const formatCurrency = (value: number | null) => {
    if (value === null) return "-";

    return new Intl.NumberFormat("ko-KR", {
      style: "currency",
      currency: baseCurrency,
      maximumFractionDigits: baseCurrency === "USD" ? 2 : 0,
    }).format(value);
  };

  // 8. 종목별 색상 지정
  const getChartColor = (index: number) => {
    return CHART_COLORS[index % CHART_COLORS.length];
  };

  // 9. 종목별 투자 비중에 따른 도넛 그래프 생성
  const createChartGradient = () => {
    if (totalWeight <= 0) {
      return "#E5E7EB";
    }

    let start = 0;

    const sections = sortedStocks.map((stock, index) => {
      const end = start + (stock.weight / totalWeight) * 100;

      const section = `${getChartColor(index)} ${start}% ${end}%`;

      start = end;

      return section;
    });

    return `conic-gradient(${sections.join(", ")})`;
  };

  // TODO [포트폴리오 조회 API 연동]
  // 1. 백엔드에서 계산한 종목별 투자 비중 전달
  // 2. 기준 통화로 환산된 종목별 평가금액 전달
  // 3. 사용자가 설정한 기준 통화 전달
  // 4. 투자 비중이 0~100 단위인지 확인
  // 5. 실제 API 응답에 맞게 ChartItem 타입 수정

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 md:p-8">
      {/* 1. 차트 제목 및 설명 */}
      <div className="mb-8">
        <h2 className="text-lg font-bold text-gray-900">
          자산 비중 시각화
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          평가금액 기준 종목별 투자 비중
        </p>
      </div>

      {/* 2. 투자 비중 데이터를 불러오지 못한 경우 */}
      {stockWeights === null ? (
        <div className="flex min-h-48 items-center justify-center">
          <p className="text-sm text-gray-400">
            투자 비중 데이터를 불러올 수 없습니다.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-2">
          {/* 3. 종목별 투자 비중 도넛 그래프 */}
          <div className="flex items-center justify-center">
            <div
              className="relative flex h-56 w-56 items-center justify-center rounded-full md:h-64 md:w-64"
              style={{
                background: createChartGradient(),
              }}
            >
              {/* 도넛 그래프 중앙 영역 */}
              <div className="flex h-[68%] w-[68%] flex-col items-center justify-center rounded-full bg-white">
                <p className="text-sm text-gray-500">
                  보유 종목
                </p>

                <p className="mt-1 text-3xl font-bold text-gray-900">
                  {stockCount}
                  <span className="ml-1 text-base font-medium">
                    종목
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* 4. 종목별 색상 및 투자 비중 목록 */}
          <div>
            {stockCount === 0 ? (
              <div className="flex min-h-40 items-center justify-center">
                <p className="text-sm text-gray-400">
                  표시할 보유 종목이 없습니다.
                </p>
              </div>
            ) : (
              <div className="max-h-72 space-y-5 overflow-y-auto pr-2">
                {sortedStocks.map((stock, index) => (
                  <div
                    key={`${stock.name}-${index}`}
                    className="flex items-center justify-between gap-4"
                  >
                    {/* 종목별 색상 및 종목명 */}
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{
                          backgroundColor: getChartColor(index),
                        }}
                      />

                      <span className="truncate text-sm font-medium text-gray-800">
                        {stock.name}
                      </span>
                    </div>

                    {/* 종목별 평가금액 및 투자 비중 */}
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold text-gray-900">
                        {formatCurrency(stock.evaluationAmount)}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {stock.weight.toFixed(2)}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}