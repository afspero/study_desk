const BASE_URL = '/api';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('study-desk:token');

  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });

  if (res.status === 401) {
    localStorage.removeItem('study-desk:token');
    localStorage.removeItem('study-desk:current-user');
    window.location.reload();
    throw new Error('登录已过期');
  }

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || '请求失败');
  }

  return data;
}

export function get(endpoint) {
  return request(endpoint);
}

export function post(endpoint, body) {
  return request(endpoint, { method: 'POST', body: JSON.stringify(body) });
}

export function put(endpoint, body) {
  return request(endpoint, { method: 'PUT', body: JSON.stringify(body) });
}

export function del(endpoint) {
  return request(endpoint, { method: 'DELETE' });
}

export { BASE_URL };
