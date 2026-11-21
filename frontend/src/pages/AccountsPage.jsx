import { useEffect, useState } from 'react';
import { accountApi } from '../api';
import EmptyState from '../components/common/EmptyState';
import Loading from '../components/common/Loading';

// 금융계좌 목록과 Mock 계좌 동작을 담당하는 화면
function AccountsPage({ setNotice }) {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);

  // 계좌 목록을 다시 조회하는 함수
  const load = () => accountApi.list().then((data) => setAccounts(data.accounts || []));
  useEffect(() => { load().catch((error) => setNotice(error.message)).finally(() => setLoading(false)); }, [setNotice]);

  // 실제 금융사 연동 대신 테스트 계좌를 생성함
  const connectMock = async () => { try { await accountApi.createMock({ accountName: '테스트 카드', accountType: 'card' }); await load(); setNotice('Mock 계좌를 연결했습니다'); } catch (error) { setNotice(error.message); } };

  // 계좌 동기화 API를 호출함
  const sync = async (id) => { try { await accountApi.sync(id); setNotice('Mock 동기화를 실행했습니다'); } catch (error) { setNotice(error.message); } };

  // 계좌 연결 해제 API를 호출함
  const remove = async (id) => { try { await accountApi.remove(id); await load(); setNotice('계좌 연결을 해제했습니다'); } catch (error) { setNotice(error.message); } };

  if (loading) return <Loading />;

  return <section><div className="page-intro page-intro-row"><div><p className="section-kicker">FINANCIAL ACCOUNTS</p><h2>연결된 계좌</h2><p>지금은 Mock 계좌로 동작을 테스트합니다</p></div><button className="primary-button compact-button" onClick={connectMock}>+ Mock 계좌 연결</button></div><div className="account-grid">{accounts.length ? accounts.map((account) => <article className="account-card" key={account.id}><div className="account-icon">▤</div><div><strong>{account.accountName || account.account_name}</strong><p>{account.provider} · {account.accountType || account.account_type}</p></div><div className="account-actions"><button className="small-button" onClick={() => sync(account.id)}>동기화</button><button className="icon-button" onClick={() => remove(account.id)}>×</button></div></article>) : <EmptyState title="연결된 계좌가 없어" description="Mock 계좌를 연결해서 화면을 테스트해보자" />}</div></section>;
}

export default AccountsPage;
