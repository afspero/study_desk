import { Router } from 'express';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT u.id, u.username, u.name,
        CASE
          WHEN f.status = 'accepted' THEN 'accepted'
          WHEN f.status = 'pending' AND f.user_id = ? THEN 'sent'
          WHEN f.status = 'pending' AND f.friend_id = ? THEN 'pending'
          ELSE 'accepted'
        END AS friendship_status
      FROM friends f
      JOIN users u ON (CASE WHEN f.user_id = ? THEN u.id = f.friend_id ELSE u.id = f.user_id END)
      WHERE (f.user_id = ? OR f.friend_id = ?) AND f.status = 'accepted'
    `, [req.user.id, req.user.id, req.user.id, req.user.id, req.user.id]);

    const [friendIds] = await pool.query(`
      SELECT DISTINCT friend_id AS id FROM friends WHERE user_id = ? AND status = 'accepted'
      UNION
      SELECT DISTINCT user_id AS id FROM friends WHERE friend_id = ? AND status = 'accepted'
    `, [req.user.id, req.user.id]);

    const acceptedIds = friendIds.map(r => r.id);
    const friends = rows.map(r => ({
      id: r.id,
      username: r.username,
      name: r.name,
      status: '在线',
      subject: '学习伙伴',
    }));

    res.json({ friends });
  } catch (err) {
    console.error('Get friends error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.get('/search-friends', async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.json({ users: [] });

    const [rows] = await pool.query(`
      SELECT DISTINCT u.id, u.username, u.name
      FROM users u
      JOIN friends f ON ((f.user_id = ? AND f.friend_id = u.id) OR (f.friend_id = ? AND f.user_id = u.id))
      WHERE f.status = 'accepted' AND u.id != ? AND (u.username LIKE ? OR u.name LIKE ?)
      LIMIT 20
    `, [req.user.id, req.user.id, req.user.id, `%${q}%`, `%${q}%`]);

    res.json({ users: rows });
  } catch (err) {
    console.error('Search friends error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.get('/search', async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.json({ users: [] });

    const [rows] = await pool.query(
      'SELECT id, username, name FROM users WHERE (username LIKE ? OR name LIKE ?) AND id != ? LIMIT 20',
      [`%${q}%`, `%${q}%`, req.user.id],
    );

    res.json({ users: rows });
  } catch (err) {
    console.error('Search users error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.get('/requests', async (req, res) => {
  try {
    const [incoming] = await pool.query(`
      SELECT f.id AS request_id, u.id, u.username, u.name, f.created_at
      FROM friends f
      JOIN users u ON u.id = f.user_id
      WHERE f.friend_id = ? AND f.status = 'pending'
      ORDER BY f.created_at DESC
    `, [req.user.id]);

    const [outgoing] = await pool.query(`
      SELECT f.id AS request_id, u.id, u.username, u.name, f.created_at
      FROM friends f
      JOIN users u ON u.id = f.friend_id
      WHERE f.user_id = ? AND f.status = 'pending'
      ORDER BY f.created_at DESC
    `, [req.user.id]);

    res.json({ incoming, outgoing });
  } catch (err) {
    console.error('Get requests error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/request', async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId || userId === req.user.id) {
      return res.status(400).json({ message: '无效的好友' });
    }

    const [existing] = await pool.query(
      'SELECT id, status FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)',
      [req.user.id, userId, userId, req.user.id],
    );

    if (existing.length > 0) {
      if (existing[0].status === 'accepted') return res.status(409).json({ message: '已经是好友了' });
      if (existing[0].status === 'pending') return res.status(409).json({ message: '已发送过好友请求' });
      if (existing[0].status === 'rejected') {
        await pool.query('UPDATE friends SET status = ? WHERE id = ?', ['pending', existing[0].id]);
        return res.json({ message: '好友请求已重新发送' });
      }
    }

    await pool.query(
      'INSERT INTO friends (user_id, friend_id, status) VALUES (?, ?, ?)',
      [req.user.id, userId, 'pending'],
    );

    res.status(201).json({ message: '好友请求已发送' });
  } catch (err) {
    console.error('Friend request error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/accept', async (req, res) => {
  try {
    const { requestId } = req.body;

    const [rows] = await pool.query(
      'SELECT id FROM friends WHERE id = ? AND friend_id = ? AND status = ?',
      [requestId, req.user.id, 'pending'],
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: '请求不存在或已处理' });
    }

    await pool.query('UPDATE friends SET status = ? WHERE id = ?', ['accepted', requestId]);
    res.json({ message: '已添加好友' });
  } catch (err) {
    console.error('Accept friend error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/reject', async (req, res) => {
  try {
    const { requestId } = req.body;

    const [rows] = await pool.query(
      'SELECT id FROM friends WHERE id = ? AND friend_id = ? AND status = ?',
      [requestId, req.user.id, 'pending'],
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: '请求不存在或已处理' });
    }

    await pool.query('UPDATE friends SET status = ? WHERE id = ?', ['rejected', requestId]);
    res.json({ message: '已拒绝好友请求' });
  } catch (err) {
    console.error('Reject friend error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const friendId = Number(req.params.id);

    const [rows] = await pool.query(
      'SELECT id FROM friends WHERE ((user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)) AND status = ?',
      [req.user.id, friendId, friendId, req.user.id, 'accepted'],
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: '好友关系不存在' });
    }

    await pool.query('DELETE FROM friends WHERE id = ?', [rows[0].id]);
    res.json({ message: '已删除好友' });
  } catch (err) {
    console.error('Delete friend error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

export default router;
