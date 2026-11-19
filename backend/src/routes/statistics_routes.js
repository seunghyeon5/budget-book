const express = require('express');
const controller = require('../controllers/statistics_controller');
const { requireAuth } = require('../auth');

// 통계 조회 URL을 모아둔 라우터
const router = express.Router();
router.get('/statistics/monthly', requireAuth, controller.monthly);
router.get('/statistics/categories', requireAuth, controller.categories);

module.exports = router;
