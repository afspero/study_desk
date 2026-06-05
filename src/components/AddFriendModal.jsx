import { useState, useEffect, useRef } from 'react';
import { searchUsers, sendRequest, getRequests, acceptRequest, rejectRequest } from '../api/friends.js';

export default function AddFriendModal({ onClose, onUpdate }) {
  const [tab, setTab] = useState('add');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (tab === 'requests') loadRequests();
    if (tab === 'add') inputRef.current?.focus();
  }, [tab]);

  async function loadRequests() {
    try {
      const data = await getRequests();
      setRequests(data);
    } catch {
      setMessage('加载请求失败');
    }
  }

  async function handleSearch() {
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    setMessage('');
    try {
      const data = await searchUsers(q);
      setResults(data.users);
      if (data.users.length === 0) setMessage('未找到匹配的用户');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSendRequest(userId) {
    try {
      await sendRequest(userId);
      setMessage('好友请求已发送');
      setResults((prev) => prev.filter((u) => u.id !== userId));
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function handleAccept(requestId) {
    try {
      await acceptRequest(requestId);
      setMessage('已添加好友');
      onUpdate();
      loadRequests();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function handleReject(requestId) {
    try {
      await rejectRequest(requestId);
      setMessage('已拒绝');
      loadRequests();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <section className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>好友管理</h2>
          <button className="modal-close" onClick={onClose} type="button">&times;</button>
        </div>

        <div className="modal-tabs">
          <button className={tab === 'add' ? 'active' : ''} onClick={() => setTab('add')} type="button">添加好友</button>
          <button className={tab === 'requests' ? 'active' : ''} onClick={() => setTab('requests')} type="button">
            好友请求
            {requests.incoming.length > 0 && <span className="badge">{requests.incoming.length}</span>}
          </button>
        </div>

        {tab === 'add' && (
          <div className="modal-body">
            <div className="search-row">
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="搜索用户名或昵称"
              />
              <button className="primary-button" onClick={handleSearch} disabled={loading}>
                {loading ? '搜索中...' : '搜索'}
              </button>
            </div>
            {message && <p className="modal-message">{message}</p>}
            <div className="search-results">
              {results.map((user) => (
                <div className="user-row" key={user.id}>
                  <div className="user-info">
                    <span className="user-avatar">{user.name[0]}</span>
                    <div>
                      <strong>{user.name}</strong>
                      <small>@{user.username}</small>
                    </div>
                  </div>
                  <button className="primary-button small" onClick={() => handleSendRequest(user.id)} type="button">
                    添加好友
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'requests' && (
          <div className="modal-body">
            {requests.incoming.length === 0 && requests.outgoing.length === 0 && (
              <p className="modal-message">暂无好友请求</p>
            )}
            {requests.incoming.length > 0 && (
              <>
                <h3 className="request-section-title">收到的请求</h3>
                {requests.incoming.map((req) => (
                  <div className="user-row" key={req.request_id}>
                    <div className="user-info">
                      <span className="user-avatar">{req.name[0]}</span>
                      <div>
                        <strong>{req.name}</strong>
                        <small>@{req.username}</small>
                      </div>
                    </div>
                    <div className="request-actions">
                      <button className="primary-button small" onClick={() => handleAccept(req.request_id)} type="button">接受</button>
                      <button className="soft-button small" onClick={() => handleReject(req.request_id)} type="button">拒绝</button>
                    </div>
                  </div>
                ))}
              </>
            )}
            {requests.outgoing.length > 0 && (
              <>
                <h3 className="request-section-title">已发送的请求</h3>
                {requests.outgoing.map((req) => (
                  <div className="user-row" key={req.request_id}>
                    <div className="user-info">
                      <span className="user-avatar">{req.name[0]}</span>
                      <div>
                        <strong>{req.name}</strong>
                        <small>@{req.username}</small>
                      </div>
                    </div>
                    <span className="pending-label">等待对方确认</span>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
