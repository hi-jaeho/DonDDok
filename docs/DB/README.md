# 돈똑 데이터베이스

MySQL 8.0 신규 설치용 스키마이며, 총 22개 테이블로 구성됩니다. 빈 서버 또는 아직 테이블이 없는 `donddok` DB에서 `mysql -u 계정 -p < schema.sql`로 실행합니다. 기존 테이블이 있다면 신규 설치 파일을 다시 실행하는 대신 별도 마이그레이션을 적용해야 합니다.

| 테이블 | 저장하는 데이터 |
|---|---|
| `users` | 회원 이메일, 비밀번호 해시, 닉네임 |
| `companies` | 발행 회사와 한국 회사의 OpenDART 고유번호 |
| `company_relations` | 회사 간 관계와 이를 뒷받침하는 출처 |
| `stocks` | 지원 종목의 이름, 티커, 국가, 시장, 통화 |
| `company_financials` | 회사별 연간·분기 매출액, 영업이익, 순이익과 출처 |
| `ai_stock_analyses` | 종목별 AI 분석과 분석에 사용한 공시 정보 |
| `portfolios` | 사용자 포트폴리오와 평가 기준 통화. 사용자당 활성 1개 |
| `portfolio_holdings` | 포트폴리오별 보유 수량과 평균 매수가 |
| `daily_market_reports` | 날짜별 공통 시장 리포트와 오디오 정보 |
| `daily_market_report_news` | 공통 리포트가 참고한 뉴스의 제목과 출처 사본 |
| `daily_market_report_indices` | 리포트 기준일에 사용한 지수별 수치 |
| `daily_market_report_sectors` | 리포트 기준일의 주요 시장별 업종 동향 |
| `daily_portfolio_reports` | 공통 리포트를 바탕으로 생성한 포트폴리오별 분석 |
| `daily_portfolio_report_holdings` | 개인 리포트 생성 당시의 보유 종목과 평가값 |
| `daily_portfolio_report_contributions` | 개인 리포트의 보유 종목별 당일 기여도 |
| `chat_sessions` | 사용자의 AI 챗봇 대화방 |
| `chat_messages` | 대화 메시지와 선택적으로 연결된 종목 |
| `community_posts` | 커뮤니티 글, 조회수, 좋아요 수 |
| `post_stock_tags` | 게시글과 관련 종목의 연결 |
| `post_portfolio_snapshots` | 게시 당시 공개 범위와 포트폴리오 사본 |
| `post_likes` | 어떤 사용자가 어떤 글에 좋아요를 눌렀는지 |
| `post_comments` | 게시글 댓글과 작성자 |

## 리포트와 공시 갱신

- 공통 리포트는 날짜별 한 건, 개인 리포트는 공통 리포트와 포트폴리오 조합별 한 건입니다. 공통 리포트는 `published_at`, 개인 리포트는 `generated_at`을 기준 시각으로 저장합니다. 리포트 기능에서 삭제를 제공하지 않습니다.
- 생성에 실제 사용한 뉴스, 지수, 업종 동향을 공통 리포트와 함께 저장합니다. 리포트 조회 시 저장된 자료를 사용합니다. 지수·업종의 비교 기준은 해당 시장의 직전 거래일입니다.
- 개인 리포트의 기여도는 같은 리포트의 보유 종목 사본과 연결합니다. `change_amount`는 해당 종목의 평가액 변화 기여분이며 `valuation_currency` 기준입니다. `weight_percent`는 기여도 계산에 사용한 비중입니다. 원본 보유 사본의 비중은 리포트 생성 시점의 비중입니다. 비교에 필요한 데이터가 없으면 기여도 수치를 NULL로 둡니다.
- 신규·정정 공시를 수집하고 AI 분석을 먼저 생성합니다. 성공하면 해당 공시의 재무 실적과 AI 분석을 애플리케이션에서 **같은 트랜잭션**으로 저장합니다. 어느 한쪽 저장이 실패하면 모두 롤백합니다. AI 호출은 트랜잭션을 열기 전에 완료합니다.
- `analysis_sources`는 `[{"title":"사업보고서","provider":"OpenDART","url":"https://..."}]` 형태의 자료 목록입니다. `checkpoints`는 `[{"quarter":"2026 Q1","item":"영업이익률","detail":"직전 분기 대비 추이 확인"}]` 형태의 체크포인트 목록입니다. `checklist`는 개인 리포트의 확인 항목을 문자열 배열로 저장합니다.
- 기업 관계는 중심 기업에서 관계 기업으로 향하는 방향을 갖습니다. 공시 등으로 확인된 관계는 `VERIFIED`, 근거를 바탕으로 추정한 관계는 `ESTIMATED`로 구분합니다.

## 종목과 재무 실적

