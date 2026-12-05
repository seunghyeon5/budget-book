const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

// 모든 API 요청에 저장된 JWT를 자동으로 붙이는 공통 함수
export async function request(path, options = {}) {
  const token = localStorage.getItem('accessToken');
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    const error = new Error(data?.message || '요청에 실패했어요');
    error.status = response.status;
    throw error;
  }
  return data;
}

// 로그인과 회원가입 API
export const authApi = {
  signup: (body) => request('/api/auth/signup', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request('/api/users/me'),
  logout: () => request('/api/auth/logout', { method: 'POST' })
};

// 대시보드와 예산 API
export const budgetApi = {
  dashboard: () => request('/api/today'),
  get: () => request('/api/budget-settings'),
  update: (body) => request('/api/budget-settings', { method: 'PUT', body: JSON.stringify(body) })
};

// 지출 API
export const expenseApi = {
  list: (query = '') => request(`/api/expenses${query}`),
  create: (body) => request('/api/expenses', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => request(`/api/expenses/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (id) => request(`/api/expenses/${id}`, { method: 'DELETE' })
};

// 카테고리 API
export const categoryApi = {
  list: () => request('/api/categories')
};

// 금융계좌 API
export const accountApi = {
  list: () => request('/api/financial-accounts'),
  providers: () => request('/api/financial-accounts/providers'),
  connectCodef: (body) => request('/api/financial-accounts/codef', { method: 'POST', body: JSON.stringify(body) }),
  createMock: (body) => request('/api/financial-accounts/mock', { method: 'POST', body: JSON.stringify(body) }),
  remove: (id) => request(`/api/financial-accounts/${id}`, { method: 'DELETE' }),
  sync: (id) => request(`/api/financial-accounts/${id}/sync`, { method: 'POST' }),
  histories: (id) => request(`/api/financial-accounts/${id}/sync-history`)
};

// 예산 알림 API
export const notificationApi = {
  list: () => request('/api/notifications'),
  readAll: () => request('/api/notifications/read-all', { method: 'PATCH' })
};

// 통계 API
export const statisticsApi = {
  monthly: (month) => request(`/api/statistics/monthly?month=${month}`),
  categories: (month) => request(`/api/statistics/categories?month=${month}`)
};

export { API_URL };
