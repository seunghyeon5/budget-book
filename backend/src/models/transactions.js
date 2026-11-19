const { requireDatabase, toPositiveInteger } = require('./_base');

// 목록 조회에 사용할 WHERE 조건과 실제 값 배열을 따로 만듦
// 조건이 없는 검색도 같은 방식으로 처리할 수 있어서 코드가 단순해짐
function buildFilters(userId, filters = {}) {
  const conditions = ['t.user_id = ?'];
  const params = [userId];
  if (filters.from) { conditions.push('t.transaction_date >= ?'); params.push(filters.from); }
  if (filters.to) { conditions.push('t.transaction_date <= ?'); params.push(filters.to); }
  if (filters.categoryId) { conditions.push('t.category_id = ?'); params.push(filters.categoryId); }
  return { where: conditions.join(' AND '), params };
}

// 사용자의 지출 목록을 페이지 단위로 조회함
async function findAll(db, userId, filters = {}) {
  const connection = requireDatabase(db);
  const { where, params } = buildFilters(userId, filters);
  // 한 번에 최대 100개까지만 조회해서 API 응답이 너무 커지지 않게 함
  const limit = Math.min(toPositiveInteger(filters.limit, 20), 100);
  // page가 2면 첫 페이지 개수만큼 건너뛰고 조회함
  const offset = (toPositiveInteger(filters.page, 1) - 1) * limit;
  const [rows] = await connection.query(
    `SELECT t.id, t.user_id AS userId, t.category_id AS categoryId,
            c.name AS categoryName, t.amount, t.type, t.description,
            t.transaction_date AS date, t.source, t.created_at AS createdAt
       FROM transactions t
       LEFT JOIN categories c ON c.id = t.category_id
      WHERE ${where}
      ORDER BY t.transaction_date DESC, t.id DESC
      LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return rows;
}

// 사용자 소유의 지출 하나를 조회함
async function findById(db, userId, transactionId) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    `SELECT id, user_id AS userId, category_id AS categoryId, amount,
            type, description, transaction_date AS date, source,
            created_at AS createdAt, updated_at AS updatedAt
       FROM transactions WHERE id = ? AND user_id = ?`,
    [transactionId, userId]
  );
  return rows[0] || null;
}

// 수동 지출을 새로 저장함
async function create(db, userId, values) {
  const connection = requireDatabase(db);
  const [result] = await connection.query(
    `INSERT INTO transactions
      (user_id, category_id, amount, type, description, transaction_date, source)
     VALUES (?, ?, ?, ?, ?, ?, 'manual')`,
    [userId, values.categoryId || null, values.amount, values.type || 'expense', values.description || null, values.date]
  );
  return findById(connection, userId, result.insertId);
}

// 전달된 값만 골라서 지출을 수정함
// PATCH API라서 보내지 않은 값은 기존 값을 그대로 둠
async function update(db, userId, transactionId, values) {
  const connection = requireDatabase(db);
  const fields = [];
  const params = [];
  const allowed = { categoryId: 'category_id', amount: 'amount', type: 'type', description: 'description', date: 'transaction_date' };
  Object.entries(allowed).forEach(([key, column]) => {
    if (values[key] !== undefined) { fields.push(`${column} = ?`); params.push(values[key]); }
  });
  if (!fields.length) return findById(connection, userId, transactionId);
  params.push(transactionId, userId);
  await connection.query(`UPDATE transactions SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`, params);
  return findById(connection, userId, transactionId);
}

// 사용자 소유의 지출만 삭제할 수 있게 user_id도 같이 조건으로 검사함
async function remove(db, userId, transactionId) {
  const connection = requireDatabase(db);
  const [result] = await connection.query('DELETE FROM transactions WHERE id = ? AND user_id = ?', [transactionId, userId]);
  return result.affectedRows > 0;
}

// 특정 월의 수입과 지출 합계를 계산함
async function monthlySummary(db, userId, month) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    `SELECT type, COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count
       FROM transactions
      WHERE user_id = ? AND DATE_FORMAT(transaction_date, '%Y-%m') = ?
      GROUP BY type`,
    [userId, month]
  );
  return rows;
}

// 특정 월의 지출을 카테고리별로 묶어서 계산함
async function categorySummary(db, userId, month) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    `SELECT t.category_id AS categoryId, COALESCE(c.name, '미분류') AS categoryName,
            COALESCE(SUM(t.amount), 0) AS total, COUNT(*) AS count
       FROM transactions t LEFT JOIN categories c ON c.id = t.category_id
      WHERE t.user_id = ? AND t.type = 'expense'
        AND DATE_FORMAT(t.transaction_date, '%Y-%m') = ?
      GROUP BY t.category_id, c.name ORDER BY total DESC`,
    [userId, month]
  );
  return rows;
}

module.exports = { findAll, findById, create, update, remove, monthlySummary, categorySummary };
