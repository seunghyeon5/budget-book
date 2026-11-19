// 서버 시작 시 app.locals에 넣어둔 DB 연결 객체를 꺼냄
function getDatabase(req) {
  return req.app.locals.db;
}

// 로그인 토큰에 들어있는 사용자 ID를 꺼냄
function getUserId(req) {
  return req.user && req.user.sub;
}

// 모든 컨트롤러에서 DB 미설정 에러를 같은 응답으로 바꿔줌
function handleError(error, res, next) {
  if (error.code === 'DATABASE_NOT_CONFIGURED') {
    return res.status(503).json({ message: 'DB 연결 코드가 아직 설정되지 않았습니다.' });
  }
  return next(error);
}

module.exports = { getDatabase, getUserId, handleError };
