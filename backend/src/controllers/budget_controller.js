const budgetSettings = require('../models/budget_settings');
const dailyBudgets = require('../models/daily_budgets');
const { getDatabase, getUserId, handleError } = require('./_helpers');

// 사용자의 기본 예산 설정을 조회함
async function getSettings(req, res, next) {
  try { return res.json({ budget: await budgetSettings.findByUserId(getDatabase(req), getUserId(req)) }); }
  catch (error) { return handleError(error, res, next); }
}

// 사용자의 월 예산을 새로 저장하거나 수정함
// 하루 예산은 대시보드에서 남은 예산과 남은 일수로 자동 계산하므로 월 예산만 받음
async function updateSettings(req, res, next) {
  try {
    const monthlyBudget = Number(req.body.monthlyBudget);
    if (!Number.isFinite(monthlyBudget) || monthlyBudget < 0) return res.status(400).json({ message: '월 예산은 0 이상의 숫자로 입력해주세요.' });
    return res.json({ budget: await budgetSettings.upsert(getDatabase(req), getUserId(req), { monthlyBudget }) });
  } catch (error) { return handleError(error, res, next); }
}

// from, to 쿼리로 기간을 받아 일별 예산을 조회함
async function getDailyBudgets(req, res, next) {
  try { return res.json({ budgets: await dailyBudgets.findByUserId(getDatabase(req), getUserId(req), req.query) }); }
  catch (error) { return handleError(error, res, next); }
}

module.exports = { getSettings, updateSettings, getDailyBudgets };
