const jwt = require('jsonwebtoken');

// 로그인 성공 뒤 프론트엔드에 넘겨줄 JWT를 만드는 함수
// JWT 안에는 비밀번호를 넣지 않고 사용자 식별에 필요한 값만 넣음
function createAccessToken(user) {
  return jwt.sign(
    { sub: String(user.id), email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// Authorization 헤더에 들어온 JWT를 검사하는 미들웨어
// 미들웨어는 라우트 함수가 실행되기 전에 먼저 실행됨
function requireAuth(req, res, next) {
  // 보통 헤더 값은 Bearer 토큰값 형태로 들어옴
  const [type, token] = (req.headers.authorization || '').split(' ');

  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ message: '로그인이 필요해요.' });
  }

  try {
    // 검증에 성공하면 토큰 안의 사용자 정보를 req.user에 담아 다음 함수로 넘김
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    // next를 호출해야 다음 미들웨어나 실제 API 함수가 실행됨
    next();
  } catch {
    return res.status(401).json({ message: '로그인이 만료되었어요. 다시 로그인해주세요.' });
  }
}

module.exports = { createAccessToken, requireAuth };
