# Donddok (돈똑) — API 명세서 (REST & SSE)

본 문서는 `기능 명세서`의 9개 메뉴(`LG`, `DH`, `SS`, `SR`, `PF`, `DR`, `CB`, `CM`, `US`), `schema.sql`(MySQL 8.0, 22개 테이블), 그리고 `ARCHITECTURE.md`(`Spring Boot 3.4` `/api/v1` + `FastAPI 0.115` `/ai/v1`)를 기준으로 클라이언트-서버 간 API 계약을 정의합니다.

---

## 1. 공통 규약

- **Base URL**:
  - Core API (Spring Boot 3.4): `/api/v1`
  - AI Streaming / Worker API (FastAPI 0.115): `/ai/v1` (Nginx 1.26에서 `/ai/v1/*` 프록시, `proxy_buffering off`)
- **인증 방식**: HttpOnly · Secure · SameSite=Lax 세션 쿠키 (`SESSION`, Redis 7.4 저장)
- **날짜/시각 형식**: ISO-8601 (`YYYY-MM-DD`, `YYYY-MM-DDTHH:mm:ss+09:00`)
- **공통 성공 응답 포맷**:
```json
{
  "success": true,
  "data": {},
  "timestamp": "2026-12-14T09:30:00+09:00"
}
```
- **공통 에러 응답 포맷**:
```json
{
  "success": false,
  "error": {
    "code": "COMMON_VALIDATION_ERROR",
    "message": "입력값이 올바르지 않습니다.",
    "details": [{ "field": "email", "reason": "이미 사용 중인 이메일입니다." }]
  },
  "timestamp": "2026-12-14T09:30:00+09:00"
}
```
- **주요 HTTP 상태 코드**: `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `429 Too Many Requests`, `502 Bad Gateway` (외부 시세/AI 연동 실패)

---

## 2. `LG` 로그인 & 회원가입 (`users`)

| 기능 ID | Method | Endpoint | 인증 | 설명 |
|---|---|---|---|---|
| `FS-LG-001` | `POST` | `/api/v1/auth/signup` | 불필요 | 회원가입 (`active_email` 중복 검증) |
| `FS-LG-002` | `POST` | `/api/v1/auth/login` | 불필요 | 이메일·비밀번호 로그인 및 세션 발급 |
| `FS-LG-003` | `POST` | `/api/v1/auth/logout` | 필수 | 현재 인증 세션 파기 |

### `POST /api/v1/auth/signup`
- **Request**:
```json
{ "email": "kim@donddok.kr", "password": "Password1!", "nickname": "김투자" }
```
- **Response (`201 Created`)**:
```json
{ "success": true, "data": { "userId": 101, "email": "kim@donddok.kr", "nickname": "김투자" } }
```
- **예외**: `409 Conflict` (`AUTH_DUPLICATE_EMAIL` — 활성 계정 이메일 중복)

### `POST /api/v1/auth/login`
- **Request**: `{ "email": "kim@donddok.kr", "password": "Password1!" }`
- **Response (`200 OK`)**: `{ "success": true, "data": { "userId": 101, "nickname": "김투자" } }` + `Set-Cookie: SESSION=...`

---

## 3. `US` 계정 설정 (`users`)

| 기능 ID | Method | Endpoint | 인증 | 설명 |
|---|---|---|---|---|
| `FS-US-001` | `GET` | `/api/v1/users/me` | 필수 | 기본 회원 정보 조회 (이메일, 닉네임, 가입일) |
| `FS-US-002~006` | `PATCH` | `/api/v1/users/me/password` | 필수 | 현재 비밀번호 검증 후 새 비밀번호 변경 |
| `FS-US-007~008` | `GET` / `PATCH` | `/api/v1/users/me/preferences` | 필수 | 리포트 알림·맞춤 오디오 자동재생·기본 배속 조회/자동 저장 |
| `FS-US-011~014` | `DELETE` | `/api/v1/users/me` | 필수 | 회원 탈퇴(소프트 삭제) 및 관련 데이터 처리·세션 파기 |

### `PATCH /api/v1/users/me/preferences` (`FS-US-008~010`)
- **Request**:
```json
{
  "dailyReportAlert": true,
  "portfolioReportAlert": true,
  "autoPlayPortfolioAudio": true,
  "defaultAudioSpeed": 1.2
}
```
- **참고**: `defaultAudioSpeed` 허용값은 `1.0`, `1.2`, `1.5`.

---

## 4. `DH` 대시보드

| 기능 ID | Method | Endpoint | 인증 | 설명 |
|---|---|---|---|---|
| `FS-DH-001~011` | `GET` | `/api/v1/dashboard` | 필수 | 시장 지수·총 평가자산·보유 비중·오늘의 AI 데일리 브리핑·주요 종목 통합 조회 |

### `GET /api/v1/dashboard`
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "asOf": "2026-12-14T09:30:00+09:00",
    "marketIndices": [
      { "indexCode": "KOSPI", "value": 2684.52, "changePoints": 18.4, "changePercent": 0.69 },
      { "indexCode": "NASDAQ", "value": 19842.10, "changePoints": 112.3, "changePercent": 0.57 },
      { "indexCode": "USD_KRW", "value": 1398.50, "changePoints": -3.2, "changePercent": -0.23 }
    ],
    "portfolioSummary": {
      "hasPortfolio": true,
      "portfolioId": 12,
      "baseCurrency": "KRW",
      "totalValue": 48500000,
      "totalProfitLoss": 4250000,
      "returnRate": 9.61,
      "holdingCount": 6,
      "weights": [
        { "stockId": 1, "ticker": "005930", "name": "삼성전자", "weightPercent": 34.2 }
      ]
    },
    "dailyBriefing": {
      "reportDate": "2026-12-14",
      "publishedAt": "2026-12-14T08:00:00+09:00",
      "title": "반도체 업황 반등과 미 금리 동결 기대감",
      "summary": "...",
      "audioUrl": "https://cdn.donddok.kr/audio/2026-12-14-market.mp3",
      "audioDurationSec": 185
    },
    "featuredStocks": [
      {
        "stockId": 1, "ticker": "005930", "name": "삼성전자", "market": "KOSPI",
        "currentPrice": 74500, "changePercent": 1.64, "aiAnalysisStatus": "UPDATED"
      }
    ]
  }
}
```
- **미등록 처리 (`FS-DH-008`)**: 활성 포트폴리오가 없으면 `portfolioSummary.hasPortfolio = false` 반환.

