import { useState, useEffect, useCallback } from 'react';
import { getPosts, createPost, deletePost, getComments, createComment } from '../api/community.js';

function formatTime(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const time = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
  if (d.toDateString() === now.toDateString()) return time;
  return d.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' }) + ' ' + time;
}

export default function CommunityPage() {
  const [posts, setPosts] = useState([]);
  const [postForm, setPostForm] = useState({ title: '', content: '' });
  const [expandedPost, setExpandedPost] = useState(null);
  const [comments, setComments] = useState({});
  const [commentText, setCommentText] = useState({});
  const [loading, setLoading] = useState(true);

  const loadPosts = useCallback(async () => {
    try {
      const data = await getPosts();
      setPosts(data.posts || []);
    } catch { setPosts([]); } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadPosts(); }, [loadPosts]);

  async function handleCreatePost(e) {
    e.preventDefault();
    const title = postForm.title.trim();
    const content = postForm.content.trim();
    if (!title || !content) return;
    try {
      await createPost(title, content);
      setPostForm({ title: '', content: '' });
      loadPosts();
    } catch (err) { alert(err.message); }
  }

  async function handleDeletePost(id) {
    try {
      await deletePost(id);
      loadPosts();
    } catch (err) { alert(err.message); }
  }

  async function toggleExpand(postId) {
    if (expandedPost === postId) {
      setExpandedPost(null);
      return;
    }
    setExpandedPost(postId);
    try {
      const data = await getComments(postId);
      setComments((prev) => ({ ...prev, [postId]: data.comments || [] }));
    } catch { setComments((prev) => ({ ...prev, [postId]: [] })); }
  }

  async function handleAddComment(postId) {
    const text = (commentText[postId] || '').trim();
    if (!text) return;
    try {
      await createComment(postId, text);
      setCommentText((prev) => ({ ...prev, [postId]: '' }));
      const data = await getComments(postId);
      setComments((prev) => ({ ...prev, [postId]: data.comments || [] }));
      loadPosts();
    } catch (err) { alert(err.message); }
  }

  return (
    <section className="community-page">
      <div className="community-hero">
        <div>
          <p className="eyebrow">Study Community</p>
          <h1>学习社区</h1>
          <p>在这里分享学习心得、提出问题、交流经验。</p>
        </div>
        <div className="community-stats">
          <span>帖子总数</span>
          <strong>{posts.length}</strong>
          <small>MySQL 数据库</small>
        </div>
      </div>

      <div className="community-layout">
        <aside className="community-sidebar card">
          <p className="eyebrow">Community</p>
          <h2>发帖须知</h2>
          <ul>
            <li>分享学习资源和心得</li>
            <li>提出学习中遇到的问题</li>
            <li>友善交流，互相帮助</li>
            <li>数据持久化到 MySQL</li>
          </ul>
        </aside>

        <div className="community-main">
          <form className="post-form card" onSubmit={handleCreatePost}>
            <div className="card-heading">
              <div><p className="eyebrow">New Post</p><h2>发布新帖</h2></div>
            </div>
            <input
              value={postForm.title}
              onChange={(e) => setPostForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="帖子标题"
            />
            <textarea
              className="post-textarea"
              value={postForm.content}
              onChange={(e) => setPostForm((p) => ({ ...p, content: e.target.value }))}
              placeholder="写下你的分享..."
              rows={3}
            />
            <div className="post-form-actions">
              <button className="primary-button" type="submit">发布帖子</button>
            </div>
          </form>

          <div className="post-list">
            {loading && <p style={{ textAlign: 'center', color: 'var(--muted)', padding: 40 }}>加载中...</p>}
            {!loading && posts.length === 0 && (
              <p style={{ textAlign: 'center', color: 'var(--muted)', padding: 40 }}>暂无帖子，快来发布第一条吧</p>
            )}
            {posts.map((post) => (
              <article className="post-item card" key={post.id}>
                <div className="post-header">
                  <div className="post-author">
                    <span className="post-author-avatar">{post.authorName?.[0]}</span>
                    <div>
                      <strong>{post.authorName}</strong>
                      <span className="post-time">{formatTime(post.createdAt)}</span>
                    </div>
                  </div>
                  <span className="save-badge">{post.commentCount} 评论</span>
                </div>
                <h3 className="post-title">{post.title}</h3>
                <p className="post-content">{post.content}</p>
                <div className="post-footer">
                  <button className="comment-toggle" onClick={() => toggleExpand(post.id)} type="button">
                    评论 ({post.commentCount})
                  </button>
                  <button className="delete-plan-button" onClick={() => handleDeletePost(post.id)} type="button">删除</button>
                </div>

                {expandedPost === post.id && (
                  <div className="comment-section">
                    <div className="comment-list">
                      {(comments[post.id] || []).length === 0 && (
                        <span className="no-comments">暂无评论，来写第一条吧</span>
                      )}
                      {(comments[post.id] || []).map((c) => (
                        <div className="comment-item" key={c.id}>
                          <div className="comment-author">
                            <span className="comment-avatar">{c.authorName?.[0]}</span>
                            <strong>{c.authorName}</strong>
                            <span className="comment-time">{c.time}</span>
                          </div>
                          <p className="comment-content">{c.content}</p>
                        </div>
                      ))}
                    </div>
                    <div className="comment-input-row">
                      <input
                        value={commentText[post.id] || ''}
                        onChange={(e) => setCommentText((p) => ({ ...p, [post.id]: e.target.value }))}
                        placeholder="写下你的评论..."
                        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAddComment(post.id); } }}
                      />
                      <button className="primary-button" onClick={() => handleAddComment(post.id)} type="button">发送</button>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
