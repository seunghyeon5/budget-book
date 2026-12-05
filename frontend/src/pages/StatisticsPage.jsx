import { useEffect, useState } from 'react';
import { statisticsApi } from '../api';
import { formatMoney, getCurrentMonth } from '../constants';
import EmptyState from '../components/common/EmptyState';
import Loading from '../components/common/Loading';
import StatCard from '../components/common/StatCard';

// 월간 지출과 카테고리별 지출 통계를 보여주는 화면
function StatisticsPage({ notify }) {
  const [month, setMonth] = useState(getCurrentMonth());
  const [monthly, setMonthly] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // 선택한 월이 바뀔 때 두 통계를 함께 조회함
  useEffect(() => {
    Promise.all([statisticsApi.monthly(month), statisticsApi.categories(month)])
      .then(([monthlyData, categoryData]) => { setMonthly(monthlyData.statistics || []); setCategories(categoryData.statistics || []); })
      .catch((error) => notify(error.message, 'error'))
      .finally(() => setLoading(false));
  }, [month, notify]);

  if (loading) return <Loading />;
  const expenseTotal = monthly.find((item) => item.type === 'expense')?.total || 0;
  const transactionCount = monthly.reduce((sum, item) => sum + Number(item.count || 0), 0);

  return <section><div className="page-intro page-intro-row"><div><p className="section-kicker">STATISTICS</p><h2>지출 흐름</h2><p>카테고리별로 어디에 많이 썼는지 볼 수 있어요</p></div><input className="month-input" type="month" value={month} onChange={(event) => { setLoading(true); setMonth(event.target.value); }} /></div><div className="stat-grid"><StatCard title={`${Number(month.slice(5))}월 지출`} value={formatMoney(expenseTotal)} tone="orange" /><StatCard title="거래 건수" value={`${transactionCount}건`} tone="blue" /><StatCard title="가장 많이 쓴 카테고리" value={categories[0]?.categoryName || '아직 없음'} tone="green" /></div><div className="panel"><div className="panel-heading"><h3>카테고리별 지출</h3><span>{month}</span></div>{categories.length ? <div className="category-bars">{categories.map((category) => <div className="bar-row" key={category.categoryId || category.categoryName}><div><span>{category.categoryName}</span><strong>{formatMoney(category.total)}</strong></div><div className="bar-track"><i style={{ width: `${Math.max(8, Number(category.total) / Number(expenseTotal || 1) * 100)}%` }} /></div></div>)}</div> : <EmptyState title="이 달의 지출이 없어요" description="지출을 등록하거나 카드를 동기화하면 통계가 만들어져요" />}</div></section>;
}

export default StatisticsPage;
