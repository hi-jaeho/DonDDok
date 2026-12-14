# Donddok (돈똑) — 시스템 아키텍처 설계서

본 문서는 기능 명세서(9개 메뉴: `LG`, `DH`, `SS`, `SR`, `PF`, `DR`, `CB`, `CM`, `US`)와 MySQL 8.0 데이터베이스 스키마(22개 테이블, `schema.sql` / `README.md`)를 기반으로 **Donddok AI 주식 투자 의사결정 지원 플랫폼**의 전체 시스템 구조, 계층별 역할, 데이터 흐름 및 트랜잭션 경계를 정의합니다.

---

## 1. 아키텍처 개요 및 설계 원칙

1. **관심사 분리 (API 서버 vs 배치/AI 파이프라인)**
   - 사용자 요청(대시보드, 종목 탐색, 포트폴리오, 챗봇 스트리밍, 커뮤니티)은 **API Server**가 저지연으로 처리합니다.
   - 공시 수집(OpenDART), 일간 시장·포트폴리오 리포트 생성, 오디오 브리핑(TTS) 생성 등 고비용·비동기 작업은 **Batch & AI Worker**가 분리 실행합니다.
2. **트랜잭션 경계 최소화 (AI 호출 분리)**
   - 신규·정정 공시 분석 시 외부 AI(LLM) 호출은 DB 트랜잭션 외부에서 선완료한 뒤, 성공 시 `company_financials`와 `ai_stock_analyses`를 애플리케이션 레벨의 **단일 MySQL 트랜잭션**으로 원자적 커밋(실패 시 전체 롤백)합니다.
3. **실시간 시세와 정형 데이터 저장소 분리**
   - 재무 실적(`company_financials`), AI 분석(`ai_stock_analyses`), 데일리 리포트(`daily_market_reports` 등)는 MySQL에서 일관성 있게 조회합니다.
   - 종목 현재가·실시간 지수는 종목 상세·대시보드 진입 시 API 서버가 외부 시세 API에서 직접 조회(필요 시 단기 캐시)하여 최신성을 보장합니다.
4. **이력 불변성 및 소프트 삭제**
   - 리포트(`daily_market_reports`, `daily_portfolio_reports`)와 커뮤니티 공유 사본(`post_portfolio_snapshots`)은 생성 시점의 보유 종목·비중·뉴스·지수를 스냅샷 테이블에 고정 저장해 사후 왜곡을 방지합니다.
   - 회원(`users`), 포트폴리오(`portfolios`), 챗봇(`chat_sessions`), 커뮤니티(`community_posts`, `post_comments`)는 `is_deleted` / `deleted_at` 소프트 삭제를 사용하며, `active_email`, `active_user_id`, `active_post_id` 생성 컬럼(Generated Column)으로 활성 데이터만 유일성(`UNIQUE`)을 보장합니다.

---

## 2. 기술 스택 · 프레임워크 · 버전 표준

| 영역 | 기술 / 프레임워크 | 권장 버전 | 선정 근거 및 주요 역할 |
|---|---|---|---|
| **Runtime / Package** | Node.js / pnpm | `22 LTS` / `9.x` | 프론트엔드 빌드 및 개발 환경 표준 |
| **Frontend Core** | Next.js (App Router) / React / TypeScript | `15.x` / `19.x` / `5.7.x` | SSR·SEO 지원, 타입 안정성 및 App Router 기반 라우팅 |
| **UI / Styling** | Tailwind CSS / Material Symbols | `3.4.x` | `DESIGN.md` 및 `tailwind.config.js` 디자인 토큰 100% 연동 |
| **State / Chart** | TanStack Query / ECharts | `5.x` / `5.x` | 실시간 시세 캐싱, 주가·포트폴리오 비중·기업 관계도 그래프 |
| **API Server** | Java / Spring Boot | `21 LTS` / `3.4.x` | 회원·포트폴리오·리포트·커뮤니티 API, `@Transactional` 원자성 보장 |
| **ORM / Migration** | Spring Data JPA + QueryDSL / Flyway | `3.4.x` / `10.x` | MySQL 8.0 정형 쿼리 및 스키마 버전 마이그레이션 관리 |
| **AI & Batch Worker** | Python / FastAPI / APScheduler | `3.12.x` / `0.115.x` / `3.10.x` | OpenDART 공시 파싱, LLM 분석·챗봇 SSE 스트리밍, TTS 배치 |
| **Database** | MySQL (InnoDB, `utf8mb4_unicode_ci`) | `8.0.x` | 22개 테이블 스키마(`schema.sql`), Generated Column 유일성 제어 |
| **Cache / Session** | Redis | `7.4.x` | Spring Session 저장소, 시세 단기 캐시(TTL), 챗봇 일일 한도 카운터 |
| **Storage / CDN** | AWS S3 (개발: MinIO) / CloudFront | — | 시황·맞춤 오디오 MP3(`audio_url`) 저장 및 저지연 스트리밍 |
| **Reverse Proxy** | Nginx | `1.26.x` | TLS 종단, `/api`·`/ai` 라우팅, 챗봇 SSE(`proxy_buffering off`) |
| **Container / CI·CD** | Docker / Docker Compose / GitHub Actions | `27.x` / `v2` | 개발·운영 환경 일치 및 자동 테스트·빌드·배포 파이프라인 |
| **Monitoring** | Prometheus + Grafana / Sentry | — | API·배치 메트릭 모니터링 및 프론트·백엔드 예외 실시간 추적 |

