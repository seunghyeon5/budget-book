const budgetSettings = require('../models/budget_settings');
const dailyBudgets = require('../models/daily_budgets');
const { getDatabase, getUserId, handleError } = require('./_helpers');

// 사용자의 기본 예산 설정을 조회함
async function getSettings(req, res, next) {
  try { return res.json({ budget: await budgetSettings.findByUserId(getDatabase(req), getUserId(req)) }); }
  catch (error) { return handleError(error, res, next); }
}

// 예산 설정을 새로 저장하거나 수정함
// dailyBudgetMode가 auto면 일 예산은 월 예산으로 자동 계산하고, fixed면 dailyBudget 값을 그대로 씀
async function updateSettings(req, res, next) {
  try {
    const monthlyBudget = Number(req.body.monthlyBudget);
    const dailyBudgetMode = req.body.dailyBudgetMode === 'fixed' ? 'fixed' : 'auto';
    const dailyBudget = dailyBudgetMode === 'fixed' ? Number(req.body.dailyBudget) : 0;
    const warningPercent = Number(req.body.warningPercent ?? 60);

    if (!Number.isFinite(monthlyBudget) || monthlyBudget < 0) return res.status(400).json({ message: '월 예산은 0 이상의 숫자로 입력해주세요.' });
    if (dailyBudgetMode === 'fixed' && (!Number.isFinite(dailyBudget) || dailyBudget <= 0)) return res.status(400).json({ message: '일 예산을 직접 정할 때는 0보다 큰 금액을 입력해주세요.' });
    if (!Number.isInteger(warningPercent) || warningPercent < 1 || warningPercent > 99) return res.status(400).json({ message: '경고 알림 기준은 1~99% 사이로 입력해주세요.' });

    const budget = await budgetSettings.upsert(getDatabase(req), getUserId(req), { monthlyBudget, dailyBudget, dailyBudgetMode, warningPercent });
    return res.json({ budget });
  } catch (error) { return handleError(error, res, next); }
}

// from, to 쿼리로 기간을 받아 일별 예산을 조회함
async function getDailyBudgets(req, res, next) {
  try { return res.json({ budgets: await dailyBudgets.findByUserId(getDatabase(req), getUserId(req), req.query) }); }
  catch (error) { return handleError(error, res, next); }
}

module.exports = { getSettings, updateSettings, getDailyBudgets };
