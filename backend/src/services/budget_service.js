const budgetSettings = require('../models/budget_settings');
const transactions = require('../models/transactions');
const { today: getToday, addDays, daysInMonth } = require('../utils/date');

// 오늘 예산 현황을 계산함. 대시보드와 예산 알림이 같은 기준을 쓰도록 한 곳에 모아둠
//
// 일 예산 모드
//   fixed: 사용자가 정한 일 예산을 그대로 사용
//   auto : (월 예산 - 어제까지 쓴 돈) ÷ 오늘을 포함한 남은 일수
async function getDailyStatus(db, userId, date = getToday()) {
  const month = date.slice(0, 7);
  const day = Number(date.slice(8, 10));
  const daysLeft = daysInMonth(month) - day + 1;

  const [settings, spentBeforeToday, todaySpent] = await Promise.all([
    budgetSettings.findByUserId(db, userId),
    day > 1 ? transactions.sumExpenses(db, userId, `${month}-01`, addDays(date, -1)) : 0,
    transactions.sumExpenses(db, userId, date, date)
  ]);

  const monthlyBudget = Number(settings?.monthlyBudget || 0);
  const dailyBudgetMode = settings?.dailyBudgetMode === 'fixed' ? 'fixed' : 'auto';
  const dailyAllowance = dailyBudgetMode === 'fixed'
    ? Number(settings.dailyBudget || 0)
    : Math.max(0, Math.floor((monthlyBudget - spentBeforeToday) / daysLeft));

  return {
    date,
    month,
    daysLeft,
    hasBudget: dailyAllowance > 0 || monthlyBudget > 0,
    monthlyBudget,
    monthSpent: spentBeforeToday + todaySpent,
    dailyBudgetMode,
    warningPercent: Number(settings?.warningPercent || 60),
    dailyAllowance,
    todaySpent,
    todayRemaining: dailyAllowance - todaySpent
  };
}

module.exports = { getDailyStatus };
