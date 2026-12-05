const categories = require('../models/categories');
const transactions = require('../models/transactions');
const users = require('../models/users');
const { getProvider } = require('./providers');
const { normalizeApproval } = require('./codef/normalize_approval');
const { matchCategoryId } = require('./category_matcher');
const { today, addDays } = require('../utils/date');

// 첫 동기화는 최근 3개월만 가져옴 (데모는 하루 100건 호출 제한이 있음)
const FIRST_SYNC_DAYS = 90;
// 매입 확정이나 취소가 늦게 반영되는 건을 다시 받으려고 마지막 동기화보다 며칠 앞부터 조회함
const OVERLAP_DAYS = 3;

// 이번 동기화에서 조회할 기간을 정함
function getSyncRange(lastSyncedAt) {
  const to = today();
  if (!lastSyncedAt) return { from: addDays(to, -(FIRST_SYNC_DAYS - 1)), to };
  return { from: addDays(String(lastSyncedAt).slice(0, 10), -OVERLAP_DAYS), to };
}

// 계좌 하나를 동기화하고 새로 추가된 거래 건수를 반환함
async function syncAccount(db, userId, account) {
  const provider = getProvider(account.provider);
  const { from, to } = getSyncRange(account.lastSyncedAt);
  const connectedId = account.provider === 'codef' ? await users.getConnectedId(db, userId) : null;

  const [rawRows, categoryList] = await Promise.all([
    provider.fetchApprovals({ accountId: account.id, connectedId, organization: account.organizationCode, from, to }),
    categories.findAll(db, userId)
  ]);

  // 'YYYY-MM-DD HH:MM:SS' 형태의 현재 한국 시간 (아직 오지 않은 시간의 Mock 거래를 거름)
  const now = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' });
  const rows = rawRows
    .map(normalizeApproval)
    .filter((row) => row && row.amount > 0 && row.transactionDate <= now)
    .map((row) => ({
      ...row,
      source: provider.name,
      categoryId: matchCategoryId(`${row.merchantType} ${row.merchantName || ''}`, categoryList)
    }));

  const importedCount = await transactions.upsertSynced(db, userId, account.id, rows);
  return { importedCount, fetchedCount: rows.length, from, to };
}

module.exports = { syncAccount };
