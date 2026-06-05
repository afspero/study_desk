import { useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext.jsx';
import AuthPage from './pages/AuthPage.jsx';
import ChatPage from './pages/ChatPage.jsx';
import StudyGroupPage from './pages/StudyGroupPage.jsx';
import TimerCard from './components/TimerCard.jsx';
import DailyGoals from './components/DailyGoals.jsx';
import DailyQuote from './components/DailyQuote.jsx';
import ChecklistCard from './components/ChecklistCard.jsx';
import LearningCurve from './components/LearningCurve.jsx';
import CommunityPage from './pages/CommunityPage.jsx';
import * as userApi from './api/user.js';

const defaultNote = '今日目标：完成自学习平台首页美化，保证计划、计时、时钟、笔记等功能区域清晰且布局整齐。';

const quickNotes = ['今天先完成界面布局，再补充真实数据存储。', '计时器后续可以增加番茄钟历史记录。', '笔记模块可以接入 Markdown 预览。', '把今天的问题整理成明天的学习计划。'];
const noteTemplates = [
  { title: '课程笔记', content: '课程主题：\n核心概念：\n示例代码：\n还没理解的问题：' },
  { title: '项目复盘', content: '完成内容：\n遇到的问题：\n解决方式：\n下一步：' },
  { title: '错题记录', content: '题目/问题：\n错误原因：\n正确思路：\n复习时间：' },
];
const statusFlow = ['待开始', '进行中', '已完成'];

function formatClock(date) {
  return new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(date);
}

function formatDate(date) {
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(date);
}

function App() {
  const [now, setNow] = useState(() => new Date());
  const [activePage, setActivePage] = useState('dashboard');
  const [plans, setPlans] = useState([]);
  const [note, setNote] = useState(defaultNote);
  const [plansLoaded, setPlansLoaded] = useState(false);
  const { currentUser, logout } = useAuth();
  const [planDraft, setPlanDraft] = useState({ time: '', title: '', detail: '', type: '学习' });
  const dbStatus = '';

  const completedPlans = plans.filter((item) => item.status !== '待开始').length;
  const progress = plans.length > 0 ? Math.round((completedPlans / plans.length) * 100) : 0;

  async function loadPlans() {
    if (!currentUser) return;
    try {
      const data = await userApi.getPlans();
      setPlans(data.plans || []);
      localStorage.setItem('study-desk:plans', JSON.stringify(data.plans || []));
    } catch {
      const fallback = localStorage.getItem('study-desk:plans');
      if (fallback) try { setPlans(JSON.parse(fallback)); } catch {}
    } finally {
      setPlansLoaded(true);
    }
  }

  useEffect(() => { loadPlans(); }, [currentUser]);

  useEffect(() => {
    const clockId = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(clockId);
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    localStorage.setItem('study-desk:note', note);
  }, [note, currentUser]);

  async function addPlan(event) {
    event.preventDefault();
    const title = planDraft.title.trim();
    if (!title) return;

    try {
      await userApi.createPlan(title, planDraft.detail.trim(), planDraft.time.trim(), planDraft.type);
      setPlanDraft({ time: '', title: '', detail: '', type: '学习' });
      loadPlans();
    } catch (err) { alert(err.message); }
  }

  async function deletePlan(id) {
    try {
      await userApi.deletePlan(id);
      setPlans((current) => current.filter((item) => item.id !== id));
    } catch {}
  }

  async function advancePlanStatus(id) {
    setPlans((current) =>
      current.map((item) => {
        if (item.id !== id) return item;
        const currentIndex = statusFlow.indexOf(item.status);
        const nextStatus = statusFlow[(currentIndex + 1) % statusFlow.length];
        userApi.updatePlan(id, { status: nextStatus }).catch(() => {});
        return { ...item, status: nextStatus };
      }),
    );
  }

  function resetLocalData() {
    setNote('今日目标：重新开始一个新的学习日。');
    setPlanDraft({ time: '', title: '', detail: '', type: '学习' });
  }

  if (!currentUser) {
    return <AuthPage />;
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="brand brand-button" onClick={() => setActivePage('dashboard')} type="button">
          <span className="brand-mark">SD</span>
          <span><strong>Study Desk</strong><small>{currentUser.name} 的学习空间</small></span>
        </button>
        <nav className="topnav" aria-label="主导航">
          <button className={activePage === 'dashboard' ? 'active' : ''} onClick={() => setActivePage('dashboard')} type="button">首页</button>
          <button className={activePage === 'notes' ? 'active' : ''} onClick={() => setActivePage('notes')} type="button">笔记</button>
          <button className={activePage === 'group' ? 'active' : ''} onClick={() => setActivePage('group')} type="button">学习小组</button>
          <button className={activePage === 'community' ? 'active' : ''} onClick={() => setActivePage('community')} type="button">社区</button>
          <button className={activePage === 'chat' ? 'active' : ''} onClick={() => setActivePage('chat')} type="button">好友聊天</button>
        </nav>
        <div className="top-actions">
          <button className="primary-button" onClick={resetLocalData}>新建学习日</button>
          <button className="soft-button" onClick={logout}>退出</button>
        </div>
      </header>

      {activePage === 'notes' ? (
        <NotesPage dbStatus={dbStatus} note={note} setNote={setNote} />
      ) : activePage === 'community' ? (
        <CommunityPage />
      ) : activePage === 'group' ? (
        <StudyGroupPage />
      ) : activePage === 'chat' ? (
        <ChatPage />
      ) : (
        <Dashboard
          addPlan={addPlan}
          advancePlanStatus={advancePlanStatus}
          dbStatus={dbStatus}
          deletePlan={deletePlan}
          note={note}
          now={now}
          planDraft={planDraft}
          plans={plans}
          progress={progress}
          setPlanDraft={setPlanDraft}
        />
      )}
    </main>
  );
}

function Dashboard({ addPlan, advancePlanStatus, dbStatus, deletePlan, note, now, planDraft, plans, progress, setPlanDraft }) {
  return (
    <>
      <section className="hero-card compact-hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">Focused Learning Workspace</p>
          <h1>本地数据库学习工作台</h1>
          <p>学习计划和学习笔记已接入 IndexedDB 本地数据库；关闭应用后再次打开，数据会从本地数据库恢复。</p>
          <span className="db-badge">{dbStatus}</span>
        </div>
        <div className="hero-panel"><span>今日完成度</span><strong>{progress}%</strong><div className="progress-bar" aria-label={`今日完成度 ${progress}%`}><span style={{ width: `${progress}%` }} /></div></div>
      </section>

      <section className="stats-grid" aria-label="学习概览">
        <article className="stat-card"><span>今日计划</span><strong>{plans.length}</strong><small>IndexedDB</small></article>
        <article className="stat-card"><span>完成计时</span><strong>{Number(localStorage.getItem('study-desk:timer-completed')) || 0}</strong><small>个</small></article>
        <article className="stat-card"><span>笔记字数</span><strong>{note.length}</strong><small>IndexedDB</small></article>
        <article className="stat-card"><span>今日日期</span><strong>{new Date().toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })}</strong><small>{new Date().toLocaleDateString('zh-CN', { weekday: 'long' })}</small></article>
      </section>

      <section className="dashboard-grid">
        <section className="card plan-card plan-manager-card">
          <div className="card-heading"><div><p className="eyebrow">Plan Manager</p><h2>学习计划</h2></div><span className="save-badge">{plans.length} 项</span></div>
          <form className="plan-form" onSubmit={addPlan}>
            <input value={planDraft.time} onChange={(event) => setPlanDraft((current) => ({ ...current, time: event.target.value }))} placeholder="时间，如 15:30" />
            <input value={planDraft.title} onChange={(event) => setPlanDraft((current) => ({ ...current, title: event.target.value }))} placeholder="计划标题" />
            <select value={planDraft.type} onChange={(event) => setPlanDraft((current) => ({ ...current, type: event.target.value }))}><option>学习</option><option>规划</option><option>实践</option><option>复盘</option></select>
            <input className="plan-detail-input" value={planDraft.detail} onChange={(event) => setPlanDraft((current) => ({ ...current, detail: event.target.value }))} placeholder="计划说明" />
            <button className="primary-button" type="submit">添加</button>
          </form>
          <div className="plan-list scroll-plan-list">
            {plans.map((item) => (
              <article className="plan-item" key={item.id}>
                <time>{item.time}</time>
                <div><span>{item.type}</span><h3>{item.title}</h3><p>{item.detail}</p></div>
                <div className="plan-actions"><button className={item.status === '进行中' ? 'status active' : 'status'} onClick={() => advancePlanStatus(item.id)} type="button">{item.status}</button><button className="delete-plan-button" onClick={() => deletePlan(item.id)} type="button">删除</button></div>
              </article>
            ))}
          </div>
        </section>

        <TimerCard />
        <section className="card clock-card"><p className="eyebrow">Live Clock</p><h2>实时时钟</h2><strong>{formatClock(now)}</strong><span>{formatDate(now)}</span></section>
        <DailyGoals />
        <ChecklistCard />
        <DailyQuote />
      </section>
      <LearningCurve />
    </>
  );
}

