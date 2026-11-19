import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

// 로그인과 회원가입 테스트 화면을 담당하는 컴포넌트
function App() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ email: '', password: '', name: '' });
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState('');
  const [apiStatus, setApiStatus] = useState('확인 중...');
  const [loading, setLoading] = useState(false);

  // 화면이 처음 열릴 때 API 상태와 기존 로그인 상태를 확인함
  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then((response) => response.json())
      .then((data) => setApiStatus(data.database === 'connected' ? '연결됨' : 'DB 연결 안 됨'))
      .catch(() => setApiStatus('API 서버 꺼짐'));

    // 새로고침 후에도 저장된 토큰으로 로그인 사용자를 복원함
    const token = localStorage.getItem('accessToken');
    if (token) {
      fetch(`${API_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then((response) => (response.ok ? response.json() : Promise.reject()))
        .then((data) => setUser(data.user))
        .catch(() => localStorage.removeItem('accessToken'));
    }
  }, []);

  // 입력창의 name 값을 이용해서 하나의 함수로 여러 입력값을 관리함
  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  // 로그인 또는 회원가입 폼을 API에 전송함
  // await를 쓰면 fetch 응답이 올 때까지 다음 줄로 넘어가지 않음
  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      // mode에 따라 같은 폼에서 로그인과 회원가입 API를 나눠 호출함
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/signup';
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.message || '요청에 실패했습니다.');
      localStorage.setItem('accessToken', data.accessToken);
      setUser(data.user);
      setMessage(mode === 'login' ? '로그인되었습니다.' : '회원가입되었습니다.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  // JWT를 브라우저에서 삭제하면 다음 API 요청부터 인증되지 않은 상태가 됨
  const handleLogout = () => {
    localStorage.removeItem('accessToken');
    setUser(null);
    setForm({ email: '', password: '', name: '' });
    setMessage('로그아웃되었습니다.');
  };

  // user가 있으면 로그인 완료 화면을 보여줌
  if (user) {
    return (
      <main className="page-shell">
        <section className="dashboard-card">
          <p className="eyebrow">BUDGET BOOK</p>
          <h1>로그인 테스트 성공</h1>
          <p className="description">인증 API가 정상적으로 동작하고 있습니다.</p>
          <div className="user-box">
            <span>사용자</span>
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </div>
          <button className="secondary-button" onClick={handleLogout}>로그아웃</button>
        </section>
      </main>
    );
  }

  return (
    <main className="page-shell">
      <section className="auth-card">
        <div className="brand-mark">₩</div>
        <p className="eyebrow">BUDGET BOOK</p>
        <h1>{mode === 'login' ? '다시 만나요' : '가계부 시작하기'}</h1>
        <p className="description">{mode === 'login' ? '로그인해서 지출을 관리해보세요.' : '테스트 계정을 만들어 API를 확인해보세요.'}</p>

        <div className="status-pill"><span /> API {apiStatus}</div>

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <label>이름<input name="name" value={form.name} onChange={handleChange} placeholder="홍길동" required /></label>
          )}
          <label>이메일<input type="email" name="email" value={form.email} onChange={handleChange} placeholder="hello@example.com" required /></label>
          <label>비밀번호<input type="password" name="password" value={form.password} onChange={handleChange} placeholder="8자 이상" minLength="8" required /></label>
          <button className="primary-button" disabled={loading}>{loading ? '처리 중...' : mode === 'login' ? '로그인' : '회원가입'}</button>
        </form>

        {message && <p className="message">{message}</p>}
        <button className="link-button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setMessage(''); }}>
          {mode === 'login' ? '처음이신가요? 회원가입' : '이미 계정이 있나요? 로그인'}
        </button>
      </section>
    </main>
  );
}

export default App;
