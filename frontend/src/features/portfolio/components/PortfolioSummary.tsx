import type { Currency } from "../types";

// 1. 부모 컴포넌트에서 전달받는 자산 분석 정보
interface PortfolioSummaryProps {
  totalInvestment: number | null; // 총 매입 금액
  totalEvaluation: number | null; // 총 평가 금액
  totalProfitLoss: number | null; // 총 평가 손익
  totalReturnRate: number | null; // 누적 수익률
  dailyChange?: number | null; // 일간 변동 금액
  dailyChangeRate?: number | null; // 전일 대비 변동률
  baseCurrency: Currency; // 기준 통화
}

// 포트폴리오 전체 자산 요약 정보 표시
export default function PortfolioSummary({
  totalInvestment,
  totalEvaluation,
  totalProfitLoss,
  totalReturnRate,
  dailyChange = null,
  dailyChangeRate = null,
  baseCurrency,
}: PortfolioSummaryProps) {
  // 2. 기준 통화에 따른 금액 표시
  // 원화, 달러, 엔화 지원
  const formatCurrency = (value: number | null) => {
    if (value === null) return "-";

    return new Intl.NumberFormat("ko-KR", {
      style: "currency",
      currency: baseCurrency,
      maximumFractionDigits: baseCurrency === "USD" ? 2 : 0,
    }).format(value);
  };

  // 3. 손익 및 일간 변동 금액 표시
  // 양수인 경우 + 기호 추가
  const formatChangeAmount = (value: number | null) => {
    if (value === null) return "-";

    return `${value > 0 ? "+" : ""}${formatCurrency(value)}`;
  };

  // 4. 누적 수익률 및 전일 대비 변동률 표시
  // 소수점 이하 2자리까지 표시
  const formatPercent = (value: number | null) => {
    if (value === null) return "-";

    return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
  };

  // 5. 수익 및 손실에 따른 색상 구분
  const getProfitColor = (value: number | null) => {
    if (value === null || value === 0) {
      return "text-gray-900";
    }

    return value > 0 ? "text-green-600" : "text-red-500";
  };

  // TODO [포트폴리오 자산 분석 API 연동]
  // 1. 백엔드에서 계산한 총 매입 금액 및 총 평가 금액 전달
  // 2. 총 평가 손익 및 현재 보유 종목 기준 누적 수익률 전달
  // 3. 전일 종가와 현재가 기준 일간 변동 금액 전달
  // 4. 전일 대비 변동률 전달
  // 5. 수익률 및 변동률의 퍼센트 단위 확인
  // 6. 기준 통화로 환산된 금액인지 확인

  return (
    <section
      aria-label="포트폴리오 요약"
      className="grid grid-cols-1 gap-5 md:grid-cols-3"
    >
      {/* 1. 총 평가 금액 및 총 매입 금액 */}
      <article className="flex flex-col justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-6">
        <p className="text-sm font-medium text-gray-500">
          총 평가 금액
        </p>

        <p className="break-all text-2xl font-bold tabular-nums text-gray-900">
          {formatCurrency(totalEvaluation)}
        </p>

        <p className="text-sm tabular-nums text-gray-500">
          총 매입 금액 {formatCurrency(totalInvestment)}
        </p>
      </article>

      {/* 2. 총 평가 손익 및 누적 수익률 */}
      <article className="flex flex-col justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-6">
        <p className="text-sm font-medium text-gray-500">
          총 평가 손익
        </p>

        <p
          className={`break-all text-2xl font-bold tabular-nums ${getProfitColor(
            totalProfitLoss
          )}`}
        >
          {formatChangeAmount(totalProfitLoss)}
        </p>

        <p
          className={`text-sm font-medium tabular-nums ${getProfitColor(
            totalReturnRate
          )}`}
        >
          {formatPercent(totalReturnRate)} 누적 수익률
        </p>
      </article>

      {/* 3. 일간 변동 금액 및 전일 대비 변동률 */}
      <article className="flex flex-col justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-6">
        <p className="text-sm font-medium text-gray-500">
          일간 변동
        </p>

        <p
          className={`break-all text-2xl font-bold tabular-nums ${getProfitColor(
            dailyChange
          )}`}
        >
          {formatChangeAmount(dailyChange)}
        </p>

        <p className="text-sm tabular-nums text-gray-500">
          전일 대비 {formatPercent(dailyChangeRate)}
        </p>
      </article>
    </section>
  );
}