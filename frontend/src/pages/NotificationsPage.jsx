import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2, MessageSquare, UserPlus, Flag, RefreshCw } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { formatDistanceToNow } from 'date-fns';
import styles from './NotificationsPage.module.css';

const TYPE_META = {
  task_assigned:       { icon: Flag,         color: '#6366f1', bg: '#eef2ff', label: 'Task Assigned' },
  task_comment:        { icon: MessageSquare, color: '#0ea5e9', bg: '#f0f9ff', label: 'New Comment' },
  task_status_changed: { icon: RefreshCw,    color: '#f97316', bg: '#fff7ed', label: 'Status Changed' },
  project_invite:      { icon: UserPlus,     color: '#22c55e', bg: '#f0fdf4', label: 'Project Invite' },
  mention:             { icon: Bell,         color: '#a855f7', bg: '#faf5ff', label: 'Mentioned' },
  task_due_soon:       { icon: Bell,         color: '#ef4444', bg: '#fef2f2', label: 'Due Soon' },
};

export default function NotificationsPage() {
  const { notifications, unreadCount, markRead, markAllRead, removeNotification } = useNotifications();
  const navigate = useNavigate();

  const handleClick = async (n) => {
    if (!n.isRead) await markRead(n._id);
    if (n.link) navigate(n.link);
  };

  const unread = notifications.filter(n => !n.isRead);
  const read   = notifications.filter(n => n.isRead);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Notifications</h1>
          <p className={styles.subtitle}>{unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}</p>
        </div>
        {unreadCount > 0 && (
          <button className={styles.markAllBtn} onClick={markAllRead}>
            <CheckCheck size={16} /> Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className={styles.empty}>
          <Bell size={48} strokeWidth={1.2} />
          <h3>No notifications</h3>
          <p>You're all caught up. Notifications about tasks and projects will appear here.</p>
        </div>
      ) : (
        <div className={styles.content}>
          {unread.length > 0 && (
            <section className={styles.section}>
              <h2 className={styles.sectionLabel}>Unread</h2>
              <div className={styles.list}>
                {unread.map(n => <NotifItem key={n._id} n={n} onClick={handleClick} onDelete={removeNotification} />)}
              </div>
            </section>
          )}
          {read.length > 0 && (
            <section className={styles.section}>
              <h2 className={styles.sectionLabel}>Earlier</h2>
              <div className={styles.list}>
                {read.map(n => <NotifItem key={n._id} n={n} onClick={handleClick} onDelete={removeNotification} />)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function NotifItem({ n, onClick, onDelete }) {
  const meta = TYPE_META[n.type] || TYPE_META.mention;
  const Icon = meta.icon;
  return (
    <div className={`${styles.item} ${!n.isRead ? styles.unread : ''}`} onClick={() => onClick(n)}>
      <div className={styles.iconWrap} style={{ background: meta.bg, color: meta.color }}>
        <Icon size={16} />
      </div>
      <div className={styles.itemBody}>
        <div className={styles.itemHeader}>
          <span className={styles.itemTitle}>{n.title || meta.label}</span>
          <span className={styles.itemTime}>{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}</span>
        </div>
        <p className={styles.itemMessage}>{n.message}</p>
        {n.sender && (
          <span className={styles.sender}>from {n.sender.name}</span>
        )}
      </div>
      <div className={styles.itemActions}>
        {!n.isRead && <div className={styles.unreadDot} />}
        <button
          className={styles.deleteBtn}
          onClick={(e) => { e.stopPropagation(); onDelete(n._id); }}
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