---

## 3. 계층별 구성 요소

### 3.1 Client Layer (Web Frontend)
- **구성**: SPA/SSR 웹 애플리케이션 (반응형 데스크톱 1280px+ 기준)
- **메뉴 모듈 매핑**:
  - `LG` 로그인·회원가입 / `US` 계정 설정 (세션 기반 인증, 알림·오디오 설정)
  - `DH` 대시보드 (시장 지표, 총 평가 자산, 데일리 브리핑·오디오 플레이어, 관심·보유 종목 요약)
  - `SS` 종목검색 / `SR` 종목탐색 (상단 자동완성, 전체 목록, 종목 상세, AI 종합 분석, 기업 관계도 그래프)
  - `PF` 포트폴리오 (1인 1활성 포트폴리오, 보유 종목 CRUD, 비중 시각화)
  - `DR` 데일리리포트 (달력 조회, 시장 동향, 포트폴리오 맞춤 요약, 시황/개인화 오디오 플레이어)
  - `CB` AI 챗봇 (우측 접이식 대화 기록 패널, SSE/WebSocket 스트리밍 응답, 중단/재생성/복사)
  - `CM` 커뮤니티 (게시글 목록·작성·상세, 종목 태그, 포트폴리오 스냅샷 공유, 좋아요/댓글)

### 3.2 Application & API Layer (Backend Server)
- **인증·인가 필터**: 세션 쿠키 검증(`users.is_deleted = 0` 확인), 비로그인/탈퇴 계정 접근 차단.
- **도메인 서비스**:
  - `AuthService` (`LG`, `US`): 회원가입(`active_email` 중복 검증), 로그인/세션 발급·파기, 비밀번호 변경, 회원 탈퇴(소프트 삭제).
  - `StockService` (`SS`, `SR`): 종목 검색/자동완성(`stocks` 인덱스 조회), 실시간 현재가 외부 API 연동, 재무 실적·AI 분석·기업 관계도(`VERIFIED`/`ESTIMATED`) 조회.
  - `PortfolioService` (`PF`, `DH`): 활성 포트폴리오(`uk_portfolios_active_user`) 생성·조회, 보유 종목 추가/복구(`uk_holdings_portfolio_stock`)·수정·삭제, 실시간 평가액/비중 산출.
  - `ReportService` (`DR`, `DH`): 날짜별 공통 시장 리포트 및 개인화 리포트 조회, 오디오 스트리밍 URL(CDN) 제공.
  - `ChatbotService` (`CB`): 대화방(`chat_sessions`)·메시지(`chat_messages`) 관리, 질의 의도 파악(종목/포트폴리오 컨텍스트 바인딩), 일일 이용 한도(Rate Limiter) 검증, LLM 스트리밍 중계 및 중단 처리.
  - `CommunityService` (`CM`): 게시글 CRUD, 종목 태그(`post_stock_tags`) 및 포트폴리오 공개 스냅샷(`post_portfolio_snapshots`) 저장, 좋아요 토글(`post_likes` + `community_posts.like_count` 단일 트랜잭션 갱신), 댓글 CRUD.

### 3.3 Batch & AI Pipeline Layer (Scheduler & Worker)
- **OpenDART 공시 동기화 워커**:
  1. `companies.dart_corp_code` 기준으로 신규·정정 공시 수집.
  2. 외부 LLM 호출로 재무 요약·강점·리스크·체크포인트 생성 (트랜잭션 외부).
  3. 성공 시 `company_financials`(연간 `FY`/분기 `Q1~Q4`, 연결 `CFS`/별도 `OFS`)와 `ai_stock_analyses`를 **단일 트랜잭션**으로 저장·갱신.
