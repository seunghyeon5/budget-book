const { requireDatabase } = require('./_base');

// 공통 카테고리와 해당 사용자 전용 카테고리를 함께 조회함
async function findAll(db, userId) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    `SELECT id, user_id AS userId, name, color, icon,
            created_at AS createdAt
       FROM categories
      WHERE user_id IS NULL OR user_id = ?
      ORDER BY name ASC`,
    [userId]
  );
  return rows;
}

module.exports = { findAll };