---

## 5. `SS` 종목검색 & `SR` 종목탐색 (`stocks`, `companies`, `company_financials`, `ai_stock_analyses`, `company_relations`)

| 기능 ID | Method | Endpoint | 인증 | 설명 |
|---|---|---|---|---|
| `FS-SS-001~003`, `012~013` | `GET` | `/api/v1/stocks/autocomplete?q={keyword}` | 선택 | 상단바 종목명·티커 실시간 자동완성 (최대 10건) |
| `FS-SS-009~011`, `014` | `GET` | `/api/v1/stocks` | 선택 | 전체 종목 목록 조회 (국가·시장·섹터 필터, 시가총액 정렬, 페이징) |
| `FS-SS-004~008`, `015~028` | `GET` | `/api/v1/stocks/{stockId}` | 선택 | 종목 상세 (외부 실시간 시세 + MySQL 재무·배당·차트·뉴스 요약) |
| `FS-SS-024` | `GET` | `/api/v1/stocks/compare?stockIds=1,2` | 선택 | 복수 종목 주가·재무·투자지표 비교 |
| `FS-SR-006~012` | `GET` | `/api/v1/stocks/{stockId}/ai-analysis` | 선택 | AI 기업 종합 분석 상세 (`ai_stock_analyses` + `company_financials`) |
| `FS-SR-013~022` | `GET` | `/api/v1/stocks/{stockId}/relations` | 선택 | 기업 관계도 상세 (`company_relations`: `VERIFIED`/`ESTIMATED`, AI 영향 요약) |

