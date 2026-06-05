import express from 'express';
import cors from 'cors';
import { initDb } from './db.js';
import authRoutes from './routes/auth.js';
import friendsRoutes from './routes/friends.js';
import messagesRoutes from './routes/messages.js';
import groupsRoutes from './routes/groups.js';
import communityRoutes from './routes/community.js';
import aiRoutes from './routes/ai.js';
import userdataRoutes from './routes/userdata.js';

const PORT = process.env.PORT || 3001;

const app = express();

app.use(cors({ origin: ['http://127.0.0.1:5173', 'http://localhost:5173'], credentials: true }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/friends', friendsRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/groups', groupsRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/user', userdataRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

async function start() {
  try {
    await initDb();
    console.log('MySQL 数据库已就绪');
    app.listen(PORT, () => {
      console.log(`后端服务运行在 http://127.0.0.1:${PORT}`);
    });
  } catch (err) {
    console.error('数据库初始化失败:', err.message);
    console.error('请确保 MySQL 服务已启动，并在 .env 中配置正确的数据库连接信息');
    process.exit(1);
  }
}

start();
