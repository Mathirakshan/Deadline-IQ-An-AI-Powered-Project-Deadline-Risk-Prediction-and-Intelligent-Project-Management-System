import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Sun, 
  Moon, 
  Bell, 
  Menu, 
  Search, 
  ChevronDown, 
  User, 
  Shield, 
  Briefcase,
  AlertTriangle,
  Bug,
  CheckCircle,
  Eye,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';

export default function Navbar({ setSidebarOpen, currentPage, setCurrentPage }) {
  const { 
    currentUser, 
    theme, 
    toggleTheme, 
    notifications, 
    markAllNotificationsRead,
    users, // to allow switching roles easily in demo
    goBack,
    goForward,
    canGoBack,
    canGoForward
  } = useApp();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = useMemo(() => {
    return notifications.filter(n => !n.read).length;
  }, [notifications]);

  const handleMarkRead = useCallback(() => {
    markAllNotificationsRead();
  }, [markAllNotificationsRead]);

  // Demo tool: Quick Switch Current User's role inside the app
  const changeCurrentUserRoleDemo = useCallback((roleName) => {
    const targetUser = users.find(u => u.role === roleName);
    if (targetUser) {
      // Direct session mock injection
      localStorage.setItem('pt_current_user', JSON.stringify(targetUser));
      window.location.reload(); // Refresh session
    }
    setProfileOpen(false);
  }, [users]);

  // Get current page display title
  const getPageTitle = () => {
    switch (currentPage) {
      case 'dashboard': return 'Dashboard Overview';
      case 'projects': return 'Project Portfolio';
      case 'tasks': return 'Kanban Task Board';
      case 'teams': return 'Team Directory';
      case 'risk': return 'Risk Prediction Engine';
      case 'reports': return 'Management Reports';
      case 'settings': return 'Account Settings';
      default: return 'DeadlineIQ';
    }
  };

  const getNotifIcon = (type) => {
    switch (type) {
      case 'Risk Alert': return <AlertTriangle size={15} style={{ color: 'var(--status-danger)' }} />;
      case 'Bug Alert': return <Bug size={15} style={{ color: 'var(--status-warning)' }} />;
      default: return <CheckCircle size={15} style={{ color: 'var(--status-success)' }} />;
    }
  };

  return (
    <header style={styles.navbar} className="navbar-container">
      {/* Left section: Hamburger & Title */}
      <div style={styles.left}>
        <button style={styles.menuBtn} onClick={() => setSidebarOpen(prev => !prev)} className="no-print menu-toggle-btn">
          <Menu size={22} />
        </button>
        
        {/* Browser-like navigation buttons */}
        <div className="no-print nav-history-capsule">
          <button 
            className="nav-history-btn back" 
            disabled={!canGoBack} 
            onClick={goBack}
            title="Go Back"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="nav-history-divider" />
          <button 
            className="nav-history-btn forward" 
            disabled={!canGoForward} 
            onClick={goForward}
            title="Go Forward"
          >
            <ArrowRight size={16} />
          </button>
        </div>

        <h1 style={styles.pageTitle}>{getPageTitle()}</h1>
      </div>

      {/* Right section: Toggles, Alerts & User profile */}
      <div style={styles.right} className="no-print">
        {/* Theme Toggle */}
        <button style={styles.iconBtn} onClick={toggleTheme} title="Toggle Theme">
          {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
        </button>

        {/* Notifications Center */}
        <div style={styles.dropdownContainer} ref={notifRef}>
          <button style={styles.iconBtn} onClick={() => setNotifOpen(!notifOpen)} title="Notifications">
            <Bell size={20} />
            {unreadCount > 0 && <span style={styles.badge}>{unreadCount}</span>}
          </button>

          {notifOpen && (
            <div style={styles.notifDropdown}>
              <div style={styles.dropdownHeader}>
                <span style={styles.dropdownTitle}>Notifications</span>
                {unreadCount > 0 && (
                  <button style={styles.markReadBtn} onClick={handleMarkRead}>
                    Mark all read
                  </button>
                )}
              </div>
              <div style={styles.notifList}>
                {notifications.length === 0 ? (
                  <div style={styles.emptyNotifs}>No new notifications.</div>
                ) : (
                  notifications.map(notif => (
                    <div 
                      key={notif.id} 
                      style={{
                        ...styles.notifItem, 
                        ...(notif.read ? {} : styles.unreadNotifItem)
                      }}
                    >
                      <div style={styles.notifHeaderRow}>
                        <div style={styles.notifTypeRow}>
                          {getNotifIcon(notif.type)}
                          <span style={styles.notifTypeLabel}>{notif.type}</span>
                        </div>
                        <span style={styles.notifTime}>{notif.time}</span>
                      </div>
                      <div style={styles.notifText}>{notif.title}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Account / Role Switcher Demo */}
        <div style={styles.dropdownContainer} ref={profileRef}>
          <button style={styles.profileBtn} onClick={() => setProfileOpen(!profileOpen)}>
            <img src={currentUser?.avatar} alt={currentUser?.name} style={styles.navbarAvatar} />
            <span style={styles.navbarName} className="navbar-name">{currentUser?.name.split(' ')[0]}</span>
            <ChevronDown size={14} style={{ color: 'var(--text-muted)' }} />
          </button>

          {profileOpen && (
            <div style={styles.profileDropdown}>
              <div style={styles.userCard}>
                <div style={styles.userCardName}>{currentUser?.name}</div>
                <div style={styles.userCardEmail}>{currentUser?.email}</div>
                <div style={styles.roleBadgeContainer}>
                  <span className={`badge ${
                    currentUser?.role === 'Admin' ? 'badge-danger' : 
                    currentUser?.role === 'Project Manager' ? 'badge-info' : 'badge-success'
                  }`}>
                    {currentUser?.role}
                  </span>
                </div>
              </div>
              
              <div style={styles.divider} />
              
              {/* Quick switch roles button inside dropdown */}
              <div style={styles.demoTitleSection}>
                <Shield size={12} style={{ color: 'var(--color-purple)' }} />
                <span>Switch View (Demo Mode)</span>
              </div>
              
              <button style={styles.roleSwitchBtn} onClick={() => changeCurrentUserRoleDemo('Admin')}>
                <Shield size={14} style={styles.roleSwitchIcon} />
                <span>Admin Perspective</span>
              </button>
              <button style={styles.roleSwitchBtn} onClick={() => changeCurrentUserRoleDemo('Project Manager')}>
                <Briefcase size={14} style={styles.roleSwitchIcon} />
                <span>Manager Perspective</span>
              </button>
              <button style={styles.roleSwitchBtn} onClick={() => changeCurrentUserRoleDemo('Team Member')}>
                <User size={14} style={styles.roleSwitchIcon} />
                <span>Developer Perspective</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

const styles = {
  navbar: {
    height: 'var(--navbar-height)',
    backgroundColor: 'var(--bg-secondary)',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 24px',
    position: 'sticky',
    top: 0,
    zIndex: 90,
  },
  left: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  menuBtn: {
    display: 'none',
    background: 'none',
    border: 'none',
    color: 'var(--text-primary)',
    cursor: 'pointer',
    padding: '6px',
    borderRadius: 'var(--radius-sm)',
  },
  pageTitle: {
    fontSize: '20px',
    fontWeight: 700,
    fontFamily: 'var(--font-heading)',
  },
  right: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  iconBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: '8px',
    borderRadius: 'var(--radius-sm)',
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid var(--border-color)',
  },
  badge: {
    position: 'absolute',
    top: '-4px',
    right: '-4px',
    backgroundColor: 'var(--status-danger)',
    color: 'white',
    fontSize: '10px',
    fontWeight: 'bold',
    minWidth: '16px',
    height: '16px',
    borderRadius: 'var(--radius-full)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0 4px',
  },
  dropdownContainer: {
    position: 'relative',
  },
  notifDropdown: {
    position: 'absolute',
    right: 0,
    top: '46px',
    width: '320px',
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-md)',
    boxShadow: 'var(--shadow-lg)',
    overflow: 'hidden',
    animation: 'slideUp 0.15s ease-out',
    zIndex: 100,
  },
  dropdownHeader: {
    padding: '12px 16px',
    borderBottom: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-tertiary)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownTitle: {
    fontWeight: 600,
    fontSize: '14px',
  },
  markReadBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--color-blue)',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: 600,
  },
  notifList: {
    maxHeight: '300px',
    overflowY: 'auto',
  },
  emptyNotifs: {
    padding: '24px',
    textAlign: 'center',
    color: 'var(--text-muted)',
    fontSize: '13px',
  },
  notifItem: {
    padding: '12px 16px',
    borderBottom: '1px solid var(--border-color)',
    fontSize: '13px',
    transition: 'background-color 0.2s',
  },
  unreadNotifItem: {
    backgroundColor: 'var(--color-blue-light)',
  },
  notifHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '4px',
  },
  notifTypeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  notifTypeLabel: {
    fontSize: '11px',
    fontWeight: 600,
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
  },
  notifTime: {
    fontSize: '10px',
    color: 'var(--text-muted)',
  },
  notifText: {
    color: 'var(--text-primary)',
    lineHeight: 1.4,
  },
  profileBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: 'none',
    border: '1px solid var(--border-color)',
    padding: '6px 12px',
    borderRadius: 'var(--radius-sm)',
    cursor: 'pointer',
  },
  navbarAvatar: {
    width: '24px',
    height: '24px',
    borderRadius: 'var(--radius-full)',
    objectFit: 'cover',
  },
  navbarName: {
    fontWeight: 600,
    fontSize: '14px',
    color: 'var(--text-primary)',
  },
  profileDropdown: {
    position: 'absolute',
    right: 0,
    top: '46px',
    width: '240px',
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-md)',
    boxShadow: 'var(--shadow-lg)',
    padding: '16px',
    zIndex: 100,
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    animation: 'slideUp 0.15s ease-out',
  },
  userCard: {
    textAlign: 'center',
    paddingBottom: '8px',
  },
  userCardName: {
    fontWeight: 700,
    fontSize: '15px',
  },
  userCardEmail: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    marginTop: '2px',
    marginBottom: '8px',
  },
  roleBadgeContainer: {
    display: 'flex',
    justifyContent: 'center',
  },
  divider: {
    height: '1px',
    backgroundColor: 'var(--border-color)',
    margin: '8px 0',
  },
  demoTitleSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '11px',
    fontWeight: 600,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    padding: '4px 8px',
  },
  roleSwitchBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 10px',
    border: 'none',
    background: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    borderRadius: 'var(--radius-sm)',
    fontSize: '13px',
    fontWeight: 500,
    textAlign: 'left',
    transition: 'background-color 0.15s',
  },
  roleSwitchIcon: {
    color: 'var(--text-muted)',
  }
};

// CSS injection for responsive navbar hamburger toggle
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent += `
    @media (max-width: 1024px) {
      .navbar-container .menu-toggle-btn {
        display: block !important;
      }
    }
    @media (max-width: 640px) {
      .navbar-container .nav-history-capsule {
        display: none !important;
      }
    }
    @media (max-width: 480px) {
      .navbar-container .navbar-name {
        display: none !important;
      }
      .navbar-container h1 {
        font-size: 16px !important;
        max-width: 140px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
  `;
  document.head.appendChild(style);
}
