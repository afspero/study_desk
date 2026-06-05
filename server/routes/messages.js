import { Router } from 'express';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/:friendId', async (req, res) => {
  try {
    const friendId = Number(req.params.friendId);
    const userId = req.user.id;

    const [rows] = await pool.query(`
      SELECT
        m.id,
        m.sender_id,
        m.receiver_id,
        m.content,
        m.created_at,
        sender.name AS sender_name,
        receiver.name AS receiver_name
      FROM messages m
      JOIN users sender ON sender.id = m.sender_id
      JOIN users receiver ON receiver.id = m.receiver_id
      WHERE (m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?)
      ORDER BY m.created_at ASC
      LIMIT 200
    `, [userId, friendId, friendId, userId]);

    const messages = rows.map(r => ({
      id: r.id,
      senderId: r.sender_id,
      receiverId: r.receiver_id,
      senderName: r.sender_name,
      receiverName: r.receiver_name,
      from: r.sender_id === userId ? 'me' : 'friend',
      text: r.content,
      time: new Date(r.created_at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }),
      createdAt: r.created_at,
    }));

    res.json({ messages });
  } catch (err) {
    console.error('Get messages error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/:friendId', async (req, res) => {
  try {
    const friendId = Number(req.params.friendId);
    const userId = req.user.id;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ message: '消息不能为空' });
    }

    const [result] = await pool.query(
      'INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)',
      [userId, friendId, content.trim()],
    );

    const [rows] = await pool.query(
      'SELECT name FROM users WHERE id = ?',
      [userId],
    );

    const now = new Date();

    res.status(201).json({
      message: {
        id: result.insertId,
        senderId: userId,
        receiverId: friendId,
        senderName: rows[0]?.name || '未知',
        receiverName: '',
        from: 'me',
        text: content.trim(),
        time: now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }),
        createdAt: now.toISOString(),
      },
    });
  } catch (err) {
    console.error('Send message error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

export default router;
