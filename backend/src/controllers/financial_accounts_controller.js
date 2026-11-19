const accounts = require('../models/financial_accounts');
const syncHistories = require('../models/sync_histories');
const { getDatabase, getUserId, handleError } = require('./_helpers');

// 사용자의 금융계좌 목록을 조회함
async function list(req, res, next) {
  try { return res.json({ accounts: await accounts.findAll(getDatabase(req), getUserId(req)) }); }
  catch (error) { return handleError(error, res, next); }
}

// 실제 금융사 연동 대신 테스트용 계좌를 생성함
async function createMock(req, res, next) {
  try { return res.status(201).json({ account: await accounts.createMock(getDatabase(req), getUserId(req), req.body) }); }
  catch (error) { return handleError(error, res, next); }
}

// 연결된 금융계좌를 해제함
async function remove(req, res, next) {
  try {
    const removed = await accounts.remove(getDatabase(req), getUserId(req), req.params.id);
    if (!removed) return res.status(404).json({ message: '금융계좌를 찾을 수 없습니다.' });
    return res.status(204).send();
  } catch (error) { return handleError(error, res, next); }
}

// 현재는 실제 연동 없이 성공한 동기화 기록만 남김
async function sync(req, res, next) {
  try {
    const historyId = await syncHistories.create(getDatabase(req), getUserId(req), req.params.id, { status: 'success', importedCount: 0, completedAt: new Date() });
    return res.status(202).json({ message: 'Mock 동기화가 완료되었습니다.', historyId, importedCount: 0 });
  } catch (error) { return handleError(error, res, next); }
}

// 특정 금융계좌의 동기화 기록을 조회함
async function histories(req, res, next) {
  try { return res.json({ histories: await syncHistories.findByAccountId(getDatabase(req), getUserId(req), req.params.id) }); }
  catch (error) { return handleError(error, res, next); }
}

module.exports = { list, createMock, remove, sync, histories };
