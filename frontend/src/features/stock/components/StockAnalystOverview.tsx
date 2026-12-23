"use client";

import { useStockMarketData, yahooSymbol, type StockAnalysis, type StockEstimate } from "../hooks/useStockMarketData";
import type { StockSummary } from "../types";
import { CachedMarketDataNote } from "./CachedMarketDataNote";

const opinionLabels = {
  strongBuy: "적극 매수",
  buy: "매수",
  hold: "보유",
  sell: "매도",
  strongSell: "적극 매도",
} as const;
const targetLabels = { low: "최저", mean: "평균", high: "최고" } as const;
const periodLabels: Record<string, string> = {
  "0q": "이번 분기",
  "+1q": "다음 분기",
  "0y": "올해",
  "+1y": "내년",
};
const number = new Intl.NumberFormat("ko-KR");
const compact = new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("ko-KR", { style: "percent", maximumFractionDigits: 2 });

function EstimateColumn({ title, section, format }: {
  title: string;
  section: StockAnalysis["earnings"];
  format: (estimate: StockEstimate) => string;
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      {section ? (
        <>
          <dl className="mt-2 divide-y divide-border">
            {section.data.map((estimate) => (
              <div key={estimate.period} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2 text-sm">
                <dt className="text-ink-secondary">{periodLabels[estimate.period] ?? estimate.period}</dt>
                <dd className="text-right tabular-nums">
                  {format(estimate)}{estimate.currency && ` ${estimate.currency}`}
                  {estimate.analysts != null && (
                    <span className="ml-2 text-xs text-ink-secondary">{number.format(estimate.analysts)}명</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <CachedMarketDataNote data={section} />
        </>
      ) : <p className="mt-2 text-sm text-ink-secondary">제공된 전망이 없습니다.</p>}
    </div>
  );
}

export function StockAnalystOverview({ stock }: { stock: StockSummary }) {
  const data = useStockMarketData([stock], "analysis")[yahooSymbol(stock)];
  const price = new Intl.NumberFormat("ko-KR", { style: "currency", currency: stock.currency });
  const targets = data?.targets;
  const opinions = data?.recommendations;
  const holders = data?.holders;
  const hasData = data && Object.values(data).some((section) => section !== null);

  return (
    <section className="rounded-[14px] border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">애널리스트 및 보유 현황</h2>
        <span className="text-xs text-ink-secondary">출처 Yahoo Finance</span>
      </div>
      {!hasData ? (
        <p className="mt-4 text-sm text-ink-secondary" role="status">
          {data === undefined ? "애널리스트 및 보유 현황 조회 중" : "표시할 애널리스트 및 보유 데이터가 없습니다."}
        </p>
      ) : (
        <div className="mt-5 space-y-6">
          <div className="grid gap-5 sm:grid-cols-[3fr_2fr]">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold">목표주가</h3>
              {targets ? (
                <>
                  <dl className="mt-2 grid grid-cols-3 gap-2">
                    {(Object.keys(targetLabels) as (keyof typeof targetLabels)[]).map((key) => {
                      const value = targets.data[key];
                      return (
                        <div key={key} className="min-w-0 rounded-lg bg-surface-subtle px-2.5 py-2">
                          <dt className="text-xs text-ink-secondary">{targetLabels[key]}</dt>
                          <dd className="mt-1 whitespace-nowrap text-sm font-semibold tabular-nums">
                            {value == null ? "—" : price.format(value)}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                  <CachedMarketDataNote data={targets} />
                </>
              ) : <p className="mt-2 text-sm text-ink-secondary">제공된 목표주가가 없습니다.</p>}
            </div>
            <div>
              <h3 className="text-sm font-semibold">이번 달 투자의견</h3>
              {opinions ? (
                <>
                  <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                    {(Object.keys(opinionLabels) as (keyof typeof opinionLabels)[]).map((key) => {
                      const value = opinions.data[key];
                      return (
                        <div key={key}>
                          <dt className="text-xs text-ink-secondary">{opinionLabels[key]}</dt>
                          <dd className="mt-1 text-sm font-semibold tabular-nums">
                            {value == null ? "—" : `${number.format(value)}건`}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                  <CachedMarketDataNote data={opinions} />
                </>
              ) : <p className="mt-2 text-sm text-ink-secondary">제공된 투자의견이 없습니다.</p>}
            </div>
          </div>

          <div className="grid gap-5 border-t border-border pt-5 sm:grid-cols-2">
            <EstimateColumn title="평균 주당순이익(EPS) 전망" section={data.earnings}
              format={(estimate) => number.format(estimate.average)} />
            <EstimateColumn title="평균 매출 전망" section={data.revenue}
              format={(estimate) => compact.format(estimate.average)} />
          </div>

          <div className="border-t border-border pt-5">
            <h3 className="text-sm font-semibold">주요 기관 보유 현황</h3>
            {holders ? (
              <>
                <p className="mt-1 text-xs text-ink-secondary">Yahoo Finance에 표시된 기관 중 보유 주식 수 상위 5곳</p>
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full whitespace-nowrap text-left text-sm tabular-nums" aria-label="주요 기관 보유 현황">
                    <thead className="text-xs text-ink-secondary">
                      <tr>
                        <th scope="col" className="py-2 pr-4 font-medium">기관</th>
                        <th scope="col" className="py-2 pr-4 text-right font-medium">보유 주식</th>
                        <th scope="col" className="py-2 pr-4 text-right font-medium">지분율</th>
                        <th scope="col" className="py-2 text-right font-medium">보고일</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {holders.data.map((holder) => (
                        <tr key={`${holder.name}-${holder.reportedOn}`}>
                          <th scope="row" className="py-2 pr-4 font-medium">{holder.name}</th>
                          <td className="py-2 pr-4 text-right">{holder.shares == null ? "—" : number.format(holder.shares)}</td>
                          <td className="py-2 pr-4 text-right">
                            {holder.ownershipFraction == null ? "—" : percent.format(holder.ownershipFraction)}
                          </td>
                          <td className="py-2 text-right">{holder.reportedOn ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <CachedMarketDataNote data={holders} />
              </>
            ) : <p className="mt-2 text-sm text-ink-secondary">제공된 기관 보유 데이터가 없습니다.</p>}
          </div>
        </div>
      )}
    </section>
  );
}
