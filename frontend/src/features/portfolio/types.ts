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