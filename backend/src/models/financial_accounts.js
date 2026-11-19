const { requireDatabase } = require('./_base');

// 로그인한 사용자가 연결한 금융계좌만 조회함
async function findAll(db, userId) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    `SELECT id, user_id AS userId, provider, account_name AS accountName,
            account_type AS accountType, last_synced_at AS lastSyncedAt,
            created_at AS createdAt
       FROM financial_accounts WHERE user_id = ? ORDER BY created_at DESC`,
    [userId]
  );
  return rows;
}

// 실제 금융사 연동 전 테스트할 수 있는 가짜 계좌를 생성함
async function createMock(db, userId, values = {}) {
  const connection = requireDatabase(db);
  const [result] = await connection.query(
    `INSERT INTO financial_accounts
      (user_id, provider, account_name, account_type, connection_type)
     VALUES (?, 'mock', ?, ?, 'mock')`,
    [userId, values.accountName || '테스트 계좌', values.accountType || 'card']
  );
  const [rows] = await connection.query('SELECT * FROM financial_accounts WHERE id = ?', [result.insertId]);
  return rows[0];
}

// 계좌 ID와 사용자 ID를 함께 확인해서 남의 계좌를 삭제하지 못하게 함
async function remove(db, userId, accountId) {
  const connection = requireDatabase(db);
  const [result] = await connection.query('DELETE FROM financial_accounts WHERE id = ? AND user_id = ?', [accountId, userId]);
  return result.affectedRows > 0;
}

module.exports = { findAll, createMock, remove };
