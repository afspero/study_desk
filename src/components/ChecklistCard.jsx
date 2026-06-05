import { useState, useEffect } from 'react';
import * as userApi from '../api/user.js';

export default function ChecklistCard() {
  const [items, setItems] = useState([]);
  const [text, setText] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    userApi.getChecklist().then((data) => {
      setItems(data.checklist || []);
    }).catch(() => {}).finally(() => setLoaded(true));
  }, []);

  async function addItem() {
    const t = text.trim();
    if (!t) return;
    try {
      const data = await userApi.addChecklistItem(t);
      setItems((prev) => [...prev, data.item]);
      setText('');
    } catch {}
  }

  async function toggleItem(id, done) {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, done: !done } : item)));
    await userApi.toggleChecklistItem(id, !done).catch(() => {});
  }

  async function deleteItem(id) {
    setItems((prev) => prev.filter((item) => item.id !== id));
    await userApi.deleteChecklistItem(id).catch(() => {});
  }

  async function clearDone() {
    const ids = items.filter((i) => i.done).map((i) => i.id);
    setItems((prev) => prev.filter((i) => !i.done));
    await userApi.clearDoneChecklist().catch(() => {});
  }

  const done = items.filter((i) => i.done).length;

  return (
    <section className="card checklist-card">
      <div className="card-heading">
        <div><p className="eyebrow">Focus Checklist</p><h2>专注清单</h2></div>
        <span className="save-badge">{done}/{items.length}</span>
      </div>

      <div className="checklist-input-row">
        <input
          className="checklist-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addItem()}
          placeholder="添加新事项..."
        />
        <button className="checklist-add-btn" onClick={addItem} type="button">添加</button>
      </div>

      <div className="check-list">
        {!loaded && <span className="empty-hint">加载中...</span>}
        {loaded && items.length === 0 && <span className="empty-hint">暂无事项，添加一条吧</span>}
        {items.map((item) => (
          <label className="checklist-item" key={item.id}>
            <input
              type="checkbox"
              checked={item.done}
              onChange={() => toggleItem(item.id, item.done)}
            />
            <span className={`checklist-label ${item.done ? 'done' : ''}`}>{item.title}</span>
            <button className="checklist-remove" onClick={() => deleteItem(item.id)} type="button">&times;</button>
          </label>
        ))}
      </div>

      {done > 0 && (
        <button className="checklist-clear" onClick={clearDone} type="button">
          清除已完成 ({done})
        </button>
      )}
    </section>
  );
}
