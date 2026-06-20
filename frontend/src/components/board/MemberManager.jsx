import React, { useState } from 'react';
import { UserPlus, Trash2, Search, Crown, Shield, Eye } from 'lucide-react';
import { authAPI, projectAPI } from '../../services/api';
import styles from './MemberManager.module.css';

const ROLE_META = {
  admin: { label: 'Admin', icon: Shield, color: '#6366f1' },
  member: { label: 'Member', icon: UserPlus, color: '#22c55e' },
  viewer: { label: 'Viewer', icon: Eye, color: '#94a3b8' },
};

export default function MemberManager({ project, onUpdate, currentUser }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState(null);
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    const q = e.target.value;
    setQuery(q);
    if (q.length < 2) { setResults([]); return; }
    setSearching(true);
    try {
      const res = await authAPI.searchUsers(q);
      const memberIds = project.members.map(m => m.user?._id);
      setResults(res.data.users.filter(u => !memberIds.includes(u._id)));
    } catch (_) {}
    setSearching(false);
  };

  const handleAdd = async (userId) => {
    setAdding(userId);
    setError('');
    try {
      await projectAPI.addMember(project._id, { userId });
      await onUpdate();
      setResults(prev => prev.filter(u => u._id !== userId));
      setQuery('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add member.');
    }
    setAdding(null);
  };

  const handleRemove = async (userId) => {
    if (!window.confirm('Remove this member?')) return;
    try {
      await projectAPI.removeMember(project._id, userId);
      await onUpdate();
    } catch (_) {}
  };

  const isOwner = project.owner?._id === currentUser?._id;

  return (
    <div className={styles.container}>
      {/* Current members */}
      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>Members ({project.members?.length})</h4>
        <div className={styles.memberList}>
          {project.members?.map((m) => {
            const meta = ROLE_META[m.role] || ROLE_META.member;
            const RoleIcon = meta.icon;
            const isProjectOwner = project.owner?._id === m.user?._id;
            return (
              <div key={m.user?._id} className={styles.memberRow}>
                <div className={styles.avatar}>{m.user?.name?.charAt(0)}</div>
                <div className={styles.memberInfo}>
                  <span className={styles.memberName}>
                    {m.user?.name}
                    {isProjectOwner && <Crown size={12} className={styles.crown} />}
                    {m.user?._id === currentUser?._id && <span className={styles.youTag}>you</span>}
                  </span>
                  <span className={styles.memberEmail}>{m.user?.email}</span>
                </div>
                <span className={styles.roleBadge} style={{ color: meta.color }}>
                  <RoleIcon size={12} /> {meta.label}
                </span>
                {isOwner && !isProjectOwner && m.user?._id !== currentUser?._id && (
                  <button className={styles.removeBtn} onClick={() => handleRemove(m.user?._id)}>
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Add member */}
      {isOwner && (
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>Add Member</h4>
          <div className={styles.searchWrap}>
            <Search size={15} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={query}
              onChange={handleSearch}
              className={styles.searchInput}
            />
          </div>
          {error && <p className={styles.error}>{error}</p>}
          {searching && <p className={styles.hint}>Searching...</p>}
          {results.length > 0 && (
            <div className={styles.resultList}>
              {results.map(u => (
                <div key={u._id} className={styles.resultRow}>
                  <div className={styles.avatar}>{u.name?.charAt(0)}</div>
                  <div className={styles.memberInfo}>
                    <span className={styles.memberName}>{u.name}</span>
                    <span className={styles.memberEmail}>{u.email}</span>
                  </div>
                  <button
                    className={styles.addBtn}
                    onClick={() => handleAdd(u._id)}
                    disabled={adding === u._id}
                  >
                    {adding === u._id ? '...' : <><UserPlus size={14} /> Add</>}
                  </button>
                </div>
              ))}
            </div>
          )}
          {query.length >= 2 && !searching && results.length === 0 && (
            <p className={styles.hint}>No users found.</p>
          )}
        </div>
      )}
    </div>
  );
}
