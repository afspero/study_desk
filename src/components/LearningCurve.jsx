import { useState, useEffect } from 'react';
import { getStats } from '../api/user.js';

export default function LearningCurve() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    getStats().then(setStats).catch(() => {});
  }, []);

  if (!stats) return null;

  const maxVal = Math.max(1, ...stats.days.map((d) => d.plansCompleted + d.goalsCompleted));

  return (
    <section className="card curve-card">
      <div className="card-heading">
        <div><p className="eyebrow">Learning Curve</p><h2>学习曲线</h2></div>
        <div className="curve-summary">
          <span>计划完成 <strong>{stats.planSummary.done}</strong>/{stats.planSummary.total}</span>
          <span>清单完成 <strong>{stats.checklistSummary.done}</strong>/{stats.checklistSummary.total}</span>
        </div>
      </div>

      <div className="curve-chart">
        {stats.days.map((day) => (
          <div className="curve-column" key={day.date}>
            <div className="curve-bars">
              <div
                className="curve-bar curve-bar-plans"
                style={{ height: `${(day.plansCompleted / maxVal) * 100}%` }}
                title={`计划完成 ${day.plansCompleted}`}
              />
              <div
                className="curve-bar curve-bar-goals"
                style={{ height: `${(day.goalsCompleted / maxVal) * 100}%` }}
                title={`目标完成 ${day.goalsCompleted}`}
              />
            </div>
            <span className="curve-label">{day.label}</span>
            <span className="curve-value">{day.plansCompleted + day.goalsCompleted}</span>
          </div>
        ))}
      </div>

      <div className="curve-legend">
        <span><span className="dot dot-plans" /> 计划完成</span>
        <span><span className="dot dot-goals" /> 目标完成</span>
      </div>
    </section>
  );
}
