const { requireDatabase } = require('./_base');

// 알림을 저장함. 같은 사용자·종류·날짜의 알림이 이미 있으면 저장하지 않음
// (user_id, type, ref_date) UNIQUE 키에 걸리면 INSERT IGNORE가 조용히 건너뜀
// 새로 저장했으면 true를 반환함
async function createOnce(db, userId, { type, title, message, refDate }) {
  const connection = requireDatabase(db);
  const [result] = await connection.query(
    `INSERT IGNORE INTO notifications (user_id, type, title, message, ref_date)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, type, title, message, refDate]
  );
  return result.affectedRows > 0;
}

// 최근 알림 목록과 읽지 않은 알림 수를 함께 조회함
async function findRecent(db, userId, limit = 30) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    `SELECT id, type, title, message, ref_date AS refDate, is_read AS isRead,
            created_at AS createdAt
       FROM notifications WHERE user_id = ?
      ORDER BY created_at DESC, id DESC LIMIT ?`,
    [userId, limit]
  );
  const [[{ unreadCount }]] = await connection.query(
    'SELECT COUNT(*) AS unreadCount FROM notifications WHERE user_id = ? AND is_read = FALSE',
    [userId]
  );
  return { notifications: rows, unreadCount: Number(unreadCount) };
}

// 사용자의 알림을 모두 읽음 처리함
async function markAllRead(db, userId) {
  const connection = requireDatabase(db);
  await connection.query('UPDATE notifications SET is_read = TRUE WHERE user_id = ? AND is_read = FALSE', [userId]);
}

module.exports = { createOnce, findRecent, markAllRead };