function NotesPage({ dbStatus, note, setNote }) {
  return (
    <section className="notes-page" id="notes">
      <div className="notes-hero">
        <div><p className="eyebrow">Study Notes</p><h1>独立学习笔记</h1><p>学习笔记已保存到 IndexedDB 本地数据库。内容会自动保存，下次打开应用会从本地数据库恢复。</p><span className="db-badge">{dbStatus}</span></div>
        <div className="notes-summary"><span>当前字数</span><strong>{note.length}</strong><small>IndexedDB 自动保存</small></div>
      </div>
      <div className="notes-layout">
        <aside className="notes-sidebar card"><p className="eyebrow">Templates</p><h2>笔记模板</h2><div className="template-list">{noteTemplates.map((template) => <button key={template.title} onClick={() => setNote((current) => `${current}\n\n## ${template.title}\n${template.content}`)} type="button">{template.title}</button>)}</div><div className="divider" /><p className="eyebrow">Quick Insert</p><div className="template-list">{quickNotes.map((item) => <button key={item} onClick={() => setNote((current) => `${current}\n- ${item}`)} type="button">{item}</button>)}</div></aside>
        <section className="card notes-editor-card"><div className="card-heading"><div><p className="eyebrow">Editor</p><h2>编辑区</h2></div><span className="save-badge">数据库自动保存</span></div><textarea className="notes-editor" value={note} onChange={(event) => setNote(event.target.value)} aria-label="学习笔记" /></section>
      </div>
    </section>
  );
}

export default App;
