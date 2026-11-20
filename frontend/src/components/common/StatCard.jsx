// 대시보드와 통계에서 숫자 하나를 카드 형태로 보여주는 컴포넌트
function StatCard({ title, value, tone }) {
  return <article className={`stat-card ${tone}`}><span>{title}</span><strong>{value}</strong></article>;
}

export default StatCard;
