package com.donddok.portfolio.dto;

import java.math.BigDecimal;

// 보유 종목 수정 시 프론트엔드에서 전달받는 데이터
public record HoldingUpdateRequest(

    // 보유 수량
    BigDecimal quantity,

    // 평균 매입 단가
    BigDecimal avgBuyPrice

) {
}