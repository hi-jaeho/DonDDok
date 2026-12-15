# DonDDok
부자되기 위한 주식 투자 지원 서비스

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

현재는 공통 화면과 연결 확인 API까지 실행됩니다. 로그인, DB, AI 연동 등 실제 기능은 각 담당자가 구현합니다. 제공된 DDL 문서와 아키텍처의 테이블 구성이 달라 자동 DB 마이그레이션은 기준 스키마가 확정된 뒤 추가합니다.
