import Link from "next/link";
import { notFound } from "next/navigation";
import { LayoutIcon } from "@/shared/components/layout/LayoutIcon";
import CompanyRelationPreview from "../relation/components/CompanyRelationPreview";
import type { StockSummary } from "../types";
import { StockAiAnalysis } from "./StockAiAnalysis";
import { StockDetailOverview } from "./StockDetailOverview";
import { StockIncomeFlow } from "./StockIncomeFlow";

export default async function StockDetailPage({
  params,
}: {
  params: Promise<{ stockId: string }>;
}) {
  const { stockId } = await params;

  if (
    !/^[1-9][0-9]{0,18}$/.test(stockId) ||
    BigInt(stockId) > BigInt("9223372036854775807")
  ) {
    notFound();
  }

  const backend = process.env.BACKEND_URL ?? "http://127.0.0.1:8080";
  const response = await fetch(`${backend}/api/v1/stocks/${stockId}`, {
    cache: "no-store",
  }).catch(() => null);

  if (response?.status === 404) notFound();
  if (!response?.ok) {
    return <p role="alert">종목 정보를 불러오지 못했습니다.</p>;
  }

  const { data: stock }: { data: StockSummary } = await response.json();

  return (
    <div className="space-y-6">
      <Link
        href="/stocks"
        className="inline-flex items-center gap-1 rounded text-sm text-ink-secondary hover:text-primary focus-visible:outline-primary"
      >
        <LayoutIcon name="arrow_back" />
        종목 목록으로
      </Link>

      <StockDetailOverview key={stock.stockId} stock={stock} />
      <StockIncomeFlow stock={stock} />

      <div className="grid gap-6 lg:grid-cols-12">
        <StockAiAnalysis stock={stock} />
        <CompanyRelationPreview stockId={stock.stockId} />
      </div>
    </div>
  );
}
