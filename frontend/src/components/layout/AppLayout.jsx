import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, FolderKanban, Bell, User, LogOut,
  ChevronRight, Plus, Menu, X, Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { projectAPI } from '../../services/api';
import styles from './AppLayout.module.css';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();
  const [projects, setProjects] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    projectAPI.getAll().then(res => setProjects(res.data.projects)).catch(() => {});
  }, [location.pathname]);

  const handleLogout = () => { logout(); navigate('/login'); };

  const avatar = user?.name?.charAt(0).toUpperCase();

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/notifications', icon: Bell, label: 'Notifications', badge: unreadCount },
    { to: '/profile', icon: User, label: 'Profile' },
  ];

  return (
    <div className={styles.layout}>
      {/* Mobile overlay */}
      {mobileOpen && <div className={styles.overlay} onClick={() => setMobileOpen(false)} />}

      {/* Sidebar */}
      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : styles.sidebarCollapsed} ${mobileOpen ? styles.mobileVisible : ''}`}>
        <div className={styles.sidebarHeader}>
          <div className={styles.logo}>
            <div className={styles.logoIcon}><Zap size={16} /></div>
            {sidebarOpen && <span className={styles.logoText}>ProjectFlow</span>}
          </div>
          <button className={styles.collapseBtn} onClick={() => setSidebarOpen(v => !v)}>
            <ChevronRight size={16} style={{ transform: sidebarOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
          </button>
        </div>

        <nav className={styles.nav}>
          {navItems.map(({ to, icon: Icon, label, badge }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navActive : ''}`}>
              <div className={styles.navIcon}>
                <Icon size={18} />
                {badge > 0 && <span className={styles.badge}>{badge > 99 ? '99+' : badge}</span>}
              </div>
              {sidebarOpen && <span className={styles.navLabel}>{label}</span>}
            </NavLink>
          ))}
        </nav>

        {sidebarOpen && (
          <div className={styles.projectsSection}>
            <div className={styles.projectsHeader}>
              <span className={styles.sectionTitle}>Projects</span>
              <button className={styles.addBtn} onClick={() => navigate('/dashboard')}>
                <Plus size={14} />
              </button>
            </div>
            <div className={styles.projectList}>
              {projects.slice(0, 8).map(p => (
                <NavLink
                  key={p._id}
                  to={`/projects/${p._id}`}
                  className={({ isActive }) => `${styles.projectItem} ${isActive ? styles.projectActive : ''}`}
                >
                  <span className={styles.projectDot} style={{ background: p.color || '#6366f1' }} />
                  <span className={styles.projectName}>{p.name}</span>
                </NavLink>
              ))}
              {projects.length === 0 && (
                <p className={styles.emptyProjects}>No projects yet</p>
              )}
            </div>
          </div>
        )}

        <div className={styles.sidebarFooter}>
          <div className={styles.userInfo}>
            <div className={styles.userAvatar}>{avatar}</div>
            {sidebarOpen && (
              <div className={styles.userMeta}>
                <span className={styles.userName}>{user?.name}</span>
                <span className={styles.userEmail}>{user?.email}</span>
              </div>
            )}
          </div>
          <button className={styles.logoutBtn} onClick={handleLogout} title="Logout">
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className={styles.main}>
        <header className={styles.topbar}>
          <button className={styles.mobileMenuBtn} onClick={() => setMobileOpen(v => !v)}>
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className={styles.topbarRight}>
            <NavLink to="/notifications" className={styles.notifBtn}>
              <Bell size={18} />
              {unreadCount > 0 && <span className={styles.topbarBadge}>{unreadCount}</span>}
            </NavLink>
            <NavLink to="/profile">
              <div className={styles.topbarAvatar}>{avatar}</div>
            </NavLink>
          </div>
        </header>
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
