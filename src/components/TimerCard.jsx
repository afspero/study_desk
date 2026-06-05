import { useState, useEffect, useRef } from 'react';
import { useLocalStorageState } from '../hooks.js';

function formatTimer(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const PRESETS = [
  { label: '15分', seconds: 15 * 60 },
  { label: '25分', seconds: 25 * 60 },
  { label: '45分', seconds: 45 * 60 },
];

const DEFAULT_SECONDS = 25 * 60;

export default function TimerCard() {
  const [seconds, setSeconds] = useState(DEFAULT_SECONDS);
  const [total, setTotal] = useState(DEFAULT_SECONDS);
  const [isRunning, setIsRunning] = useState(false);
  const [customMin, setCustomMin] = useState('');
  const [completedCount, setCompletedCount] = useLocalStorageState('study-desk:timer-completed', 0);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!isRunning) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          setCompletedCount((c) => c + 1);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [isRunning, setCompletedCount]);

  function setTime(sec) {
    setIsRunning(false);
    setSeconds(sec);
    setTotal(sec);
  }

  function handleCustomSet() {
    const mins = parseInt(customMin, 10);
    if (isNaN(mins) || mins < 1) return;
    setTime(mins * 60);
    setCustomMin('');
  }

  function toggleRun() {
    if (seconds <= 0) {
      setSeconds(total);
      setIsRunning(true);
    } else {
      setIsRunning((v) => !v);
    }
  }

  function handleReset() {
    setIsRunning(false);
    setSeconds(total);
  }

  const progress = total > 0 ? ((total - seconds) / total) * 100 : 0;

  return (
    <section className="card timer-card">
      <div className="card-heading">
        <div><p className="eyebrow">Focus Timer</p><h2>专注计时</h2></div>
      </div>

      <div className="timer-display" aria-live="polite">{formatTimer(seconds)}</div>

      <div className="timer-progress-bar">
        <div className="timer-progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="preset-row">
        {PRESETS.map((p) => (
          <button key={p.label} onClick={() => setTime(p.seconds)} type="button">
            {p.label}
          </button>
        ))}
        <div className="custom-input-group">
          <input
            className="timer-custom-input"
            value={customMin}
            onChange={(e) => setCustomMin(e.target.value.replace(/\D/g, ''))}
            placeholder="分"
            onKeyDown={(e) => e.key === 'Enter' && handleCustomSet()}
          />
          <button className="timer-custom-btn" onClick={handleCustomSet} type="button">
            设定
          </button>
        </div>
      </div>

      <div className="button-row timer-actions">
        <button className="primary-button" onClick={toggleRun} type="button">
          {isRunning ? '暂停' : '开始'}
        </button>
        <button className="soft-button" onClick={handleReset} type="button">重置</button>
      </div>

      {completedCount > 0 && (
        <div className="timer-stats">
          今日已完成 <strong>{completedCount}</strong> 个计时
        </div>
      )}
    </section>
  );
}
