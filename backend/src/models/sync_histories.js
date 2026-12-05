const { requireDatabase } = require('./_base');

// 서버가 동기화 도중에 꺼지면 running 기록이 남으므로
// 이 시간보다 오래된 running 기록은 끝난 것으로 보고 새 동기화를 허용함
const RUNNING_TIMEOUT_MINUTES = 10;

// 특정 계좌의 동기화 기록을 최신순으로 조회함
async function findByAccountId(db, userId, accountId) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    `SELECT h.id, h.account_id AS accountId, h.status, h.started_at AS startedAt,
            h.completed_at AS completedAt, h.imported_count AS importedCount,
            h.error_message AS errorMessage
       FROM sync_histories h
       JOIN financial_accounts a ON a.id = h.account_id
      WHERE h.account_id = ? AND a.user_id = ? ORDER BY h.started_at DESC, h.id DESC
      LIMIT 20`,
    [accountId, userId]
  );
  return rows;
}

// 같은 계좌의 동기화가 이미 진행 중인지 확인함
async function hasRunning(db, accountId) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    `SELECT id FROM sync_histories
      WHERE account_id = ? AND status = 'running'
        AND started_at > NOW() - INTERVAL ${RUNNING_TIMEOUT_MINUTES} MINUTE
      LIMIT 1`,
    [accountId]
  );
  return rows.length > 0;
}

// 동기화 시작을 기록하고 기록 ID를 반환함 (계좌 소유자 확인은 컨트롤러에서 먼저 함)
async function start(db, accountId) {
  const connection = requireDatabase(db);
  const [result] = await connection.query(
    "INSERT INTO sync_histories (account_id, status) VALUES (?, 'running')",
    [accountId]
  );
  return result.insertId;
}

// 동기화 결과(success 또는 failed)를 기록함
async function finish(db, historyId, { status, importedCount = 0, errorMessage = null }) {
  const connection = requireDatabase(db);
  await connection.query(
    `UPDATE sync_histories
        SET status = ?, completed_at = NOW(), imported_count = ?, error_message = ?
      WHERE id = ?`,
    [status, importedCount, errorMessage ? String(errorMessage).slice(0, 500) : null, historyId]
  );
}

module.exports = { findByAccountId, hasRunning, start, finish };
