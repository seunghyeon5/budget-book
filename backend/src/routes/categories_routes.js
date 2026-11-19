const express = require('express');
const controller = require('../controllers/categories_controller');
const { requireAuth } = require('../auth');

// 카테고리 조회 URL을 모아둔 라우터
const router = express.Router();
router.get('/categories', requireAuth, controller.list);

module.exports = router;
