const express = require('express');
const controller = require('../controllers/dashboard_controller');
const { requireAuth } = require('../auth');

// 대시보드 관련 URL을 모아둔 라우터
const router = express.Router();
router.get('/today', requireAuth, controller.today);

module.exports = router;
