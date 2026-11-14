const jwt = require('jsonwebtoken');

// 프론트엔드에 전달할 로그인 토큰을 생성합니다.
function createAccessToken(user) {
  return jwt.sign(
    { sub: String(user.id), email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// Authorization: Bearer <token> 헤더를 검사하는 미들웨어입니다.
function requireAuth(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');

  if (type !== 'Bearer' || !token) {
    return res.status(401).json({ message: '인증 토큰이 필요합니다.' });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: '유효하지 않거나 만료된 토큰입니다.' });
  }
}

module.exports = { createAccessToken, requireAuth };
