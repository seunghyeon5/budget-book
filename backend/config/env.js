// 파일 경로를 운영체제에 맞게 만들어주는 모듈
const path = require("path");
// .env 파일의 값을 process.env로 읽어주는 모듈
const dotenv = require("dotenv");
const mysql = require("mysql2/promise");

// 환경변수 파일은 backend/config/.env에서 읽도록 경로를 직접 지정해둠
dotenv.config({ path: path.join(__dirname, ".env") });

// 가계부의 "오늘"은 한국 시간 기준이므로 서버 시간대를 고정함
// 서버가 UTC로 돌아가는 환경(클라우드 등)에서도 날짜 계산이 같게 나옴
process.env.TZ = process.env.TZ || "Asia/Seoul";

// MySQL 연결 풀을 생성
const mysqlPool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    // DATETIME을 JS Date로 바꾸면 JSON 응답에서 UTC로 바뀌어 날짜가 하루 밀릴 수 있음
    // 문자열 그대로 받아서 '2026-12-05 13:20:00' 형태로 프론트에 전달함
    dateStrings: true
});

// CODEF 설정
// SANDBOX는 키 없이도 동작하고(고정된 테스트 데이터), DEMO는 codef.io에서 받은 키가 필요함
const codefConfig = {
    serviceType: (process.env.CODEF_SERVICE_TYPE || "SANDBOX").toUpperCase(),
    clientId: process.env.CODEF_CLIENT_ID || "",
    clientSecret: process.env.CODEF_CLIENT_SECRET || "",
    publicKey: process.env.CODEF_PUBLIC_KEY || ""
};

module.exports = {
    mysqlPool,
    codefConfig
};
