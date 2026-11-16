# Budget Book

가계부 프로젝트입니다. 백엔드는 Node.js API, 프론트엔드는 React + JavaScript로 분리되어 있습니다.

## 폴더 구조

```text
backend/   Express, MySQL, JWT 인증 API
frontend/  React + Vite 테스트 화면
```

## API 목록

| 기능               | API                                  | Method |
| ------------------ | ------------------------------------ | ------ |
| 회원가입           | /auth/signup                         | POST   |
| 로그인             | /auth/login                          | POST   |
| 내 정보            | /users/me                            | GET    |
| 대시보드           | /dashboard/today                     | GET    |
| 예산 설정 조회     | /budget-settings                     | GET    |
| 예산 설정 변경     | /budget-settings                     | PUT    |
| 일별 예산          | /budgets/daily                       | GET    |
| 지출 목록          | /expenses                            | GET    |
| 지출 상세          | /expenses/:id                        | GET    |
| 지출 등록          | /expenses                            | POST   |
| 지출 수정          | /expenses/:id                        | PATCH  |
| 지출 삭제          | /expenses/:id                        | DELETE |
| 카테고리 조회      | /categories                          | GET    |
| 금융계좌 목록      | /financial-accounts                  | GET    |
| Mock 계좌 연결     | /financial-accounts/mock             | POST   |
| 금융계좌 연결 해제 | /financial-accounts/:id              | DELETE |
| 거래 동기화        | /financial-accounts/:id/sync         | POST   |
| 동기화 기록        | /financial-accounts/:id/sync-history | GET    |
| 월간 통계          | /statistics/monthly                  | GET    |
| 카테고리 통계      | /statistics/categories               | GET    |
| 알림 목록          | /notifications                       | GET    |

## 필요한 테이블

| 테이블             | 내용                                      |
| ------------------ | ----------------------------------------- |
| users              | 회원 정보                                 |
| categories         | 식비, 카페, 교통 등                       |
| budget_settings    | 사용자 기본 예산 설정                     |
| daily_budgets      | 일자별 적용 예산과 이월 금액              |
| financial_accounts | 연결된 카드 및 은행 계좌                  |
| transactions       | 수동·자동 수집 거래 원본 및 정규화 데이터 |
| sync_histories     | 동기화 실행 결과                          |
| notifications      | 예산 초과 및 알림 기록                    |

## 개발 체크리스트

1. 프로젝트 및 기본 화면
2. 회원가입,로그인
3. 예산 설정 및 대시보드
4. 수동 지출 관리
5. Mock 금융계좌 연결
6. 통계 및 알림
7. 실제 금융 API 연동

## 실행

터미널을 두 개 열어 각각 실행합니다.

```bash
cd backend
npm install
cp .env.example .env
# .env에 MySQL 정보 입력
mysql -u root -p < sql/schema.sql
npm run dev
```

```bash
cd frontend
npm install
npm run dev
```

브라우저에서 `http://localhost:5173`을 열면 됩니다.

프론트 테스트 화면에서 회원가입, 로그인, API 상태 확인, 로그아웃을 테스트할 수 있습니다.
