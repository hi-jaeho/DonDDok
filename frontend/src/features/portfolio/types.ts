// 1. 포트폴리오 기준 통화
export type Currency = "KRW" | "USD" | "JPY";

// 2. 포트폴리오 기본 정보
export interface PortfolioBasicInfo {
    portfolioName: string;  // 포트폴리오 이름
    description: string;    // 투자 목적 메모
    baseCurrency: Currency; // 기준 통화
}

// 3. 종목 검색 결과 정보
export interface Stock {
    stockId: number;  // 종목 고유 ID
    stockName: string; // 종목명
    ticker: string;   // 종목코드
    country: string;  // 국가
    market: string;   // 거래 시장
    currency: string; // 거래 통화
}

// 4. 보유 종목 입력 정보
export interface Holding extends Stock {
    quantity: number;    // 보유 수량
    avgBuyPrice: number; // 평균 매입 단가
}

// 5. 보유 종목 등록 요청 데이터
export interface HoldingCreateRequest {
    stockId: number;     // 종목 고유 ID
    quantity: number;    // 보유 수량
    avgBuyPrice: number; // 평균 매입 단가
}

// 6. 포트폴리오 생성 요청 데이터
export interface PortfolioCreateRequest extends PortfolioBasicInfo {
    holdings: HoldingCreateRequest[]; // 등록할 보유 종목 목록
}

// 7. 보유 종목 수정 요청 데이터
export interface HoldingUpdateRequest {
    quantity: number;    // 수정할 보유 수량
    avgBuyPrice: number; // 수정할 평균 매입 단가
}
// 8. 보유 종목 조회 응답 데이터
export interface HoldingResponse {
  holdingId: number;   // 보유 종목 등록 ID
  stockId: number;     // 종목 고유 ID
  stockName: string;   // 종목명
  ticker: string;      // 종목코드
  country: string;     // 국가 코드
  market: string;      // 거래 시장
  currency: string;    // 거래 통화
  quantity: number;    // 보유 수량
  avgBuyPrice: number; // 평균 매입 단가
}

// 9. 포트폴리오 조회 응답 데이터
export interface PortfolioResponse {
  hasPortfolio: boolean;         // 포트폴리오 등록 여부
  hasHoldings: boolean;          // 보유 종목 존재 여부
  portfolioId: number | null;    // 포트폴리오 ID
  portfolioName: string | null;  // 포트폴리오 이름
  description: string | null;    // 투자 목적 메모
  baseCurrency: Currency | null; // 기준 통화
  holdings: HoldingResponse[];   // 보유 종목 목록
}


// 자산 분석 요청 데이터
export interface PortfolioAnalysisRequest {
    currentPrices: Record<number, number>; // 종목 ID별 현재가
    exchangeRates: Record<string, number>; // 통화별 원화 환율
}

// 개별 보유 종목 자산 분석 결과
export interface HoldingAnalysisResponse {
    holdingId: number;
    stockId: number;
    currentPrice: number;
    currency: string;
    purchaseAmount: number;   // 매입금액
    evaluationAmount: number; // 평가금액
    profitLoss: number;       // 평가손익
    returnRate: number;       // 수익률
    assetWeight: number;      // 투자 비중
}

// 포트폴리오 전체 자산 분석 결과
export interface PortfolioAnalysisResponse {
    portfolioId: number;
    baseCurrency: Currency;
    totalPurchaseAmount: number;   // 총 매입금액
    totalEvaluationAmount: number; // 총 평가금액
    totalProfitLoss: number;       // 총 평가손익
    totalReturnRate: number;       // 전체 수익률
    holdings: HoldingAnalysisResponse[];
}