import { useState, useEffect, useRef, useCallback } from 'react';
import { getFriends, deleteFriend } from '../api/friends.js';
import { getMessages, sendMessage } from '../api/messages.js';
import { chatWithAI } from '../api/ai.js';
import AddFriendModal from '../components/AddFriendModal.jsx';

const aiFriend = { id: 'ai-tutor', name: 'AI 伴学', status: '随时在线', subject: '智能学习助手', isAI: true };

function collectContext() {
  let plans = [];
  let note = '';
  let goals = [];
  let checklist = [];
  try {
    const raw = localStorage.getItem('study-desk:plans');
    if (raw) plans = JSON.parse(raw);
  } catch {}
  try {
    const raw = localStorage.getItem('study-desk:note');
    if (raw) note = raw;
  } catch {}
  try {
    const key = `study-desk:goals-${new Date().toISOString().slice(0, 10)}`;
    const raw = localStorage.getItem(key);
    if (raw) goals = JSON.parse(raw);
  } catch {}
  try {
    const raw = localStorage.getItem('study-desk:checklist');
    if (raw) checklist = JSON.parse(raw);
  } catch {}

  return {
    plans: plans.filter?.(p => p.title) || [],
    note: note?.slice(0, 1000) || '',
    goals: goals || [],
    checklist: checklist || [],
    timerCompleted: Number(localStorage.getItem('study-desk:timer-completed')) || 0,
  };
}

const aiActions = [
  { label: '总结我的笔记', prompt: '请根据我的学习笔记进行总结，列出三个重点，并给出后续学习建议。' },
  { label: '生成明日计划', prompt: '请根据我的计划和笔记，为我生成一份详细的明日学习计划。' },
  { label: '复盘今日状态', prompt: '请根据我的学习数据，复盘今天的学习状态并给出改进建议。' },
  { label: '学习诊断报告', prompt: '请综合分析我的学习计划完成情况、笔记内容和专注计时数据，生成一份完整的学习诊断报告，指出优势、不足和改进方向。' },
];

function getNowText() {
  return new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
}

function formatMessageTime(dateValue) {
  const date = new Date(dateValue);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const time = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
  if (isToday) return time;
  const monthDay = date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
  return `${monthDay} ${time}`;
}

