const express = require('express');
const controller = require('../controllers/auth_controller');
const { requireAuth } = require('../auth');

// 인증 관련 URL을 모아둔 라우터
const router = express.Router();
// 회원가입은 POST /api/auth/signup으로 연결됨
router.post('/signup', controller.signup);
// 로그인은 POST /api/auth/login으로 연결됨
router.post('/login', controller.login);
// 로그아웃은 로그인 토큰이 있어야 실행됨
router.post('/logout', requireAuth, controller.logout);

module.exports = router;
