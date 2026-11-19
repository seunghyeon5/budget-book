const budgetSettings = require('../models/budget_settings');
const transactions = require('../models/transactions');
const { getDatabase, getUserId, handleError } = require('./_helpers');

// 오늘의 예산과 오늘 지출 합계를 한 번에 반환함
async function today(req, res, next) {
  try {
    const db = getDatabase(req);
    const userId = getUserId(req);
    const today = new Date().toISOString().slice(0, 10);
    // 서로 의존하지 않는 조회라 Promise.all로 동시에 실행함
    const [budget, expenses] = await Promise.all([
      budgetSettings.findByUserId(db, userId),
      transactions.findAll(db, userId, { from: today, to: today })
    ]);
    const spent = expenses.filter((item) => item.type === 'expense').reduce((sum, item) => sum + Number(item.amount), 0);
    return res.json({ date: today, budget, spent, remaining: Number(budget?.dailyBudget || 0) - spent, recentExpenses: expenses });
  } catch (error) { return handleError(error, res, next); }
}

module.exports = { today };
