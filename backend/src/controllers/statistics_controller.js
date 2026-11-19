const transactions = require('../models/transactions');
const { getDatabase, getUserId, handleError } = require('./_helpers');

// 통계 조회의 기본 월을 현재 월로 사용함
function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

// 월별 수입과 지출 합계를 반환함
async function monthly(req, res, next) {
  try { return res.json({ month: req.query.month || currentMonth(), statistics: await transactions.monthlySummary(getDatabase(req), getUserId(req), req.query.month || currentMonth()) }); }
  catch (error) { return handleError(error, res, next); }
}

// 월별 지출을 카테고리별로 묶어서 반환함
async function categories(req, res, next) {
  try { return res.json({ month: req.query.month || currentMonth(), statistics: await transactions.categorySummary(getDatabase(req), getUserId(req), req.query.month || currentMonth()) }); }
  catch (error) { return handleError(error, res, next); }
}

module.exports = { monthly, categories };
