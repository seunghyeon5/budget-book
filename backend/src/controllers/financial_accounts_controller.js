const accounts = require('../models/financial_accounts');
const syncHistories = require('../models/sync_histories');
const users = require('../models/users');
const { getProvider } = require('../services/providers');
const { syncAccount } = require('../services/sync_service');
const { checkSafely } = require('../services/alert_service');
const codef = require('../services/codef/codef_client');
const { CARD_COMPANIES, findCardCompany } = require('../services/codef/card_companies');
const { getDatabase, getUserId, handleError } = require('./_helpers');

// 사용자의 금융계좌 목록을 조회함
async function list(req, res, next) {
  try { return res.json({ accounts: await accounts.findAll(getDatabase(req), getUserId(req)) }); }
  catch (error) { return handleError(error, res, next); }
}

// 연결할 수 있는 카드사 목록과 CODEF 사용 가능 여부를 알려줌
function providers(req, res) {
  return res.json({
    codef: { enabled: codef.isConfigured(), serviceType: codef.getServiceType() },
    cardCompanies: CARD_COMPANIES
  });
}

// 실제 금융사 연동 대신 테스트용 카드를 생성함
async function createMock(req, res, next) {
  try {
    const account = await accounts.create(getDatabase(req), getUserId(req), {
      provider: 'mock',
      accountName: String(req.body.accountName || '테스트 카드').slice(0, 150),
      accountType: 'card'
    });
    return res.status(201).json({ account });
  } catch (error) { return handleError(error, res, next); }
}

// CODEF로 카드사 계정을 연결함
// 카드사 비밀번호는 CODEF로 보내기만 하고 DB나 로그에는 남기지 않음
async function connectCodef(req, res, next) {
  try {
    if (!codef.isConfigured()) return res.status(503).json({ message: 'CODEF 키가 설정되지 않았어요.' });

    const { organization, loginId, password } = req.body;
    const company = findCardCompany(organization);
    if (!company) return res.status(400).json({ message: '지원하지 않는 카드사예요.' });
    if (!loginId || !password) return res.status(400).json({ message: '카드사 아이디와 비밀번호를 입력해주세요.' });

    const db = getDatabase(req);
    const userId = getUserId(req);
    if (await accounts.findByOrganization(db, userId, 'codef', organization)) {
      return res.status(409).json({ message: `${company.name}는 이미 연결되어 있어요.` });
    }

    const savedConnectedId = await users.getConnectedId(db, userId);
    const { connectedId } = await getProvider('codef').connect({
      connectedId: savedConnectedId, organization, loginId: String(loginId), password: String(password)
    });
    if (connectedId && connectedId !== savedConnectedId) await users.setConnectedId(db, userId, connectedId);

    const account = await accounts.create(db, userId, {
      provider: 'codef', accountName: company.name, accountType: 'card', organizationCode: organization
    });
    return res.status(201).json({ account });
  } catch (error) {
    if (error instanceof codef.CodefError) return res.status(400).json({ message: error.message, code: error.code });
    return handleError(error, res, next);
  }
}

// 연결된 금융계좌를 해제함 (동기화로 가져온 거래 내역은 남겨둠)
async function remove(req, res, next) {
  try {
    const db = getDatabase(req);
    const userId = getUserId(req);
    const account = await accounts.findById(db, userId, req.params.id);
    if (!account) return res.status(404).json({ message: '금융계좌를 찾을 수 없어요.' });

    if (account.provider === 'codef') {
      try {
        await getProvider('codef').disconnect({ connectedId: await users.getConnectedId(db, userId), organization: account.organizationCode });
      } catch (error) {
        // CODEF 쪽 삭제가 실패해도 가계부에서는 연결을 해제함
        console.warn('CODEF 계정 삭제 실패:', error.message);
      }
    }
    await accounts.remove(db, userId, account.id);
    return res.status(204).send();
  } catch (error) { return handleError(error, res, next); }
}

// 카드 승인내역을 가져와서 지출 내역에 저장함
async function sync(req, res, next) {
  const db = getDatabase(req);
  const userId = getUserId(req);
  let historyId = null;
  try {
    const account = await accounts.findById(db, userId, req.params.id);
    if (!account) return res.status(404).json({ message: '금융계좌를 찾을 수 없어요.' });
    if (await syncHistories.hasRunning(db, account.id)) return res.status(409).json({ message: '이미 동기화 중이에요.' });

    historyId = await syncHistories.start(db, account.id);
    const result = await syncAccount(db, userId, account);
    await syncHistories.finish(db, historyId, { status: 'success', importedCount: result.importedCount });
    await accounts.markSynced(db, userId, account.id);
    // 가져온 카드 내역 때문에 오늘 예산 기준을 넘었는지 확인함
    const alerts = result.importedCount ? await checkSafely(db, userId) : [];
    return res.json({ historyId, ...result, alerts });
  } catch (error) {
    // 실패도 기록해두면 화면에서 원인을 볼 수 있음
    if (historyId) await syncHistories.finish(db, historyId, { status: 'failed', errorMessage: error.message }).catch(() => {});
    if (error instanceof codef.CodefError) return res.status(502).json({ message: error.message, code: error.code });
    return handleError(error, res, next);
  }
}

// 특정 금융계좌의 동기화 기록을 조회함
async function histories(req, res, next) {
  try { return res.json({ histories: await syncHistories.findByAccountId(getDatabase(req), getUserId(req), req.params.id) }); }
  catch (error) { return handleError(error, res, next); }
}

module.exports = { list, providers, createMock, connectCodef, remove, sync, histories };
