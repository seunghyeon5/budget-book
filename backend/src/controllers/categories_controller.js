const categories = require('../models/categories');
const { getDatabase, getUserId, handleError } = require('./_helpers');

// 화면에서 선택할 수 있는 카테고리 목록을 반환함
async function list(req, res, next) {
  try { return res.json({ categories: await categories.findAll(getDatabase(req), getUserId(req)) }); }
  catch (error) { return handleError(error, res, next); }
}

module.exports = { list };
