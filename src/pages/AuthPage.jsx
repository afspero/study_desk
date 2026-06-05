import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', password: '', name: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!form.username.trim() || !form.password.trim()) {
      setError('请输入账号和密码。');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register(form.username.trim(), form.password, form.name.trim());
      } else {
        await login(form.username.trim(), form.password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="auth-copy">
          <p className="eyebrow">Study Desk Account</p>
          <h1>{mode === 'login' ? '登录学习空间' : '创建学习账号'}</h1>
          <p>账号数据保存在 MySQL 数据库中，支持多设备登录。</p>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <label>
              昵称
              <input
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="你的昵称"
              />
            </label>
          )}
          <label>
            账号
            <input
              value={form.username}
              onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
              placeholder="请输入账号"
            />
          </label>
          <label>
            密码
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
              placeholder="请输入密码"
            />
          </label>
          {error && <span className="auth-error">{error}</span>}
          <button className="primary-button" type="submit" disabled={submitting}>
            {submitting ? '处理中...' : mode === 'login' ? '登录' : '注册'}
          </button>
          <button
            className="link-button"
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
            type="button"
          >
            {mode === 'login' ? '没有账号？去注册' : '已有账号？去登录'}
          </button>
        </form>
      </section>
    </main>
  );
}
