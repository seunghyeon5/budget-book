import { Inbox } from 'lucide-react';

// 목록이나 통계 데이터가 없을 때 보여주는 공통 컴포넌트
function EmptyState({ title, description }) {
  return <div className="empty-state"><span><Inbox size={30} strokeWidth={1.6} /></span><strong>{title}</strong><p>{description}</p></div>;
}

export default EmptyState;
