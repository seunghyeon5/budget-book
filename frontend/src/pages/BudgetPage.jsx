import { useEffect, useState } from 'react';
import { budgetApi } from '../api';
import Loading from '../components/common/Loading';

// 월 예산과 일 예산을 조회하고 수정하는 화면
function BudgetPage({ setNotice }) {
  const [form, setForm] = useState({ monthlyBudget: '', dailyBudget: '', currency: 'KRW' });
  const [loading, setLoading] = useState(true);

  // 기존 예산 설정을 불러와서 입력 폼에 채움
  useEffect(() => {
    budgetApi.get().then((data) => {
      if (data.budget) setForm({ monthlyBudget: data.budget.monthlyBudget, dailyBudget: data.budget.dailyBudget, currency: data.budget.currency || 'KRW' });
    }).catch((error) => setNotice(error.message)).finally(() => setLoading(false));
  }, [setNotice]);

  // 사용자가 입력한 예산을 API에 저장함
  const submit = async (event) => {
    event.preventDefault();
    try { await budgetApi.update(form); setNotice('예산 설정을 저장했습니다'); }
    catch (error) { setNotice(error.message); }
  };

  if (loading) return <Loading />;

  return <section className="narrow-section"><div className="page-intro"><p className="section-kicker">BUDGET SETTINGS</p><h2>이번 달 예산 정하기</h2><p>대시보드에서 남은 예산을 계산할 때 사용합니다</p></div><form className="panel form-panel" onSubmit={submit}><label>월 예산<input type="number" min="0" value={form.monthlyBudget} onChange={(event) => setForm({ ...form, monthlyBudget: event.target.value })} placeholder="2000000" required /></label><label>일 예산<input type="number" min="0" value={form.dailyBudget} onChange={(event) => setForm({ ...form, dailyBudget: event.target.value })} placeholder="65000" required /></label><label>통화<input value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value.toUpperCase() })} maxLength="3" /></label><button className="primary-button">예산 저장</button></form></section>;
}

export default BudgetPage;
