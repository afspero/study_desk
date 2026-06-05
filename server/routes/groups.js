import { Router } from 'express';
import pool from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT g.id, g.name, g.description, g.creator_id, g.created_at,
        creator.name AS creator_name,
        (SELECT COUNT(*) FROM group_members WHERE group_id = g.id) AS member_count
      FROM study_groups g
      JOIN users creator ON creator.id = g.creator_id
      JOIN group_members gm ON gm.group_id = g.id
      WHERE gm.user_id = ?
      ORDER BY g.created_at DESC
    `, [req.user.id]);

    res.json({ groups: rows });
  } catch (err) {
    console.error('Get groups error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: '小组名称不能为空' });
    }

    const [result] = await pool.query(
      'INSERT INTO study_groups (name, description, creator_id) VALUES (?, ?, ?)',
      [name.trim(), (description || '').trim(), req.user.id],
    );

    await pool.query(
      'INSERT INTO group_members (group_id, user_id, role) VALUES (?, ?, ?)',
      [result.insertId, req.user.id, 'owner'],
    );

    res.status(201).json({
      group: { id: result.insertId, name: name.trim(), description: (description || '').trim(), creator_id: req.user.id, member_count: 1 },
    });
  } catch (err) {
    console.error('Create group error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.get('/invitations/list', async (req, res) => {
  try {
    const [rows] = await pool.query(`
     SELECT gi.id AS invitation_id, gi.status, gi.created_at,
        g.id AS group_id, g.name AS group_name, g.description AS group_description,
        inviter.name AS inviter_name
      FROM group_invitations gi
      JOIN study_groups g ON g.id = gi.group_id
      JOIN users inviter ON inviter.id = gi.inviter_id
      WHERE gi.invitee_id = ? AND gi.status = ?
      ORDER BY gi.created_at DESC
    `, [req.user.id, 'pending']);

    res.json({ invitations: rows });
  } catch (err) {
    console.error('Get invitations error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const groupId = Number(req.params.id);

    const [groups] = await pool.query(`
      SELECT g.*, u.name AS creator_name,
        (SELECT COUNT(*) FROM group_members WHERE group_id = g.id) AS member_count
      FROM study_groups g
      JOIN users u ON u.id = g.creator_id
      WHERE g.id = ?
    `, [groupId]);

    if (groups.length === 0) return res.status(404).json({ message: '小组不存在' });

    const [members] = await pool.query(`
      SELECT u.id, u.username, u.name, gm.role, gm.joined_at
      FROM group_members gm
      JOIN users u ON u.id = gm.user_id
      WHERE gm.group_id = ?
      ORDER BY gm.joined_at ASC
    `, [groupId]);

    const [posts] = await pool.query(`
      SELECT p.id, p.title, p.content, p.created_at, u.name AS author_name, u.id AS author_id
      FROM group_posts p
      JOIN users u ON u.id = p.author_id
      WHERE p.group_id = ?
      ORDER BY p.created_at DESC
      LIMIT 100
    `, [groupId]);

    res.json({ group: { ...groups[0], members, posts } });
  } catch (err) {
    console.error('Get group error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const groupId = Number(req.params.id);

    const [rows] = await pool.query(
      'SELECT id FROM group_members WHERE group_id = ? AND user_id = ? AND role = ?',
      [groupId, req.user.id, 'owner'],
    );

    if (rows.length === 0) {
      return res.status(403).json({ message: '只有群主可以删除小组' });
    }

    await pool.query('DELETE FROM study_groups WHERE id = ?', [groupId]);
    res.json({ message: '小组已删除' });
  } catch (err) {
    console.error('Delete group error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/:id/invite', async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const { userId } = req.body;

    if (!userId) return res.status(400).json({ message: '请选择要邀请的用户' });

    const [member] = await pool.query(
      'SELECT id FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, req.user.id],
    );
    if (member.length === 0) return res.status(403).json({ message: '你不是小组成员' });

    const [already] = await pool.query(
      'SELECT id FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, userId],
    );
    if (already.length > 0) return res.status(409).json({ message: '该用户已经是小组成员' });

    const [existing] = await pool.query(
      'SELECT id, status FROM group_invitations WHERE group_id = ? AND invitee_id = ?',
      [groupId, userId],
    );
    if (existing.length > 0 && existing[0].status === 'pending') {
      return res.status(409).json({ message: '已邀请过该用户，等待对方确认' });
    }

    await pool.query(
      'INSERT INTO group_invitations (group_id, inviter_id, invitee_id, status) VALUES (?, ?, ?, ?)',
      [groupId, req.user.id, userId, 'pending'],
    );

    res.status(201).json({ message: '邀请已发送' });
  } catch (err) {
    console.error('Invite error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/join/:invitationId', async (req, res) => {
  try {
    const invitationId = Number(req.params.invitationId);

    const [inv] = await pool.query(
      'SELECT id, group_id FROM group_invitations WHERE id = ? AND invitee_id = ? AND status = ?',
      [invitationId, req.user.id, 'pending'],
    );
    if (inv.length === 0) return res.status(404).json({ message: '邀请不存在或已处理' });

    await pool.query('UPDATE group_invitations SET status = ? WHERE id = ?', ['accepted', invitationId]);
    await pool.query(
      'INSERT INTO group_members (group_id, user_id, role) VALUES (?, ?, ?)',
      [inv[0].group_id, req.user.id, 'member'],
    );

    res.json({ message: '已加入小组' });
  } catch (err) {
    console.error('Join error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/reject/:invitationId', async (req, res) => {
  try {
    const invitationId = Number(req.params.invitationId);

    const [inv] = await pool.query(
      'SELECT id FROM group_invitations WHERE id = ? AND invitee_id = ? AND status = ?',
      [invitationId, req.user.id, 'pending'],
    );
    if (inv.length === 0) return res.status(404).json({ message: '邀请不存在或已处理' });

    await pool.query('UPDATE group_invitations SET status = ? WHERE id = ?', ['rejected', invitationId]);
    res.json({ message: '已拒绝邀请' });
  } catch (err) {
    console.error('Reject invitation error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/:id/leave', async (req, res) => {
  try {
    const groupId = Number(req.params.id);

    const [rows] = await pool.query(
      'SELECT id, role FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, req.user.id],
    );
    if (rows.length === 0) return res.status(404).json({ message: '你不是小组成员' });
    if (rows[0].role === 'owner') return res.status(403).json({ message: '群主不能退出，请先转让或删除小组' });

    await pool.query('DELETE FROM group_members WHERE id = ?', [rows[0].id]);
    res.json({ message: '已退出小组' });
  } catch (err) {
    console.error('Leave group error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.get('/:id/posts', async (req, res) => {
  try {
    const groupId = Number(req.params.id);

    const [posts] = await pool.query(`
      SELECT p.id, p.title, p.content, p.created_at, u.name AS author_name, u.id AS author_id
      FROM group_posts p
      JOIN users u ON u.id = p.author_id
      WHERE p.group_id = ?
      ORDER BY p.created_at DESC
      LIMIT 100
    `, [groupId]);

    res.json({ posts });
  } catch (err) {
    console.error('Get posts error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

router.post('/:id/posts', async (req, res) => {
  try {
    const groupId = Number(req.params.id);
    const { title, content } = req.body;

    if (!title || !title.trim() || !content || !content.trim()) {
      return res.status(400).json({ message: '标题和内容不能为空' });
    }

    const [member] = await pool.query(
      'SELECT id FROM group_members WHERE group_id = ? AND user_id = ?',
      [groupId, req.user.id],
    );
    if (member.length === 0) return res.status(403).json({ message: '你不是小组成员' });

    const [result] = await pool.query(
      'INSERT INTO group_posts (group_id, author_id, title, content) VALUES (?, ?, ?, ?)',
      [groupId, req.user.id, title.trim(), content.trim()],
    );

    const [user] = await pool.query('SELECT name FROM users WHERE id = ?', [req.user.id]);

    res.status(201).json({
      post: {
        id: result.insertId,
        title: title.trim(),
        content: content.trim(),
        author_name: user[0]?.name || '未知',
        author_id: req.user.id,
        created_at: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('Create post error:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

export default router;
