// 1. 기업 관계 유형
export type RelationType =
  | "SHAREHOLDER" // 주요 주주
  | "INVESTMENT"  // 출자 기업
  | "SUPPLIER"    // 공급사
  | "CUSTOMER";   // 고객사

// 2. 기업 관계 검증 상태
export type VerificationStatus =
  | "VERIFIED"    // 공시로 확인된 실제 관계
  | "ESTIMATED";  // AI 및 리포트 기반 추정 관계

// 3. 관계도 중심 기업 정보
export interface CenterCompany {
  companyId: number;
  name: string;
  ticker: string;
}

// 4. 개별 관계 기업 정보
export interface CompanyRelation {
  // 4-1. 기업 식별 정보
  relationId: number;
  relatedCompanyId: number;
  relatedCompanyName: string;

  // 4-2. 관계 유형 및 검증 상태
  relationType: RelationType;
  verificationStatus: VerificationStatus;

  // 4-3. 거래 및 지분 정보
  tradeItems: string | null;
  ownershipRatio: number | null;
  revenueRatio: number | null;

  // 4-4. AI 거래 영향 요약
  aiImpactSummary: string | null;

  // 4-5. 데이터 출처 및 근거
  sourceProvider: string;
  sourceUrl: string;
  evidenceText: string | null;
  referenceDate: string;
}

// 5. 기업 관계도 전체 조회 결과
export interface CompanyRelationResponse {
  centerCompany: CenterCompany;
  relations: CompanyRelation[];
}

// 6. 기업 관계도 API 응답 구조
export type CompanyRelationApiResponse =
  | {
      success: true;
      data: CompanyRelationResponse;
      timestamp: string;
    }
  | {
      success: false;
      error: {
        code: string;
        message: string;
      };
      timestamp: string;
    };