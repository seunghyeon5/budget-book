// 모델 함수에서 DB 연결이 빠졌을 때 한 곳에서 같은 에러를 만들어줌
function requireDatabase(db) {
  if (!db || typeof db.query !== 'function') {
    const error = new Error('Database connection is not configured yet.');
    error.code = 'DATABASE_NOT_CONFIGURED';
    throw error;
  }
  return db;
}

// 페이지 번호나 숫자 ID를 안전한 양의 정수로 바꿔주는 함수
function toPositiveInteger(value, fallback = 1) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

module.exports = { requireDatabase, toPositiveInteger };
