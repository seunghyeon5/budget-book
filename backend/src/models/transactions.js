const { requireDatabase, toPositiveInteger } = require('./_base');

// 목록 조회에 사용할 WHERE 조건과 실제 값 배열을 따로 만듦
// 조건이 없는 검색도 같은 방식으로 처리할 수 있어서 코드가 단순해짐
function buildFilters(userId, filters = {}) {
  const conditions = ['t.user_id = ?'];
  const params = [userId];
  if (filters.from) { conditions.push('t.transaction_date >= ?'); params.push(filters.from); }
  // transaction_date는 시간까지 있어서 '<= 날짜'로 비교하면 그날 0시 이후 거래가 빠짐
  // 그래서 다음 날 0시보다 작은지로 비교함
  if (filters.to) { conditions.push('t.transaction_date < DATE_ADD(?, INTERVAL 1 DAY)'); params.push(filters.to); }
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
            c.name AS categoryName, c.color AS categoryColor, t.amount, t.type, t.description,
            t.transaction_date AS date, t.source, t.merchant_name AS merchantName,
            t.installment_months AS installmentMonths, t.is_canceled AS isCanceled,
            t.account_id AS accountId, t.created_at AS createdAt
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
    if (values[key] === undefined) return;
    fields.push(`${column} = ?`);
    // 화면에서 '미분류'를 고르면 빈 문자열이 오므로 NULL로 바꿔서 저장함
    params.push(key === 'categoryId' && values[key] === '' ? null : values[key]);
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

// 기간 [from, to] 동안의 지출 합계 (취소된 승인 건은 제외)
async function sumExpenses(db, userId, from, to) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    `SELECT COALESCE(SUM(amount), 0) AS total
       FROM transactions
      WHERE user_id = ? AND type = 'expense' AND is_canceled = FALSE
        AND transaction_date >= ? AND transaction_date < DATE_ADD(?, INTERVAL 1 DAY)`,
    [userId, from, to]
  );
  return Number(rows[0].total);
}

// 'YYYY-MM' 한 달 범위 조건
// DATE_FORMAT(컬럼)으로 비교하면 인덱스를 못 쓰므로 범위 비교를 사용함
// column에 테이블 별칭이 붙은 컬럼 이름을 넘길 수 있음 (예: t.transaction_date)
const monthRange = (column = 'transaction_date') => `${column} >= CONCAT(?, '-01')
        AND ${column} < DATE_ADD(CONCAT(?, '-01'), INTERVAL 1 MONTH)`;

// 특정 월의 수입과 지출 합계를 계산함
async function monthlySummary(db, userId, month) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    `SELECT type, COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count
       FROM transactions
      WHERE user_id = ? AND is_canceled = FALSE AND ${monthRange()}
      GROUP BY type`,
    [userId, month, month]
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
      WHERE t.user_id = ? AND t.type = 'expense' AND t.is_canceled = FALSE
        AND ${monthRange('t.transaction_date')}
      GROUP BY t.category_id, c.name ORDER BY total DESC`,
    [userId, month, month]
  );
  return rows;
}

// 계좌에서 가져온 거래 건수
async function countByAccount(connection, accountId) {
  const [rows] = await connection.query('SELECT COUNT(*) AS count FROM transactions WHERE account_id = ?', [accountId]);
  return Number(rows[0].count);
}

// 동기화로 가져온 거래를 저장하고 새로 추가된 건수를 반환함
// 같은 (account_id, external_id)가 이미 있으면 금액과 취소 여부만 갱신함
// 카테고리와 설명은 사용자가 고쳤을 수 있으므로 덮어쓰지 않음
async function upsertSynced(db, userId, accountId, rows) {
  const connection = requireDatabase(db);
  // mysql2는 변경 없는 중복 행도 affectedRows를 1로 돌려줘서
  // 새로 추가된 건수는 저장 전후의 행 수 차이로 계산함
  const before = await countByAccount(connection, accountId);
  for (const row of rows) {
    await connection.query(
      `INSERT INTO transactions
        (user_id, account_id, external_id, category_id, amount, type, description,
         merchant_name, installment_months, is_canceled, transaction_date, source, raw_data)
       VALUES (?, ?, ?, ?, ?, 'expense', ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE amount = VALUES(amount),
                               is_canceled = VALUES(is_canceled),
                               raw_data = VALUES(raw_data)`,
      [userId, accountId, row.externalId, row.categoryId, row.amount, row.merchantName,
        row.merchantName, row.installmentMonths, row.isCanceled, row.transactionDate, row.source, JSON.stringify(row.rawData)]
    );
  }
  return (await countByAccount(connection, accountId)) - before;
}

module.exports = { findAll, findById, create, update, remove, sumExpenses, monthlySummary, categorySummary, upsertSynced };
