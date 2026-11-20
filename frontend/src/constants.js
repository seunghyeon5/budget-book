// 프론트 여러 화면에서 함께 사용하는 메뉴와 포맷 함수
export const NAV_ITEMS = [
  { id: 'dashboard', label: '대시보드', icon: '⌂' },
  { id: 'expenses', label: '지출 관리', icon: '↗' },
  { id: 'budget', label: '예산 설정', icon: '▣' },
  { id: 'accounts', label: '금융계좌', icon: '▤' },
  { id: 'statistics', label: '통계', icon: '◔' }
];

// API에 보낼 오늘 날짜를 yyyy-mm-dd 형태로 만듦
export const getToday = () => new Date().toISOString().slice(0, 10);

// 통계 화면에서 사용할 현재 월을 yyyy-mm 형태로 만듦
export const getCurrentMonth = () => new Date().toISOString().slice(0, 7);

// 숫자를 한국 원화 표시 형태로 바꿈
export const formatMoney = (value) => `${Number(value || 0).toLocaleString('ko-KR')}원`;
