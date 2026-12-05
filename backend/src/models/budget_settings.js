const { requireDatabase } = require('./_base');

// 사용자 한 명의 예산 설정을 조회함
async function findByUserId(db, userId) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    `SELECT id, user_id AS userId, monthly_budget AS monthlyBudget,
            daily_budget AS dailyBudget, daily_budget_mode AS dailyBudgetMode,
            warning_percent AS warningPercent, created_at AS createdAt,
            updated_at AS updatedAt
       FROM budget_settings WHERE user_id = ?`,
    [userId]
  );
  return rows[0] || null;
}

// 설정이 있으면 수정하고 없으면 새로 만듦
// ON DUPLICATE KEY UPDATE를 쓰려면 user_id에 UNIQUE 설정이 필요함
async function upsert(db, userId, values) {
  const connection = requireDatabase(db);
  await connection.query(
    `INSERT INTO budget_settings (user_id, monthly_budget, daily_budget, daily_budget_mode, warning_percent)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE monthly_budget = VALUES(monthly_budget),
                             daily_budget = VALUES(daily_budget),
                             daily_budget_mode = VALUES(daily_budget_mode),
                             warning_percent = VALUES(warning_percent)`,
    [userId, values.monthlyBudget, values.dailyBudget, values.dailyBudgetMode, values.warningPercent]
  );
  return findByUserId(connection, userId);
}

module.exports = { findByUserId, upsert };
