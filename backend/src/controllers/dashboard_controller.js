const budgetSettings = require('../models/budget_settings');
const transactions = require('../models/transactions');
const { getDatabase, getUserId, handleError } = require('./_helpers');
const { today: getToday, addDays, daysInMonth } = require('../utils/date');

// 오늘 쓸 수 있는 돈과 이번 달 예산 사용 현황을 한 번에 반환함
// 하루 예산 = (월 예산 - 어제까지 쓴 돈) ÷ 오늘을 포함한 남은 일수
async function today(req, res, next) {
  try {
    const db = getDatabase(req);
    const userId = getUserId(req);
    const date = getToday();
    const month = date.slice(0, 7);
    const monthStart = `${month}-01`;
    const day = Number(date.slice(8, 10));
    const daysLeft = daysInMonth(month) - day + 1;

    // 서로 의존하지 않는 조회라 Promise.all로 동시에 실행함
    const [budget, spentBeforeToday, todaySpent, todayExpenses] = await Promise.all([
      budgetSettings.findByUserId(db, userId),
      day > 1 ? transactions.sumExpenses(db, userId, monthStart, addDays(date, -1)) : 0,
      transactions.sumExpenses(db, userId, date, date),
      transactions.findAll(db, userId, { from: date, to: date, limit: 100 })
    ]);

    const monthlyBudget = Number(budget?.monthlyBudget || 0);
    const dailyAllowance = Math.max(0, Math.floor((monthlyBudget - spentBeforeToday) / daysLeft));

    return res.json({
      date,
      month,
      hasBudget: monthlyBudget > 0,
      monthlyBudget,
      monthSpent: spentBeforeToday + todaySpent,
      daysLeft,
      dailyAllowance,
      todaySpent,
      todayRemaining: dailyAllowance - todaySpent,
      todayExpenses
    });
  } catch (error) { return handleError(error, res, next); }
}

module.exports = { today };