### 종목 검색

- `GET /api/v1/stocks/autocomplete?q={keyword}`는 활성 종목을 최대 10건 반환합니다. `GET /api/v1/stocks?q={keyword}`는 일치하는 활성 종목을 모두 반환합니다. `q`가 비어 있으면 활성 종목 전체를 반환합니다.
- 원어 종목명, 한글 종목명, 티커의 일부로 검색할 수 있습니다. 정확히 일치하는 종목을 먼저 보여주고, 자동완성은 빈 검색어에 빈 목록을 반환합니다.
- 응답의 `data`는 `stockId`, `ticker`, `name`, `nameKo`, `country`, `market`, `sector`, `currency`를 담은 배열입니다. 상세 API에서 현재 구현된 기본 정보에도 같은 필드가 포함됩니다.

- 검색 화면은 프론트의 `GET /api/market-data/quotes?symbols=AAPL&symbols=005930.KS`를 통해 시세 서비스의 `GET /prices/quotes`를 호출합니다. 한 요청에 최대 16개 Yahoo 티커를 보내며, 응답은 티커별 `{ "price": 100, "changePercent": 1.25 }` 객체입니다. 시세를 가져오지 못한 티커의 값은 `null`입니다.

- `GET /api/market-data/valuations?symbols=AAPL&symbols=005930.KS`는 시세 서비스의 `GET /prices/valuations`를 호출합니다. 응답은 티커별 `marketCapKrw`, `trailingPe`, `priceToBook`, `returnOnEquityPercent`, `dividendYieldPercent`입니다. 미국·일본 종목의 시가총액은 Yahoo Finance 환율을 적용해 원화로 비교합니다. 개별 지표가 제공되지 않으면 해당 값은 `null`입니다.

- 상세 차트의 `GET /api/market-data/history/{symbol}?period=3mo`는 시세 서비스의 `GET /prices/{symbol}`로 연결됩니다. 기간은 `7d`, `1mo`, `3mo`, `1y`를 사용하며 거래일별 `date`와 `close`를 반환합니다. 기존 시세 서비스 주소의 기본 기간은 `5d`입니다.

- 시세, 투자 지표, 일별 주가 이력의 응답에는 `fetchedAt`(마지막 제공처 조회 시각)과 `stale`(갱신 시점을 지난 캐시인지 여부)이 포함됩니다.

### `GET /api/v1/stocks/{stockId}` (`FS-SS-004~008`, `FS-SS-027~028`)
- **특징**: 현재가·등락률은 외부 시세 API 실시간 조회, 재무 실적(`FY`/`Q1~Q4`, `CFS`/`OFS`)은 MySQL 조회. 외부 시세 실패 시 `priceStatus: "UNAVAILABLE"`과 안내 메시지 반환 (`FS-SS-028`).

