package com.donddok.stocks.relation.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

// 기업 관계도 조회 응답 데이터
public record CompanyRelationResponse(

        // 1. 중심 기업 정보
        CenterCompany centerCompany,

        // 2. 관계 기업 목록
        List<Relation> relations

) {

    // 3. 관계도 중심 기업 정보
    public record CenterCompany(

            Long companyId,         // 기업 고유 ID
            String name,            // 기업명
            String ticker           // 종목 코드

    ) {
    }

    // 4. 개별 관계 기업 정보
    public record Relation(

            // 4-1. 관계 및 기업 식별 정보
            Long relationId,
            Long relatedCompanyId,
            String relatedCompanyName,

            // 4-2. 관계 유형 및 검증 상태
            // SHAREHOLDER, INVESTMENT, SUPPLIER, CUSTOMER
            String relationType,

            // VERIFIED: 실제 관계, ESTIMATED: 추정 관계
            String verificationStatus,

            // 4-3. 주요 거래 및 지분 정보
            String tradeItems,             // 주요 거래 품목
            BigDecimal ownershipRatio,     // 지분율
            BigDecimal revenueRatio,       // 매출 비중

            // 4-4. AI 기업 관계 영향 분석
            String aiImpactSummary,

            // 4-5. 관계 정보 출처 및 근거
            String sourceProvider,         // 데이터 제공처
            String sourceUrl,              // 원문 URL
            String evidenceText,           // 관계 확인 근거
            LocalDate referenceDate        // 데이터 기준일

    ) {
    }
}