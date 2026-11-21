import { useEffect, useState } from 'react';
import { budgetApi } from '../api';
import { formatMoney, getToday } from '../constants';
import EmptyState from '../components/common/EmptyState';
import ExpenseList from '../components/common/ExpenseList';
import Loading from '../components/common/Loading';
import StatCard from '../components/common/StatCard';

// 오늘 예산과 오늘 지출을 한눈에 보여주는 대시보드 화면
function DashboardPage({ setNotice }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // 화면이 열릴 때 오늘 대시보드 API를 호출함
  useEffect(() => {
    budgetApi.dashboard().then(setData).catch((error) => setNotice(error.message)).finally(() => setLoading(false));
  }, [setNotice]);

  if (loading) return <Loading />;

  return (
    <section>
      <div className="welcome-row"><div><p className="section-kicker">TODAY · {data?.date || getToday()}</p><h2>오늘도 잘 관리해보기</h2></div><span className="soft-badge">지출 관리 중</span></div>
      <div className="stat-grid">
        <StatCard title="오늘 예산" value={formatMoney(data?.budget?.dailyBudget)} tone="green" />
        <StatCard title="오늘 지출" value={formatMoney(data?.spent)} tone="orange" />
        <StatCard title="남은 예산" value={formatMoney(data?.remaining)} tone="blue" />
      </div>
      <div className="panel two-column">
        <div><div className="panel-heading"><h3>오늘 지출 내역</h3><span>{data?.recentExpenses?.length || 0}건</span></div><ExpenseList expenses={data?.recentExpenses || []} empty="오늘 지출이 아직 없습니다" /></div>
        <div className="tip-card"><span className="tip-icon">✦</span><h3>작게 기록해도 충분합니다</h3><p>지출을 빠르게 기록하면 월말에 어디에 돈을 썼는지 한눈에 볼 수 있습니다</p></div>
      </div>
      {!data && <EmptyState title="대시보드 데이터를 불러오지 못했습니다" description="DB 연결을 확인해야합니다" />}
    </section>
  );
}

export default DashboardPage;
