import React, { useState } from 'react';
import { User, Mail, Edit3, Check, X, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import styles from './ProfilePage.module.css';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: user?.name || '', avatar: user?.avatar || '' });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await authAPI.updateProfile(form);
      updateUser(res.data.user);
      setEditing(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2500);
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed.');
    }
    setSaving(false);
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.avatarSection}>
          <div className={styles.avatar}>{user?.name?.charAt(0)?.toUpperCase()}</div>
          <div className={styles.userInfo}>
            <h2 className={styles.name}>{user?.name}</h2>
            <span className={styles.email}><Mail size={13} /> {user?.email}</span>
            <span className={styles.role}><Shield size={12} /> {user?.role}</span>
          </div>
        </div>

        <div className={styles.divider} />

        <div className={styles.form}>
          <h3 className={styles.formTitle}>Profile Settings</h3>

          {success && <div className={styles.successBanner}>✓ Profile updated successfully!</div>}
          {error && <div className={styles.errorBanner}>{error}</div>}

          <div className={styles.field}>
            <label>Full Name</label>
            {editing ? (
              <input
                value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                className={styles.input}
                placeholder="Your name"
              />
            ) : (
              <div className={styles.fieldValue}>{user?.name}</div>
            )}
          </div>

          <div className={styles.field}>
            <label>Email</label>
            <div className={styles.fieldValue} style={{ color: 'var(--text-muted)' }}>{user?.email}</div>
            <span className={styles.fieldNote}>Email cannot be changed.</span>
          </div>

          <div className={styles.field}>
            <label>Avatar URL (optional)</label>
            {editing ? (
              <input
                value={form.avatar}
                onChange={e => setForm(p => ({ ...p, avatar: e.target.value }))}
                className={styles.input}
                placeholder="https://..."
              />
            ) : (
              <div className={styles.fieldValue}>{user?.avatar || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Not set</span>}</div>
            )}
          </div>

          <div className={styles.formActions}>
            {editing ? (
              <>
                <button className={styles.saveBtn} onClick={handleSave} disabled={saving}>
                  <Check size={15} /> {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button className={styles.cancelBtn} onClick={() => { setEditing(false); setForm({ name: user?.name, avatar: user?.avatar || '' }); }}>
                  <X size={15} /> Cancel
                </button>
              </>
            ) : (
              <button className={styles.editBtn} onClick={() => setEditing(true)}>
                <Edit3 size={15} /> Edit Profile
              </button>
            )}
          </div>
        </div>

        <div className={styles.divider} />
        <div className={styles.meta}>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>User ID</span>
            <span className={styles.metaValue} style={{ fontFamily: 'DM Mono, monospace', fontSize: 12 }}>{user?._id}</span>
          </div>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Member since</span>
            <span className={styles.metaValue}>{user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
