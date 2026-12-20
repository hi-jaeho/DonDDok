import { apiFetch } from "@/shared/api/client";
import type {
	PortfolioCreateRequest,
	PortfolioResponse,
	Stock,
	HoldingCreateRequest,
	HoldingUpdateRequest,
} from "./types";

// 1. 포트폴리오 생성 성공 시 반환받는 데이터
interface PortfolioCreateResponse {
	portfolioId: number;
}

// 2. 포트폴리오 생성 요청
export async function createPortfolio(
	request: PortfolioCreateRequest
): Promise<PortfolioCreateResponse> {
	const response = await apiFetch("/api/v1/portfolios", {
		method: "POST",
		body: JSON.stringify(request),
	});

	// 2.1 포트폴리오 생성 실패 처리
	if (!response.ok) {
		const error = await response.json().catch(() => null);

		throw new Error(
			error?.message ?? "포트폴리오 등록에 실패했습니다."
		);
	}

	// 2.2 생성된 포트폴리오 ID 반환
	return response.json();
}

// 3. 로그인한 사용자의 포트폴리오 및 보유 종목 조회
export async function getMyPortfolio(): Promise<PortfolioResponse> {
	const response = await apiFetch("/api/v1/portfolios/me", {
		method: "GET",
		cache: "no-store",
	});

	// 3.1 로그인 인증 실패 처리
	if (response.status === 401) {
		throw new Error("로그인이 필요합니다.");
	}

	// 3.2 포트폴리오 조회 실패 처리
	if (!response.ok) {
		const error = await response.json().catch(() => null);

		throw new Error(
			error?.message ?? "포트폴리오 조회에 실패했습니다."
		);
	}

	// 3.3 포트폴리오 조회 결과 반환
	return response.json();
}

// 4. 기존 보유 종목을 제외한 추가 가능 종목 검색
export async function searchAvailableStocks(
	keyword: string,
	signal?: AbortSignal
): Promise<Stock[]> {

	// 4.1 검색어가 없으면 서버 요청 생략
	if (!keyword.trim()) return [];

	// 4.2 검색어를 URL 요청 형식으로 변환
	const params = new URLSearchParams({
		q: keyword.trim(),
	});

	// 4.3 로그인한 사용자의 추가 가능 종목 조회
	const response = await apiFetch(
		`/api/v1/portfolios/me/searchable-stocks?${params}`,
		{
			method: "GET",
			cache: "no-store",
			signal,
		}
	);

	// 4.4 로그인 인증 실패 처리
	if (response.status === 401) {
		throw new Error("로그인이 필요합니다.");
	}

	// 4.5 종목 검색 실패 처리
	if (!response.ok) {
		const error = await response.json().catch(() => null);

		throw new Error(
			error?.message ?? "종목 검색에 실패했습니다."
		);
	}

	// 4.6 검색 결과 반환
	return response.json();
}

// 5. 기존 포트폴리오에 보유 종목 추가
export async function addHolding(
	request: HoldingCreateRequest
): Promise<{ holdingId: number }> {
	const response = await apiFetch(
		"/api/v1/portfolios/me/holdings",
		{
			method: "POST",
			body: JSON.stringify(request),
		}
	);

	// 로그인 인증 실패 처리
	if (response.status === 401) {
		throw new Error("로그인이 필요합니다.");
	}

	// 보유 종목 추가 실패 처리
	if (!response.ok) {
		const error = await response.json().catch(() => null);

		throw new Error(
			error?.message ?? "보유 종목 추가에 실패했습니다."
		);
	}

	// 등록된 보유 종목 ID 반환
	return response.json();
}
	// 6. 기존 보유 종목의 수량 및 평균 매입 단가 수정
	export async function updateHolding(
			holdingId: number,
			request: HoldingUpdateRequest
	): Promise<void> {
			const response = await apiFetch(
					`/api/v1/portfolios/me/holdings/${holdingId}`,
					{
							method: "PATCH",
							body: JSON.stringify(request),
					}
			);

			// 로그인 인증 실패 처리
			if (response.status === 401) {
					throw new Error("로그인이 필요합니다.");
			}

			// 보유 종목 수정 실패 처리
			if (!response.ok) {
					const error = await response.json().catch(() => null);

					throw new Error(
							error?.message ?? "보유 종목 수정에 실패했습니다."
					);
			}
	}

	// 7. 기존 보유 종목 삭제
	export async function deleteHolding(
			holdingId: number
	): Promise<void> {
			const response = await apiFetch(
					`/api/v1/portfolios/me/holdings/${holdingId}`,
					{
							method: "DELETE",
					}
			);

			// 로그인 인증 실패 처리
			if (response.status === 401) {
					throw new Error("로그인이 필요합니다.");
			}

			// 보유 종목 삭제 실패 처리
			if (!response.ok) {
					const error = await response.json().catch(() => null);

					throw new Error(
							error?.message ?? "보유 종목 삭제에 실패했습니다."
					);
			}
	}