const express = require('express');
const controller = require('../controllers/users_controller');
const { requireAuth } = require('../auth');

// 사용자 관련 URL을 모아둔 라우터
const router = express.Router();
// 인증 미들웨어가 먼저 실행된 뒤 사용자 정보를 조회함
router.get('/me', requireAuth, controller.me);

module.exports = router;
