import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { authApi, notificationApi, request } from './api';
import AuthScreen from './components/auth/AuthScreen';
import NotificationBell from './components/layout/NotificationBell';
import Sidebar from './components/layout/Sidebar';
import AccountsPage from './pages/AccountsPage';
import BudgetPage from './pages/BudgetPage';
import DashboardPage from './pages/DashboardPage';
import ExpensesPage from './pages/ExpensesPage';
import StatisticsPage from './pages/StatisticsPage';

const API_STATUS_TEXT = { connected: '연결됨', error: 'DB 오류', not_configured: 'DB 설정 필요' };

// 인증 상태와 현재 화면, 알림 메시지를 관리하는 프론트 앱의 시작 컴포넌트
function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('dashboard');
  const [apiStatus, setApiStatus] = useState('확인 중');
  const [notice, setNotice] = useState(null);
  const [alertsState, setAlertsState] = useState({ notifications: [], unreadCount: 0 });
  const timerRef = useRef(null);

  // 화면 위쪽 메시지를 보여줌
  // tone: 'success'(3초 뒤 사라짐), 'warning'(6초 뒤 사라짐), 'error'(직접 닫을 때까지 유지)
  const notify = useCallback((message, tone = 'success') => {
    clearTimeout(timerRef.current);
    setNotice(message ? { message, tone } : null);
    const duration = { success: 3000, warning: 6000 }[tone];
    if (message && duration) timerRef.current = setTimeout(() => setNotice(null), duration);
  }, []);

  // 예산 알림 목록을 다시 불러옴
  const refreshNotifications = useCallback(() => {
    notificationApi.list().then(setAlertsState).catch(() => {});
  }, []);

  // 지출 등록이나 카드 동기화 응답에 새 예산 알림(alerts)이 있으면 경고 메시지로 보여줌
  const handleAlerts = useCallback((alerts = []) => {
    if (!alerts.length) return;
    const latest = alerts[alerts.length - 1];
    notify(`${latest.title} · ${latest.message}`, 'warning');
    refreshNotifications();
  }, [notify, refreshNotifications]);

  // 로그인하면 알림 목록을 불러오고, 1분마다 새 알림이 있는지 확인함
  useEffect(() => {
    if (!user) return undefined;
    refreshNotifications();
    const timer = setInterval(refreshNotifications, 60000);
    return () => clearInterval(timer);
  }, [user, refreshNotifications]);

  // 알림 목록을 열면 모두 읽음 처리함
  const readAllNotifications = () => {
    setAlertsState((prev) => ({ ...prev, unreadCount: 0 }));
    notificationApi.readAll().then(refreshNotifications).catch(() => {});
  };

  // 처음 열릴 때 API 상태와 저장된 JWT를 확인함
  useEffect(() => {
    request('/health')
      .then((data) => setApiStatus(API_STATUS_TEXT[data.database] || data.database))
      .catch(() => setApiStatus('서버 꺼짐'));

    if (localStorage.getItem('accessToken')) {
      authApi.me().then((data) => setUser(data.user)).catch(() => localStorage.removeItem('accessToken'));
    }
  }, []);

  // 메뉴를 옮기면 이전 화면의 알림은 지움
  const changeView = (nextView) => { notify(null); setView(nextView); };

  // JWT 방식에서는 브라우저의 토큰을 삭제하는 것으로 로그아웃 처리함
  const handleLogout = async () => {
    try { await authApi.logout(); } catch { /* 로컬 토큰 삭제를 우선함 */ }
    localStorage.removeItem('accessToken');
    setUser(null);
    notify('로그아웃했어요');
  };

  // 로그인하지 않은 상태에서는 인증 화면만 보여줌
  if (!user) return <AuthScreen apiStatus={apiStatus} onLogin={setUser} notice={notice} notify={notify} />;

  // 현재 메뉴 ID에 맞는 실제 페이지 컴포넌트를 선택함
  const renderPage = () => {
    if (view === 'dashboard') return <DashboardPage notify={notify} goTo={changeView} />;
    if (view === 'expenses') return <ExpensesPage notify={notify} onAlerts={handleAlerts} />;
    if (view === 'budget') return <BudgetPage notify={notify} />;
    if (view === 'accounts') return <AccountsPage notify={notify} onAlerts={handleAlerts} />;
    if (view === 'statistics') return <StatisticsPage notify={notify} />;
    return null;
  };

  return (
    <div className="app-shell">
      <Sidebar view={view} setView={changeView} onLogout={handleLogout} />
      <main className="content-area">
        <header className="topbar">
          <span className="topbar-status"><span className={apiStatus === '연결됨' ? 'api-dot' : 'api-dot off'} />{apiStatus}</span>
          <NotificationBell notifications={alertsState.notifications} unreadCount={alertsState.unreadCount} onOpen={readAllNotifications} />
          <strong>{user.name}님</strong>
        </header>
        {notice && (
          <div className={`notice ${notice.tone}`} role={notice.tone === 'error' ? 'alert' : 'status'}>
            {notice.message}
            <button className="notice-close" onClick={() => notify(null)} aria-label="알림 닫기"><X size={16} /></button>
          </div>
        )}
        {renderPage()}
      </main>
    </div>
  );
}

export default App;
