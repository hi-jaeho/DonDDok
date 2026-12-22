"use client";

import { useEffect, useState } from "react";
import { yahooSymbol, type MarketDataMetadata } from "../hooks/useStockMarketData";
import type { StockSummary } from "../types";
import { CachedMarketDataNote } from "./CachedMarketDataNote";

type IncomeStatement = MarketDataMetadata & {
  periodEnd: string;
  periodType: "quarterly" | "annual";
  currency: string | null;
  revenue: number;
  costOfRevenue: number | null;
  grossProfit: number | null;
  operatingExpense: number | null;
  sellingGeneralAdministrative: number | null;
  researchDevelopment: number | null;
  otherOperatingExpense: number | null;
  operatingIncome: number | null;
  nonOperatingIncome: number | null;
  pretaxIncome: number | null;
  taxProvision: number | null;
  netIncome: number | null;
  revenueYoyPercent: number | null;
  operatingIncomeYoyPercent: number | null;
};

const compact = new Intl.NumberFormat("ko-KR", {
  notation: "compact",
  maximumFractionDigits: 2,
});
const percent = new Intl.NumberFormat("ko-KR", {
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

function formatAmount(value: number, currency: string) {
  const amount = compact.format(Math.abs(value));
  const sign = value < 0 ? "-" : "";
  if (currency === "KRW") return `${sign}${amount}원`;
  if (currency === "USD") return `${sign}$${amount}`;
  if (currency === "JPY") return `${sign}¥${amount}`;
  return `${sign}${amount} ${currency}`;
}

function periodLabel(data: IncomeStatement) {
  const [year, month] = data.periodEnd.split("-").map(Number);
  if (data.periodType === "annual") return `${year}년 연간 실적`;
  return `${year}년 ${Math.ceil(month / 3)}분기 실적`;
}

export function StockIncomeFlow({ stock }: { stock: StockSummary }) {
  const symbol = yahooSymbol(stock);
  const [result, setResult] = useState<{ symbol: string; data: IncomeStatement | null }>();
  const data = result?.symbol === symbol ? result.data : undefined;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(
          `/api/market-data/income-statement/${encodeURIComponent(symbol)}`,
          { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(25000)]) },
        );
        if (!response.ok && response.status !== 404) throw new Error("손익 조회 실패");
        const payload: IncomeStatement | null = response.ok ? await response.json() : null;
        if (!controller.signal.aborted) setResult({ symbol, data: payload });
      } catch {
        if (!controller.signal.aborted) setResult({ symbol, data: null });
      }
    }
    void load();
    return () => controller.abort();
  }, [symbol]);

  return (
    <section className="rounded-[14px] border border-border bg-surface p-5 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">실적 발표 손익 흐름 시각화</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            매출에서 매출원가와 영업비용을 거쳐 영업이익·순이익까지의 구조입니다.
          </p>
        </div>
        {data && (
          <div className="flex flex-wrap gap-2 text-xs font-medium">
            <span className="rounded-full bg-primary-tint px-3 py-1 text-primary">
              {periodLabel(data)}
            </span>
            {data.revenueYoyPercent != null && (
              <span className="rounded-full border border-border bg-surface-subtle px-3 py-1 tabular-nums text-ink-secondary">
                매출 전년 동기 {percent.format(data.revenueYoyPercent)}%
              </span>
            )}
            {data.operatingIncomeYoyPercent != null && (
              <span className="rounded-full border border-border bg-surface-subtle px-3 py-1 tabular-nums text-ink-secondary">
                영업이익 전년 동기 {percent.format(data.operatingIncomeYoyPercent)}%
              </span>
            )}
          </div>
        )}
      </header>

      <div className="mt-4 rounded-[9px] border border-border bg-surface-subtle p-3 sm:p-4">
        {data === undefined ? (
          <p role="status" className="grid h-52 place-items-center text-sm text-ink-secondary">
            손익 데이터를 불러오는 중…
          </p>
        ) : data === null ? (
          <p role="alert" className="grid h-52 place-items-center text-sm text-ink-secondary">
            이 종목의 손익 데이터를 불러오지 못했습니다.
          </p>
        ) : (
          <IncomeFlowChart data={data} fallbackCurrency={stock.currency} />
        )}
      </div>
      {data && (
        <footer className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
          <span>출처: Yahoo Finance (yfinance) · {data.periodEnd} 기준 · 사업부별 매출은 포함되지 않습니다.</span>
          <CachedMarketDataNote data={data} />
        </footer>
      )}
    </section>
  );
}

