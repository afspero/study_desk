import { useState } from 'react';
import { createGroup } from '../api/groups.js';

export default function CreateGroupModal({ onClose, onCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!name.trim()) { setError('请输入小组名称'); return; }
    setSubmitting(true);
    try {
      await createGroup(name.trim(), description.trim());
      onCreated();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <section className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>创建学习小组</h2>
          <button className="modal-close" onClick={onClose} type="button">&times;</button>
        </div>
        <div className="modal-body">
          <form onSubmit={handleSubmit} className="modal-form">
            <label>
              小组名称
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="例如：React 进阶小组" />
            </label>
            <label>
              小组简介
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="介绍一下这个小组的学习目标..." rows={3} />
            </label>
            {error && <p className="modal-message">{error}</p>}
            <button className="primary-button" type="submit" disabled={submitting}>
              {submitting ? '创建中...' : '创建小组'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
