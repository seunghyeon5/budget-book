import { useEffect, useRef, useState } from 'react';
import { Bell, CircleAlert, TriangleAlert } from 'lucide-react';
import { formatDateTime } from '../../constants';

// 상단의 알림 버튼과 알림 목록
// 목록을 열면 모두 읽음 처리하지만, 열려 있는 동안은 새 알림 표시(점)를 유지해서 무엇이 새것인지 보이게 함
function NotificationBell({ notifications, unreadCount, onOpen }) {
  const [open, setOpen] = useState(false);
  const [unreadIds, setUnreadIds] = useState([]);
  const wrapperRef = useRef(null);

  // 바깥을 클릭하면 목록을 닫음
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => { if (!wrapperRef.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const toggle = () => {
    if (!open) {
      setUnreadIds(notifications.filter((item) => !Number(item.isRead)).map((item) => item.id));
      if (unreadCount > 0) onOpen();
    }
    setOpen(!open);
  };

  return (
    <div className="bell" ref={wrapperRef}>
      <button className="bell-button" onClick={toggle} aria-label={`알림 ${unreadCount}개`} aria-expanded={open}>
        <Bell size={19} />
        {unreadCount > 0 && <span className="bell-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
      </button>
      {open && (
        <div className="bell-panel">
          <div className="bell-panel-head"><strong>알림</strong><span>오늘 예산 기준</span></div>
          {notifications.length ? (
            <ul>
              {notifications.map((item) => {
                const Icon = item.type === 'daily_over' ? CircleAlert : TriangleAlert;
                return (
                  <li key={item.id} className={unreadIds.includes(item.id) ? 'unread' : ''}>
                    <span className={`bell-icon ${item.type === 'daily_over' ? 'over' : 'warn'}`}><Icon size={16} /></span>
                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.message}</p>
                      <small>{formatDateTime(item.createdAt)}</small>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : <p className="bell-empty">아직 알림이 없어요</p>}
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
