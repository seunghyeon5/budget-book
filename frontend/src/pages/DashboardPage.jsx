import { useEffect, useState } from 'react';
import { budgetApi } from '../api';
import { formatMoney, getToday } from '../constants';
import EmptyState from '../components/common/EmptyState';
import ExpenseList from '../components/common/ExpenseList';
import Loading from '../components/common/Loading';
import StatCard from '../components/common/StatCard';

// 오늘 쓸 수 있는 돈과 이번 달 예산 사용 현황을 보여주는 대시보드 화면
function DashboardPage({ notify, goTo }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // 화면이 열릴 때 오늘 대시보드 API를 호출함
  useEffect(() => {
    budgetApi.dashboard().then(setData).catch((error) => notify(error.message, 'error')).finally(() => setLoading(false));
  }, [notify]);

  if (loading) return <Loading />;
  if (!data) return <EmptyState title="대시보드를 불러오지 못했어요" description="서버와 DB 연결을 확인해주세요" />;

  const usedPercent = data.monthlyBudget > 0 ? Math.round((data.monthSpent / data.monthlyBudget) * 100) : 0;
  const overBudget = data.todayRemaining < 0;

  return (
    <section>
      <div className="page-intro">
        <p className="section-kicker">TODAY · {data.date || getToday()}</p>
        <h2>오늘 쓸 수 있는 돈</h2>
      </div>

      {!data.hasBudget ? (
        <div className="panel setup-card">
          <div><h3>먼저 이번 달 예산을 정해주세요</h3><p>월 예산을 입력하면 남은 날짜에 맞춰 하루 예산을 자동으로 계산해요</p></div>
          <button className="primary-button compact-button" onClick={() => goTo('budget')}>예산 설정하기</button>
        </div>
      ) : (
        <div className="stat-grid">
          <StatCard title="오늘 예산" value={formatMoney(data.dailyAllowance)} tone="green" />
          <StatCard title="오늘 지출" value={formatMoney(data.todaySpent)} tone="orange" />
          <StatCard title={overBudget ? '오늘 초과' : '오늘 남은 돈'} value={formatMoney(Math.abs(data.todayRemaining))} tone={overBudget ? 'red' : 'blue'} />
        </div>
      )}

      <div className="panel two-column">
        <div>
          <div className="panel-heading"><h3>오늘 지출 내역</h3><span>{data.todayExpenses.length}건</span></div>
          <ExpenseList expenses={data.todayExpenses} empty="오늘 지출이 아직 없어요" emptyDescription="지출을 등록하거나 카드를 동기화해보세요" />
        </div>
        <div className="month-card">
          <div className="panel-heading"><h3>이번 달 예산</h3><span>{data.daysLeft}일 남음</span></div>
          {data.hasBudget ? (
            <>
              <strong className="month-spent">{formatMoney(data.monthSpent)}</strong>
              <p className="month-total">/ {formatMoney(data.monthlyBudget)}</p>
              <div className="progress" role="progressbar" aria-valuenow={usedPercent} aria-valuemin="0" aria-valuemax="100">
                <i className={usedPercent > 100 ? 'over' : ''} style={{ width: `${Math.min(usedPercent, 100)}%` }} />
              </div>
              <p className="month-caption">
                {usedPercent > 100
                  ? `예산을 ${formatMoney(data.monthSpent - data.monthlyBudget)} 넘었어요`
                  : `예산의 ${usedPercent}%를 썼어요 · ${formatMoney(data.monthlyBudget - data.monthSpent)} 남음`}
              </p>
            </>
          ) : (
            <p className="month-caption">예산을 설정하면 사용률을 보여드려요</p>
          )}
        </div>
      </div>
    </section>
  );
}

export default DashboardPage;