- S&P 100, KOSPI 100, TOPIX 100에서 지원할 종목을 `stocks`에 등록합니다. 편입 목록과 회사 연결 데이터는 별도로 넣어야 합니다. `market`에는 종목이 상장된 시장을 저장합니다.
- 같은 회사의 여러 종목에는 동일한 `company_id`를 넣습니다. 자동 연결이 확인되지 않은 종목은 `NULL`로 두고 확인 후 연결합니다.
- 재무 실적은 회사·사업연도·기간·연결/별도 조합당 한 건을 저장합니다. `FY`는 연간, `Q1`~`Q4`는 각 3개월 실적입니다. `CFS`는 연결, `OFS`는 별도입니다. 공시에서 확인할 수 없는 금액은 `NULL`로 둡니다.
- `source_provider`와 `source_report_id`에 제공처와 보고서 ID를 저장합니다. 예를 들어 OpenDART는 제공처에 `OPENDART`, 보고서 ID에 공시 접수번호를 넣습니다. 연간에서 3분기 누적을 빼 4분기를 계산했다면 `comparison_report_id`에도 3분기 보고서 ID를 저장합니다. 원본 공시가 정정되면 관련 실적을 다시 계산합니다.
- 현재가는 종목 상세 화면에 진입할 때 서버가 외부 API에서 조회합니다. 재무 그래프는 MySQL에서 읽습니다.

## 삭제와 복구

- 회원·포트폴리오·커뮤니티 등은 `is_deleted = 1`과 `deleted_at`으로 삭제합니다. 일반 조회에서는 해당 행과 필요한 상위 행의 삭제 상태를 확인합니다. 외래 키의 `RESTRICT`는 참조 중인 행의 물리 삭제를 막습니다.
- 보유 종목, 종목 태그, 좋아요를 다시 등록할 때는 기존 행을 복구하고 `deleted_at`을 비웁니다. 글의 `like_count`를 저장할 때는 좋아요 상태 변경과 같은 트랜잭션에서 갱신합니다.

## 컬럼과 인덱스

- **필수**는 `NOT NULL`, **선택**은 `NULL`을 허용한다는 뜻입니다. 기본값에는 DB가 입력을 생략했을 때 사용하는 값을 적었습니다.
- **PK**는 각 행을 구분하는 기본 키입니다. **UNIQUE**는 같은 값 또는 값 조합의 중복을 막습니다. **INDEX**는 해당 열을 기준으로 조회하거나 정렬할 때 활용됩니다. **FK**는 연결 대상 행이 존재하는지 확인합니다.
- 복합 인덱스는 컬럼 순서가 중요합니다. 예를 들어 `(country, market, is_active)`는 국가로 시작하는 조회에 유용합니다. `is_deleted` 단독 인덱스는 값의 종류가 적어, 실제로 사용되는지는 데이터 분포와 쿼리에 따라 달라집니다.
- 활성 행에만 값을 넣는 생성 컬럼은 DB가 계산합니다. 삭제된 행에는 `NULL`이 들어가며, MySQL의 UNIQUE 인덱스는 여러 `NULL`을 허용합니다.
- 아래 표는 SQL에 명시한 인덱스를 보여줍니다. InnoDB는 FK를 지원하는 인덱스가 없으면 자동으로 추가합니다.

### 1. `users`

회원 이메일, 비밀번호 해시, 닉네임

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `user_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 회원의 내부 번호 |
| `email` | `VARCHAR(255)` | 필수 | — | 로그인 이메일 |
| `password_hash` | `VARCHAR(255)` | 필수 | — | 로그인 검증에 쓰는 비밀번호 해시 |
| `nickname` | `VARCHAR(50)` | 필수 | — | 화면에 표시할 닉네임 |
| `is_deleted` | `TINYINT(1)` | 필수 | `0` | 소프트 삭제 상태. 0은 활성, 1은 삭제 |
| `deleted_at` | `DATETIME` | 선택 | `NULL` | 소프트 삭제한 시각. 활성 상태에서는 NULL |
| `active_email` | `VARCHAR(255)` | 자동 계산 | — | 활성 계정의 이메일. 탈퇴하면 NULL이 되는 자동 계산 값 |
| `created_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 최초로 등록한 시각 |
| `updated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 마지막으로 수정한 시각. DB가 자동 갱신 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `user_id` | 각 행을 구분합니다. |
| `uk_users_active_email` (UNIQUE) | `active_email` | 활성 계정의 이메일 중복을 막고, 활성 이메일 조회에 사용합니다. |
| `idx_users_deleted` (INDEX) | `is_deleted` | 회원의 삭제 상태별 조회를 지원합니다. |

### 2. `companies`

발행 회사와 한국 회사의 OpenDART 고유번호

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `company_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 발행 회사의 내부 번호 |
| `name` | `VARCHAR(100)` | 필수 | — | 회사 정식명 |
| `dart_corp_code` | `CHAR(8)` | 선택 | `NULL` | OpenDART 공시 회사 코드. 해당 코드가 없는 회사는 NULL |
| `created_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 최초로 등록한 시각 |
| `updated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 마지막으로 수정한 시각. DB가 자동 갱신 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `company_id` | 각 행을 구분합니다. |
| `uk_companies_dart_code` (UNIQUE) | `dart_corp_code` | 등록된 OpenDART 회사 코드의 중복을 막고, 해당 코드로 회사를 찾습니다. |

### 3. `company_relations`

