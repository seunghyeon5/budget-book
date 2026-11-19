const budgetSettings = require('../models/budget_settings');
const dailyBudgets = require('../models/daily_budgets');
const { getDatabase, getUserId, handleError } = require('./_helpers');

// 사용자의 기본 예산 설정을 조회함
async function getSettings(req, res, next) {
  try { return res.json({ budget: await budgetSettings.findByUserId(getDatabase(req), getUserId(req)) }); }
  catch (error) { return handleError(error, res, next); }
}

// 사용자의 기본 예산 설정을 새로 저장하거나 수정함
async function updateSettings(req, res, next) {
  try {
    const { monthlyBudget, dailyBudget, currency } = req.body;
    if (!Number.isFinite(Number(monthlyBudget)) || Number(monthlyBudget) < 0) return res.status(400).json({ message: 'monthlyBudget은 0 이상 숫자여야 합니다.' });
    return res.json({ budget: await budgetSettings.upsert(getDatabase(req), getUserId(req), { monthlyBudget, dailyBudget, currency }) });
  } catch (error) { return handleError(error, res, next); }
}

// from, to 쿼리로 기간을 받아 일별 예산을 조회함
async function getDailyBudgets(req, res, next) {
  try { return res.json({ budgets: await dailyBudgets.findByUserId(getDatabase(req), getUserId(req), req.query) }); }
  catch (error) { return handleError(error, res, next); }
}

module.exports = { getSettings, updateSettings, getDailyBudgets };
