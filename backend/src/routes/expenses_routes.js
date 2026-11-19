const express = require('express');
const controller = require('../controllers/expenses_controller');
const { requireAuth } = require('../auth');

// 지출 CRUD URL을 모아둔 라우터
const router = express.Router();
router.get('/expenses', requireAuth, controller.list);
router.get('/expenses/:id', requireAuth, controller.detail);
router.post('/expenses', requireAuth, controller.create);
router.patch('/expenses/:id', requireAuth, controller.update);
router.delete('/expenses/:id', requireAuth, controller.remove);

module.exports = router;
