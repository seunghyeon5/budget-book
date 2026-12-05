# Budget Book

가계부 프로젝트입니다. 백엔드는 Node.js API, 프론트엔드는 React + JavaScript로 분리되어 있습니다.

## 폴더 구조

```text
backend/
  config/       환경변수 파일
  src/controllers/ 요청 처리 및 응답
  src/models/      테이블별 데이터 접근 로직
  src/routes/      API 라우트
frontend/
  src/components/ 인증, 공통 UI, 레이아웃 컴포넌트
  src/pages/      기능별 화면
  src/api.js      API 요청 모음
```

프론트 화면은 기능별로 나눠서 관리하고 있습니다

```text
frontend/src/
  components/
    auth/       로그인과 회원가입
    common/     로딩, 빈 상태, 통계 카드, 지출 목록
    layout/     사이드 메뉴
  pages/        대시보드, 지출, 예산, 카드 연결, 통계
  api.js        백엔드 API 호출
```

## 주요 기능

- **일 예산:** 직접 정하거나, 자동 계산(`(월 예산 - 어제까지 쓴 돈) ÷ 남은 일수`)을 고를 수 있습니다. 대시보드는 오늘 남은 돈을 가장 크게 보여주고, 경고 기준을 넘으면 주황, 예산을 넘으면 빨강으로 바뀝니다.
- **예산 알림:** 오늘 지출이 일 예산의 경고 기준(기본 60%)에 닿거나 일 예산을 넘으면 알림을 하루에 한 번씩 남깁니다. 웹은 상단 알림 목록으로 보여주고, 앱은 같은 기록으로 푸시를 보낼 예정입니다.
- **카드 승인내역 동기화:** CODEF로 카드사를 연결하고 승인내역을 지출로 가져옵니다. 같은 거래를 여러 번 가져와도 한 번만 저장되고, 업종과 가맹점 이름으로 카테고리를 자동 분류합니다. 설계는 [docs/codef-integration.md](docs/codef-integration.md)에 있습니다.
- **테스트 카드:** CODEF 키가 없어도 가짜 승인내역으로 동기화 흐름을 확인할 수 있습니다.

## API 목록

모든 API는 `/api` 아래에 있고, 회원가입과 로그인을 뺀 나머지는 `Authorization: Bearer <JWT>` 헤더가 필요합니다.

| 기능 | API | Method |
| --- | --- | --- |
| 회원가입 | /api/auth/signup | POST |
| 로그인 | /api/auth/login | POST |
| 로그아웃 | /api/auth/logout | POST |
| 내 정보 | /api/users/me | GET |
| 대시보드 | /api/today | GET |
| 예산 설정 조회 | /api/budget-settings | GET |
| 예산 설정 변경 (월·일 예산, 경고 기준) | /api/budget-settings | PUT |
| 일별 예산 | /api/budgets/daily | GET |
| 지출 목록 | /api/expenses | GET |
| 지출 상세 | /api/expenses/:id | GET |
| 지출 등록 | /api/expenses | POST |
| 지출 수정 | /api/expenses/:id | PATCH |
| 지출 삭제 | /api/expenses/:id | DELETE |
| 카테고리 조회 | /api/categories | GET |
| 연결된 카드 목록 | /api/financial-accounts | GET |
| 연결 가능한 카드사 | /api/financial-accounts/providers | GET |
| CODEF 카드사 연결 | /api/financial-accounts/codef | POST |
| 테스트 카드 연결 | /api/financial-accounts/mock | POST |
| 연결 해제 | /api/financial-accounts/:id | DELETE |
| 승인내역 동기화 | /api/financial-accounts/:id/sync | POST |
| 동기화 기록 | /api/financial-accounts/:id/sync-history | GET |
| 월간 통계 | /api/statistics/monthly | GET |
| 카테고리 통계 | /api/statistics/categories | GET |
| 알림 목록 | /api/notifications | GET |
| 알림 모두 읽음 | /api/notifications/read-all | PATCH |
| 서버·DB 상태 | /health | GET |

## 테이블

| 테이블 | 내용 |
| --- | --- |
| users | 회원 정보, CODEF connectedId |
| categories | 식비, 카페, 교통 등 (기본 8개는 schema.sql에서 생성) |
| budget_settings | 월 예산, 일 예산과 방식(자동/직접), 경고 기준(%) |
| daily_budgets | 일자별 적용 예산과 이월 금액 (아직 사용하지 않음) |
| financial_accounts | 연결된 카드사 |
| transactions | 수동 입력과 카드 동기화 거래 |
| sync_histories | 동기화 실행 결과 |
| notifications | 예산 경고·초과 알림 (같은 날 같은 종류는 한 번만) |

## 개발 체크리스트

1. 프로젝트 및 기본 화면 ✅
2. 회원가입, 로그인 ✅
3. 예산 설정 및 대시보드 ✅
4. 수동 지출 관리 ✅
5. Mock 금융계좌 연결 ✅
6. 통계 및 알림 ✅ (웹 알림 목록, 앱 푸시는 예정)
7. 실제 금융 API 연동 (CODEF 샌드박스 ✅, 데모 키 발급 후 실데이터 확인 예정)

## 실행

터미널을 두 개 열어 각각 실행합니다.

```bash
cd backend
npm install
cp config/.env.example config/.env   # DB 정보와 JWT_SECRET 입력
npm run dev
```

DB는 처음 한 번 준비해야 합니다.

```bash
# 새로 설치할 때
mysql -u root -p < backend/sql/schema.sql

# 예전 schema.sql로 이미 DB를 만들었다면 (아직 실행하지 않은 것만, 번호 순서대로 한 번씩)
mysql -u root -p < backend/sql/migrations/001_codef_integration.sql
mysql -u root -p < backend/sql/migrations/002_daily_budget_alerts.sql
```

CODEF는 기본값이 샌드박스라서 키 없이 연결 흐름을 확인할 수 있습니다. 실제 데이터를 쓰려면 codef.io에서 데모를 신청한 뒤 `config/.env`의 `CODEF_*` 값을 채우면 됩니다.

```bash
cd frontend
npm install
npm run dev
```

브라우저에서 `http://localhost:5173`을 열면 됩니다.

프론트 테스트 화면에서 회원가입, 로그인, API 상태 확인, 로그아웃을 테스트할 수 있습니다.
