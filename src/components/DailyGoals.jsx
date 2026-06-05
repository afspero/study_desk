import { useState, useEffect } from 'react';
import * as userApi from '../api/user.js';

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export default function DailyGoals() {
  const [goals, setGoals] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const date = todayStr();

  useEffect(() => {
    userApi.getGoals(date).then((data) => {
      setGoals(data.goals || []);
    }).catch(() => {}).finally(() => setLoaded(true));
  }, [date]);

  async function updateGoal(id, field, value) {
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, [field]: value } : g)));
    await userApi.updateGoal(id, { [field]: value }).catch(() => {});
  }

  async function addEmptyIfNeeded() {
    if (goals.length >= 3) return;
    try {
      const data = await userApi.addGoal('', date);
      setGoals((prev) => [...prev, data.goal]);
    } catch {}
  }

  useEffect(() => {
    if (loaded && goals.length === 0) addEmptyIfNeeded();
  }, [loaded, goals.length]);

  const completed = goals.filter((g) => g.done).length;

  return (
    <section className="card goals-card">
      <div className="card-heading">
        <div><p className="eyebrow">Daily Goals</p><h2>今日目标</h2></div>
        <span className="save-badge">{completed}/{goals.length}</span>
      </div>
      <div className="goals-list">
        {goals.map((goal) => (
          <label className="goals-item" key={goal.id}>
            <input
              type="checkbox"
              checked={goal.done}
              onChange={(e) => updateGoal(goal.id, 'done', e.target.checked)}
            />
            <input
              className="goals-input"
              value={goal.text}
              onChange={(e) => updateGoal(goal.id, 'text', e.target.value)}
              placeholder={`目标 ${goals.indexOf(goal) + 1}`}
            />
          </label>
        ))}
      </div>
      <div className="goals-progress">
        <div className="goals-progress-bar">
          <div className="goals-progress-fill" style={{ width: `${(completed / Math.max(goals.length, 1)) * 100}%` }} />
        </div>
      </div>
    </section>
  );
}
