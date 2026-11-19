const express = require('express');
const controller = require('../controllers/financial_accounts_controller');
const { requireAuth } = require('../auth');

// 금융계좌와 동기화 URL을 모아둔 라우터
const router = express.Router();
router.get('/financial-accounts', requireAuth, controller.list);
router.post('/financial-accounts/mock', requireAuth, controller.createMock);
router.delete('/financial-accounts/:id', requireAuth, controller.remove);
router.post('/financial-accounts/:id/sync', requireAuth, controller.sync);
router.get('/financial-accounts/:id/sync-history', requireAuth, controller.histories);

module.exports = router;
