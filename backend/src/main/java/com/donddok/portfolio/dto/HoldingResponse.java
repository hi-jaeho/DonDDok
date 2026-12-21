package com.donddok.portfolio.dto;

import java.math.BigDecimal;

// 보유 종목 조회 시 프론트엔드에 전달할 데이터
public record HoldingResponse(

    // 1. 보유 종목 식별 정보
    Long holdingId,        // 보유 종목 등록 ID
    Long stockId,          // 종목 고유 ID

    // 2. 종목 기본 정보
    String stockName,     // 종목명
    String ticker,        // 종목코드
    String country,       // 국가 코드
    String market,        // 거래 시장
    String currency,      // 거래 통화

    // 3. 보유 정보
    BigDecimal quantity,   // 보유 수량
    BigDecimal avgBuyPrice // 평균 매입 단가

) {
}