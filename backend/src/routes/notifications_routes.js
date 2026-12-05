const express = require('express');
const controller = require('../controllers/notifications_controller');
const { requireAuth } = require('../auth');

// 예산 알림 URL을 모아둔 라우터
const router = express.Router();
router.get('/notifications', requireAuth, controller.list);
router.patch('/notifications/read-all', requireAuth, controller.readAll);

module.exports = router;