회사 간 관계와 이를 뒷받침하는 출처

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `relation_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 기업 관계 행 번호 |
| `company_id` | `BIGINT` | 필수 | — | 중심 기업 번호. FK → `companies.company_id` |
| `related_company_id` | `BIGINT` | 필수 | — | 관계 기업 번호. FK → `companies.company_id` |
| `relation_type` | `VARCHAR(30)` | 필수 | — | 중심 기업 기준 관계 유형. 예를 들어 SUPPLIER는 공급사 |
| `verification_status` | `ENUM('VERIFIED','ESTIMATED')` | 필수 | — | 출처로 확인된 실제 관계 또는 추정 관계 |
| `trade_items` | `TEXT` | 선택 | `NULL` | 거래하거나 공급하는 품목 |
| `ownership_ratio` | `DECIMAL(7,4)` | 선택 | `NULL` | 지분율(%). 12.5는 12.5% |
| `revenue_ratio` | `DECIMAL(7,4)` | 선택 | `NULL` | 중심 기업의 공개 자료 기준 매출 비중(%) |
| `ai_impact_summary` | `TEXT` | 선택 | `NULL` | 관계가 중심 기업에 미칠 영향에 대한 AI 요약 |
| `source_provider` | `VARCHAR(100)` | 필수 | — | 관계를 확인한 자료 제공처 |
| `source_url` | `VARCHAR(1000)` | 필수 | — | 근거 자료의 URL |
| `evidence_text` | `TEXT` | 선택 | `NULL` | 관계 판단의 근거가 된 원문. 확보할 수 있으면 저장 |
| `reference_date` | `DATE` | 필수 | — | 출처 자료가 설명하는 관계의 기준일 |
| `created_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 관계 행 등록 시각 |
| `updated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 관계 행 마지막 갱신 시각 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `relation_id` | 근거가 연결된 관계 행을 구분합니다. |
| `idx_company_relations_company_date` (INDEX) | `company_id, reference_date DESC` | 중심 기업의 관계를 기준일 최신순으로 조회합니다. |
| `idx_company_relations_related` (INDEX) | `related_company_id` | 해당 기업을 관계 기업으로 참조한 행을 조회합니다. |

CHECK 제약으로 중심 기업과 관계 기업이 같은 행의 등록을 막습니다.

### 4. `stocks`

지원 종목의 이름, 티커, 국가, 시장, 통화

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `stock_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 거래 종목의 내부 번호 |
| `company_id` | `BIGINT` | 선택 | `NULL` | 발행 회사 번호. 회사 연결 전에는 NULL. FK → `companies.company_id` |
| `ticker` | `VARCHAR(20)` | 필수 | — | 종목 검색에 쓰는 거래 코드 |
| `name` | `VARCHAR(100)` | 필수 | — | 종목 표시 이름 |
| `country` | `VARCHAR(10)` | 필수 | — | 종목이 속한 국가 코드 |
| `market` | `VARCHAR(30)` | 필수 | — | 상장 거래소 또는 시장 코드 |
| `sector` | `VARCHAR(60)` | 선택 | `NULL` | 업종 분류 |
| `currency` | `VARCHAR(10)` | 필수 | — | 시세와 매수가의 기준 통화 |
| `is_active` | `TINYINT(1)` | 필수 | `1` | 서비스의 활성 종목 목록에 표시할지 여부 |
| `created_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 최초로 등록한 시각 |
| `updated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 마지막으로 수정한 시각. DB가 자동 갱신 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `stock_id` | 각 행을 구분합니다. |
| `uk_stocks_market_ticker` (UNIQUE) | `country, market, ticker` | 같은 국가·시장에 같은 티커가 두 번 등록되는 것을 막고, 세 값으로 종목을 찾습니다. |
| `idx_stocks_name` (INDEX) | `name` | 종목명 일치 검색과 접두어 검색에 유용합니다. 예를 들어 `삼성%`에 활용할 수 있어요. `%삼성%`는 이 인덱스로 검색 범위를 좁히기 어렵습니다. |
| `idx_stocks_market_active` (INDEX) | `country, market, is_active` | 특정 국가·시장의 활성 종목 목록을 조회합니다. |

### 5. `company_financials`

