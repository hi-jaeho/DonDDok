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

## 기능별로 작업하기

담당 기능의 화면은 `frontend/src/app/`에, API는 `backend/src/main/java/com/donddok/` 아래 기능별 패키지에 작성합니다. 화면과 API를 같은 브랜치에 올리고 PR 하나로 리뷰합니다.

| 기능 | 화면 경로 | 서버 작업 위치 |
| --- | --- | --- |
| 로그인·회원가입 (LG) | `/login` | `auth/` |
| 대시보드 (DH) | `/dashboard` | `dashboard/` |
| 종목 검색·탐색 (SS·SR) | `/stocks/search`, `/stocks` | `stocks/` |
| 포트폴리오 (PF) | `/portfolio` | `portfolio/` |
| 데일리 리포트 (DR) | `/reports` | `reports/` |
| AI 챗봇 (CB) | `/chat` | [별도 FastAPI 명세](docs/api.md#8-cb-ai-챗봇-chat_sessions-chat_messages) |
| 커뮤니티 (CM) | `/community` | `community/` |
| 계정 설정 (US) | `/account` | `users/` |

현재는 공통 화면과 연결 확인 API까지 실행됩니다. 로그인, DB, AI 연동 등 실제 기능은 각 담당자가 구현합니다. 제공된 DDL 문서와 아키텍처의 테이블 구성이 달라 자동 DB 마이그레이션은 기준 스키마가 확정된 뒤 추가합니다.
