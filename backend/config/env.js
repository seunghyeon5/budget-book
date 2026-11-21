// 파일 경로를 운영체제에 맞게 만들어주는 모듈
const path = require("path");
// .env 파일의 값을 process.env로 읽어주는 모듈
const dotenv = require("dotenv");
const mysql = require("mysql2/promise");

// 환경변수 파일은 backend/config/.env에서 읽도록 경로를 직접 지정해둠
dotenv.config({ path: path.join(__dirname, ".env") });

// MySQL 연결 풀을 생성
const mysqlPool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = {
    mysqlPool
};
