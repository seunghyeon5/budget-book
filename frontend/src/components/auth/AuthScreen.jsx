import { useState } from 'react';
import { Wallet } from 'lucide-react';
import { authApi } from '../../api';

// 로그인과 회원가입을 같은 카드에서 전환하는 인증 화면
function AuthScreen({ apiStatus, onLogin, notice, notify }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ email: '', password: '', name: '' });
  const [loading, setLoading] = useState(false);

  // 입력창의 name과 같은 form 값을 변경함
  const handleChange = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  // 로그인이나 회원가입 API를 호출하고 로그인 상태를 부모에게 전달함
  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    notify(null);
    try {
      const data = mode === 'login' ? await authApi.login(form) : await authApi.signup(form);
      localStorage.setItem('accessToken', data.accessToken);
      onLogin(data.user);
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // 로그인과 회원가입 모드를 바꾸면서 입력 메시지를 초기화함
  const toggleMode = () => {
    setMode(mode === 'login' ? 'signup' : 'login');
    notify(null);
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand-mark"><Wallet size={24} /></div>
        <p className="eyebrow">BUDGET BOOK</p>
        <h1>{mode === 'login' ? '다시 만나요' : '가계부 시작하기'}</h1>
        <p className="description">{mode === 'login' ? '오늘 쓸 수 있는 돈을 확인해보세요' : '이메일로 간단하게 시작할 수 있어요'}</p>
        <div className="status-pill"><span className={apiStatus === '연결됨' ? '' : 'off'} /> 서버 {apiStatus}</div>
        <form onSubmit={handleSubmit}>
          {mode === 'signup' && <label>이름<input name="name" value={form.name} onChange={handleChange} placeholder="홍길동" required /></label>}
          <label>이메일<input type="email" name="email" value={form.email} onChange={handleChange} placeholder="hello@example.com" required /></label>
          <label>비밀번호<input type="password" name="password" value={form.password} onChange={handleChange} placeholder="8자 이상" minLength="8" required /></label>
          <button className="primary-button" disabled={loading}>{loading ? '처리 중' : mode === 'login' ? '로그인' : '회원가입'}</button>
        </form>
        {notice && <p className={`message ${notice.tone === 'error' ? 'error-message' : ''}`}>{notice.message}</p>}
        <button className="link-button" onClick={toggleMode}>
          {mode === 'login' ? '처음이신가요? 회원가입' : '이미 계정이 있나요? 로그인'}
        </button>
      </section>
    </main>
  );
}

export default AuthScreen;
