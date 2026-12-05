import { useCallback, useEffect, useState } from 'react';
import { CreditCard, X } from 'lucide-react';
import { accountApi } from '../api';
import { formatDateTime } from '../constants';
import EmptyState from '../components/common/EmptyState';
import Loading from '../components/common/Loading';

const SERVICE_LABEL = { SANDBOX: '샌드박스', DEMO: '데모', API: '정식' };
const SYNC_STATUS = { success: '성공', failed: '실패', running: '진행 중' };
const emptyForm = { organization: '', loginId: '', password: '' };

// 카드사 연결, 동기화, 동기화 기록을 담당하는 화면
function AccountsPage({ notify, onAlerts }) {
  const [accounts, setAccounts] = useState([]);
  const [providers, setProviders] = useState({ codef: { enabled: false }, cardCompanies: [] });
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [syncingId, setSyncingId] = useState(null);
  const [openHistoryId, setOpenHistoryId] = useState(null);
  const [histories, setHistories] = useState([]);

  // 계좌 목록을 다시 조회하는 함수
  const load = useCallback(() => accountApi.list().then((data) => setAccounts(data.accounts || [])), []);

  useEffect(() => {
    Promise.all([load(), accountApi.providers().then(setProviders)])
      .catch((error) => notify(error.message, 'error'))
      .finally(() => setLoading(false));
  }, [load, notify]);

  // CODEF로 카드사 계정을 연결함. 비밀번호는 요청이 끝나면 바로 입력칸에서 지움
  const connectCodef = async (event) => {
    event.preventDefault();
    setConnecting(true);
    try {
      const { account } = await accountApi.connectCodef(form);
      setForm(emptyForm);
      await load();
      notify(`${account.accountName}를 연결했어요. 동기화를 눌러 내역을 가져와보세요`);
    } catch (error) {
      setForm((prev) => ({ ...prev, password: '' }));
      notify(error.message, 'error');
    } finally { setConnecting(false); }
  };

  // 실제 카드사 대신 가짜 승인내역을 만드는 테스트 카드를 연결함
  const connectMock = async () => {
    try { await accountApi.createMock({ accountName: '테스트 카드' }); await load(); notify('테스트 카드를 연결했어요'); }
    catch (error) { notify(error.message, 'error'); }
  };

  // 카드 승인내역을 가져옴
  const sync = async (id) => {
    setSyncingId(id);
    try {
      const result = await accountApi.sync(id);
      notify(result.importedCount ? `새 거래 ${result.importedCount}건을 가져왔어요` : '새로 가져온 거래가 없어요');
      onAlerts(result.alerts);
    } catch (error) { notify(error.message, 'error'); }
    finally {
      setSyncingId(null);
      await load().catch(() => {});
      if (openHistoryId === id) accountApi.histories(id).then((data) => setHistories(data.histories || [])).catch(() => {});
    }
  };

  // 연결을 해제함. 이미 가져온 지출 내역은 남음
  const remove = async (account) => {
    if (!window.confirm(`${account.accountName} 연결을 해제할까요?\n이미 가져온 지출 내역은 그대로 남아요.`)) return;
    try { await accountApi.remove(account.id); await load(); notify('연결을 해제했어요'); }
    catch (error) { notify(error.message, 'error'); }
  };

  // 동기화 기록을 펼치거나 접음
  const toggleHistory = async (id) => {
    if (openHistoryId === id) { setOpenHistoryId(null); return; }
    setOpenHistoryId(id);
    setHistories([]);
    try { setHistories((await accountApi.histories(id)).histories || []); }
    catch (error) { notify(error.message, 'error'); }
  };

  if (loading) return <Loading />;
  const { codef, cardCompanies } = providers;

  return (
    <section>
      <div className="page-intro">
        <p className="section-kicker">CARDS</p>
        <h2>카드 연결</h2>
        <p>카드사를 연결하고 동기화하면 승인내역이 지출 관리에 자동으로 들어와요</p>
      </div>

      <div className="expense-layout">
        <form className="panel form-panel" onSubmit={connectCodef}>
          <div className="panel-heading">
            <h3>카드사 연결</h3>
            {codef.enabled && <span className="tag">CODEF {SERVICE_LABEL[codef.serviceType] || codef.serviceType}</span>}
          </div>
          {!codef.enabled ? (
            <p className="hint">CODEF 키가 설정되지 않았어요. 백엔드 <code>config/.env</code>에 키를 넣거나 아래 테스트 카드를 사용해보세요.</p>
          ) : (
            <>
              {codef.serviceType === 'SANDBOX' && <p className="hint">샌드박스는 연결 흐름만 확인하는 모드예요. 아이디와 비밀번호는 아무 값이나 넣어도 되고, 승인내역은 가려진 값(****)으로 와서 가져오는 거래가 없어요.</p>}
              <label>카드사
                <select value={form.organization} onChange={(event) => setForm({ ...form, organization: event.target.value })} required>
                  <option value="">선택해주세요</option>
                  {cardCompanies.map((company) => <option key={company.code} value={company.code}>{company.name}</option>)}
                </select>
              </label>
              <label>카드사 아이디<input value={form.loginId} onChange={(event) => setForm({ ...form, loginId: event.target.value })} autoComplete="off" required /></label>
              <label>카드사 비밀번호<input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} autoComplete="new-password" required /></label>
              <p className="hint small">비밀번호는 암호화해서 CODEF로만 보내고, 이 서비스에는 저장하지 않아요.</p>
              <button className="primary-button" disabled={connecting}>{connecting ? '연결 중' : '연결하기'}</button>
            </>
          )}
          <button type="button" className="secondary-button" onClick={connectMock}>+ 테스트 카드 연결</button>
        </form>

        <div className="account-grid">
          {accounts.length ? accounts.map((account) => (
            <article className="account-card" key={account.id}>
              <div className="account-main">
                <div className="account-icon"><CreditCard size={20} /></div>
                <div>
                  <strong>{account.accountName}</strong>
                  <p>
                    {account.provider === 'mock' ? '테스트 카드' : 'CODEF'}
                    {' · '}
                    {account.lastSyncedAt ? `${formatDateTime(account.lastSyncedAt)} 동기화` : '아직 동기화 안 함'}
                    {account.lastSyncStatus === 'failed' && <span className="tag danger">실패</span>}
                  </p>
                </div>
                <div className="account-actions">
                  <button className="small-button" onClick={() => sync(account.id)} disabled={syncingId === account.id}>{syncingId === account.id ? '가져오는 중' : '동기화'}</button>
                  <button className="text-button" onClick={() => toggleHistory(account.id)}>{openHistoryId === account.id ? '기록 닫기' : '기록'}</button>
                  <button className="icon-button" onClick={() => remove(account)} aria-label={`${account.accountName} 연결 해제`}><X size={18} /></button>
                </div>
              </div>
              {openHistoryId === account.id && (
                <ul className="history-list">
                  {histories.length ? histories.map((history) => (
                    <li key={history.id}>
                      <span>{formatDateTime(history.startedAt)}</span>
                      <span className={`tag ${history.status === 'failed' ? 'danger' : ''}`}>{SYNC_STATUS[history.status] || history.status}</span>
                      <span>{history.status === 'failed' ? history.errorMessage : `새 거래 ${history.importedCount}건`}</span>
                    </li>
                  )) : <li className="muted">동기화 기록이 없어요</li>}
                </ul>
              )}
            </article>
          )) : <div className="panel"><EmptyState title="연결된 카드가 없어요" description="카드사를 연결하거나 테스트 카드로 먼저 확인해보세요" /></div>}
        </div>
      </div>
    </section>
  );
}

export default AccountsPage;
