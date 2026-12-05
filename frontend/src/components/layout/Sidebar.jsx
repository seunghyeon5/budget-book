import { LogOut, Wallet } from 'lucide-react';
import { NAV_ITEMS } from '../../constants';

// 로그인 후 가계부 주요 화면을 이동하는 왼쪽 메뉴
function Sidebar({ view, setView, onLogout }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo"><span><Wallet size={18} /></span><strong>Budget Book</strong></div>
      <nav>
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button key={id} className={view === id ? 'nav-item active' : 'nav-item'} onClick={() => setView(id)} title={label} aria-current={view === id ? 'page' : undefined}>
            <span><Icon size={19} strokeWidth={view === id ? 2.4 : 2} /></span>{label}
          </button>
        ))}
      </nav>
      <button className="logout-button" onClick={onLogout} title="로그아웃"><LogOut size={17} /><span>로그아웃</span></button>
    </aside>
  );
}

export default Sidebar;
