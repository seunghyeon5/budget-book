const { requireDatabase } = require('./_base');

// 특정 계좌의 동기화 기록을 최신순으로 조회함
async function findByAccountId(db, userId, accountId) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    `SELECT h.id, h.account_id AS accountId, h.status, h.started_at AS startedAt,
            h.completed_at AS completedAt, h.imported_count AS importedCount,
            h.error_message AS errorMessage
       FROM sync_histories h
       JOIN financial_accounts a ON a.id = h.account_id
      WHERE h.account_id = ? AND a.user_id = ? ORDER BY h.started_at DESC`,
    [accountId, userId]
  );
  return rows;
}

// 계좌 소유자까지 확인한 뒤 동기화 결과를 기록함
async function create(db, userId, accountId, values) {
  const connection = requireDatabase(db);
  const [result] = await connection.query(
    `INSERT INTO sync_histories
      (account_id, status, completed_at, imported_count, error_message)
     SELECT id, ?, ?, ?, ? FROM financial_accounts WHERE id = ? AND user_id = ?`,
    [values.status, values.completedAt || null, values.importedCount || 0, values.errorMessage || null, accountId, userId]
  );
  return result.insertId;
}

module.exports = { findByAccountId, create };
