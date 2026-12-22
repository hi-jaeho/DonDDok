import type {
  CompanyRelationResponse,
  CompanyRelationApiResponse,
} from "./types";

// 1. 선택한 종목의 기업 관계도 조회
export async function getCompanyRelations(
  stockId: number,
  signal?: AbortSignal
): Promise<CompanyRelationResponse> {

  // 2. 종목 ID 유효성 확인
  if (!Number.isSafeInteger(stockId) || stockId <= 0) {
    throw new Error("올바른 종목 ID를 입력해주세요.");
  }

  // 3. 기업 관계도 조회 API 요청
  const response = await fetch(
    `/api/v1/stocks/${stockId}/relations`,
    {
      method: "GET",
      cache: "no-store",
      signal,
    }
  );

  // 4. 서버 응답 데이터 변환
  const result: CompanyRelationApiResponse | null =
    await response.json().catch(() => null);

  // 5. 조회 실패 처리
  if (!response.ok || !result?.success) {
    throw new Error(
      result?.success === false
        ? result.error?.message ?? "기업 관계도 조회에 실패했습니다."
        : "기업 관계도 조회에 실패했습니다."
    );
  }

  // 6. 중심 기업 및 관계 기업 목록 반환
  return result.data;
}