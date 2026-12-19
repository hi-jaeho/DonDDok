# DonDDok
부자되기 위한 주식 투자 지원 서비스

## 파이썬 코드 부분 실행
cd backend/market-data

### 최초 1회
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
### 서버 실행
.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000


## 프로젝트 구조

- `frontend/`은 Next.js 15, React 19, TypeScript 화면입니다.
- `backend/`는 Java 21, Spring Boot 3.4 REST API입니다.
- `docs/`에는 Stitch에서 받은 [아키텍처](docs/architecture.md), [API](docs/api.md), [디자인](docs/design.md), [DB 문서](docs/database.md), [MySQL DDL](docs/mysql-ddl.md)이 있습니다.

## 로컬 실행

Node.js 22와 Java 21을 설치한 뒤, 저장소 루트에서 터미널 두 개를 열어 실행합니다. 서버 터미널의 `java -version`으로 Java 21이 선택되어 있는지 확인합니다.

서버

```sh
cd backend
./gradlew bootRun
```

Windows에서는 `gradlew.bat bootRun`을 실행합니다.

프론트엔드

```sh
cd frontend
npx --yes pnpm@9.15.9 install --frozen-lockfile
npx --yes pnpm@9.15.9 dev
```

브라우저에서 [localhost:3000](http://localhost:3000)을 열고 대시보드에서 **서버 연결 확인**을 누릅니다. `"status":"UP"`이 보이면 프론트에서 서버까지 연결된 상태입니다. 서버 주소를 바꿀 때는 `frontend/.env.example`을 `frontend/.env.local`로 복사하고 `BACKEND_URL`을 수정합니다.

백엔드 로그인과 `GET /api/v1/users/me`가 구현되면 `frontend/.env.local`에 `AUTH_REQUIRED=true`를 설정해 로그인한 사용자만 메인 화면에 접근하도록 합니다.

### 종목 검색 실행

빈 MySQL에서 저장소 루트 기준으로 아래 명령을 실행하면 `donddok`에 테이블 22개와 종목 301개를 등록합니다. Workbench에서는 같은 파일을 열어 전체 실행할 수 있습니다.

```sh
mysql -u root -p < documents/setup_donddok.sql
```

기존 DB에 종목과 한글 업종을 반영할 때는 `backend/market-data/import_stocks.sql`을 실행합니다. `stocks`에 `name_ko` 컬럼이 이미 있으면 이어서 `backend/market-data/update_stock_names_ko.sql`을 실행합니다. 컬럼이 없다면 아래 명령으로 한 번 추가합니다.

```sql
ALTER TABLE stocks ADD COLUMN name_ko VARCHAR(100) NULL AFTER name;
```

`backend/.env.example`을 `backend/.env.local`로 복사한 뒤 MySQL 접속 정보를 입력합니다. `backend/`에서 `./gradlew bootRun`을 실행하면 Spring Boot가 이 파일을 읽어 MySQL에 연결합니다. `.env.local`은 Git에 올라가지 않습니다. 배포 환경에서는 같은 이름의 환경 변수로 설정할 수 있습니다.

검색에는 `stocks` 테이블의 읽기 권한이 필요합니다. 상단 검색창에 `삼성전자`, `005930`, `AAPL` 등 종목명이나 종목 코드를 입력해 확인할 수 있습니다.

### 검색 결과 시세 켜기

종목 검색 목록의 현재가와 전일 대비 등락률은 FastAPI 시세 서버에서 가져옵니다. 저장소 루트에서 터미널을 하나 더 열고 실행합니다.

```sh
cd backend/market-data
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

macOS에서는 Homebrew로 Redis를 설치하고 실행할 수 있습니다.

```sh
brew install redis
brew services start redis
redis-cli ping
```

시세 서버는 기본적으로 `redis://127.0.0.1:6379/0`에 연결합니다. 다른 Redis를 쓰려면 시세 서버 실행 환경에 `REDIS_URL`을 설정합니다. 현재가는 1분, 투자 지표와 1년치 일봉은 15분 동안 재사용합니다. 기간 버튼을 바꿔도 같은 일봉 캐시에서 필요한 구간을 반환합니다. Yahoo Finance 갱신에 실패하면 Redis에 남아 있는 이전 값을 사용하며, Redis 연결 자체가 끊기면 Yahoo Finance로 직접 조회합니다.

다른 주소를 쓰면 프론트의 `MARKET_DATA_URL`을 설정합니다. Yahoo Finance가 제공하는 최근 정규장 가격을 사용하며 시세가 지연될 수 있습니다. 등락률은 그 가격을 해당 거래일의 직전 거래일 종가와 비교한 값입니다.

## 기능별로 작업하기

기능마다 담당자 한 명을 정하고, 담당자가 화면과 API를 연결해 동작까지 확인합니다. 최신 `develop`에서 기능 브랜치를 만든 뒤, 화면과 API를 함께 담은 PR을 `develop`으로 올립니다. 예를 들어 종목 검색은 `feat/stock-search` 브랜치에서 검색 화면과 검색 API를 함께 작업합니다.

| 기능 | 화면 경로 | 백엔드 패키지 |
| --- | --- | --- |
| 로그인·회원가입 (LG) | `/login` | `auth/` |
| 대시보드 (DH) | `/dashboard` | `dashboard/` |
| 종목 검색 (SS) | `/stocks/search` | `stocks/search/` |
| 종목 탐색 (SR) | `/stocks` | `stocks/explore/` |
| 포트폴리오 (PF) | `/portfolio` | `portfolio/` |
| 데일리 리포트 (DR) | `/reports` | `reports/` |
| AI 챗봇 (CB) | `/chat` | Java AI 워커의 `chat/` (구현 예정) |
| 커뮤니티 (CM) | `/community` | `community/` |
| 계정 설정 (US) | `/settings` | `users/` |

화면 주소와 레이아웃은 `frontend/src/app/`에, 기능별 UI는 `frontend/src/features/`에 둡니다. 여러 기능이 쓰는 코드는 `frontend/src/shared/`에 둡니다. Spring Boot API는 `backend/src/main/java/com/donddok/` 아래 표의 기능별 패키지에 작성합니다. Java AI 워커는 `backend/ai-worker/`에 둡니다. 각 기능의 패키지 안에 `controller/`, `service/`, `dto/`, `entity/`, `repository/`를 필요에 따라 추가합니다.

### 공통 작업 맞추기

- 다른 기능이 사용하는 API는 작업 전에 담당자끼리 요청·응답 형식을 합의하고 [API 명세](docs/api.md)에 반영합니다. 예를 들어 대시보드와 포트폴리오 담당자는 총 평가액의 필드 이름과 단위를 함께 정합니다.
- 인증이나 DB 스키마처럼 여러 기능에 영향을 주는 변경은 담당자를 정하고 별도 PR로 리뷰합니다.

### 4인 Git 실습 브랜치

최신 `develop`에서 각자 브랜치를 만들고, 실습 PR의 대상도 `develop`으로 지정합니다.

| 담당 | 브랜치 | 수정할 화면 |
| --- | --- | --- |
| 나 | `feat/practice-dashboard` | 대시보드 |
| 팀원 1 | `feat/practice-search` | 종목 검색 |
| 팀원 2 | `feat/practice-portfolio` | 포트폴리오 |
| 팀원 3 | `feat/practice-community` | 커뮤니티 |

공통 화면, 연결 확인 API, MySQL 기반 종목 검색을 실행할 수 있습니다. 제공된 DDL 문서와 아키텍처의 테이블 구성이 달라 자동 DB 마이그레이션은 기준 스키마가 확정된 뒤 추가합니다.