회사별 연간·분기 매출액, 영업이익, 순이익과 출처

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `financial_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 재무 실적 행 번호 |
| `company_id` | `BIGINT` | 필수 | — | 실적을 공시한 회사 번호. FK → `companies.company_id` |
| `fiscal_year` | `SMALLINT UNSIGNED` | 필수 | — | 회사의 사업연도 |
| `period` | `ENUM('FY','Q1','Q2','Q3','Q4')` | 필수 | — | FY는 연간, Q1~Q4는 각 3개월 실적 |
| `statement_type` | `ENUM('CFS','OFS')` | 필수 | — | CFS는 연결, OFS는 별도 |
| `revenue` | `DECIMAL(24,2)` | 선택 | `NULL` | 해당 기간의 매출액 |
| `operating_profit` | `DECIMAL(24,2)` | 선택 | `NULL` | 해당 기간의 영업이익 또는 손실 |
| `net_income` | `DECIMAL(24,2)` | 선택 | `NULL` | 해당 기간의 당기순이익 또는 순손실 |
| `currency` | `CHAR(3)` | 필수 | — | 공시 금액의 통화 |
| `source_provider` | `VARCHAR(30)` | 필수 | — | 공시나 재무 데이터를 받은 제공처 |
| `source_report_id` | `VARCHAR(100)` | 필수 | — | 실적에 사용한 기준 보고서 ID |
| `comparison_report_id` | `VARCHAR(100)` | 선택 | `NULL` | 차감 계산에 사용한 이전 보고서 ID. 직접 공시된 값이면 NULL |
| `created_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 최초로 등록한 시각 |
| `updated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 마지막으로 수정한 시각. DB가 자동 갱신 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `financial_id` | 각 행을 구분합니다. |
| `uk_company_financials_period` (UNIQUE) | `company_id, fiscal_year, period, statement_type` | 회사·사업연도·기간·연결/별도 조합의 중복을 막고, 회사별 실적을 조회합니다. |

### 6. `ai_stock_analyses`

종목별 AI 분석과 분석에 사용한 공시 정보

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `analysis_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | AI 분석 행 번호 |
| `stock_id` | `BIGINT` | 필수 | — | 분석 대상 종목 번호. FK → `stocks.stock_id` |
| `disclosure_quarter` | `VARCHAR(20)` | 필수 | — | 분석한 공시의 분기 또는 사업 기간 |
| `disclosure_source` | `VARCHAR(50)` | 필수 | — | 분석에 사용한 공시의 출처 |
| `disclosed_at` | `DATE` | 필수 | — | 공시 공개일 |
| `summary_status` | `VARCHAR(50)` | 선택 | `NULL` | 핵심 투자 요약 상태 배지. 예를 들어 수익성 회복 국면 |
| `analysis_sources` | `JSON` | 선택 | `NULL` | 분석에 사용한 자료 목록. 각 항목에 자료명·제공처·URL을 저장 |
| `profitability_analysis` | `TEXT` | 선택 | `NULL` | 재무·수익성 진단 내용 |
| `profitability_status` | `VARCHAR(50)` | 선택 | `NULL` | 수익성 진단 상태 배지. 예를 들어 양호 |
| `growth_analysis` | `TEXT` | 선택 | `NULL` | 성장성과 사업부 동향 분석 |
| `growth_status` | `VARCHAR(50)` | 선택 | `NULL` | 성장성 진단 상태 배지. 예를 들어 확대 중 |
| `risk_status` | `VARCHAR(50)` | 선택 | `NULL` | 주요 위험의 상태 배지. 예를 들어 유의 필요 |
| `summary` | `TEXT` | 필수 | — | AI 분석 요약 |
| `strengths` | `TEXT` | 필수 | — | 분석에서 찾은 강점 |
| `risks` | `TEXT` | 필수 | — | 분석에서 찾은 위험 요인 |
| `checkpoints` | `JSON` | 선택 | `NULL` | 분기, 확인 항목, 상세 설명으로 구성된 목록 |
| `is_deleted` | `TINYINT(1)` | 필수 | `0` | 소프트 삭제 상태. 0은 활성, 1은 삭제 |
| `deleted_at` | `DATETIME` | 선택 | `NULL` | 소프트 삭제한 시각. 활성 상태에서는 NULL |
| `created_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 최초로 등록한 시각 |
| `updated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 마지막으로 수정한 시각. DB가 자동 갱신 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `analysis_id` | 각 행을 구분합니다. |
| `idx_ai_analyses_stock_disclosed` (INDEX) | `stock_id, disclosed_at DESC` | 특정 종목의 분석을 공시일 최신순으로 조회합니다. |
| `idx_ai_analyses_deleted` (INDEX) | `is_deleted` | AI 분석의 삭제 상태별 조회를 지원합니다. |

### 7. `portfolios`

사용자 포트폴리오와 평가 기준 통화. 사용자당 활성 1개

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `portfolio_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 포트폴리오 번호 |
| `user_id` | `BIGINT` | 필수 | — | 포트폴리오 소유 회원 번호. FK → `users.user_id` |
| `portfolio_name` | `VARCHAR(100)` | 필수 | — | 회원이 입력한 포트폴리오 이름 |
| `description` | `VARCHAR(500)` | 선택 | `NULL` | 투자 목적이나 개인 메모 |
| `base_currency` | `VARCHAR(10)` | 필수 | `'KRW'` | 포트폴리오 합산 평가에 쓰는 기준 통화 |
| `is_deleted` | `TINYINT(1)` | 필수 | `0` | 소프트 삭제 상태. 0은 활성, 1은 삭제 |
| `deleted_at` | `DATETIME` | 선택 | `NULL` | 소프트 삭제한 시각. 활성 상태에서는 NULL |
| `active_user_id` | `BIGINT` | 자동 계산 | — | 활성 포트폴리오에만 소유 회원 번호를 넣는 자동 계산 값 |
| `created_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 최초로 등록한 시각 |
| `updated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 마지막으로 수정한 시각. DB가 자동 갱신 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `portfolio_id` | 각 행을 구분합니다. |
| `uk_portfolios_active_user` (UNIQUE) | `active_user_id` | 회원당 활성 포트폴리오를 최대 한 개로 제한합니다. |
| `idx_portfolios_user_deleted` (INDEX) | `user_id, is_deleted` | 특정 회원의 활성 포트폴리오나 삭제 이력을 조회합니다. |

### 8. `portfolio_holdings`

포트폴리오별 보유 수량과 평균 매수가

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `holding_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 보유 항목 번호 |
| `portfolio_id` | `BIGINT` | 필수 | — | 종목을 보유한 포트폴리오 번호. FK → `portfolios.portfolio_id` |
| `stock_id` | `BIGINT` | 필수 | — | 보유 종목 번호. FK → `stocks.stock_id` |
| `quantity` | `DECIMAL(18,4)` | 필수 | — | 보유 주식 수량 |
| `avg_buy_price` | `DECIMAL(18,4)` | 필수 | — | 주당 평균 매수가 |
| `is_deleted` | `TINYINT(1)` | 필수 | `0` | 소프트 삭제 상태. 0은 활성, 1은 삭제 |
| `deleted_at` | `DATETIME` | 선택 | `NULL` | 소프트 삭제한 시각. 활성 상태에서는 NULL |
| `created_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 최초로 등록한 시각 |
| `updated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 마지막으로 수정한 시각. DB가 자동 갱신 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `holding_id` | 각 행을 구분합니다. |
| `uk_holdings_portfolio_stock` (UNIQUE) | `portfolio_id, stock_id` | 같은 포트폴리오에 같은 종목이 두 번 등록되는 것을 막고, 재등록할 기존 행을 찾습니다. |
| `idx_holdings_stock` (INDEX) | `stock_id` | 특정 종목을 담은 보유 항목을 찾습니다. |
| `idx_holdings_portfolio_deleted` (INDEX) | `portfolio_id, is_deleted` | 포트폴리오의 활성 보유 종목을 조회합니다. |

