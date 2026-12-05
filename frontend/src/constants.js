import { ChartColumn, CreditCard, LayoutDashboard, PiggyBank, Receipt } from 'lucide-react';

// 프론트 여러 화면에서 함께 사용하는 메뉴와 포맷 함수
// icon에는 lucide-react 아이콘 컴포넌트를 넣고 Sidebar에서 <item.icon />으로 그림
export const NAV_ITEMS = [
  { id: 'dashboard', label: '대시보드', icon: LayoutDashboard },
  { id: 'expenses', label: '지출 관리', icon: Receipt },
  { id: 'budget', label: '예산 설정', icon: PiggyBank },
  { id: 'accounts', label: '카드 연결', icon: CreditCard },
  { id: 'statistics', label: '통계', icon: ChartColumn }
];

// 한국 시간 기준 'YYYY-MM-DD'
// toISOString()은 UTC라서 오전 9시 전에는 어제 날짜가 나오므로 쓰지 않음
export const getToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());

// 통계 화면에서 사용할 현재 월 'YYYY-MM'
export const getCurrentMonth = () => getToday().slice(0, 7);

// 숫자를 한국 원화 표시 형태로 바꿈
export const formatMoney = (value) => `${Math.round(Number(value || 0)).toLocaleString('ko-KR')}원`;

// '2026-12-05 13:20:00' → '12월 5일 13:20'
export const formatDateTime = (value) => {
  if (!value) return '';
  const [date, time = ''] = String(value).split(/[ T]/);
  const [, month, day] = date.split('-').map(Number);
  const hhmm = time.slice(0, 5);
  return `${month}월 ${day}일${hhmm && hhmm !== '00:00' ? ` ${hhmm}` : ''}`;
};
