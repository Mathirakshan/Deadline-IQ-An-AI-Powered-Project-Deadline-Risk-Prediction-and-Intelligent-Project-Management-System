import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  LayoutDashboard, 
  FolderKanban, 
  CheckSquare, 
  Users, 
  TrendingUp, 
  FileText, 
  Settings as SettingsIcon, 
  LogOut,
  X,
  Target,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

import { LogoIcon } from './LogoIcon';

export default function Sidebar({ currentPage, setCurrentPage, sidebarOpen, setSidebarOpen }) {
  const { currentUser, logout, preferences, updatePreferences } = useApp();
  const collapsed = preferences?.sidebarCollapse || false;

  const toggleCollapse = () => {
    updatePreferences({ sidebarCollapse: !collapsed });
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'tasks', label: 'Tasks Board', icon: CheckSquare },
    { id: 'teams', label: 'Teams', icon: Users },
    { id: 'risk', label: 'Risk Prediction', icon: TrendingUp },
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  const handleNav = (id) => {
    setCurrentPage(id);
    setSidebarOpen(false); // Close sidebar drawer on mobile
  };

  return (
    <>
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div style={styles.mobileOverlay} onClick={() => setSidebarOpen(false)} />
      )}

      <aside 
        style={styles.sidebar} 
        className={`sidebar-container ${collapsed ? 'collapsed' : ''} ${sidebarOpen ? 'mobile-open' : ''}`}
      >
        {/* Top Header */}
        <div style={styles.header}>
          <div style={styles.brand}>
            <LogoIcon size={24} />
            <span style={styles.brandText} className="brandText">DeadlineIQ</span>
          </div>
          
          <button style={styles.closeBtn} onClick={() => setSidebarOpen(false)} className="sidebar-close-btn">
            <X size={20} />
          </button>
        </div>

        {/* Navigation list */}
        <nav style={styles.nav}>
          {menuItems.map(item => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                style={{...styles.navItem, ...(isActive ? styles.navItemActive : {})}}
                onClick={() => handleNav(item.id)}
                title={collapsed ? item.label : ''}
                className={`navItem ${isActive ? 'active' : ''}`}
              >
                <Icon size={20} style={isActive ? styles.iconActive : styles.icon} className="icon" />
                <span style={styles.navLabel} className="navLabel">{item.label}</span>
                {isActive && <div style={styles.activeIndicator} className="activeIndicator" />}
              </button>
            );
          })}
        </nav>

        {/* User profile & Logout */}
        {currentUser && (
          <div style={styles.footer}>
            <div style={styles.userInfo}>
              <img 
                src={currentUser.avatar} 
                alt={currentUser.name} 
                style={styles.avatar} 
              />
              <div style={styles.userDetails} className="userDetails">
                <div style={styles.userName}>{currentUser.name}</div>
                <div style={styles.userRole}>{currentUser.role}</div>
              </div>
            </div>
            
            <button 
              onClick={logout} 
              className="btn btn-secondary btn-sm logoutBtn" 
              style={styles.logoutBtn}
              title="Logout"
            >
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        {/* Desktop Floating Toggle Button */}
        <button 
          onClick={toggleCollapse} 
          className="sidebar-toggle-floating no-print" 
          title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          <div className="toggle-icon-wrapper">
            {collapsed ? <ChevronRight size={14} className="toggle-icon" /> : <ChevronLeft size={14} className="toggle-icon" />}
          </div>
        </button>
      </aside>
    </>
  );
}

const styles = {
  sidebar: {
    position: 'fixed',
    top: 0,
    left: 0,
    bottom: 0,
    width: 'var(--sidebar-width)',
    backgroundColor: 'var(--bg-secondary)',
    borderRight: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
    zIndex: 100,
    transition: 'transform 0.3s ease',
  },
  sidebarMobileOpen: {
    transform: 'translateX(0) !important',
  },
  mobileOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    backdropFilter: 'blur(3px)',
    zIndex: 99,
  },
  header: {
    height: 'var(--navbar-height)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 24px',
    borderBottom: '1px solid var(--border-color)',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  brandText: {
    fontFamily: 'var(--font-heading)',
    fontSize: '20px',
    fontWeight: 800,
    background: 'var(--gradient-accent)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  closeBtn: {
    display: 'none',
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
  },
  nav: {
    flexGrow: 1,
    padding: '24px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    overflowY: 'auto',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    borderRadius: 'var(--radius-sm)',
    border: 'none',
    background: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    textAlign: 'left',
    position: 'relative',
    transition: 'all 0.15s ease',
  },
  navItemActive: {
    backgroundColor: 'var(--color-purple-light)',
    color: 'var(--color-purple)',
    fontWeight: 600,
  },
  icon: {
    color: 'var(--text-muted)',
    transition: 'color 0.15s ease',
  },
  iconActive: {
    color: 'var(--color-purple)',
  },
  navLabel: {
    fontSize: '15px',
  },
  activeIndicator: {
    position: 'absolute',
    right: 0,
    top: '12%',
    height: '76%',
    width: '4px',
    background: 'var(--gradient-accent)',
    borderRadius: 'var(--radius-full) 0 0 var(--radius-full)',
  },
  footer: {
    padding: '20px',
    borderTop: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  avatar: {
    width: '40px',
    height: '40px',
    borderRadius: 'var(--radius-full)',
    objectFit: 'cover',
    border: '2px solid var(--border-color)',
    backgroundColor: 'var(--bg-tertiary)',
  },
  userDetails: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  userName: {
    fontSize: '14px',
    fontWeight: 600,
    color: 'var(--text-primary)',
  },
  userRole: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    fontWeight: 500,
  },
  logoutBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    backgroundColor: 'transparent',
    borderColor: 'var(--border-color)',
    padding: '8px',
  },
  
  // Media Query responsive style triggers
  '@media (max-width: 1024px)': {
    sidebar: {
      transform: 'translateX(-100%)',
    },
    closeBtn: {
      display: 'block',
    }
  }
};

// CSS injection for responsive sidebar behaviour without external media queries library
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = `
    @media (max-width: 1024px) {
      .sidebar-container {
        transform: translateX(-100%) !important;
      }
      .sidebar-container .sidebar-close-btn {
        display: block !important;
      }
      .sidebar-container .desktop-only-btn {
        display: none !important;
      }
    }
  `;
  document.head.appendChild(style);
}