### `GET /api/v1/stocks/{stockId}/relations` (`FS-SR-013~022`)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "centerCompany": { "companyId": 10, "name": "삼성전자", "ticker": "005930" },
    "relations": [
      {
        "relationId": 501,
        "relatedCompanyId": 24,
        "relatedCompanyName": "Apple",
        "relationType": "CUSTOMER",
        "verificationStatus": "VERIFIED",
        "tradeItems": "모바일 OLED 패널 · 메모리 반도체",
        "ownershipRatio": null,
        "revenueRatio": 14.2,
        "aiImpactSummary": "...",
        "sourceProvider": "OpenDART",
        "sourceUrl": "https://dart.fss.or.kr/...",
        "referenceDate": "2026-09-30"
      }
    ]
  }
}
```
- **미공개 처리 (`FS-SR-021`)**: `ownershipRatio` 또는 `revenueRatio`가 `null`이면 프론트에서 `"미공개"`로 렌더링.

---

## 6. `PF` 포트폴리오 (`portfolios`, `portfolio_holdings`)

| 기능 ID | Method | Endpoint | 인증 | 설명 |
|---|---|---|---|---|
| `FS-PF-001~002`, `006`, `014~015` | `GET` | `/api/v1/portfolios/me` | 필수 | 내 활성 포트폴리오 및 보유 종목·평가액·비중 조회 (`hasPortfolio` 포함) |
| `FS-PF-005` | `POST` | `/api/v1/portfolios` | 필수 | 새 포트폴리오 등록 (1인 1활성 제한 `uk_portfolios_active_user`) |
| `FS-PF-007~008` | `GET` | `/api/v1/portfolios/me/searchable-stocks?q={keyword}` | 필수 | 기존 보유 종목을 제외한 추가 가능 종목 검색 |
| `FS-PF-009~011`, `FS-SR-001` | `POST` | `/api/v1/portfolios/me/holdings` | 필수 | 보유 종목 추가 (기존 소프트 삭제 행 존재 시 복구) |
| `FS-PF-010`, `012` | `PATCH` | `/api/v1/portfolios/me/holdings/{holdingId}` | 필수 | 보유 수량·평균 매수가 수정 |
| `FS-PF-013` | `DELETE` | `/api/v1/portfolios/me/holdings/{holdingId}` | 필수 | 보유 종목 소프트 삭제 (`is_deleted = 1`) |

### `POST /api/v1/portfolios/me/holdings`
- **Request**: `{ "stockId": 1, "quantity": 25.0000, "avgBuyPrice": 71200.0000 }`
- **유효성 검증 (`FS-PF-010~011`)**: `quantity > 0`, `avgBuyPrice > 0`. 이미 활성 보유 중이면 `409 Conflict` (`PF_DUPLICATE_HOLDING`).

---

## 7. `DR` 데일리리포트 (`daily_market_reports`, `daily_portfolio_reports`)

| 기능 ID | Method | Endpoint | 인증 | 설명 |
|---|---|---|---|---|
| `FS-DR-001~004`, `024~025` | `GET` | `/api/v1/reports/daily?date=YYYY-MM-DD` | 필수 | 특정 날짜(기본: 최신 발행일)의 공통 시장 + 개인화 리포트 메타·오디오 조회 |
| `FS-DR-024~025` | `GET` | `/api/v1/reports/daily/calendar?month=YYYY-MM` | 필수 | 월별 리포트 발행 날짜 목록 조회 (달력 선택용) |
| `FS-DR-006~012` | `GET` | `/api/v1/reports/daily/{reportDate}/market` | 필수 | 시장 동향 분석 상세 (지수, 업종 동향, 참고 뉴스 사본, 시황 오디오) |
| `FS-DR-013~024` | `GET` | `/api/v1/reports/daily/{reportDate}/portfolio` | 필수 | 내 포트폴리오 맞춤 요약 상세 (스냅샷 보유 비중, 종목별 기여도, 맞춤 오디오) |

- **미등록 처리 (`FS-DR-024`)**: 활성 포트폴리오가 없으면 `portfolioReport: null`, `hasPortfolio: false` 반환.

---

## 8. `CB` AI 챗봇 (`chat_sessions`, `chat_messages`)

| 기능 ID | Method | Endpoint | 인증 | 설명 |
|---|---|---|---|---|
| `FS-CB-004` | `GET` | `/api/v1/chat/sessions` | 필수 | 활성 대화방 목록 조회 (`created_at DESC`) |
| `FS-CB-004` | `GET` | `/api/v1/chat/sessions/{sessionId}/messages` | 필수 | 특정 대화방의 메시지 이력 조회 (`created_at ASC`) |
| `FS-CB-007` | `DELETE` | `/api/v1/chat/sessions/{sessionId}` | 필수 | 대화 내역 소프트 삭제 |
| `FS-CB-009` | `PATCH` | `/api/v1/chat/sessions/{sessionId}` | 필수 | 대화 제목 수정 (공백 불가) |
| `FS-CB-001~003`, `005~006`, `008`, `010~014`, `017`, `019~021`, `023~024` | `POST` | `/ai/v1/chat/stream` | 필수 | 질문 전송 및 SSE 스트리밍 답변 생성 (`sessionId` 미전달 시 신규 세션 자동 생성) |
| `FS-CB-015` | `POST` | `/ai/v1/chat/sessions/{sessionId}/messages/{messageId}/regenerate` | 필수 | 동일 질문 기반 답변 재생성 (SSE 스트리밍) |
| `FS-CB-014` | `POST` | `/ai/v1/chat/sessions/{sessionId}/abort` | 필수 | 진행 중인 SSE 스트리밍 생성 중단 및 부분 답변 저장 |

### `POST /ai/v1/chat/stream` (`text/event-stream`)
- **Request**:
```json
{
  "sessionId": 42,
  "message": "삼성전자와 SK하이닉스의 현재 PER, PBR 기준으로 밸류에이션 차이를 알려줘.",
  "includePortfolioContext": false
}
```
- **검증 및 한도 (`FS-CB-001`, `FS-CB-024`)**: 공백 또는 2,000자 초과 시 `400 Bad Request`, Redis 일일 질의 한도 초과 시 `429 Too Many Requests` (`CB_QUOTA_EXCEEDED`).
- **SSE Event Stream**:
  - `event: meta` → `{"sessionId": 42, "userMessageId": 301, "title": "삼성전자 vs SK하이닉스 밸류에이션 비교"}`
  - `event: token` → `{"delta": "2026년 12월 14일 금융 데이터 기준..."}`
  - `event: card` → `{"type": "valuation_compare", "items": [...]}`
  - `event: done` → `{"assistantMessageId": 302, "sources": ["금융 데이터 API (2026.12.14)"], "disclaimer": "투자 권유 아님"}`
  - `event: error` → `{"code": "AI_GENERATION_FAILED", "message": "답변 생성에 실패했습니다."}`

---

## 9. `CM` 커뮤니티 (`community_posts`, `post_stock_tags`, `post_portfolio_snapshots`, `post_likes`, `post_comments`)

| 기능 ID | Method | Endpoint | 인증 | 설명 |
|---|---|---|---|---|
| `FS-CM-001` | `GET` | `/api/v1/community/posts?category=&recommended=&page=&size=` | 선택 | 게시글 목록 조회 (분류 필터, 추천 글, 페이징) |
| `FS-CM-002` | `GET` | `/api/v1/community/posts/{postId}` | 선택 | 게시글 상세, 종목 태그, 포트폴리오 스냅샷, 댓글, 본인 좋아요 여부 조회 |
| `FS-CM-003` | `POST` | `/api/v1/community/posts` | 필수 | 게시글 작성 (선택적 종목 태그 및 포트폴리오 스냅샷 첨부) |
| `FS-CM-004` | `PATCH` | `/api/v1/community/posts/{postId}` | 필수 | 본인 게시글 제목·본문 수정 |
| `FS-CM-005` | `DELETE` | `/api/v1/community/posts/{postId}` | 필수 | 본인 게시글 소프트 삭제 |
| `FS-CM-009` | `POST` | `/api/v1/community/posts/{postId}/like` | 필수 | 게시글 추천 등록/취소 토글 (`post_likes` + `like_count` 단일 트랜잭션) |
| `FS-CM-006` | `POST` | `/api/v1/community/posts/{postId}/comments` | 필수 | 댓글 작성 |
| `FS-CM-007` | `PATCH` | `/api/v1/community/comments/{commentId}` | 필수 | 본인 댓글 수정 |
| `FS-CM-008` | `DELETE` | `/api/v1/community/comments/{commentId}` | 필수 | 본인 댓글 소프트 삭제 |
