import { NAV_ITEMS } from '../../constants';

// 로그인 후 가계부 주요 화면을 이동하는 왼쪽 메뉴
function Sidebar({ view, setView, onLogout }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo"><span>₩</span><strong>Budget Book</strong></div>
      <nav>
        {NAV_ITEMS.map((item) => (
          <button key={item.id} className={view === item.id ? 'nav-item active' : 'nav-item'} onClick={() => setView(item.id)}>
            <span>{item.icon}</span>{item.label}
          </button>
        ))}
      </nav>
      <button className="logout-button" onClick={onLogout}>↪ 로그아웃</button>
    </aside>
  );
}

export default Sidebar;