### 9. `daily_market_reports`

날짜별 공통 시장 리포트와 오디오 정보

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `market_report_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 공통 리포트 번호 |
| `report_date` | `DATE` | 필수 | — | 리포트 기준 날짜 |
| `published_at` | `DATETIME` | 필수 | — | 실제 게시 일시 |
| `title` | `VARCHAR(200)` | 필수 | — | 리포트 제목 |
| `market_summary` | `TEXT` | 필수 | — | 시장 상황 요약 |
| `market_trend_report` | `TEXT` | 필수 | — | 주요 시장의 움직임을 설명하는 상세 시장 동향 본문 |
| `market_sentiment` | `ENUM('BULLISH','MILDLY_BULLISH','NEUTRAL','MILDLY_BEARISH','BEARISH')` | 필수 | — | 시장 심리. 순서대로 강세·완만한 강세·보합·완만한 약세·약세 |
| `macro_highlights` | `TEXT` | 선택 | `NULL` | 주요 거시경제 내용 |
| `audio_title` | `VARCHAR(150)` | 선택 | `NULL` | 오디오 표시 제목 |
| `audio_url` | `VARCHAR(500)` | 선택 | `NULL` | 오디오 파일 주소 |
| `audio_duration_sec` | `INT` | 선택 | `NULL` | 오디오 길이(초) |
| `source_label` | `VARCHAR(120)` | 선택 | `NULL` | 데이터나 기사 출처 표시 문구 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `market_report_id` | 각 행을 구분합니다. |
| `uk_daily_market_reports_date` (UNIQUE) | `report_date` | 같은 날짜의 공통 리포트를 한 건으로 제한하고, 날짜로 조회합니다. |

### 10. `daily_market_report_news`

공통 리포트가 참고한 뉴스의 제목과 출처 사본

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `news_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 참고 뉴스 행 번호 |
| `market_report_id` | `BIGINT` | 필수 | — | 이 뉴스를 참고한 공통 시장 리포트 번호. FK → `daily_market_reports.market_report_id` |
| `title` | `VARCHAR(500)` | 필수 | — | 리포트 생성 시점의 기사 제목 |
| `publisher` | `VARCHAR(150)` | 필수 | — | 언론사 이름 |
| `published_at` | `DATETIME` | 필수 | — | 기사 발행 시각 |
| `news_url` | `VARCHAR(1000)` | 필수 | — | 원문 기사 URL |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `news_id` | 참고 뉴스 행을 구분합니다. |
| `idx_market_report_news_published` (INDEX) | `market_report_id, published_at DESC` | 리포트별 참고 뉴스를 발행 시각 최신순으로 조회합니다. |

### 11. `daily_market_report_indices`

리포트 기준일에 사용한 지수별 수치

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `market_report_id` | `BIGINT` | 필수 | — | 기준일을 가진 공통 시장 리포트 번호. FK → `daily_market_reports.market_report_id` |
| `index_code` | `VARCHAR(30)` | 필수 | — | 지수를 식별하는 코드 |
| `index_value` | `DECIMAL(18,4)` | 필수 | — | 리포트 기준일의 지수 값 |
| `change_points` | `DECIMAL(18,4)` | 선택 | `NULL` | 직전 거래일 대비 지수 변화량(포인트). 비교값이 없으면 NULL |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `market_report_id, index_code` | 리포트마다 지수별 한 건을 저장하고 조회합니다. |

### 12. `daily_market_report_sectors`

