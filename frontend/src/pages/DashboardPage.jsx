import { useEffect, useState } from 'react';
import { CalendarDays, PiggyBank } from 'lucide-react';
import { budgetApi } from '../api';
import { formatMoney, getToday } from '../constants';
import EmptyState from '../components/common/EmptyState';
import ExpenseList from '../components/common/ExpenseList';
import Loading from '../components/common/Loading';

// 'YYYY-MM-DD' → '12월 5일 토요일'
function formatToday(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  const weekday = new Date(year, month - 1, day).toLocaleDateString('ko-KR', { weekday: 'long' });
  return `${month}월 ${day}일 ${weekday}`;
}

// 0~100 사이로 자른 퍼센트
const toPercent = (value, total) => (total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0);

// 오늘 쓸 수 있는 돈을 가장 크게 보여주는 대시보드 화면
function DashboardPage({ notify, goTo }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // 화면이 열릴 때 오늘 대시보드 API를 호출함
  useEffect(() => {
    budgetApi.dashboard().then(setData).catch((error) => notify(error.message, 'error')).finally(() => setLoading(false));
  }, [notify]);

  if (loading) return <Loading />;
  if (!data) return <EmptyState title="대시보드를 불러오지 못했어요" description="서버와 DB 연결을 확인해주세요" />;

  const overToday = data.todayRemaining < 0;
  const todayPercent = toPercent(data.todaySpent, data.dailyAllowance);
  // 경고 기준(%) 이상이면 주황, 초과면 빨강으로 바꿔서 알림과 같은 기준을 화면에서도 보여줌
  const heroState = overToday ? 'over' : todayPercent >= data.warningPercent ? 'warn' : '';
  const heroLabel = overToday ? '오늘 예산을 넘었어요' : heroState === 'warn' ? `오늘 예산의 ${todayPercent}%를 썼어요` : '오늘 쓸 수 있는 돈';
  const monthPercent = data.monthlyBudget > 0 ? Math.round((data.monthSpent / data.monthlyBudget) * 100) : 0;

  return (
    <section>
      <div className="page-intro">
        <p className="section-kicker">TODAY</p>
        <h2>{formatToday(data.date || getToday())}</h2>
      </div>

      <div className="dashboard-top">
        {/* 가장 중요한 숫자: 오늘 남은 돈 */}
        {data.hasBudget ? (
          <article className={`hero-card ${heroState}`}>
            <div className="hero-top">
              <span className="hero-label">{heroLabel}</span>
              <span className="hero-mode">{data.dailyBudgetMode === 'fixed' ? '직접 정한 일 예산' : '자동 계산'}</span>
            </div>
            <strong className="hero-amount">{overToday ? '-' : ''}{formatMoney(Math.abs(data.todayRemaining))}</strong>
            <div className="hero-progress" role="progressbar" aria-label="오늘 예산 사용률" aria-valuenow={todayPercent} aria-valuemin="0" aria-valuemax="100">
              <i style={{ width: `${todayPercent}%` }} />
              {/* 경고 알림 기준 위치 표시 */}
              <b className="hero-marker" style={{ left: `${data.warningPercent}%` }} title={`경고 기준 ${data.warningPercent}%`} />
            </div>
            <dl className="hero-meta">
              <div><dt>오늘 예산</dt><dd>{formatMoney(data.dailyAllowance)}</dd></div>
              <div><dt>오늘 쓴 돈</dt><dd>{formatMoney(data.todaySpent)}</dd></div>
            </dl>
          </article>
        ) : (
          <article className="hero-card empty">
            <PiggyBank size={32} strokeWidth={1.8} />
            <strong className="hero-empty-title">이번 달 예산부터 정해주세요</strong>
            <p>월 예산만 입력하면 남은 날짜에 맞춰 하루에 쓸 수 있는 돈을 매일 계산해드려요</p>
            <button className="hero-button" onClick={() => goTo('budget')}>예산 설정하기</button>
          </article>
        )}

        {/* 보조 정보: 이번 달 전체 흐름 */}
        <article className="month-card">
          <div className="panel-heading">
            <h3>이번 달 예산</h3>
            <span className="days-left"><CalendarDays size={14} />{data.daysLeft}일 남음</span>
          </div>
          {data.hasBudget ? (
            <>
              <strong className="month-spent">{formatMoney(data.monthSpent)}</strong>
              <p className="month-total">/ {formatMoney(data.monthlyBudget)}</p>
              <div className="progress" role="progressbar" aria-label="이번 달 예산 사용률" aria-valuenow={Math.min(monthPercent, 100)} aria-valuemin="0" aria-valuemax="100">
                <i className={monthPercent > 100 ? 'over' : ''} style={{ width: `${Math.min(monthPercent, 100)}%` }} />
              </div>
              <p className="month-caption">
                {monthPercent > 100
                  ? `예산을 ${formatMoney(data.monthSpent - data.monthlyBudget)} 넘었어요`
                  : `${monthPercent}% 사용 · ${formatMoney(data.monthlyBudget - data.monthSpent)} 남음`}
              </p>
            </>
          ) : (
            <p className="month-caption">예산을 설정하면 사용률을 보여드려요</p>
          )}
        </article>
      </div>

      <div className="panel">
        <div className="panel-heading"><h3>오늘 지출 내역</h3><span>{data.todayExpenses.length}건</span></div>
        <ExpenseList expenses={data.todayExpenses} empty="오늘 지출이 아직 없어요" emptyDescription="지출을 등록하거나 카드를 동기화해보세요" />
      </div>
    </section>
  );
}

export default DashboardPage;
