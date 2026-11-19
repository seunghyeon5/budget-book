const express = require('express');
const controller = require('../controllers/budget_controller');
const { requireAuth } = require('../auth');

// 기본 예산과 일별 예산 URL을 모아둔 라우터
const router = express.Router();
router.get('/budget-settings', requireAuth, controller.getSettings);
router.put('/budget-settings', requireAuth, controller.updateSettings);
router.get('/budgets/daily', requireAuth, controller.getDailyBudgets);

module.exports = router;