type FlowNode = {
  id: string;
  label: string;
  value: number;
  detail?: string;
  x: number;
  y: number;
  height: number;
  color: string;
  labelSide: "left" | "above" | "below" | "right";
};

type FlowLink = {
  from: string;
  to: string;
  value: number;
  color: string;
};

const SUCCESS = "#159A70";
const DANGER = "#D94B55";
const PRIMARY = "#3157D5";
const INK = "#172033";
const NODE_WIDTH = 22;
const TOP = 64;

function IncomeFlowChart({
  data,
  fallbackCurrency,
}: {
  data: IncomeStatement;
  fallbackCurrency: string;
}) {
  const currency = data.currency ?? fallbackCurrency;
  const {
    revenue,
    costOfRevenue: cost,
    grossProfit: gross,
    operatingExpense: opex,
    operatingIncome: operating,
    pretaxIncome: pretax,
    netIncome: net,
  } = data;
  const nonOperating = data.nonOperatingIncome ?? 0;

  const drawable =
    cost != null && gross != null && opex != null && operating != null &&
    pretax != null && net != null &&
    revenue > 0 && cost >= 0 && gross > 0 && opex >= 0 &&
    operating > 0 && pretax > 0 && net > 0;

  if (!drawable) {
    return <IncomeTable data={data} currency={currency} />;
  }

  const taxEtc = pretax - net;
  const breakdown = [
    { id: "sga", label: "판매관리비", value: data.sellingGeneralAdministrative },
    { id: "rnd", label: "연구개발비", value: data.researchDevelopment },
    { id: "otherOpex", label: "기타비용", value: data.otherOperatingExpense },
  ].filter(
    (item): item is { id: string; label: string; value: number } =>
      item.value != null && item.value > 0,
  );

  const columnTotals = [
    revenue,
    gross + cost,
    gross + Math.max(nonOperating, 0),
    pretax + opex + Math.max(-nonOperating, 0) + Math.max(-taxEtc, 0),
    Math.max(pretax, net),
  ];
  const scale = 196 / Math.max(...columnTotals);
  const height = (value: number) => Math.max(value * scale, 3);
  const margin = (value: number) => `${((value / revenue) * 100).toFixed(1)}%`;

  const nodes: FlowNode[] = [
    {
      id: "revenue", label: "매출액", value: revenue, x: 150, y: TOP,
      height: height(revenue), color: INK, labelSide: "left",
    },
    {
      id: "gross", label: "매출총이익", value: gross, detail: `이익률 ${margin(gross)}`,
      x: 340, y: TOP, height: height(gross), color: SUCCESS, labelSide: "above",
    },
    {
      id: "cost", label: "매출원가", value: cost, x: 340,
      y: TOP + height(gross) + 16, height: height(cost), color: DANGER, labelSide: "below",
    },
    {
      id: "operating", label: "영업이익", value: operating, detail: `이익률 ${margin(operating)}`,
      x: 530, y: TOP, height: height(operating), color: SUCCESS, labelSide: "above",
    },
    {
      id: "opex", label: "영업비용", value: opex, x: 530,
      y: TOP + height(operating) + 16, height: height(opex), color: DANGER, labelSide: "below",
    },
    {
      id: "pretax", label: "세전이익", value: pretax, x: 720, y: TOP,
      height: height(pretax), color: SUCCESS, labelSide: "above",
    },
    {
      id: "net", label: "순이익", value: net, detail: `순이익률 ${margin(net)}`,
      x: 880, y: TOP, height: height(net), color: SUCCESS, labelSide: "right",
    },
  ];

  if (nonOperating > 0) {
    nodes.push({
      id: "nonOperating", label: "영업외수익", value: nonOperating, x: 530,
      y: TOP + height(operating) + 16 + height(opex) + 40,
      height: height(nonOperating), color: PRIMARY, labelSide: "left",
    });
  } else if (nonOperating < 0) {
    nodes.push({
      id: "nonOperating", label: "영업외비용", value: -nonOperating, x: 720,
      y: TOP + height(pretax) + 16 + height(opex) + 68,
      height: height(-nonOperating), color: DANGER, labelSide: "right",
    });
  }

  let breakdownY = TOP + height(pretax) + 16;
  for (const item of breakdown) {
    nodes.push({
      id: item.id, label: item.label, value: item.value, x: 720, y: breakdownY,
      height: height(item.value), color: DANGER, labelSide: "right",
    });
    breakdownY += height(item.value) + 20;
  }

  if (taxEtc > 0) {
    nodes.push({
      id: "tax", label: "법인세 등", value: taxEtc, x: 880,
      y: TOP + height(net) + 16, height: height(taxEtc), color: DANGER, labelSide: "right",
    });
  } else if (taxEtc < 0) {
    nodes.push({
      id: "tax", label: "법인세 환급 등", value: -taxEtc, x: 720,
      y: breakdownY + 4, height: height(-taxEtc), color: PRIMARY, labelSide: "right",
    });
  }

  const links: FlowLink[] = [
    { from: "revenue", to: "gross", value: gross, color: SUCCESS },
    { from: "revenue", to: "cost", value: cost, color: DANGER },
    { from: "gross", to: "operating", value: operating, color: SUCCESS },
    { from: "gross", to: "opex", value: opex, color: DANGER },
    { from: "operating", to: "pretax", value: Math.min(operating, pretax), color: SUCCESS },
    { from: "pretax", to: "net", value: Math.min(pretax, net), color: SUCCESS },
  ];
  if (nonOperating > 0) {
    links.push({ from: "nonOperating", to: "pretax", value: nonOperating, color: PRIMARY });
  } else if (nonOperating < 0) {
    links.push({ from: "operating", to: "nonOperating", value: -nonOperating, color: DANGER });
  }
  for (const item of breakdown) {
    links.push({ from: "opex", to: item.id, value: item.value, color: DANGER });
  }
  if (taxEtc > 0) {
    links.push({ from: "pretax", to: "tax", value: taxEtc, color: DANGER });
  } else if (taxEtc < 0) {
    links.push({ from: "tax", to: "net", value: -taxEtc, color: PRIMARY });
  }

  return <Sankey nodes={nodes} links={links} currency={currency} scale={scale} />;
}

