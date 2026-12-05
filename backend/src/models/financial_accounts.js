const { requireDatabase } = require('./_base');

const COLUMNS = `a.id, a.user_id AS userId, a.provider, a.account_name AS accountName,
            a.account_type AS accountType, a.organization_code AS organizationCode,
            a.last_synced_at AS lastSyncedAt, a.created_at AS createdAt`;

// 로그인한 사용자가 연결한 금융계좌만 조회함
// 화면에 보여줄 수 있게 마지막 동기화 결과도 함께 가져옴
async function findAll(db, userId) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    `SELECT ${COLUMNS},
            h.status AS lastSyncStatus, h.imported_count AS lastImportedCount,
            h.error_message AS lastSyncError
       FROM financial_accounts a
       LEFT JOIN sync_histories h ON h.id = (
         SELECT MAX(id) FROM sync_histories WHERE account_id = a.id
       )
      WHERE a.user_id = ? ORDER BY a.created_at DESC`,
    [userId]
  );
  return rows;
}

// 계좌 ID와 사용자 ID를 함께 확인해서 남의 계좌는 조회되지 않게 함
async function findById(db, userId, accountId) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    `SELECT ${COLUMNS} FROM financial_accounts a WHERE a.id = ? AND a.user_id = ?`,
    [accountId, userId]
  );
  return rows[0] || null;
}

// 같은 카드사가 이미 연결되어 있는지 확인함
async function findByOrganization(db, userId, provider, organizationCode) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    `SELECT ${COLUMNS} FROM financial_accounts a
      WHERE a.user_id = ? AND a.provider = ? AND a.organization_code = ?`,
    [userId, provider, organizationCode]
  );
  return rows[0] || null;
}

// 금융계좌를 새로 저장함
async function create(db, userId, values) {
  const connection = requireDatabase(db);
  const [result] = await connection.query(
    `INSERT INTO financial_accounts
      (user_id, provider, account_name, account_type, connection_type, organization_code)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, values.provider, values.accountName, values.accountType || 'card', values.provider, values.organizationCode || null]
  );
  return findById(connection, userId, result.insertId);
}

// 동기화가 끝난 시간을 기록함
async function markSynced(db, userId, accountId) {
  const connection = requireDatabase(db);
  await connection.query(
    'UPDATE financial_accounts SET last_synced_at = NOW() WHERE id = ? AND user_id = ?',
    [accountId, userId]
  );
}

// 계좌 ID와 사용자 ID를 함께 확인해서 남의 계좌를 삭제하지 못하게 함
async function remove(db, userId, accountId) {
  const connection = requireDatabase(db);
  const [result] = await connection.query('DELETE FROM financial_accounts WHERE id = ? AND user_id = ?', [accountId, userId]);
  return result.affectedRows > 0;
}

module.exports = { findAll, findById, findByOrganization, create, markSynced, remove };