- **데일리 & 오디오 리포트 생성 워커 (`DR`)**:
  1. 장 마감 후 시장 지수(`daily_market_report_indices`), 업종 동향(`daily_market_report_sectors`), 주요 뉴스(`daily_market_report_news`) 수집.
  2. LLM으로 공통 시장 리포트(`daily_market_reports`) 생성 및 TTS 엔진으로 오디오 브리핑 생성 → Object Storage 업로드(`audio_url`).
  3. 활성 포트폴리오별로 당시 보유 종목(`daily_portfolio_report_holdings`)과 기여도(`daily_portfolio_report_contributions`)를 스냅샷으로 고정하고 개인화 요약(`daily_portfolio_reports`) 생성.

### 3.4 Data & Storage Layer
- **MySQL 8.0 (InnoDB, `utf8mb4_unicode_ci`)**: 6개 도메인 총 **22개 테이블**
  - 회원: `users` (1)
  - 기업·종목·재무·AI분석: `companies`, `company_relations`, `stocks`, `company_financials`, `ai_stock_analyses` (5)
  - 포트폴리오: `portfolios`, `portfolio_holdings` (2)
  - 데일리 리포트: `daily_market_reports`, `daily_market_report_news`, `daily_market_report_indices`, `daily_market_report_sectors`, `daily_portfolio_reports`, `daily_portfolio_report_holdings`, `daily_portfolio_report_contributions` (7)
  - AI 챗봇: `chat_sessions`, `chat_messages` (2)
  - 커뮤니티: `community_posts`, `post_stock_tags`, `post_portfolio_snapshots`, `post_likes`, `post_comments` (5)
- **Object Storage & CDN**: 시황/개인화 오디오 브리핑 파일 저장 및 저지연 스트리밍 전송.
- **In-Memory Cache (Redis 권장)**: HTTP 세션 저장소, 실시간 주가/지수 단기 캐시, AI 챗봇 일일 질문 횟수 한도(Rate Limiting) 카운터.

### 3.5 External Services
- **OpenDART API**: 한국 상장사 공시 원문 및 재무제표 수집.
- **Market Price & Index API**: KOSPI 100 / S&P 100 / TOPIX 100 실시간 시세 및 주요 지수·환율 조회.
- **Financial News API**: 당일 시장 주요 뉴스 수집.
- **LLM / AI Engine**: 종목 종합 분석, 기업 관계 영향 요약, 데일리 브리핑 생성, AI 챗봇 스트리밍 응답.
- **TTS Engine**: 데일리 시장·맞춤 오디오 브리핑 음성 합성.

---

## 4. 핵심 데이터 흐름 요약

| 흐름 | 트리거 | 주요 처리 경로 | 정합성·예외 정책 |
|---|---|---|---|
| **공시·AI 분석 갱신** | 배치 스케줄러 | OpenDART 수집 → LLM 분석 → MySQL 단일 트랜잭션(`company_financials` + `ai_stock_analyses`) | AI 호출은 트랜잭션 밖에서 실행, DB 저장 실패 시 전량 롤백 |
| **종목 상세 조회 (`SS`/`SR`)** | 사용자 화면 진입 | API 서버 → MySQL(재무/AI분석/관계도) + 외부 시세 API(현재가) 병렬 조회 | 외부 시세 실패 시 안내 메시지 반환(`FS-SS-028`), 재무 그래프는 DB 유지 |
| **데일리 리포트 생성 (`DR`)** | 일간 배치 | 지수·업종·뉴스 수집 → 공통 리포트 + TTS(Object Storage) → 포트폴리오별 스냅샷 & 개인 리포트 | 생성 시점 보유 비중·평가가치 스냅샷 고정, 비교 데이터 부재 시 `NULL` 허용 |
| **AI 챗봇 질의 (`CB`)** | 사용자 질문 전송 | 한도 검증(Cache) → 의도/종목/포트폴리오 컨텍스트 조회 → LLM 스트리밍 → 완료/중단 시 `chat_messages` 저장 | 질문 전송 시 즉시 저장, 답변은 완료 또는 중단 시 저장, 공백/2,000자 초과 차단 |
| **커뮤니티 좋아요 (`CM`)** | 좋아요 클릭 | `post_likes` 등록/복구/소프트 삭제 + `community_posts.like_count` 증감 | 동일 트랜잭션 내에서 상태 변경과 카운트 동기화 |
