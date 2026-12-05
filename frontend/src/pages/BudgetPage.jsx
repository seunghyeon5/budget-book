import { useEffect, useState } from 'react';
import { budgetApi } from '../api';
import { formatMoney, getToday } from '../constants';
import Loading from '../components/common/Loading';

// 이번 달 남은 일수 (오늘 포함)
function getDaysLeft() {
  const today = getToday();
  const [year, month, day] = today.split('-').map(Number);
  return new Date(year, month, 0).getDate() - day + 1;
}

// 월 예산을 조회하고 수정하는 화면
// 하루 예산은 서버가 남은 예산과 남은 일수로 자동 계산함
function BudgetPage({ notify }) {
  const [monthlyBudget, setMonthlyBudget] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // 기존 예산 설정을 불러와서 입력칸에 채움
  useEffect(() => {
    budgetApi.get().then((data) => {
      if (data.budget) setMonthlyBudget(String(Math.round(Number(data.budget.monthlyBudget))));
    }).catch((error) => notify(error.message, 'error')).finally(() => setLoading(false));
  }, [notify]);

  // 입력한 월 예산을 저장함
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try { await budgetApi.update({ monthlyBudget: Number(monthlyBudget) }); notify('예산을 저장했어요'); }
    catch (error) { notify(error.message, 'error'); }
    finally { setSaving(false); }
  };

  if (loading) return <Loading />;
  const daysLeft = getDaysLeft();

  return (
    <section className="narrow-section">
      <div className="page-intro">
        <p className="section-kicker">BUDGET</p>
        <h2>이번 달 예산</h2>
        <p>한 달 동안 쓸 금액만 정하면, 하루 예산은 남은 금액과 날짜에 맞춰 매일 다시 계산돼요</p>
      </div>
      <form className="panel form-panel" onSubmit={submit}>
        <label>월 예산 (원)
          <input type="number" min="0" step="1000" inputMode="numeric" value={monthlyBudget} onChange={(event) => setMonthlyBudget(event.target.value)} placeholder="1500000" required />
        </label>
        {Number(monthlyBudget) > 0 && (
          <p className="hint">이번 달에 아직 쓰지 않았다면 하루 약 <strong>{formatMoney(Number(monthlyBudget) / daysLeft)}</strong>씩 쓸 수 있어요 ({daysLeft}일 남음)</p>
        )}
        <button className="primary-button" disabled={saving}>{saving ? '저장 중' : '예산 저장'}</button>
      </form>
    </section>
  );
}

export default BudgetPage;
