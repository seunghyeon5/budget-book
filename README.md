# Budget Book

가계부 프로젝트입니다. 백엔드는 Node.js API, 프론트엔드는 React + JavaScript로 분리되어 있습니다.

## 폴더 구조

```text
backend/   Express, MySQL, JWT 인증 API
frontend/  React + Vite 테스트 화면
```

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
