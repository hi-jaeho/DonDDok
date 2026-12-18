export type StockSummary = {
  stockId: number;
  ticker: string;
  name: string;
  nameKo: string | null;
  country: string;
  market: string;
  sector: string | null;
  currency: string;
};
