import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Edit3, Trash2, User, Calendar, Tag, Flag,
  Send, Loader2, Sparkles, ChevronRight, X, Check,
  MessageSquare, Clock, AlertCircle,
} from 'lucide-react';
import { taskAPI, commentAPI, aiAPI } from '../services/api';
import { getSocket, joinTask, leaveTask, startTyping, stopTyping } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { formatDistanceToNow, format } from 'date-fns';
import AiPanel from '../components/ai/AiPanel';
import styles from './TaskDetailPage.module.css';

const PRIORITY_META = {
  urgent: { label: 'Urgent', color: '#ef4444', bg: '#fef2f2' },
  high:   { label: 'High',   color: '#f97316', bg: '#fff7ed' },
  medium: { label: 'Medium', color: '#3b82f6', bg: '#eff6ff' },
  low:    { label: 'Low',    color: '#22c55e', bg: '#f0fdf4' },
};
const STATUS_OPTIONS = [
  { value: 'todo', label: 'To Do', color: '#64748b' },
  { value: 'in_progress', label: 'In Progress', color: '#ca8a04' },
  { value: 'done', label: 'Done', color: '#16a34a' },
];

export default function TaskDetailPage() {
  const { projectId, taskId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [editingField, setEditingField] = useState(null);
  const [editValues, setEditValues] = useState({});
  const [typingUsers, setTypingUsers] = useState([]);
  const [showAI, setShowAI] = useState(false);
  const typingTimeout = useRef(null);
  const commentsEndRef = useRef(null);

  const fetchTask = useCallback(async () => {
    setLoading(true);
    try {
      const res = await taskAPI.getOne(taskId);
      setTask(res.data.task);
      setComments(res.data.task.comments || []);
    } catch (_) {}
    setLoading(false);
  }, [taskId]);

  useEffect(() => {
    fetchTask();
    joinTask(taskId);

    const socket = getSocket();
    if (socket) {
      socket.on('comment:new', (comment) => {
        setComments(prev => [...prev, comment]);
        setTimeout(() => commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
      });
      socket.on('comment:updated', (updated) => {
        setComments(prev => prev.map(c => c._id === updated._id ? updated : c));
      });
      socket.on('comment:deleted', ({ commentId }) => {
        setComments(prev => prev.filter(c => c._id !== commentId));
      });
      socket.on('task:updated', (updated) => {
        if (updated._id === taskId) setTask(updated);
      });
      socket.on('user:typing', ({ name, taskId: tid }) => {
        if (tid === taskId) setTypingUsers(prev => [...new Set([...prev, name])]);
      });
      socket.on('user:stopped_typing', ({ taskId: tid }) => {
        setTypingUsers([]);
      });
    }
    return () => {
      leaveTask(taskId);
      if (socket) {
        socket.off('comment:new'); socket.off('comment:updated');
        socket.off('comment:deleted'); socket.off('task:updated');
        socket.off('user:typing'); socket.off('user:stopped_typing');
      }
    };
  }, [taskId, fetchTask]);

  const handleUpdateField = async (field, value) => {
    try {
      const res = await taskAPI.update(taskId, { [field]: value });
      setTask(res.data.task);
      setEditingField(null);
    } catch (_) {}
  };

  const handleSendComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmittingComment(true);
    try {
      await commentAPI.create({ content: commentText, taskId });
      setCommentText('');
      stopTyping(taskId);
    } catch (_) {}
    setSubmittingComment(false);
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    try { await commentAPI.delete(commentId); } catch (_) {}
  };

  const handleTyping = (e) => {
    setCommentText(e.target.value);
    startTyping(taskId);
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => stopTyping(taskId), 1500);
  };

  const handleDeleteTask = async () => {
    if (!window.confirm('Delete this task permanently?')) return;
    try {
      await taskAPI.delete(taskId);
      navigate(`/projects/${projectId}`);
    } catch (_) {}
  };

  if (loading) return <TaskSkeleton />;
  if (!task) return <div className={styles.error}>Task not found.</div>;

  const pm = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const statusMeta = STATUS_OPTIONS.find(s => s.value === task.status);

  return (
    <div className={styles.page}>
      <div className={styles.taskLayout}>
        {/* Main */}
        <div className={styles.main}>
          {/* Back + Actions */}
          <div className={styles.topBar}>
            <button className={styles.backBtn} onClick={() => navigate(`/projects/${projectId}`)}>
              <ArrowLeft size={16} /> Back to board
            </button>
            <div className={styles.topActions}>
              <button className={`${styles.aiBtn} ${showAI ? styles.aiActive : ''}`} onClick={() => setShowAI(v => !v)}>
                <Sparkles size={15} />
                <span>AI Assistant</span>
              </button>
              <button className={styles.deleteBtn} onClick={handleDeleteTask}>
                <Trash2 size={15} />
              </button>
            </div>
          </div>

          {/* Title */}
          <div className={styles.titleSection}>
            {editingField === 'title' ? (
              <div className={styles.inlineEdit}>
                <input
                  autoFocus defaultValue={task.title}
                  onChange={e => setEditValues(p => ({ ...p, title: e.target.value }))}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleUpdateField('title', editValues.title ?? task.title);
                    if (e.key === 'Escape') setEditingField(null);
                  }}
                />
                <button onClick={() => handleUpdateField('title', editValues.title ?? task.title)}><Check size={16} /></button>
                <button onClick={() => setEditingField(null)}><X size={16} /></button>
              </div>
            ) : (
              <h1 className={styles.taskTitle} onClick={() => setEditingField('title')}>
                {task.title}
                <Edit3 size={16} className={styles.editHint} />
              </h1>
            )}
          </div>

          {/* Badges */}
          <div className={styles.badges}>
            {/* Status */}
            <select
              className={styles.statusSelect}
              value={task.status}
              onChange={e => handleUpdateField('status', e.target.value)}
              style={{ color: statusMeta?.color, borderColor: statusMeta?.color + '40' }}
            >
              {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>

            {/* Priority */}
            <select
              className={styles.prioritySelect}
              value={task.priority}
              onChange={e => handleUpdateField('priority', e.target.value)}
              style={{ color: pm.color, background: pm.bg, borderColor: pm.color + '40' }}
            >
              {Object.entries(PRIORITY_META).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>

          {/* Description */}
          <div className={styles.section}>
            <h3 className={styles.sectionLabel}>Description</h3>
            {editingField === 'description' ? (
              <div className={styles.descEdit}>
                <textarea
                  autoFocus rows={5} defaultValue={task.description || ''}
                  onChange={e => setEditValues(p => ({ ...p, description: e.target.value }))}
                />
                <div className={styles.editActions}>
                  <button onClick={() => handleUpdateField('description', editValues.description ?? task.description)}>Save</button>
                  <button onClick={() => setEditingField(null)}>Cancel</button>
                </div>
              </div>
            ) : (
              <div className={styles.descView} onClick={() => setEditingField('description')}>
                {task.description
                  ? <p>{task.description}</p>
                  : <p className={styles.placeholder}>Add a description... (click to edit)</p>
                }
              </div>
            )}
          </div>

          {/* Comments */}
          <div className={styles.section}>
            <h3 className={styles.sectionLabel}>
              <MessageSquare size={15} /> Comments ({comments.length})
            </h3>

            <div className={styles.commentList}>
              {comments.map(c => (
                <Comment key={c._id} comment={c} currentUser={user} onDelete={handleDeleteComment} />
              ))}
              <div ref={commentsEndRef} />
            </div>

            {typingUsers.length > 0 && (
              <div className={styles.typingIndicator}>
                <span className={styles.typingDots}><span/><span/><span/></span>
                {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
              </div>
            )}

            <form onSubmit={handleSendComment} className={styles.commentForm}>
              <div className={styles.commentAvatar}>{user?.name?.charAt(0)}</div>
              <div className={styles.commentInputWrap}>
                <textarea
                  rows={2} placeholder="Write a comment..."
                  value={commentText} onChange={handleTyping}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendComment(e); } }}
                />
                <button type="submit" disabled={submittingComment || !commentText.trim()}>
                  {submittingComment ? <Loader2 size={16} className={styles.spin} /> : <Send size={16} />}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Sidebar */}
        <aside className={styles.sidebar}>
          <div className={styles.sidebarCard}>
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}><User size={13} /> Assignees</span>
              <div className={styles.assignees}>
                {task.assignees?.length > 0
                  ? task.assignees.map(a => (
                      <div key={a._id} className={styles.assigneeChip}>
                        <div className={styles.miniAvatar}>{a.name?.charAt(0)}</div>
                        <span>{a.name}</span>
                      </div>
                    ))
                  : <span className={styles.metaEmpty}>Unassigned</span>
                }
              </div>
            </div>

            <div className={styles.metaItem}>
              <span className={styles.metaLabel}><Calendar size={13} /> Due Date</span>
              {editingField === 'dueDate' ? (
                <div className={styles.inlineDateEdit}>
                  <input type="date" defaultValue={task.dueDate ? task.dueDate.split('T')[0] : ''}
                    onChange={e => setEditValues(p => ({ ...p, dueDate: e.target.value }))} />
                  <button onClick={() => handleUpdateField('dueDate', editValues.dueDate)}><Check size={14} /></button>
                  <button onClick={() => setEditingField(null)}><X size={14} /></button>
                </div>
              ) : (
                <span className={styles.metaValue} onClick={() => setEditingField('dueDate')}>
                  {task.dueDate ? format(new Date(task.dueDate), 'MMM d, yyyy') : <span className={styles.metaEmpty}>Set due date</span>}
                  <Edit3 size={12} className={styles.editHint} />
                </span>
              )}
            </div>

            <div className={styles.metaItem}>
              <span className={styles.metaLabel}><Tag size={13} /> Labels</span>
              <div className={styles.labelList}>
                {task.labels?.length > 0
                  ? task.labels.map(l => <span key={l} className={styles.labelChip}>{l}</span>)
                  : <span className={styles.metaEmpty}>No labels</span>
                }
              </div>
            </div>

            <div className={styles.metaItem}>
              <span className={styles.metaLabel}><Clock size={13} /> Created</span>
              <span className={styles.metaValue}>
                {formatDistanceToNow(new Date(task.createdAt), { addSuffix: true })}
              </span>
            </div>

            <div className={styles.metaItem}>
              <span className={styles.metaLabel}><User size={13} /> Created by</span>
              <span className={styles.metaValue}>{task.createdBy?.name}</span>
            </div>
          </div>
        </aside>
      </div>

      {/* AI Panel */}
      {showAI && (
        <AiPanel task={task} onClose={() => setShowAI(false)} onApply={(field, val) => handleUpdateField(field, val)} />
      )}
    </div>
  );
}

function Comment({ comment, currentUser, onDelete }) {
  const isOwn = comment.author?._id === currentUser?._id;
  return (
    <div className={styles.comment}>
      <div className={styles.commentAvatar}>{comment.author?.name?.charAt(0)}</div>
      <div className={styles.commentBody}>
        <div className={styles.commentHeader}>
          <span className={styles.commentAuthor}>{comment.author?.name}</span>
          <span className={styles.commentTime}>
            {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
            {comment.isEdited && <span> · edited</span>}
          </span>
          {isOwn && (
            <button className={styles.deleteCommentBtn} onClick={() => onDelete(comment._id)}>
              <Trash2 size={12} />
            </button>
          )}
        </div>
        <p className={styles.commentContent}>{comment.content}</p>
      </div>
    </div>
  );
}

function TaskSkeleton() {
  return (
    <div className={styles.page} style={{ padding: 32 }}>
      <div className="skeleton" style={{ width: 200, height: 20, marginBottom: 24, borderRadius: 6 }} />
      <div className="skeleton" style={{ width: '60%', height: 32, marginBottom: 16, borderRadius: 6 }} />
      <div className="skeleton" style={{ width: '100%', height: 120, borderRadius: 8 }} />
    </div>
  );
}
