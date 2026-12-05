const notifications = require('../models/notifications');
const { getDatabase, getUserId, handleError } = require('./_helpers');

// 최근 알림 목록과 읽지 않은 알림 수를 반환함
async function list(req, res, next) {
  try { return res.json(await notifications.findRecent(getDatabase(req), getUserId(req))); }
  catch (error) { return handleError(error, res, next); }
}

// 알림을 모두 읽음 처리함
async function readAll(req, res, next) {
  try {
    await notifications.markAllRead(getDatabase(req), getUserId(req));
    return res.status(204).send();
  } catch (error) { return handleError(error, res, next); }
}

module.exports = { list, readAll };
