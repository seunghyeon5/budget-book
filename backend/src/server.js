require("../config/env");

const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth_routes");
const usersRoutes = require("./routes/users_routes");
const dashboardRoutes = require("./routes/dashboard_routes");
const budgetRoutes = require("./routes/budget_routes");
const expensesRoutes = require("./routes/expenses_routes");
const categoriesRoutes = require("./routes/categories_routes");
const financialAccountsRoutes = require("./routes/financial_accounts_routes");
const statisticsRoutes = require("./routes/statistics_routes");
const notificationsRoutes = require("./routes/notifications_routes");
const { mysqlPool } = require("../config/env");

// Express 앱과 서버 포트를 준비함
const app = express();
const port = Number(process.env.PORT || 4000);

// JSON 요청 본문을 req.body에서 읽을 수 있게 해줌
app.use(express.json());
// React 개발 서버에서 API를 호출할 수 있게 허용함
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));

// DB 연결은 나중에 작성한 뒤 app.locals.db에 주입하면 됨
// 예: app.locals.db = mysqlPool
app.locals.db = mysqlPool;

// 서버와 DB가 살아있는지 확인하는 API
// 연결 풀 객체는 DB가 꺼져 있어도 만들어지므로 실제로 쿼리를 보내서 확인함
app.get("/health", async (req, res) => {
    let database = "not_configured";
    if (req.app.locals.db) {
        try {
            await req.app.locals.db.query("SELECT 1");
            database = "connected";
        } catch {
            database = "error";
        }
    }
    res.json({ status: "ok", database });
});

// 아래 app.use들은 URL 앞부분을 각각의 라우터 파일과 연결함
app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api", dashboardRoutes);
app.use("/api", budgetRoutes);
app.use("/api", expensesRoutes);
app.use("/api", categoriesRoutes);
app.use("/api", financialAccountsRoutes);
app.use("/api", statisticsRoutes);
app.use("/api", notificationsRoutes);

// 앞에서 처리하지 못한 에러를 마지막에 받아서 공통 응답으로 만듦
app.use((error, req, res, next) => {
    console.error(error);
    res.status(500).json({ message: "서버에서 오류가 발생했어요." });
});

// 이 파일을 직접 실행했을 때만 서버를 켬
// 테스트 코드에서 require할 때는 서버가 자동으로 켜지지 않음
if (require.main === module) {
    app.listen(port, () => console.log(`Budget Book API listening on http://localhost:${port}`));
}

module.exports = app;
