const { requireDatabase } = require('./_base');

// 기간 조건이 있으면 해당 기간만 일별 예산을 조회함
async function findByUserId(db, userId, { from, to } = {}) {
  const connection = requireDatabase(db);
  const conditions = ['user_id = ?'];
  const params = [userId];
  // SQL 문자열에 값을 직접 붙이지 않고 ?와 params로 나눠서 SQL Injection을 막음
  if (from) { conditions.push('budget_date >= ?'); params.push(from); }
  if (to) { conditions.push('budget_date <= ?'); params.push(to); }

  const [rows] = await connection.query(
    `SELECT id, user_id AS userId, budget_date AS date,
            applied_budget AS appliedBudget, carry_over AS carryOver,
            created_at AS createdAt
       FROM daily_budgets WHERE ${conditions.join(' AND ')}
      ORDER BY budget_date ASC`,
    params
  );
  return rows;
}

module.exports = { findByUserId };
