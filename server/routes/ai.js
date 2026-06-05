import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

const DEEPSEEK_API = 'https://api.deepseek.com/v1/chat/completions';

function buildSystemPrompt(context) {
  const parts = ['你是一个专业的学习助手，名叫"AI 伴学"，属于 Study Desk 自学习平台。请根据用户提供的上下文信息，给出针对性的学习建议和分析。回复使用中文，简洁有条理。'];

  if (context.plans?.length) {
    parts.push(`\n当前学习计划（${context.plans.length} 项）：`);
    context.plans.forEach((p, i) => {
      parts.push(`${i + 1}. [${p.status}] ${p.title}（${p.time || '未定'}）— ${p.detail || ''}`);
    });
  }

  if (context.note) {
    parts.push(`\n学习笔记内容：\n${context.note.slice(0, 800)}`);
  }

  if (context.timerCompleted != null) {
    parts.push(`\n今日已完成专注计时：${context.timerCompleted} 个`);
  }

  if (context.checklist) {
    const done = context.checklist.filter?.(i => i.done)?.length || 0;
    const total = context.checklist.length || 0;
    parts.push(`\n专注清单：已完成 ${done}/${total} 项`);
  }

  if (context.goals) {
    const done = context.goals.filter?.(g => g.done)?.length || 0;
    const total = context.goals.length || 0;
    parts.push(`\n今日目标：已完成 ${done}/${total} 项`);
    const texts = context.goals.filter?.(g => g.text?.trim()).map(g => `${g.done ? '✓' : '○'} ${g.text}`);
    if (texts?.length) parts.push(texts.join('\n'));
  }

  return parts.join('\n');
}

router.post('/chat', async (req, res) => {
  try {
    const { message, context } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ reply: '消息不能为空' });
    }

    const systemPrompt = buildSystemPrompt(context || {});

    const response = await fetch(DEEPSEEK_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message },
        ],
        temperature: 0.7,
        max_tokens: 2000,
        stream: false,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('DeepSeek API error:', response.status, errText);
      return res.status(502).json({ reply: 'AI 服务暂时不可用，请稍后再试。' });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || '抱歉，我没有理解你的问题。';

    res.json({ reply });
  } catch (err) {
    console.error('AI chat error:', err);
    res.status(500).json({ reply: 'AI 服务连接失败，请检查网络或 DEEPSEEK_API_KEY 配置。' });
  }
});

export default router;
