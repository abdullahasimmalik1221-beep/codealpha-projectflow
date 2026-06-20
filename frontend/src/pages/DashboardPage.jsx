import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, FolderKanban, Users, Calendar, MoreHorizontal,
  Trash2, Edit3, CheckCircle2, Clock, TrendingUp,
} from 'lucide-react';
import { projectAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import Modal from '../components/ui/Modal';
import styles from './DashboardPage.module.css';

const PROJECT_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444',
  '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#3b82f6', '#06b6d4',
];

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', color: '#6366f1' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(null);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const res = await projectAPI.getAll();
      setProjects(res.data.projects);
    } catch (_) {}
    setLoading(false);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Project name is required.');
    setSubmitting(true);
    setError('');
    try {
      const res = await projectAPI.create(form);
      setProjects(prev => [res.data.project, ...prev]);
      setShowModal(false);
      setForm({ name: '', description: '', color: '#6366f1' });
      navigate(`/projects/${res.data.project._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create project.');
    }
    setSubmitting(false);
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Delete this project and all its data?')) return;
    try {
      await projectAPI.delete(id);
      setProjects(prev => prev.filter(p => p._id !== id));
    } catch (_) {}
    setMenuOpen(null);
  };

  const stats = {
    total: projects.length,
    active: projects.filter(p => p.status === 'active').length,
    owned: projects.filter(p => p.owner?._id === user?._id).length,
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Dashboard</h1>
          <p className={styles.subtitle}>Welcome back, {user?.name?.split(' ')[0]} 👋</p>
        </div>
        <button className={styles.createBtn} onClick={() => setShowModal(true)}>
          <Plus size={18} />
          <span>New Project</span>
        </button>
      </div>

      {/* Stats */}
      <div className={styles.stats}>
        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ background: '#eef2ff', color: '#6366f1' }}>
            <FolderKanban size={20} />
          </div>
          <div>
            <div className={styles.statValue}>{stats.total}</div>
            <div className={styles.statLabel}>Total Projects</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ background: '#f0fdf4', color: '#16a34a' }}>
            <TrendingUp size={20} />
          </div>
          <div>
            <div className={styles.statValue}>{stats.active}</div>
            <div className={styles.statLabel}>Active</div>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon} style={{ background: '#fef3c7', color: '#ca8a04' }}>
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div className={styles.statValue}>{stats.owned}</div>
            <div className={styles.statLabel}>Owned by me</div>
          </div>
        </div>
      </div>

      {/* Projects grid */}
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>All Projects</h2>
      </div>

      {loading ? (
        <div className={styles.grid}>
          {[...Array(6)].map((_, i) => (
            <div key={i} className={styles.skeleton} />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className={styles.empty}>
          <FolderKanban size={48} strokeWidth={1.2} />
          <h3>No projects yet</h3>
          <p>Create your first project to get started.</p>
          <button className={styles.createBtn} onClick={() => setShowModal(true)}>
            <Plus size={16} /> New Project
          </button>
        </div>
      ) : (
        <div className={styles.grid}>
          {projects.map(project => (
            <div
              key={project._id}
              className={styles.card}
              onClick={() => navigate(`/projects/${project._id}`)}
            >
              <div className={styles.cardTop} style={{ background: project.color || '#6366f1' }}>
                <div className={styles.cardTopContent}>
                  <span className={styles.cardStatus}>{project.status}</span>
                  <div className={styles.cardMenu}>
                    <button
                      className={styles.menuBtn}
                      onClick={(e) => { e.stopPropagation(); setMenuOpen(menuOpen === project._id ? null : project._id); }}
                    >
                      <MoreHorizontal size={16} />
                    </button>
                    {menuOpen === project._id && (
                      <div className={styles.dropdown}>
                        <button onClick={(e) => { e.stopPropagation(); navigate(`/projects/${project._id}`); setMenuOpen(null); }}>
                          <Edit3 size={14} /> Open
                        </button>
                        {project.owner?._id === user?._id && (
                          <button className={styles.deleteOption} onClick={(e) => handleDelete(e, project._id)}>
                            <Trash2 size={14} /> Delete
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className={styles.cardBody}>
                <h3 className={styles.cardName}>{project.name}</h3>
                {project.description && (
                  <p className={styles.cardDesc}>{project.description}</p>
                )}
                <div className={styles.cardMeta}>
                  <div className={styles.members}>
                    {project.members?.slice(0, 4).map((m, i) => (
                      <div
                        key={m.user?._id || i}
                        className={styles.memberAvatar}
                        style={{ zIndex: 4 - i, marginLeft: i > 0 ? -8 : 0 }}
                        title={m.user?.name}
                      >
                        {m.user?.name?.charAt(0)}
                      </div>
                    ))}
                    {project.members?.length > 4 && (
                      <div className={styles.memberMore}>+{project.members.length - 4}</div>
                    )}
                  </div>
                  <div className={styles.cardDate}>
                    <Clock size={12} />
                    {formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true })}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Project Modal */}
      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setError(''); }} title="Create New Project">
        <form onSubmit={handleCreate} className={styles.modalForm}>
          {error && <div className={styles.modalError}>{error}</div>}
          <div className={styles.field}>
            <label>Project Name *</label>
            <input
              autoFocus type="text" placeholder="e.g. Website Redesign"
              value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div className={styles.field}>
            <label>Description</label>
            <textarea
              placeholder="What is this project about?" rows={3}
              value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
            />
          </div>
          <div className={styles.field}>
            <label>Color</label>
            <div className={styles.colorPicker}>
              {PROJECT_COLORS.map(c => (
                <button
                  key={c} type="button"
                  className={`${styles.colorSwatch} ${form.color === c ? styles.colorSelected : ''}`}
                  style={{ background: c }}
                  onClick={() => setForm(p => ({ ...p, color: c }))}
                />
              ))}
            </div>
          </div>
          <div className={styles.modalActions}>
            <button type="button" className={styles.cancelBtn} onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className={styles.submitBtn} disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
