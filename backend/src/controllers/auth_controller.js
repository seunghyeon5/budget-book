const bcrypt = require('bcryptjs');
const users = require('../models/users');
const { createAccessToken } = require('../auth');
const { getDatabase, handleError } = require('./_helpers');

// 회원가입 요청을 검증하고 비밀번호를 해시한 뒤 사용자를 저장함
async function signup(req, res, next) {
  try {
    // req.body는 프론트엔드가 JSON으로 보낸 입력값
    const { email, password, name } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedName = String(name || '').trim();
    if (!normalizedEmail || !normalizedEmail.includes('@')) return res.status(400).json({ message: '올바른 이메일을 입력해주세요.' });
    if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ message: '비밀번호는 8자 이상이어야 합니다.' });
    if (!normalizedName || normalizedName.length > 100) return res.status(400).json({ message: '이름을 입력해주세요.' });

    const db = getDatabase(req);
    // 같은 이메일이 이미 있는지 먼저 확인함
    if (await users.findByEmail(db, normalizedEmail)) return res.status(409).json({ message: '이미 가입된 이메일입니다.' });
    // 해시된 비밀번호만 DB에 저장함
    const user = await users.create(db, { email: normalizedEmail, passwordHash: await bcrypt.hash(password, 12), name: normalizedName });
    return res.status(201).json({ user, accessToken: createAccessToken(user) });
  } catch (error) { return handleError(error, res, next); }
}

// 이메일과 비밀번호를 확인하고 JWT를 발급함
async function login(req, res, next) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const user = await users.findByEmail(getDatabase(req), email);
    if (!user || typeof req.body.password !== 'string' || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
      return res.status(401).json({ message: '이메일 또는 비밀번호가 올바르지 않습니다.' });
    }
    const safeUser = { id: user.id, email: user.email, name: user.name };
    return res.json({ user: safeUser, accessToken: createAccessToken(safeUser) });
  } catch (error) { return handleError(error, res, next); }
}

// JWT 방식은 서버 세션을 지우는 대신 프론트에서 토큰을 삭제함
function logout(req, res) {
  return res.json({ message: '로그아웃되었습니다. 클라이언트에서 토큰을 삭제해주세요.' });
}

module.exports = { signup, login, logout };
