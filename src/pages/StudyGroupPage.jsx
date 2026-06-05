import { useState, useEffect, useCallback } from 'react';
import { getGroups, getGroupDetail, deleteGroup, leaveGroup, createGroupPost, getInvitations, acceptInvitation, rejectInvitation } from '../api/groups.js';
import CreateGroupModal from '../components/CreateGroupModal.jsx';
import InviteMemberModal from '../components/InviteMemberModal.jsx';

function formatTime(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  const time = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
  if (d.toDateString() === now.toDateString()) return time;
  return d.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' }) + ' ' + time;
}

export default function StudyGroupPage() {
  const [groups, setGroups] = useState([]);
  const [activeGroupId, setActiveGroupId] = useState(null);
  const [groupDetail, setGroupDetail] = useState(null);
  const [invitations, setInvitations] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [postForm, setPostForm] = useState({ title: '', content: '' });
  const [view, setView] = useState('groups');

  const loadGroups = useCallback(async () => {
    try {
      const data = await getGroups();
      setGroups(data.groups || []);
    } catch { setGroups([]); }
  }, []);

  const loadInvitations = useCallback(async () => {
    try {
      const data = await getInvitations();
      setInvitations(data.invitations || []);
    } catch { setInvitations([]); }
  }, []);

  useEffect(() => { loadGroups(); loadInvitations(); }, [loadGroups, loadInvitations]);

  useEffect(() => {
    if (!activeGroupId) { setGroupDetail(null); return; }
    getGroupDetail(activeGroupId).then((data) => setGroupDetail(data.group)).catch(() => setGroupDetail(null));
  }, [activeGroupId]);

  async function handleCreatePost(e) {
    e.preventDefault();
    const title = postForm.title.trim();
    const content = postForm.content.trim();
    if (!title || !content || !activeGroupId) return;
    try {
      await createGroupPost(activeGroupId, title, content);
      setPostForm({ title: '', content: '' });
      const data = await getGroupDetail(activeGroupId);
      setGroupDetail(data.group);
    } catch (err) { alert(err.message); }
  }

  async function handleDeleteGroup() {
    if (!window.confirm('确定删除这个小组？此操作不可恢复。')) return;
    try {
      await deleteGroup(activeGroupId);
      setActiveGroupId(null);
      loadGroups();
    } catch (err) { alert(err.message); }
  }

  async function handleLeaveGroup() {
    if (!window.confirm('确定退出这个小组？')) return;
    try {
      await leaveGroup(activeGroupId);
      setActiveGroupId(null);
      loadGroups();
    } catch (err) { alert(err.message); }
  }

  if (view === 'invitations' && invitations.length > 0) {
    return (
      <section className="group-page">
        <div className="group-hero">
          <div className="group-hero-text">
            <p className="eyebrow">Group Invitations</p>
            <h1>小组邀请</h1>
            <p>你收到的小组邀请，接受后即可加入一起学习。</p>
          </div>
          <div className="group-hero-actions">
            <button className="soft-button" onClick={() => setView('groups')} type="button">返回列表</button>
          </div>
        </div>

        <div className="invitation-list">
          {invitations.map((inv) => (
            <div className="card invitation-card" key={inv.invitation_id}>
              <div className="invitation-body">
                <div className="invitation-meta">
                  <span className="invitation-group-name">{inv.group_name}</span>
                  {inv.group_description && <p className="invitation-desc">{inv.group_description}</p>}
                  <span className="invitation-from">邀请人：{inv.inviter_name} · {formatTime(inv.created_at)}</span>
                </div>
                <div className="invitation-actions">
                  <button className="primary-button small" onClick={async () => { await acceptInvitation(inv.invitation_id); loadInvitations(); loadGroups(); }} type="button">接受</button>
                  <button className="soft-button small" onClick={async () => { await rejectInvitation(inv.invitation_id); loadInvitations(); }} type="button">拒绝</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (activeGroupId && groupDetail) {
    const myMembership = (groupDetail.members || []).find((m) => m.role === 'owner');
    const isOwner = groupDetail.creator_id === (myMembership?.user_id);

    return (
      <section className="group-page">
        <div className="group-hero">
          <div className="group-hero-text">
            <p className="eyebrow">{groupDetail.name}</p>
            <h1>{groupDetail.name}</h1>
            <p>{groupDetail.description || '一起学习，共同进步'} · {groupDetail.member_count} 位成员</p>
          </div>
          <div className="group-hero-actions">
            <button className="primary-button small" onClick={() => setShowInvite(true)} type="button">邀请成员</button>
            <button className="soft-button small" onClick={() => setActiveGroupId(null)} type="button">返回</button>
          </div>
        </div>

        <div className="group-detail-layout">
          <aside className="card group-sidebar">
            <p className="eyebrow">Members</p>
            <h2 className="sidebar-title">成员列表</h2>
            <div className="group-member-count">{groupDetail.members?.length || 0} 人</div>
            <div className="group-member-list">
              {(groupDetail.members || []).map((m) => (
                <div className="group-member-item" key={m.id}>
                  <span className="group-member-avatar">{m.name?.[0]}</span>
                  <div className="group-member-info">
                    <strong>{m.name}</strong>
                    <span className="group-member-role">
                      {m.role === 'owner' ? '群主' : m.role === 'admin' ? '管理员' : '成员'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="divider" />
            <div className="group-sidebar-actions">
              {!isOwner && <button className="soft-button small" onClick={handleLeaveGroup} type="button" style={{ width: '100%' }}>退出小组</button>}
              {isOwner && <button className="delete-plan-button" onClick={handleDeleteGroup} type="button" style={{ width: '100%' }}>删除小组</button>}
            </div>
          </aside>

          <div className="group-main">
            <form className="card group-post-form" onSubmit={handleCreatePost}>
              <div className="card-heading">
                <div><p className="eyebrow">New Post</p><h2>发布学习动态</h2></div>
              </div>
              <input
                className="group-post-input"
                value={postForm.title}
                onChange={(e) => setPostForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="标题"
              />
              <textarea
                className="post-textarea"
                value={postForm.content}
                onChange={(e) => setPostForm((p) => ({ ...p, content: e.target.value }))}
                placeholder="分享你的学习内容..."
                rows={3}
              />
              <div className="post-form-actions">
                <button className="primary-button" type="submit">发布</button>
              </div>
            </form>

            <div className="group-post-list">
              {(groupDetail.posts || []).map((post) => (
                <article className="card group-post-item" key={post.id}>
                  <div className="post-header">
                    <div className="post-author">
                      <span className="post-author-avatar">{post.author_name?.[0]}</span>
                      <div>
                        <strong>{post.author_name}</strong>
                        <span className="post-time">{formatTime(post.created_at)}</span>
                      </div>
                    </div>
                  </div>
                  <h3 className="group-post-title">{post.title}</h3>
                  <p className="group-post-content">{post.content}</p>
                </article>
              ))}
              {(groupDetail.posts || []).length === 0 && (
                <div className="group-empty">
                  <p>暂无学习动态</p>
                  <span>快来发布第一条吧</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {showInvite && <InviteMemberModal groupId={activeGroupId} onClose={() => setShowInvite(false)} />}
      </section>
    );
  }

  return (
    <section className="group-page">
      <div className="group-hero">
        <div className="group-hero-text">
          <p className="eyebrow">Study Groups</p>
          <h1>学习小组</h1>
          <p>创建或加入学习小组，与好友一起学习进步。</p>
        </div>
        <div className="group-hero-actions">
          {invitations.length > 0 && (
            <button className="soft-button" onClick={() => setView('invitations')} type="button">
              邀请 <span className="invitation-badge">{invitations.length}</span>
            </button>
          )}
        </div>
      </div>

      <div className="group-grid">
        {groups.length === 0 && (
          <div className="group-empty" style={{ gridColumn: '1 / -1' }}>
            <p>还没有加入任何小组</p>
            <span>创建一个吧，与好友一起学习</span>
          </div>
        )}
        {groups.map((g) => (
          <article className="card group-list-card" key={g.id} onClick={() => setActiveGroupId(g.id)}>
            <div className="group-list-card-top">
              <span className="group-list-card-icon">{g.name?.[0]}</span>
              <span className="save-badge">{g.member_count} 人</span>
            </div>
            <h3 className="group-list-card-name">{g.name}</h3>
            <p className="group-list-card-desc">{g.description || '暂无简介'}</p>
            <div className="group-list-card-footer">
              <span>{g.creator_name}</span>
              <span>{formatTime(g.created_at)}</span>
            </div>
          </article>
        ))}
      </div>

      <div className="group-create-area">
        <button className="primary-button" onClick={() => setShowCreate(true)} type="button">+ 创建学习小组</button>
      </div>

      {showCreate && <CreateGroupModal onClose={() => setShowCreate(false)} onCreated={loadGroups} />}
    </section>
  );
}
