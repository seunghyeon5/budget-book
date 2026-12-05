import { useEffect, useState } from 'react';
import { budgetApi } from '../api';
import { formatMoney, getToday } from '../constants';
import Loading from '../components/common/Loading';

// 이번 달 전체 일수와 오늘 포함 남은 일수
function getMonthDays() {
  const [year, month, day] = getToday().split('-').map(Number);
  const total = new Date(year, month, 0).getDate();
  return { total, left: total - day + 1 };
}

// 서버의 숫자 문자열('1500000.00')을 입력칸용 정수 문자열로 바꿈
const toInput = (value) => (Number(value) > 0 ? String(Math.round(Number(value))) : '');

// 월 예산, 일 예산(자동/직접), 경고 알림 기준을 설정하는 화면
function BudgetPage({ notify }) {
  const [form, setForm] = useState({ monthlyBudget: '', dailyBudgetMode: 'auto', dailyBudget: '', warningPercent: '60' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // 기존 예산 설정을 불러와서 입력칸에 채움
  useEffect(() => {
    budgetApi.get().then(({ budget }) => {
      if (!budget) return;
      setForm({
        monthlyBudget: toInput(budget.monthlyBudget),
        dailyBudgetMode: budget.dailyBudgetMode === 'fixed' ? 'fixed' : 'auto',
        dailyBudget: toInput(budget.dailyBudget),
        warningPercent: String(budget.warningPercent || 60)
      });
    }).catch((error) => notify(error.message, 'error')).finally(() => setLoading(false));
  }, [notify]);

  const change = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  // 입력한 설정을 저장함
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await budgetApi.update({
        monthlyBudget: Number(form.monthlyBudget || 0),
        dailyBudgetMode: form.dailyBudgetMode,
        dailyBudget: Number(form.dailyBudget || 0),
        warningPercent: Number(form.warningPercent)
      });
      notify('예산을 저장했어요');
    } catch (error) { notify(error.message, 'error'); }
    finally { setSaving(false); }
  };

  if (loading) return <Loading />;

  const days = getMonthDays();
  const monthly = Number(form.monthlyBudget || 0);
  const daily = Number(form.dailyBudget || 0);
  const isFixed = form.dailyBudgetMode === 'fixed';
  const warningAmount = (isFixed ? daily : monthly / days.left) * (Number(form.warningPercent) / 100);
  // 일 예산 × 이번 달 일수가 월 예산보다 크면 월 예산을 넘게 된다는 안내
  const fixedMonthTotal = daily * days.total;

  return (
    <section className="narrow-section">
      <div className="page-intro">
        <p className="section-kicker">BUDGET</p>
        <h2>예산 설정</h2>
        <p>일 예산은 대시보드의 &lsquo;오늘 쓸 수 있는 돈&rsquo;과 예산 알림의 기준이 돼요</p>
      </div>

      <form className="panel form-panel" onSubmit={submit}>
        <label>월 예산 (원)
          <input type="number" min="0" step="1000" inputMode="numeric" value={form.monthlyBudget} onChange={change('monthlyBudget')} placeholder="1500000" required={!isFixed} />
        </label>

        <fieldset className="field-group">
          <legend>일 예산</legend>
          <div className="segmented" role="radiogroup">
            <label className={!isFixed ? 'selected' : ''}>
              <input type="radio" name="dailyBudgetMode" value="auto" checked={!isFixed} onChange={change('dailyBudgetMode')} />
              자동 계산
            </label>
            <label className={isFixed ? 'selected' : ''}>
              <input type="radio" name="dailyBudgetMode" value="fixed" checked={isFixed} onChange={change('dailyBudgetMode')} />
              직접 정하기
            </label>
          </div>
          {isFixed ? (
            <>
              <input type="number" min="1" step="1000" inputMode="numeric" value={form.dailyBudget} onChange={change('dailyBudget')} placeholder="50000" aria-label="일 예산 (원)" required />
              {daily > 0 && monthly > 0 && (
                <p className={fixedMonthTotal > monthly ? 'hint warn' : 'hint'}>
                  하루 {formatMoney(daily)} × {days.total}일 = {formatMoney(fixedMonthTotal)}
                  {fixedMonthTotal > monthly ? ` · 월 예산보다 ${formatMoney(fixedMonthTotal - monthly)} 많아요` : ' · 월 예산 안이에요'}
                </p>
              )}
            </>
          ) : (
            <p className="hint">(월 예산 - 이번 달 쓴 돈) ÷ 남은 일수로 매일 다시 계산해요. 어제 아끼면 오늘 예산이 늘어나요.
              {monthly > 0 && <> 이번 달에 아직 쓰지 않았다면 오늘은 약 <strong>{formatMoney(monthly / days.left)}</strong>이에요.</>}
            </p>
          )}
        </fieldset>

        <label>경고 알림 기준 (%)
          <input type="number" min="1" max="99" step="1" inputMode="numeric" value={form.warningPercent} onChange={change('warningPercent')} required />
        </label>
        <p className="hint">
          오늘 지출이 일 예산의 {form.warningPercent || '-'}%가 되면 경고 알림을, 일 예산을 넘으면 초과 알림을 하루에 한 번씩 보내요.
          {warningAmount > 0 && <> 지금 설정이면 <strong>{formatMoney(warningAmount)}</strong>부터 경고해요.</>}
        </p>

        <button className="primary-button" disabled={saving}>{saving ? '저장 중' : '예산 저장'}</button>
      </form>
    </section>
  );
}

export default BudgetPage;
