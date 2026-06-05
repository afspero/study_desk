import { Router } from 'express';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

router.get('/posts', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.id, p.title, p.content, p.created_at,
        u.name AS author_name, u.id AS author_id,
        (SELECT COUNT(*) FROM post_comments WHERE post_id = p.id) AS comment_count
      FROM community_posts p
      JOIN users u ON u.id = p.author_id
      ORDER BY p.created_at DESC
      LIMIT 100
    `);

    const posts = rows.map(r => ({
      id: r.id,
      title: r.title,
      content: r.content,
      authorName: r.author_name,
      authorId: r.author_id,
      commentCount: r.comment_count,
      createdAt: r.created_at,
      time: new Date(r.created_at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }),
    }));

    res.json({ posts });
  } catch (err) {
    console.error('Get posts error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/posts', async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || !title.trim() || !content || !content.trim()) {
      return res.status(400).json({ message: '标题和内容不能为空' });
    }

    const [result] = await pool.query(
      'INSERT INTO community_posts (author_id, title, content) VALUES (?, ?, ?)',
      [req.user.id, title.trim(), content.trim()],
    );

    const [user] = await pool.query('SELECT name FROM users WHERE id = ?', [req.user.id]);

    const now = new Date();
    res.status(201).json({
      post: {
        id: result.insertId,
        title: title.trim(),
        content: content.trim(),
        authorName: user[0]?.name || '未知',
        authorId: req.user.id,
        commentCount: 0,
        createdAt: now.toISOString(),
        time: now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }),
      },
    });
  } catch (err) {
    console.error('Create post error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.delete('/posts/:id', async (req, res) => {
  try {
    const postId = Number(req.params.id);

    const [rows] = await pool.query(
      'SELECT id FROM community_posts WHERE id = ? AND author_id = ?',
      [postId, req.user.id],
    );
    if (rows.length === 0) return res.status(403).json({ message: '只能删除自己的帖子' });

    await pool.query('DELETE FROM community_posts WHERE id = ?', [postId]);
    res.json({ message: '已删除' });
  } catch (err) {
    console.error('Delete post error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.get('/posts/:id/comments', async (req, res) => {
  try {
    const postId = Number(req.params.id);

    const [rows] = await pool.query(`
      SELECT c.id, c.content, c.created_at, u.name AS author_name, u.id AS author_id
      FROM post_comments c
      JOIN users u ON u.id = c.author_id
      WHERE c.post_id = ?
      ORDER BY c.created_at ASC
    `, [postId]);

    const comments = rows.map(r => ({
      id: r.id,
      content: r.content,
      authorName: r.author_name,
      authorId: r.author_id,
      time: new Date(r.created_at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }),
    }));

    res.json({ comments });
  } catch (err) {
    console.error('Get comments error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/posts/:id/comments', async (req, res) => {
  try {
    const postId = Number(req.params.id);
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ message: '评论内容不能为空' });
    }

    const [result] = await pool.query(
      'INSERT INTO post_comments (post_id, author_id, content) VALUES (?, ?, ?)',
      [postId, req.user.id, content.trim()],
    );

    const [user] = await pool.query('SELECT name FROM users WHERE id = ?', [req.user.id]);

    res.status(201).json({
      comment: {
        id: result.insertId,
        content: content.trim(),
        authorName: user[0]?.name || '未知',
        authorId: req.user.id,
        time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }),
      },
    });
  } catch (err) {
    console.error('Create comment error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

export default router;
