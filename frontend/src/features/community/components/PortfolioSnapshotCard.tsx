import { LayoutIcon } from "@/shared/components/layout/LayoutIcon";
import type { PortfolioSnapshot } from "../types";

const colors = ["#3157d5", "#3977c9", "#159a70", "#9257bf", "#ad6819", "#687c99"];
const weightFormat = new Intl.NumberFormat("ko-KR", { style: "percent", maximumFractionDigits: 2 });
const returnFormat = new Intl.NumberFormat("ko-KR", { style: "percent", maximumFractionDigits: 2, signDisplay: "exceptZero" });

export default function PortfolioSnapshotCard({
  snapshot,
  title = "공유 포트폴리오",
}: {
  snapshot: PortfolioSnapshot;
  title?: string;
}) {
  const holdings = [...snapshot.holdings].sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0));
  const performance = snapshot.scope === "PERFORMANCE";
  const hasAllocation = performance && holdings.some((holding) => (holding.weight ?? 0) > 0);
  const totalReturnRate = performance ? snapshot.totalReturnRate : null;

  return (
    <section className="space-y-3 rounded-xl border border-border bg-surface p-4" aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-primary"><LayoutIcon name="pie_chart" /></span>
          <h2 className="text-sm font-semibold">{title}</h2>
          <span className="rounded-full bg-surface-subtle px-2 py-0.5 text-xs tabular-nums text-ink-secondary">
            보유 {holdings.length}종목
          </span>
        </div>
        {totalReturnRate !== null && (
          <p className={`text-sm font-semibold tabular-nums ${totalReturnRate < 0 ? "text-danger" : totalReturnRate > 0 ? "text-success" : "text-ink"}`}>
            전체 수익률 {returnFormat.format(totalReturnRate / 100)}
          </p>
        )}
      </div>
      {hasAllocation && (
        <div aria-hidden="true" className="flex h-2.5 overflow-hidden rounded-full bg-surface-subtle">
          {holdings.map((holding, index) => (
            <div key={index} className="basis-0" style={{
              flexGrow: Math.max(0, holding.weight ?? 0),
              backgroundColor: colors[index % colors.length],
            }} />
          ))}
        </div>
      )}
      <ul aria-label="보유 종목" className="flex flex-wrap gap-2 text-xs tabular-nums">
        {holdings.map((holding, index) => (
          <li key={index} className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-md border border-border bg-surface-subtle px-2 py-1.5">
            {hasAllocation && (
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />
            )}
            <span className="font-medium">{holding.name}</span>
            <span className="text-ink-secondary">{holding.ticker}</span>
            {performance && holding.weight !== null && (
              <span aria-label={`비중 ${weightFormat.format(holding.weight / 100)}`} className="font-semibold">
                {weightFormat.format(holding.weight / 100)}
              </span>
            )}
            {performance && holding.returnRate !== null && (
              <span className="text-ink-secondary">수익률 {returnFormat.format(holding.returnRate / 100)}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
