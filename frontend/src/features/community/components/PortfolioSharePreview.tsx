import { usePortfolioAnalysis } from "@/features/portfolio/hooks/usePortfolioAnalysis";
import type { PortfolioResponse } from "@/features/portfolio/types";
import { useStockMarketData, yahooSymbol } from "@/features/stock/hooks/useStockMarketData";
import type { PortfolioScope } from "../types";
import PortfolioSnapshotCard from "./PortfolioSnapshotCard";

export default function PortfolioSharePreview({ portfolio, scope }: {
  portfolio: PortfolioResponse;
  scope: PortfolioScope;
}) {
  const marketStocks = portfolio.holdings.map((holding) => ({
    ...holding,
    name: holding.stockName,
    nameKo: null,
    sector: null,
  }));
  const performance = scope === "PERFORMANCE";
  const quotes = useStockMarketData(marketStocks, "quotes", performance);
  const { analysis, analysisError } = usePortfolioAnalysis(
    performance ? marketStocks.map((stock) => ({
      stockId: stock.stockId,
      currency: stock.currency,
      currentPrice: quotes[yahooSymbol(stock)]?.price ?? null,
    })) : [],
    portfolio.baseCurrency ?? "KRW",
  );
  const metrics = new Map(analysis?.holdings.map((holding) => [holding.holdingId, holding]));
  const missingQuote = performance && marketStocks.some((stock) => quotes[yahooSymbol(stock)] === null);

  return (
    <div className="space-y-2">
      <PortfolioSnapshotCard title="내 포트폴리오 미리보기" snapshot={{
        scope,
        totalReturnRate: analysis?.totalReturnRate ?? null,
        holdings: portfolio.holdings.map((holding) => ({
          name: holding.stockName,
          ticker: holding.ticker,
          weight: metrics.get(holding.holdingId)?.assetWeight ?? null,
          returnRate: metrics.get(holding.holdingId)?.returnRate ?? null,
        })),
      }} />
      {performance && !analysis && (
        <p role="status" className="text-xs text-ink-secondary">
          {missingQuote || analysisError ? "시세 또는 환율을 불러오지 못했습니다." : "시세와 환율을 반영하는 중…"}
        </p>
      )}
    </div>
  );
}
