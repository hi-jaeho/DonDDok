package com.donddok.portfolio.dto;

import java.util.List;

// 포트폴리오 조회 시 프론트엔드에 전달할 데이터
public record PortfolioResponse(

   // 1. 포트폴리오 및 보유 종목 등록 여부
   boolean hasPortfolio,  // 포트폴리오 등록 여부
   boolean hasHoldings,   // 보유 종목 존재 여부

    // 2. 포트폴리오 기본 정보
    Long portfolioId,       // 포트폴리오 고유 ID
    String portfolioName,   // 포트폴리오 이름
    String description,     // 투자 목적 메모
    String baseCurrency,    // 기준 통화

    // 3. 보유 종목 목록
    List<HoldingResponse> holdings

) {
}