function Sankey({
  nodes,
  links,
  currency,
  scale,
}: {
  nodes: FlowNode[];
  links: FlowLink[];
  currency: string;
  scale: number;
}) {
  const [active, setActive] = useState<string>();
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const sourceOffsets = new Map<string, number>();
  const targetOffsets = new Map<string, number>();

  const paths = links.map((link, index) => {
    const from = byId.get(link.from)!;
    const to = byId.get(link.to)!;
    const linkHeight = Math.max(link.value * scale, 2);
    const sourceOffset = sourceOffsets.get(link.from) ?? 0;
    const targetOffset = targetOffsets.get(link.to) ?? 0;
    sourceOffsets.set(link.from, sourceOffset + linkHeight);
    targetOffsets.set(link.to, targetOffset + linkHeight);
    const x1 = from.x + NODE_WIDTH;
    const x2 = to.x;
    const y1 = from.y + sourceOffset;
    const y2 = to.y + targetOffset;
    const mid = (x1 + x2) / 2;
    const d = [
      `M ${x1} ${y1}`,
      `C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`,
      `L ${x2} ${y2 + linkHeight}`,
      `C ${mid} ${y2 + linkHeight}, ${mid} ${y1 + linkHeight}, ${x1} ${y1 + linkHeight}`,
      "Z",
    ].join(" ");
    return { ...link, key: `${link.from}-${link.to}-${index}`, d };
  });

  const activeNode = active ? byId.get(active) : undefined;
  const bottom = Math.max(...nodes.map((node) => node.y + node.height)) + 44;

  return (
    <figure>
      <figcaption className="mb-1 flex h-6 flex-wrap items-baseline gap-x-2 text-xs text-ink-secondary">
        {activeNode ? (
          <>
            <strong className="text-sm text-ink">{activeNode.label}</strong>
            <span className="tabular-nums">{formatAmount(activeNode.value, currency)}</span>
            {activeNode.detail && <span>{activeNode.detail}</span>}
          </>
        ) : (
          <span>각 항목에 마우스를 올리면 금액을 확인할 수 있습니다.</span>
        )}
      </figcaption>
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 1040 ${bottom}`}
          className="h-auto w-full min-w-[720px]"
          role="img"
          aria-label="매출부터 순이익까지의 손익 흐름 생키 다이어그램"
          onMouseLeave={() => setActive(undefined)}
        >
          {paths.map((path) => (
            <path
              key={path.key}
              d={path.d}
              fill={path.color}
              opacity={active && active !== path.from && active !== path.to ? 0.08 : 0.28}
              onMouseEnter={() => setActive(path.to)}
            >
              <title>{`${byId.get(path.from)?.label} → ${byId.get(path.to)?.label}: ${formatAmount(path.value, currency)}`}</title>
            </path>
          ))}
          {nodes.map((node) => (
            <g key={node.id} onMouseEnter={() => setActive(node.id)}>
              <rect
                x={node.x}
                y={node.y}
                width={NODE_WIDTH}
                height={node.height}
                rx={4}
                fill={node.color}
                opacity={active && active !== node.id ? 0.45 : 1}
              >
                <title>{`${node.label}: ${formatAmount(node.value, currency)}`}</title>
              </rect>
              <NodeLabel node={node} currency={currency} />
            </g>
          ))}
        </svg>
      </div>
    </figure>
  );
}

function NodeLabel({ node, currency }: { node: FlowNode; currency: string }) {
  const amount = formatAmount(node.value, currency);
  const centerY = node.y + node.height / 2;
  if (node.labelSide === "left") {
    return (
      <>
        <text x={node.x - 10} y={centerY - 2} textAnchor="end" className="fill-ink text-[13px] font-semibold">
          {node.label}
        </text>
        <text x={node.x - 10} y={centerY + 15} textAnchor="end" className="fill-ink-secondary text-[12px]">
          {amount}
        </text>
      </>
    );
  }
  if (node.labelSide === "right") {
    return (
      <>
        <text x={node.x + NODE_WIDTH + 10} y={centerY - 2} className="fill-ink text-[13px] font-semibold">
          {node.label}
        </text>
        <text x={node.x + NODE_WIDTH + 10} y={centerY + 15} className="fill-ink-secondary text-[12px]">
          {amount}
        </text>
      </>
    );
  }
  if (node.labelSide === "below") {
    return (
      <text
        x={node.x + NODE_WIDTH / 2}
        y={node.y + node.height + 20}
        textAnchor="middle"
        className="fill-ink text-[13px] font-semibold"
      >
        {node.label} <tspan className="fill-ink-secondary font-normal">{amount}</tspan>
      </text>
    );
  }
  return (
    <>
      <text x={node.x + NODE_WIDTH / 2} y={node.y - 24} textAnchor="middle" className="fill-ink text-[13px] font-semibold">
        {node.label}
      </text>
      <text x={node.x + NODE_WIDTH / 2} y={node.y - 8} textAnchor="middle" className="fill-ink-secondary text-[12px]">
        {amount}
      </text>
    </>
  );
}

function IncomeTable({ data, currency }: { data: IncomeStatement; currency: string }) {
  const rows = [
    { label: "매출액", value: data.revenue },
    { label: "매출원가", value: data.costOfRevenue },
    { label: "매출총이익", value: data.grossProfit },
    { label: "영업비용", value: data.operatingExpense },
    { label: "영업이익", value: data.operatingIncome },
    { label: "세전이익", value: data.pretaxIncome },
    { label: "순이익", value: data.netIncome },
  ];
  return (
    <div>
      <p className="mb-3 text-sm text-ink-secondary">
        손실이 있거나 항목이 부족해 흐름 그래프 대신 표로 표시합니다.
      </p>
      <dl className="divide-y divide-border">
        {rows.map(({ label, value }) => (
          <div key={label} className="grid grid-cols-[110px_minmax(0,1fr)_130px] items-center gap-3 py-2.5">
            <dt className="text-sm text-ink-secondary">{label}</dt>
            <dd aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-border">
              {value != null && (
                <span
                  className={`block h-full rounded-full ${value < 0 ? "bg-danger" : "bg-success"}`}
                  style={{ width: `${Math.min(Math.abs(value / data.revenue) * 100, 100)}%` }}
                />
              )}
            </dd>
            <dd className="text-right text-sm font-semibold tabular-nums">
              {value != null ? formatAmount(value, currency) : "—"}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
