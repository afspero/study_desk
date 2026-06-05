import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const users = [
  { name: '演示用户', account: 'demo', status: '活跃', plans: 4 },
  { name: '林同学', account: 'lin', status: '学习中', plans: 7 },
  { name: '周同学', account: 'zhou', status: '离线', plans: 3 },
];

const metrics = [
  ['128', '注册用户'],
  ['42', '今日活跃'],
  ['316', '学习计划'],
  ['89%', '任务完成率'],
];

function AdminApp() {
  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span>AD</span>
          <div>
            <strong>Study Desk Admin</strong>
            <small>管理员平台</small>
          </div>
        </div>
        <nav>
          <a href="#overview">总览</a>
          <a href="#users">用户管理</a>
          <a href="#content">内容审核</a>
          <a href="#settings">系统配置</a>
        </nav>
      </aside>

      <section className="admin-main">
        <header className="admin-hero" id="overview">
          <div>
            <p>Admin Console</p>
            <h1>独立管理员平台</h1>
            <span>管理员端使用单独入口、单独构建目录和单独 EXE 打包配置，不会进入用户端安装包。</span>
          </div>
          <button>导出报表</button>
        </header>

        <section className="metric-grid">
          {metrics.map(([value, label]) => (
            <article key={label}>
              <strong>{value}</strong>
              <span>{label}</span>
            </article>
          ))}
        </section>

        <section className="admin-grid">
          <article className="admin-card wide" id="users">
            <div className="card-title">
              <h2>用户管理</h2>
              <button>新增用户</button>
            </div>
            <div className="user-table">
              {users.map((user) => (
                <div className="user-row" key={user.account}>
                  <strong>{user.name}</strong>
                  <span>{user.account}</span>
                  <span>{user.status}</span>
                  <span>{user.plans} 个计划</span>
                  <button>查看</button>
                </div>
              ))}
            </div>
          </article>

          <article className="admin-card" id="content">
            <h2>内容审核</h2>
            <p>待审核笔记 12 条，聊天敏感词命中 2 条。</p>
          </article>

          <article className="admin-card" id="settings">
            <h2>系统配置</h2>
            <p>可配置注册开关、默认学习模板、聊天策略和数据导出规则。</p>
          </article>
        </section>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AdminApp />
  </StrictMode>,
);
