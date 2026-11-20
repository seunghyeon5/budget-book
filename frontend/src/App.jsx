import { useEffect, useState } from 'react';
import { authApi, request } from './api';
import AuthScreen from './components/auth/AuthScreen';
import Sidebar from './components/layout/Sidebar';
import { NAV_ITEMS } from './constants';
import AccountsPage from './pages/AccountsPage';
import BudgetPage from './pages/BudgetPage';
import DashboardPage from './pages/DashboardPage';
import ExpensesPage from './pages/ExpensesPage';
import StatisticsPage from './pages/StatisticsPage';

// 인증 상태와 현재 화면만 관리하는 프론트 앱의 시작 컴포넌트
function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('dashboard');
  const [apiStatus, setApiStatus] = useState('확인 중');
  const [notice, setNotice] = useState('');

  // 처음 열릴 때 API 상태와 저장된 JWT를 확인함
  useEffect(() => {
    request('/health')
      .then((data) => setApiStatus(data.database === 'connected' ? 'DB 연결됨' : 'DB 연결 대기'))
      .catch(() => setApiStatus('API 서버 꺼짐'));

    if (localStorage.getItem('accessToken')) {
      authApi.me().then((data) => setUser(data.user)).catch(() => localStorage.removeItem('accessToken'));
    }
  }, []);

  // JWT 방식에서는 브라우저의 토큰을 삭제하는 것으로 로그아웃 처리함
  const handleLogout = async () => {
    try { await authApi.logout(); } catch { /* 로컬 토큰 삭제를 우선함 */ }
    localStorage.removeItem('accessToken');
    setUser(null);
    setNotice('로그아웃했어');
  };

  // 로그인하지 않은 상태에서는 인증 화면만 보여줌
  if (!user) return <AuthScreen apiStatus={apiStatus} onLogin={setUser} notice={notice} setNotice={setNotice} />;

  // 현재 메뉴 ID에 맞는 실제 페이지 컴포넌트를 선택함
  const renderPage = () => {
    if (view === 'dashboard') return <DashboardPage setNotice={setNotice} />;
    if (view === 'expenses') return <ExpensesPage setNotice={setNotice} />;
    if (view === 'budget') return <BudgetPage setNotice={setNotice} />;
    if (view === 'accounts') return <AccountsPage setNotice={setNotice} />;
    if (view === 'statistics') return <StatisticsPage setNotice={setNotice} />;
    return null;
  };

  return (
    <div className="app-shell">
      <Sidebar view={view} setView={setView} onLogout={handleLogout} />
      <main className="content-area">
        <header className="topbar">
          <div><p className="eyebrow">BUDGET BOOK</p><h1>{NAV_ITEMS.find((item) => item.id === view)?.label}</h1></div>
          <div className="topbar-user"><span className="api-dot" />{apiStatus}<strong>{user.name}</strong></div>
        </header>
        {notice && <div className="notice">{notice}</div>}
        {renderPage()}
      </main>
    </div>
  );
}

export default App;
