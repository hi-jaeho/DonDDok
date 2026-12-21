
//기존 보유 종목 제외한 검색 기능 구현


package com.donddok.portfolio.dto;
public record SearchableStockResponse(

    // 1. 종목 기본 정보
    Long stockId,       // 종목 고유 ID
    String stockName,   // 종목명
    String ticker,      // 종목코드

    // 2. 거래 정보
    String country,     // 국가
    String market,      // 거래 시장
    String currency     // 거래 통화

) {    
}