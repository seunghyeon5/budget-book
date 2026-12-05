const { requireDatabase } = require('./_base');

// 이메일로 사용자를 찾음
// db는 나중에 만든 MySQL 연결 객체를 컨트롤러에서 전달받음
async function findByEmail(db, email) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    'SELECT id, email, password_hash AS passwordHash, name, created_at AS createdAt FROM users WHERE email = ?',
    [email]
  );
  return rows[0] || null;
}

// JWT의 사용자 ID로 내 정보를 찾음
async function findById(db, userId) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query(
    'SELECT id, email, name, created_at AS createdAt FROM users WHERE id = ?',
    [userId]
  );
  return rows[0] || null;
}

// 비밀번호는 이미 해시된 값을 받아서 회원을 저장함
async function create(db, { email, passwordHash, name }) {
  const connection = requireDatabase(db);
  const [result] = await connection.query(
    'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
    [email, passwordHash, name]
  );
  return { id: result.insertId, email, name };
}

// CODEF connectedId 조회 (프론트 응답에는 넣지 않으려고 findById와 분리함)
async function getConnectedId(db, userId) {
  const connection = requireDatabase(db);
  const [rows] = await connection.query('SELECT codef_connected_id AS connectedId FROM users WHERE id = ?', [userId]);
  return rows[0] ? rows[0].connectedId : null;
}

// CODEF에서 처음 받은 connectedId를 저장함
async function setConnectedId(db, userId, connectedId) {
  const connection = requireDatabase(db);
  await connection.query('UPDATE users SET codef_connected_id = ? WHERE id = ?', [connectedId, userId]);
}

module.exports = { findByEmail, findById, create, getConnectedId, setConnectedId };
