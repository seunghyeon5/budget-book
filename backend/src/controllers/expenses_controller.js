const transactions = require('../models/transactions');
const { checkSafely } = require('../services/alert_service');
const { getDatabase, getUserId, handleError } = require('./_helpers');

// 지출 목록을 조회함
async function list(req, res, next) {
  try { return res.json({ expenses: await transactions.findAll(getDatabase(req), getUserId(req), req.query) }); }
  catch (error) { return handleError(error, res, next); }
}

// URL의 id에 해당하는 지출 하나를 조회함
async function detail(req, res, next) {
  try {
    const expense = await transactions.findById(getDatabase(req), getUserId(req), req.params.id);
    if (!expense) return res.status(404).json({ message: '지출 내역을 찾을 수 없어요.' });
    return res.json({ expense });
  } catch (error) { return handleError(error, res, next); }
}

// 수동 지출을 등록함
async function create(req, res, next) {
  try {
    const { amount, date } = req.body;
    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0 || !date) return res.status(400).json({ message: '금액과 날짜를 입력해주세요.' });
    const expense = await transactions.create(getDatabase(req), getUserId(req), req.body);
    // 지출이 늘었으니 오늘 예산 경고·초과 알림이 필요한지 확인함
    const alerts = await checkSafely(getDatabase(req), getUserId(req));
    return res.status(201).json({ expense, alerts });
  } catch (error) { return handleError(error, res, next); }
}

// PATCH 요청으로 전달된 값만 지출을 수정함
async function update(req, res, next) {
  try {
    const { amount } = req.body;
    if (amount !== undefined && (!Number.isFinite(Number(amount)) || Number(amount) <= 0)) return res.status(400).json({ message: '금액은 0보다 커야 해요.' });
    const expense = await transactions.update(getDatabase(req), getUserId(req), req.params.id, req.body);
    if (!expense) return res.status(404).json({ message: '지출 내역을 찾을 수 없어요.' });
    const alerts = await checkSafely(getDatabase(req), getUserId(req));
    return res.json({ expense, alerts });
  } catch (error) { return handleError(error, res, next); }
}

// 사용자 소유의 지출을 삭제함
async function remove(req, res, next) {
  try {
    const removed = await transactions.remove(getDatabase(req), getUserId(req), req.params.id);
    if (!removed) return res.status(404).json({ message: '지출 내역을 찾을 수 없어요.' });
    return res.status(204).send();
  } catch (error) { return handleError(error, res, next); }
}

module.exports = { list, detail, create, update, remove };
