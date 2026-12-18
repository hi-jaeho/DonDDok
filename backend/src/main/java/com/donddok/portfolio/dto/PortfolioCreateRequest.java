package com.donddok.portfolio.dto;

import java.util.List;

// 포트폴리오 생성 시 프론트엔드에서 전달받는 데이터
public record PortfolioCreateRequest(

    // 1. 포트폴리오 기본 정보
    String portfolioName,  // 포트폴리오 이름
    String description,    // 투자 목적 메모
    String baseCurrency,   // 기준 통화 (KRW, USD, JPY)

    // 2. 보유 종목 목록
    List<HoldingCreateRequest> holdings

) {
}