export default function ChatPage() {
  const [friends, setFriends] = useState([]);
  const [activeFriendId, setActiveFriendId] = useState(aiFriend.id);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);

  const allFriends = [aiFriend, ...friends];
  const activeFriend = allFriends.find((f) => f.id === activeFriendId) ?? aiFriend;

  const loadFriends = useCallback(async () => {
    try {
      const data = await getFriends();
      setFriends(data.friends);
    } catch {
      console.error('Failed to load friends');
    }
  }, []);

  const loadMessages = useCallback(async () => {
    if (activeFriend.isAI) {
      setMessages([{
        id: 'ai-welcome', senderId: 0, receiverId: 0,
        senderName: 'AI 伴学', receiverName: '',
        from: 'friend',
        text: '你好，我是 AI 伴学。你可以让我总结笔记、生成计划、解释概念或复盘学习状态。',
        createdAt: new Date().toISOString(),
      }]);
      return;
    }
    try {
      const data = await getMessages(activeFriend.id);
      setMessages(data.messages);
    } catch {
      setMessages([]);
    }
  }, [activeFriend]);

  useEffect(() => {
    loadFriends().finally(() => setLoading(false));
  }, [loadFriends]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(event, overrideText) {
    event?.preventDefault();
    const text = (overrideText ?? chatText).trim();
    if (!text) return;

    const now = new Date().toISOString();
    const userMsg = {
      id: Date.now(), senderId: 0, receiverId: 0,
      senderName: '', receiverName: activeFriend.name,
      from: 'me', text,
      createdAt: now,
    };

    if (activeFriend.isAI) {
      setMessages((prev) => [...prev, userMsg]);
      try {
        const context = collectContext();
        const data = await chatWithAI(text, context);
        const aiMsg = {
          id: Date.now() + 1, senderId: 0, receiverId: 0,
          senderName: 'AI 伴学', receiverName: '',
          from: 'friend', text: data.reply,
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, aiMsg]);
      } catch {
        const aiMsg = {
          id: Date.now() + 1, senderId: 0, receiverId: 0,
          senderName: 'AI 伴学', receiverName: '',
          from: 'friend', text: 'AI 服务暂时不可用，请稍后再试。',
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, aiMsg]);
      }
    } else {
      setMessages((prev) => [...prev, userMsg]);
      try {
        await sendMessage(activeFriend.id, text);
        const updated = await getMessages(activeFriend.id);
        setMessages(updated.messages);
      } catch {
        setMessages((prev) => [...prev]);
      }
    }
    setChatText('');
  }

  async function runAiAction(prompt) {
    setActiveFriendId(aiFriend.id);
    const now = new Date().toISOString();
    const userMsg = {
      id: Date.now(), senderId: 0, receiverId: 0,
      senderName: '', receiverName: 'AI 伴学',
      from: 'me', text: prompt, createdAt: now,
    };
    setMessages((prev) => [...prev, userMsg]);
    try {
      const context = collectContext();
      const data = await chatWithAI(prompt, context);
      const aiMsg = {
      id: Date.now() + 1, senderId: 0, receiverId: 0,
        senderName: 'AI 伴学', receiverName: '',
        from: 'friend', text: data.reply,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      const aiMsg = {
        id: Date.now() + 1, senderId: 0, receiverId: 0,
        senderName: 'AI 伴学', receiverName: '',
        from: 'friend', text: 'AI 服务暂时不可用，请稍后再试。',
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    }
  }

  async function handleDeleteFriend(friendId) {
    try {
      await deleteFriend(friendId);
      setFriends((prev) => prev.filter((f) => f.id !== friendId));
      if (activeFriendId === friendId) setActiveFriendId(aiFriend.id);
    } catch (err) {
      alert(err.message);
    }
  }

  if (loading) {
    return (
      <section className="chat-page">
        <div className="chat-hero"><div><p className="eyebrow">Friend Chat</p><h1>好友学习聊天</h1></div></div>
        <div className="chat-loading">加载中...</div>
      </section>
    );
  }

  return (
    <section className="chat-page">
      <div className="chat-hero">
        <div>
          <p className="eyebrow">Friend Chat</p>
          <h1>好友学习聊天</h1>
          <p>与好友交流学习心得，AI 伴学提供智能学习建议。</p>
        </div>
      </div>

      <div className={activeFriend.isAI ? 'chat-layout card ai-chat-layout' : 'chat-layout card'}>
        <aside className="friend-list">
          <div className="friend-list-header">
            <h3>好友列表</h3>
            <button className="primary-button small" onClick={() => setShowAddModal(true)} type="button">+ 添加</button>
          </div>
          {allFriends.map((friend) => (
            <div className={friend.id === activeFriendId ? 'friend-item active' : 'friend-item'} key={friend.id}>
              <button className="friend-btn" onClick={() => setActiveFriendId(friend.id)} type="button">
                <strong>{friend.name}</strong>
                <span>{friend.subject} · {friend.status}</span>
              </button>
              {!friend.isAI && (
                <button
                  className="friend-remove"
                  onClick={() => handleDeleteFriend(friend.id)}
                  type="button"
                  title="删除好友"
                >
                  &times;
                </button>
              )}
            </div>
          ))}
          {friends.length === 0 && <p className="empty-hint">暂无好友，点击上方添加</p>}
        </aside>

        <section className="chat-panel">
          <div className="chat-heading">
            <div>
              <h2>{activeFriend.name}</h2>
              <span>{activeFriend.isAI ? 'AI 学习助手' : `${activeFriend.subject} 学习伙伴`}</span>
            </div>
          </div>

          {activeFriend.isAI && (
            <div className="ai-toolbox">
              {aiActions.map((action) => (
                <button key={action.label} onClick={() => runAiAction(action.prompt)} type="button">
                  {action.label}
                </button>
              ))}
            </div>
          )}

          <div className="message-list">
            {messages.map((msg) => (
              <div className={msg.from === 'me' ? 'message me' : 'message'} key={msg.id}>
                {msg.from !== 'me' && <span className="message-sender">{msg.senderName || '好友'}</span>}
                <p>{msg.text}</p>
                <span className="message-time">{formatMessageTime(msg.createdAt)}</span>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <form className="chat-input" onSubmit={handleSend}>
            <input
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder={activeFriend.isAI ? '问 AI 伴学一个问题...' : '输入学习消息...'}
            />
            <button className="primary-button" type="submit">发送</button>
          </form>
        </section>
      </div>

      {showAddModal && (
        <AddFriendModal
          onClose={() => setShowAddModal(false)}
          onUpdate={loadFriends}
        />
      )}
    </section>
  );
}
