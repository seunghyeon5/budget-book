const transactions = require('../models/transactions');
const { getDailyStatus } = require('../services/budget_service');
const { getDatabase, getUserId, handleError } = require('./_helpers');

// 오늘 예산 현황(budget_service)과 오늘 지출 목록을 한 번에 반환함
async function today(req, res, next) {
  try {
    const db = getDatabase(req);
    const userId = getUserId(req);
    const status = await getDailyStatus(db, userId);
    const todayExpenses = await transactions.findAll(db, userId, { from: status.date, to: status.date, limit: 100 });
    return res.json({ ...status, todayExpenses });
  } catch (error) { return handleError(error, res, next); }
}

module.exports = { today };