리포트 기준일의 주요 시장별 업종 동향

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `market_report_id` | `BIGINT` | 필수 | — | 공통 시장 리포트 번호. FK → `daily_market_reports.market_report_id` |
| `market` | `VARCHAR(30)` | 필수 | — | 업종 동향을 집계한 시장 코드 |
| `sector_name` | `VARCHAR(100)` | 필수 | — | 업종 이름 |
| `change_percent` | `DECIMAL(9,4)` | 필수 | — | 직전 거래일 대비 업종 등락률(%) |
| `summary` | `VARCHAR(500)` | 필수 | — | 업종 동향 한 줄 요약 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `market_report_id, market, sector_name` | 리포트 내 시장·업종 조합별 중복을 막고 목록을 조회합니다. |

### 13. `daily_portfolio_reports`

공통 리포트를 바탕으로 생성한 포트폴리오별 분석

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `portfolio_report_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 개인 리포트 번호 |
| `market_report_id` | `BIGINT` | 필수 | — | 분석에 사용한 공통 리포트 번호. FK → `daily_market_reports.market_report_id` |
| `portfolio_id` | `BIGINT` | 필수 | — | 분석 대상 포트폴리오 번호. FK → `portfolios.portfolio_id` |
| `title` | `VARCHAR(200)` | 필수 | — | 개인 포트폴리오 리포트 제목 |
| `valuation_currency` | `CHAR(3)` | 필수 | — | 리포트 생성 당시 평가 기준 통화. 종목별 기여 금액에도 적용 |
| `key_contributing_stocks` | `TEXT` | 선택 | `NULL` | 핵심 기여 종목과 기여 이유 요약 |
| `key_contributing_sectors` | `TEXT` | 선택 | `NULL` | 핵심 기여 업종과 기여 이유 요약 |
| `positive_factors` | `TEXT` | 선택 | `NULL` | 포트폴리오에 긍정적으로 작용한 요인 |
| `cautions` | `TEXT` | 선택 | `NULL` | 확인해야 할 위험과 유의 사항 |
| `checklist` | `JSON` | 선택 | `NULL` | 사용자가 확인할 체크리스트 배열 |
| `personalized_summary` | `TEXT` | 필수 | — | 회원의 보유 종목에 맞춘 요약 |
| `impact_analysis` | `TEXT` | 필수 | — | 시장 이슈가 보유 종목에 미치는 영향 |
| `action_items` | `TEXT` | 선택 | `NULL` | 회원이 확인할 항목 |
| `generated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 개인 리포트를 생성한 시각 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `portfolio_report_id` | 각 행을 구분합니다. |
| `uk_daily_portfolio_report` (UNIQUE) | `market_report_id, portfolio_id` | 같은 공통 리포트와 포트폴리오 조합당 개인 리포트를 한 건으로 제한합니다. |
| `idx_daily_portfolio_reports_portfolio` (INDEX) | `portfolio_id, generated_at DESC` | 특정 포트폴리오의 개인 리포트를 생성 시각 최신순으로 조회합니다. |

### 14. `daily_portfolio_report_holdings`

개인 리포트 생성 당시의 보유 종목과 평가값

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `snapshot_holding_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 리포트 보유 항목 사본 번호 |
| `portfolio_report_id` | `BIGINT` | 필수 | — | 사본을 보관하는 개인 리포트 번호. FK → `daily_portfolio_reports.portfolio_report_id` |
| `stock_id` | `BIGINT` | 필수 | — | 사본의 종목 번호. FK → `stocks.stock_id` |
| `quantity` | `DECIMAL(18,4)` | 필수 | — | 리포트 생성 당시 보유 수량 |
| `avg_buy_price` | `DECIMAL(18,4)` | 필수 | — | 리포트 생성 당시 주당 평균 매수가 |
| `reference_price` | `DECIMAL(18,4)` | 선택 | `NULL` | 평가에 사용한 주당 기준 가격 |
| `market_value_at_generation` | `DECIMAL(20,4)` | 선택 | `NULL` | 리포트 생성 시 계산한 해당 종목의 평가액 |
| `weight_percent` | `DECIMAL(8,4)` | 선택 | `NULL` | 전체 평가액에서 해당 종목이 차지한 비중(%) |
| `captured_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 보유 현황을 복사한 시각 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `snapshot_holding_id` | 각 행을 구분합니다. |
| `uk_report_snapshot_stock` (UNIQUE) | `portfolio_report_id, stock_id` | 개인 리포트마다 같은 종목의 보유 사본이 두 번 저장되지 않도록 합니다. |
| `idx_report_snapshot_stock` (INDEX) | `stock_id` | 특정 종목이 포함된 리포트 사본을 찾습니다. |

### 15. `daily_portfolio_report_contributions`

개인 리포트의 보유 종목별 당일 기여도

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `portfolio_report_id` | `BIGINT` | 필수 | — | 개인 리포트 번호. FK → `daily_portfolio_report_holdings.portfolio_report_id` |
| `stock_id` | `BIGINT` | 필수 | — | 기여도를 계산한 보유 종목 번호. FK → `daily_portfolio_report_holdings.stock_id` |
| `company_name` | `VARCHAR(100)` | 필수 | — | 보고서 생성 시점의 회사 표시 이름 |
| `weight_percent` | `DECIMAL(8,4)` | 선택 | `NULL` | 기여도 계산에 적용한 종목 비중(%) |
| `change_amount` | `DECIMAL(24,4)` | 선택 | `NULL` | 해당 종목이 당일 포트폴리오 가치에 기여한 금액. 개인 리포트의 평가 통화 기준 |
| `change_percent` | `DECIMAL(12,4)` | 선택 | `NULL` | 해당 종목의 전 거래일 대비 가격 등락률(%) |
| `summary` | `VARCHAR(500)` | 필수 | — | 기여도 한 줄 요약 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `portfolio_report_id, stock_id` | 개인 리포트별로 같은 종목의 기여도를 한 건만 저장합니다. |

