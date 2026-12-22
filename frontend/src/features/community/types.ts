export const postCategories = {
  GENERAL: "일반",
  STOCK_ANALYSIS: "종목 분석",
  MARKET_OUTLOOK: "시장 전망",
  PORTFOLIO_SHARE: "포트폴리오 공유",
  DISCUSSION: "질문 · 토론",
} as const;

export type PostCategory = keyof typeof postCategories;
export type PortfolioScope = "HOLDINGS" | "PERFORMANCE";

export type PortfolioSnapshot = {
  scope: PortfolioScope;
  totalReturnRate: number | null;
  holdings: {
    name: string;
    ticker: string;
    weight: number | null;
    returnRate: number | null;
  }[];
};

export type StockTag = {
  stockId: number;
  name: string;
  ticker: string;
};
