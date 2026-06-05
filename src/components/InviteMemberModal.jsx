import { useState } from 'react';
import { searchFriends } from '../api/friends.js';
import { inviteMember } from '../api/groups.js';

export default function InviteMemberModal({ groupId, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSearch() {
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    setMessage('');
    try {
      const data = await searchFriends(q);
      setResults(data.users);
      if (data.users.length === 0) setMessage('未找到匹配的用户');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleInvite(userId) {
    try {
      await inviteMember(groupId, userId);
      setMessage('邀请已发送');
      setResults((prev) => prev.filter((u) => u.id !== userId));
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <section className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>邀请成员</h2>
          <button className="modal-close" onClick={onClose} type="button">&times;</button>
        </div>
        <div className="modal-body">
          <div className="search-row">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="搜索好友用户名或昵称"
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
                <button className="primary-button small" onClick={() => handleInvite(user.id)} type="button">
                  邀请
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
