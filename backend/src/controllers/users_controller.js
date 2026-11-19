const users = require('../models/users');
const { getDatabase, getUserId, handleError } = require('./_helpers');

// 로그인한 사용자의 최신 정보를 반환함
async function me(req, res, next) {
  try {
    const user = await users.findById(getDatabase(req), getUserId(req));
    if (!user) return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });
    return res.json({ user });
  } catch (error) { return handleError(error, res, next); }
}

module.exports = { me };
