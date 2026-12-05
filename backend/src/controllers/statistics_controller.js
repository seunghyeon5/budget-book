const transactions = require('../models/transactions');
const { getDatabase, getUserId, handleError } = require('./_helpers');

const { currentMonth, isMonthString } = require('../utils/date');

// month 쿼리가 올바르면 그 값을, 아니면 이번 달을 사용함
function getMonth(req) {
  return isMonthString(req.query.month) ? req.query.month : currentMonth();
}

// 월별 수입과 지출 합계를 반환함
async function monthly(req, res, next) {
  try { const month = getMonth(req); return res.json({ month, statistics: await transactions.monthlySummary(getDatabase(req), getUserId(req), month) }); }
  catch (error) { return handleError(error, res, next); }
}

// 월별 지출을 카테고리별로 묶어서 반환함
async function categories(req, res, next) {
  try { const month = getMonth(req); return res.json({ month, statistics: await transactions.categorySummary(getDatabase(req), getUserId(req), month) }); }
  catch (error) { return handleError(error, res, next); }
}

module.exports = { monthly, categories };