두 컬럼을 묶은 FK가 같은 개인 리포트의 보유 종목 사본을 참조합니다.

### 16. `chat_sessions`

사용자의 AI 챗봇 대화방

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `session_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 대화방 번호 |
| `user_id` | `BIGINT` | 필수 | — | 대화방 소유 회원 번호. FK → `users.user_id` |
| `title` | `VARCHAR(120)` | 필수 | — | 대화방 목록에 표시할 제목 |
| `is_deleted` | `TINYINT(1)` | 필수 | `0` | 소프트 삭제 상태. 0은 활성, 1은 삭제 |
| `deleted_at` | `DATETIME` | 선택 | `NULL` | 소프트 삭제한 시각. 활성 상태에서는 NULL |
| `created_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 최초로 등록한 시각 |
| `updated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 마지막으로 수정한 시각. DB가 자동 갱신 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `session_id` | 각 행을 구분합니다. |
| `idx_chat_sessions_user_created` (INDEX) | `user_id, is_deleted, created_at DESC` | 특정 회원의 활성 대화방을 생성 시각 최신순으로 조회합니다. |

### 17. `chat_messages`

대화 메시지와 선택적으로 연결된 종목

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `message_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 메시지 번호 |
| `session_id` | `BIGINT` | 필수 | — | 메시지가 속한 대화방 번호. FK → `chat_sessions.session_id` |
| `role` | `VARCHAR(20)` | 필수 | — | 발화자 역할. 예를 들어 user 또는 assistant |
| `content` | `TEXT` | 필수 | — | 메시지 본문 |
| `referenced_stock_id` | `BIGINT` | 선택 | `NULL` | 메시지에서 언급한 종목 번호. FK → `stocks.stock_id` |
| `is_deleted` | `TINYINT(1)` | 필수 | `0` | 소프트 삭제 상태. 0은 활성, 1은 삭제 |
| `deleted_at` | `DATETIME` | 선택 | `NULL` | 소프트 삭제한 시각. 활성 상태에서는 NULL |
| `created_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 최초로 등록한 시각 |
| `updated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 마지막으로 수정한 시각. DB가 자동 갱신 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `message_id` | 각 행을 구분합니다. |
| `idx_chat_messages_session_created` (INDEX) | `session_id, is_deleted, created_at ASC` | 특정 대화방의 활성 메시지를 작성 시각이 이른 순서부터 조회합니다. |

### 18. `community_posts`

