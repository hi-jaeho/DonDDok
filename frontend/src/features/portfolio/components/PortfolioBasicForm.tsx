import type { PortfolioBasicInfo, Currency } from "../types";

// 1. 부모 컴포넌트에서 전달받을 데이터와 함수
interface PortfolioBasicFormProps {
  value: PortfolioBasicInfo;
  onChange: (value: PortfolioBasicInfo) => void;
}

// 2. 포트폴리오 기본 정보 입력 컴포넌트
export default function PortfolioBasicForm({
  value,
  onChange,
}: PortfolioBasicFormProps) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 md:p-8">

      {/* 3. 기본 정보 제목 */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
            1
          </span>

          <h2 className="text-lg font-bold text-gray-900">
            포트폴리오 기본 정보
          </h2>
        </div>

        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-600">
          계정당 1개 제한
        </span>
      </div>

      {/* 4. 포트폴리오 이름 및 기준 통화 */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

        {/* 4-1. 포트폴리오 이름 */}
        <div>
          <label
            htmlFor="portfolioName"
            className="mb-2 block text-sm font-semibold text-gray-700"
          >
            포트폴리오 이름
            <span className="ml-1 text-red-500">*</span>
          </label>

          <input
            id="portfolioName"
            type="text"
            placeholder="예: 나의 장기투자 포트폴리오"
            value={value.portfolioName}
            onChange={(e) =>
              onChange({
                ...value,
                portfolioName: e.target.value,
              })
            }
            maxLength={100}
            required
            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <p className="mt-1 text-right text-xs text-gray-400">
            {value.portfolioName.length}/100
          </p>
        </div>

        {/* 4-2. 기준 통화 */}
        <div>
          <label
            htmlFor="baseCurrency"
            className="mb-2 block text-sm font-semibold text-gray-700"
          >
            기준 통화
            <span className="ml-1 text-red-500">*</span>
          </label>

          <select
            id="baseCurrency"
            value={value.baseCurrency}
            onChange={(e) =>
              onChange({
                ...value,
                baseCurrency: e.target.value as Currency,
              })
            }
            required
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            <option value="KRW">KRW (원화)</option>
            <option value="USD">USD (달러)</option>
            <option value="JPY">JPY (엔화)</option>
          </select>
        </div>
      </div>

      {/* 5. 투자 목적 메모 */}
      <div className="mt-6">
        <label
          htmlFor="description"
          className="mb-2 block text-sm font-semibold text-gray-700"
        >
          투자 목적 메모 (선택)
        </label>

        <textarea
          id="description"
          placeholder="투자 목적이나 투자 전략을 입력하세요."
          value={value.description}
          onChange={(e) =>
            onChange({
              ...value,
              description: e.target.value,
            })
          }
          maxLength={500}
          rows={4}
          className="w-full resize-none rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />

        <p className="mt-1 text-right text-xs text-gray-400">
          {value.description.length}/500
        </p>
      </div>
    </section>
  );
}