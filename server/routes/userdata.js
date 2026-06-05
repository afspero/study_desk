import { Router } from 'express';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

/* ───── Plans ───── */

router.get('/plans', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM user_plans WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id],
    );
    res.json({ plans: rows });
  } catch (err) {
    console.error('Get plans error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/plans', async (req, res) => {
  try {
    const { title, detail, time, type } = req.body;
    if (!title || !title.trim()) return res.status(400).json({ message: '标题不能为空' });

    const [result] = await pool.query(
      'INSERT INTO user_plans (user_id, title, detail, time, type) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, title.trim(), (detail || '').trim(), (time || '').trim(), (type || '学习').trim()],
    );

    res.status(201).json({
      plan: { id: result.insertId, title: title.trim(), detail: (detail || '').trim(), time: (time || '').trim(), type: type || '学习', status: '待开始' },
    });
  } catch (err) {
    console.error('Create plan error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.put('/plans/:id', async (req, res) => {
  try {
    const { status, title, detail, time, type } = req.body;
    const [rows] = await pool.query('SELECT id FROM user_plans WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (rows.length === 0) return res.status(404).json({ message: '计划不存在' });

    await pool.query(
      'UPDATE user_plans SET status = COALESCE(?, status), title = COALESCE(?, title), detail = COALESCE(?, detail), time = COALESCE(?, time), type = COALESCE(?, type) WHERE id = ?',
      [status || null, title || null, detail || null, time || null, type || null, req.params.id],
    );

    res.json({ message: '已更新' });
  } catch (err) {
    console.error('Update plan error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.delete('/plans/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id FROM user_plans WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (rows.length === 0) return res.status(404).json({ message: '计划不存在' });

    await pool.query('DELETE FROM user_plans WHERE id = ?', [req.params.id]);
    res.json({ message: '已删除' });
  } catch (err) {
    console.error('Delete plan error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

/* ───── Checklist ───── */

router.get('/checklist', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM user_checklist WHERE user_id = ? ORDER BY created_at ASC',
      [req.user.id],
    );
    res.json({ checklist: rows });
  } catch (err) {
    console.error('Get checklist error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/checklist', async (req, res) => {
  try {
    const { title } = req.body;
    if (!title || !title.trim()) return res.status(400).json({ message: '内容不能为空' });

    const [result] = await pool.query(
      'INSERT INTO user_checklist (user_id, title) VALUES (?, ?)',
      [req.user.id, title.trim()],
    );

    res.status(201).json({ item: { id: result.insertId, title: title.trim(), done: false } });
  } catch (err) {
    console.error('Create checklist error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.put('/checklist/:id', async (req, res) => {
  try {
    const { done } = req.body;
    const [rows] = await pool.query('SELECT id FROM user_checklist WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (rows.length === 0) return res.status(404).json({ message: '事项不存在' });

    await pool.query('UPDATE user_checklist SET done = ? WHERE id = ?', [done ?? false, req.params.id]);
    res.json({ message: '已更新' });
  } catch (err) {
    console.error('Update checklist error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.delete('/checklist/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id FROM user_checklist WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (rows.length === 0) return res.status(404).json({ message: '事项不存在' });

    await pool.query('DELETE FROM user_checklist WHERE id = ?', [req.params.id]);
    res.json({ message: '已删除' });
  } catch (err) {
    console.error('Delete checklist error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.delete('/checklist', async (req, res) => {
  try {
    await pool.query('DELETE FROM user_checklist WHERE user_id = ? AND done = ?', [req.user.id, true]);
    res.json({ message: '已清除' });
  } catch (err) {
    console.error('Clear checklist error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

/* ───── Goals ───── */

router.get('/goals', async (req, res) => {
  try {
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const [rows] = await pool.query(
      'SELECT * FROM user_goals WHERE user_id = ? AND goal_date = ? ORDER BY id ASC',
      [req.user.id, date],
    );
    res.json({ goals: rows });
  } catch (err) {
    console.error('Get goals error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/goals', async (req, res) => {
  try {
    const { text, goal_date } = req.body;
    const date = goal_date || new Date().toISOString().slice(0, 10);

    const [rows] = await pool.query(
      'SELECT id, text, done FROM user_goals WHERE user_id = ? AND goal_date = ? ORDER BY id',
      [req.user.id, date],
    );

    if (rows.length >= 3) return res.status(400).json({ message: '每天最多 3 个目标' });

    const [result] = await pool.query(
      'INSERT INTO user_goals (user_id, text, goal_date) VALUES (?, ?, ?)',
      [req.user.id, (text || '').trim(), date],
    );

    res.status(201).json({ goal: { id: result.insertId, text: (text || '').trim(), done: false, goal_date: date } });
  } catch (err) {
    console.error('Create goal error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.put('/goals/:id', async (req, res) => {
  try {
    const { text, done } = req.body;
    const [rows] = await pool.query('SELECT id FROM user_goals WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (rows.length === 0) return res.status(404).json({ message: '目标不存在' });

    if (text !== undefined) {
      await pool.query('UPDATE user_goals SET text = ? WHERE id = ?', [text, req.params.id]);
    }
    if (done !== undefined) {
      await pool.query('UPDATE user_goals SET done = ? WHERE id = ?', [done, req.params.id]);
    }

    res.json({ message: '已更新' });
  } catch (err) {
    console.error('Update goal error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

/* ───── Stats ───── */

router.get('/stats', async (req, res) => {
  try {
    const userId = req.user.id;

    const [dailyGoals] = await pool.query(`
      SELECT goal_date, COUNT(*) AS total, SUM(done) AS completed
      FROM user_goals WHERE user_id = ? AND goal_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
      GROUP BY goal_date ORDER BY goal_date ASC
    `, [userId]);

    const [dailyPlans] = await pool.query(`
      SELECT DATE(created_at) AS date, COUNT(*) AS total,
        SUM(CASE WHEN status = '已完成' THEN 1 ELSE 0 END) AS completed
      FROM user_plans WHERE user_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
      GROUP BY DATE(created_at) ORDER BY date ASC
    `, [userId]);

    const [planSummary] = await pool.query(`
      SELECT COUNT(*) AS total, SUM(CASE WHEN status = '已完成' THEN 1 ELSE 0 END) AS done
      FROM user_plans WHERE user_id = ?
    `, [userId]);

    const [checklistSummary] = await pool.query(`
      SELECT COUNT(*) AS total, SUM(done) AS done
      FROM user_checklist WHERE user_id = ?
    `, [userId]);

    const days = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const goals = dailyGoals.find(r => r.goal_date instanceof Date
        ? r.goal_date.toISOString().slice(0, 10) === dateStr
        : String(r.goal_date).slice(0, 10) === dateStr);
      const plans = dailyPlans.find(r => String(r.date).slice(0, 10) === dateStr);
      days.push({
        date: dateStr,
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        goalsCompleted: goals ? Number(goals.completed) : 0,
        goalsTotal: goals ? Number(goals.total) : 0,
        plansCompleted: plans ? Number(plans.completed) : 0,
        plansTotal: plans ? Number(plans.total) : 0,
      });
    }

    res.json({
      days,
      planSummary: {
        total: Number(planSummary[0]?.total || 0),
        done: Number(planSummary[0]?.done || 0),
      },
      checklistSummary: {
        total: Number(checklistSummary[0]?.total || 0),
        done: Number(checklistSummary[0]?.done || 0),
      },
    });
  } catch (err) {
    console.error('Get stats error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

export default router;