커뮤니티 글, 조회수, 좋아요 수

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `post_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 게시글 번호 |
| `user_id` | `BIGINT` | 필수 | — | 게시글 작성자 번호. FK → `users.user_id` |
| `category` | `VARCHAR(20)` | 필수 | — | 글 분류 코드 |
| `title` | `VARCHAR(200)` | 필수 | — | 게시글 제목 |
| `content` | `TEXT` | 필수 | — | 게시글 본문 |
| `view_count` | `INT` | 필수 | `0` | 저장된 조회수 |
| `like_count` | `INT` | 필수 | `0` | 저장된 활성 좋아요 수 |
| `is_recommended` | `TINYINT(1)` | 필수 | `0` | 추천 글 목록에 포함할지 여부 |
| `is_deleted` | `TINYINT(1)` | 필수 | `0` | 소프트 삭제 상태. 0은 활성, 1은 삭제 |
| `deleted_at` | `DATETIME` | 선택 | `NULL` | 소프트 삭제한 시각. 활성 상태에서는 NULL |
| `created_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 최초로 등록한 시각 |
| `updated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 마지막으로 수정한 시각. DB가 자동 갱신 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `post_id` | 각 행을 구분합니다. |
| `idx_posts_category_created` (INDEX) | `category, is_deleted, created_at DESC` | 특정 분류의 활성 글을 작성 시각 최신순으로 조회합니다. |
| `idx_posts_recommended_likes` (INDEX) | `is_recommended, is_deleted, like_count DESC` | 활성 추천 글을 좋아요가 많은 순서로 조회합니다. |
| `idx_posts_user_deleted` (INDEX) | `user_id, is_deleted` | 특정 회원이 작성한 글을 삭제 상태별로 조회합니다. |

### 19. `post_stock_tags`

게시글과 관련 종목의 연결

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `post_id` | `BIGINT` | 필수 | — | 태그가 붙은 게시글 번호. FK → `community_posts.post_id` |
| `stock_id` | `BIGINT` | 필수 | — | 태그로 연결한 종목 번호. FK → `stocks.stock_id` |
| `is_deleted` | `TINYINT(1)` | 필수 | `0` | 소프트 삭제 상태. 0은 활성, 1은 삭제 |
| `deleted_at` | `DATETIME` | 선택 | `NULL` | 소프트 삭제한 시각. 활성 상태에서는 NULL |
| `created_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 최초로 등록한 시각 |
| `updated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 마지막으로 수정한 시각. DB가 자동 갱신 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `post_id, stock_id` | 같은 게시글에 같은 종목을 한 번만 연결합니다. |
| `idx_post_stock_tags_stock` (INDEX) | `stock_id, is_deleted` | 특정 종목의 활성 태그를 찾습니다. 게시글을 표시할 때 글의 삭제 상태도 확인합니다. |

### 20. `post_portfolio_snapshots`

게시 당시 공개 범위와 포트폴리오 사본

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `snapshot_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 공개 포트폴리오 사본 번호 |
| `post_id` | `BIGINT` | 필수 | — | 사본을 게시한 글 번호. FK → `community_posts.post_id` |
| `portfolio_id` | `BIGINT` | 선택 | `NULL` | 원본 포트폴리오 번호. 연결이 없으면 NULL. FK → `portfolios.portfolio_id` |
| `privacy_scope` | `VARCHAR(20)` | 필수 | — | 게시글에서 사본을 공개할 범위 |
| `total_return_rate` | `DECIMAL(8,2)` | 선택 | `NULL` | 게시 시점의 전체 수익률(%) |
| `total_value` | `DECIMAL(20,2)` | 선택 | `NULL` | 게시 시점의 전체 평가액 |
| `holdings_snapshot` | `JSON` | 필수 | — | 공개할 보유 내역의 JSON 사본 |
| `captured_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 포트폴리오를 복사한 시각 |
| `updated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 마지막으로 수정한 시각. DB가 자동 갱신 |
| `is_deleted` | `TINYINT(1)` | 필수 | `0` | 소프트 삭제 상태. 0은 활성, 1은 삭제 |
| `deleted_at` | `DATETIME` | 선택 | `NULL` | 소프트 삭제한 시각. 활성 상태에서는 NULL |
| `active_post_id` | `BIGINT` | 자동 계산 | — | 활성 사본에만 게시글 번호를 넣는 자동 계산 값 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `snapshot_id` | 각 행을 구분합니다. |
| `uk_post_snapshot_active_post` (UNIQUE) | `active_post_id` | 게시글 하나에 활성 포트폴리오 사본을 최대 한 건 허용합니다. |
| `idx_post_snapshot_portfolio` (INDEX) | `portfolio_id` | 특정 원본 포트폴리오에서 만든 공개 사본을 찾습니다. |

### 21. `post_likes`

어떤 사용자가 어떤 글에 좋아요를 눌렀는지

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `post_id` | `BIGINT` | 필수 | — | 좋아요를 받은 게시글 번호. FK → `community_posts.post_id` |
| `user_id` | `BIGINT` | 필수 | — | 좋아요를 누른 회원 번호. FK → `users.user_id` |
| `is_deleted` | `TINYINT(1)` | 필수 | `0` | 소프트 삭제 상태. 0은 활성, 1은 삭제 |
| `deleted_at` | `DATETIME` | 선택 | `NULL` | 소프트 삭제한 시각. 활성 상태에서는 NULL |
| `created_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 최초로 등록한 시각 |
| `updated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 마지막으로 수정한 시각. DB가 자동 갱신 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `post_id, user_id` | 한 회원이 같은 게시글에 좋아요를 한 번만 등록합니다. |
| `idx_post_likes_user` (INDEX) | `user_id, is_deleted` | 특정 회원의 활성 좋아요 목록을 조회합니다. |

### 22. `post_comments`

게시글 댓글과 작성자

| 컬럼 | 타입 | 입력 | 기본값 | 설명 |
|---|---|---|---|---|
| `comment_id` | `BIGINT` | 필수 | `AUTO_INCREMENT` | 댓글 번호 |
| `post_id` | `BIGINT` | 필수 | — | 댓글이 달린 게시글 번호. FK → `community_posts.post_id` |
| `user_id` | `BIGINT` | 필수 | — | 댓글 작성자 번호. FK → `users.user_id` |
| `content` | `TEXT` | 필수 | — | 댓글 본문 |
| `is_deleted` | `TINYINT(1)` | 필수 | `0` | 소프트 삭제 상태. 0은 활성, 1은 삭제 |
| `deleted_at` | `DATETIME` | 선택 | `NULL` | 소프트 삭제한 시각. 활성 상태에서는 NULL |
| `created_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 최초로 등록한 시각 |
| `updated_at` | `DATETIME` | 필수 | `CURRENT_TIMESTAMP` | 행을 마지막으로 수정한 시각. DB가 자동 갱신 |

| 인덱스 | 컬럼 | 역할 |
|---|---|---|
| PRIMARY KEY | `comment_id` | 각 행을 구분합니다. |
| `idx_post_comments_post_created` (INDEX) | `post_id, is_deleted, created_at ASC` | 특정 글의 활성 댓글을 작성 시각이 이른 순서부터 조회합니다. |
| `idx_post_comments_user_deleted` (INDEX) | `user_id, is_deleted` | 특정 회원이 작성한 댓글을 삭제 상태별로 조회합니다. |
