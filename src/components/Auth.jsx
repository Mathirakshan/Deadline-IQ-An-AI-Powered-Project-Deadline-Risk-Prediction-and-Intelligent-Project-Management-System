import React, { useState, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Lock, 
  Mail, 
  User as UserIcon, 
  Shield, 
  Briefcase, 
  Zap, 
  Eye, 
  EyeOff, 
  ChevronRight, 
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { LogoIcon } from './LogoIcon';

export default function Auth() {
  const { login, register, theme } = useApp();
  const [tab, setTab] = useState('login'); // 'login' | 'register' | 'forgot'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('Team Member'); // 'Admin' | 'Project Manager' | 'Team Member'
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Validation and animations
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [shake, setShake] = useState(false);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    // Input Validation
    if (tab === 'login') {
      if (!email || !password) {
        setError('Please fill in all fields.');
        triggerShake();
        return;
      }
      setLoading(true);
      try {
        const res = await login(email, password);
        if (!res.success) {
          setError(res.message);
          triggerShake();
        }
      } catch (err) {
        setError('Could not connect to the authentication server.');
        triggerShake();
      } finally {
        setLoading(false);
      }
    } else if (tab === 'register') {
      if (!name || !email || !password) {
        setError('Please fill in all fields.');
        triggerShake();
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        triggerShake();
        return;
      }
      setLoading(true);
      try {
        const res = await register(name, email, password, role);
        if (!res.success) {
          setError(res.message);
          triggerShake();
        }
      } catch (err) {
        setError('Could not connect to the authentication server.');
        triggerShake();
      } finally {
        setLoading(false);
      }
    } else {
      // Forgot password simulation
      if (!email || !email.includes('@')) {
        setError('Please enter a valid email address.');
        triggerShake();
        return;
      }
      setLoading(true);
      setTimeout(() => {
        setLoading(false);
        setSuccessMsg('Reset code sent! Simulation: Check email inbox for password reset instructions.');
      }, 900);
    }
  }, [tab, email, password, name, role, login, register]);



  return (
    <div style={styles.authContainer}>
      {/* LEFT PANEL: Elegant SaaS brand illustration & details */}
      <div style={styles.brandPanel} className="auth-brand-panel">
        {/* Animated background glowing gradient blobs */}
        <div style={styles.blob1} />
        <div style={styles.blob2} />
        <div style={styles.blob3} />

        <div style={styles.brandContent}>
          <div style={styles.brandLogoRow}>
            <LogoIcon size={36} />
            <span style={styles.logoText}>DeadlineIQ</span>
          </div>

          <div style={styles.heroSection}>
            <h2 style={styles.heroTitle}>Predict. Plan. Deliver.</h2>
            <p style={styles.heroSub}>
              Intelligent diagnostics, team velocity analytics, and automated project deadline risk forecasts. Harness machine planning to deliver on time, every time.
            </p>
          </div>

          {/* SaaS Diagnostic Mockup Card */}
          <div style={{
            ...styles.mockupCard,
            backgroundColor: theme === 'dark' ? 'rgba(15, 23, 42, 0.65)' : 'rgba(255, 255, 255, 0.7)',
            borderColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.08)'
          }}>
            <div style={styles.mockupCardHeader}>
              <span style={styles.mockupDot} />
              <span style={styles.mockupDot2} />
              <span style={styles.mockupCardTitle}>AI RISK ASSESSMENT ENGINE</span>
            </div>
            <div style={styles.mockupBody}>
              <div style={styles.mockupRow}>
                <span>Project Progress:</span>
                <span style={{ fontWeight: 600 }}>42%</span>
              </div>
              <div style={styles.progressBarBg}>
                <div style={styles.progressBarFill} />
              </div>
              <div style={styles.mockupRow}>
                <span>Developer Yield:</span>
                <span style={{ color: 'var(--status-success)', fontWeight: 600 }}>+18% Velocity</span>
              </div>
              <div style={styles.mockupAlertBox}>
                <Zap size={14} style={{ color: '#0ea5e9' }} />
                <span>AI Prediction: 92% On-Time Delivery Probability</span>
              </div>
            </div>
          </div>
        </div>

        <div style={styles.footerBrandText}>
          &copy; {new Date().getFullYear()} DeadlineIQ. Continuous Delivery Excellence.
        </div>
      </div>

      {/* RIGHT PANEL: Sleek glassmorphism login form */}
      <div style={{
        ...styles.formPanel,
        background: theme === 'dark' 
          ? 'radial-gradient(circle at 80% 80%, #0c0f1d 0%, #030712 90%)' 
          : 'radial-gradient(circle at 80% 80%, #f1f5f9 0%, #e2e8f0 90%)'
      }}>
        <div 
          style={{
            ...styles.authCard,
            ...(shake ? styles.shakeAnimation : {})
          }} 
          className="auth-glass-card"
        >
          {/* Logo only visible on mobile headers */}
          <div style={styles.mobileLogoHeader}>
            <LogoIcon size={28} />
            <span style={styles.mobileBrandName}>DeadlineIQ</span>
          </div>

          {/* Circular Avatar Placeholder */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '24px' }}>
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              border: '2px solid var(--border-color)',
              overflow: 'hidden',
              backgroundColor: 'var(--bg-tertiary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'var(--shadow-sm)'
            }}>
              <UserIcon size={36} style={{ color: 'var(--text-muted)' }} />
            </div>
          </div>

          <h3 style={styles.formTitle}>
            {tab === 'login' && 'Sign in to workspace'}
            {tab === 'register' && 'Create your account'}
            {tab === 'forgot' && 'Reset your password'}
          </h3>
          <p style={styles.formSubtitle}>
            {tab === 'login' && 'Enter your credentials to access planning grids.'}
            {tab === 'register' && 'Get started with a free team account.'}
            {tab === 'forgot' && 'Enter email to receive security code.'}
          </p>

          {/* Tabs Selector */}
          {tab !== 'forgot' && (
            <div style={styles.tabs}>
              <button 
                type="button" 
                style={{...styles.tabButton, ...(tab === 'login' ? styles.activeTab : {})}}
                onClick={() => { setTab('login'); setError(''); setSuccessMsg(''); }}
              >
                Log In
              </button>
              <button 
                type="button" 
                style={{...styles.tabButton, ...(tab === 'register' ? styles.activeTab : {})}}
                onClick={() => { setTab('register'); setError(''); setSuccessMsg(''); }}
              >
                Register
              </button>
            </div>
          )}

          {error && (
            <div style={styles.errorAlert} className="shake-target">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}
          
          {successMsg && (
            <div style={styles.successAlert}>
              <CheckCircle2 size={16} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} style={styles.form}>
            {tab === 'register' && (
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <div style={styles.inputWrapper}>
                  <UserIcon size={16} style={styles.inputIcon} />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Alex Johnson"
                    style={styles.inputWithIcon}
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div style={styles.inputWrapper}>
                <Mail size={16} style={styles.inputIcon} />
                <input
                  type="email"
                  className="form-input"
                  placeholder="name@company.com"
                  style={styles.inputWithIcon}
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {tab !== 'forgot' && (
              <div className="form-group">
                <label className="form-label">Password</label>
                <div style={styles.inputWrapper}>
                  <Lock size={16} style={styles.inputIcon} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="form-input"
                    placeholder="••••••••"
                    style={{...styles.inputWithIcon, paddingRight: '40px'}}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                  />
                  <button 
                    type="button" 
                    style={styles.eyeBtn}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            {tab === 'register' && (
              <div className="form-group">
                <label className="form-label">Default Workspace Role</label>
                <div style={styles.inputWrapper}>
                  <Shield size={16} style={styles.inputIcon} />
                  <select
                    className="form-input"
                    style={styles.inputWithIcon}
                    value={role}
                    onChange={e => setRole(e.target.value)}
                  >
                    <option value="Admin">Admin (Full Control)</option>
                    <option value="Project Manager">Project Manager (Schedules)</option>
                    <option value="Team Member">Team Member (Developer)</option>
                  </select>
                </div>
              </div>
            )}

            {tab === 'login' && (
              <div style={styles.row}>
                <label style={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                    style={styles.checkbox}
                  />
                  Remember Me
                </label>
                <button
                  type="button"
                  style={styles.linkButton}
                  onClick={() => { setTab('forgot'); setError(''); setSuccessMsg(''); }}
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={styles.submitBtn} disabled={loading}>
              {loading ? (
                <div style={styles.loaderRow}>
                  <div style={styles.spinner} />
                  <span>Processing...</span>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>{tab === 'login' ? 'Sign In' : tab === 'register' ? 'Create Account' : 'Send Reset Link'}</span>
                  <ChevronRight size={16} />
                </div>
              )}
            </button>

            {tab === 'forgot' && (
              <button
                type="button"
                style={styles.backButton}
                onClick={() => { setTab('login'); setError(''); setSuccessMsg(''); }}
              >
                Back to Sign In
              </button>
            )}
          </form>



        </div>
      </div>
    </div>
  );
}

const styles = {
  authContainer: {
    minHeight: '100vh',
    display: 'grid',
    gridTemplateColumns: '1.1fr 1fr',
    backgroundColor: 'var(--bg-primary)',
    color: 'var(--text-primary)',
    fontFamily: 'var(--font-sans)',
  },
  brandPanel: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-tertiary)',
    padding: '60px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    borderRight: '1px solid var(--border-color)',
  },
  // Blur blobs styling
  blob1: {
    position: 'absolute',
    width: '350px',
    height: '350px',
    borderRadius: 'var(--radius-full)',
    background: 'radial-gradient(circle, rgba(37, 99, 235, 0.25) 0%, rgba(37, 99, 235, 0) 70%)',
    top: '-50px',
    left: '-50px',
    filter: 'blur(30px)',
  },
  blob2: {
    position: 'absolute',
    width: '450px',
    height: '450px',
    borderRadius: 'var(--radius-full)',
    background: 'radial-gradient(circle, rgba(124, 58, 237, 0.22) 0%, rgba(124, 58, 237, 0) 70%)',
    bottom: '-100px',
    right: '-50px',
    filter: 'blur(40px)',
  },
  blob3: {
    position: 'absolute',
    width: '250px',
    height: '250px',
    borderRadius: 'var(--radius-full)',
    background: 'radial-gradient(circle, rgba(217, 70, 239, 0.15) 0%, rgba(217, 70, 239, 0) 70%)',
    top: '30%',
    right: '20%',
    filter: 'blur(20px)',
  },
  brandContent: {
    position: 'relative',
    zIndex: 10,
    display: 'flex',
    flexDirection: 'column',
    gap: '60px',
    marginTop: 'auto',
    marginBottom: 'auto',
  },
  brandLogoRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  logoText: {
    fontFamily: 'var(--font-heading)',
    fontSize: '26px',
    fontWeight: 800,
    background: 'linear-gradient(135deg, #60a5fa 0%, #a78bfa 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  heroSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
  },
  heroTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '46px',
    fontWeight: 800,
    lineHeight: 1.1,
    background: 'linear-gradient(135deg, var(--text-primary) 0%, var(--text-secondary) 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  heroSub: {
    fontSize: '16px',
    color: 'var(--text-secondary)',
    lineHeight: 1.6,
    maxWidth: '520px',
  },
  mockupCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    backdropFilter: 'blur(10px)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-lg)',
    padding: '24px',
    maxWidth: '460px',
    boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.5)',
  },
  mockupCardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '16px',
    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
    paddingBottom: '12px',
  },
  mockupDot: {
    width: '10px',
    height: '10px',
    borderRadius: 'var(--radius-full)',
    backgroundColor: '#ef4444',
  },
  mockupDot2: {
    width: '10px',
    height: '10px',
    borderRadius: 'var(--radius-full)',
    backgroundColor: '#fbbf24',
  },
  mockupCardTitle: {
    fontSize: '11px',
    fontWeight: 700,
    color: 'var(--text-muted)',
    letterSpacing: '1.5px',
    textTransform: 'uppercase',
    marginLeft: '6px',
  },
  mockupBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  mockupRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '13.5px',
    color: 'var(--text-primary)',
  },
  progressBarBg: {
    height: '6px',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 'var(--radius-full)',
    overflow: 'hidden',
  },
  progressBarFill: {
    width: '42%',
    height: '100%',
    background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
    borderRadius: 'var(--radius-full)',
  },
  mockupAlertBox: {
    backgroundColor: 'rgba(14, 165, 233, 0.08)',
    border: '1px solid rgba(14, 165, 233, 0.15)',
    padding: '10px 14px',
    borderRadius: 'var(--radius-md)',
    fontSize: '12px',
    color: '#38bdf8',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontWeight: 500,
  },
  footerBrandText: {
    fontSize: '12px',
    color: 'var(--text-muted)',
  },
  formPanel: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 24px',
    position: 'relative',
    background: 'radial-gradient(circle at 80% 80%, #0c0f1d 0%, #030712 90%)',
  },
  authCard: {
    width: '100%',
    maxWidth: '430px',
    backgroundColor: 'rgba(17, 24, 39, 0.6)',
    backdropFilter: 'blur(16px)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: 'var(--radius-lg)',
    padding: '36px 32px',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
    display: 'flex',
    flexDirection: 'column',
    transition: 'transform 0.15s ease',
  },
  mobileLogoHeader: {
    display: 'none',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '24px',
    justifyContent: 'center',
  },
  mobileBrandName: {
    fontFamily: 'var(--font-heading)',
    fontSize: '20px',
    fontWeight: 800,
    background: 'linear-gradient(135deg, #60a5fa 0%, #a78bfa 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  formTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '24px',
    fontWeight: 700,
    color: 'var(--text-primary)',
  },
  formSubtitle: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    marginTop: '6px',
    marginBottom: '24px',
  },
  tabs: {
    display: 'flex',
    backgroundColor: 'var(--bg-tertiary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '4px',
    marginBottom: '24px',
  },
  tabButton: {
    flex: 1,
    padding: '8px',
    border: 'none',
    background: 'none',
    fontWeight: 600,
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    fontSize: '13.5px',
    borderRadius: '4px',
    transition: 'all 0.2s',
  },
  activeTab: {
    backgroundColor: 'var(--color-purple)',
    color: '#ffffff',
    boxShadow: 'var(--shadow-glow)',
  },
  errorAlert: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    color: '#f87171',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    padding: '10px 14px',
    borderRadius: 'var(--radius-sm)',
    fontSize: '12.5px',
    fontWeight: 500,
    marginBottom: '20px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  successAlert: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    color: '#34d399',
    border: '1px solid rgba(16, 185, 129, 0.2)',
    padding: '10px 14px',
    borderRadius: 'var(--radius-sm)',
    fontSize: '12.5px',
    fontWeight: 500,
    marginBottom: '20px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  inputWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  inputIcon: {
    position: 'absolute',
    left: '12px',
    color: '#64748b',
    pointerEvents: 'none',
  },
  inputWithIcon: {
    paddingLeft: '38px',
  },
  eyeBtn: {
    position: 'absolute',
    right: '12px',
    background: 'none',
    border: 'none',
    color: '#64748b',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '13px',
    margin: '8px 0 16px 0',
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    cursor: 'pointer',
    color: 'var(--text-secondary)',
    fontWeight: 500,
  },
  checkbox: {
    accentColor: 'var(--color-purple)',
    width: '15px',
    height: '15px',
    cursor: 'pointer',
  },
  linkButton: {
    background: 'none',
    border: 'none',
    color: 'var(--color-blue)',
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: '13px',
  },
  submitBtn: {
    width: '100%',
    padding: '12px',
    fontSize: '15px',
    fontWeight: 600,
    marginTop: '8px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loaderRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  spinner: {
    width: '16px',
    height: '16px',
    border: '2px solid rgba(255, 255, 255, 0.3)',
    borderTopColor: '#ffffff',
    borderRadius: '50%',
    animation: 'spin 0.6s linear infinite',
  },
  backButton: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    fontWeight: 500,
    fontSize: '13.5px',
    marginTop: '16px',
    textAlign: 'center',
  },
  demoSection: {
    marginTop: '28px',
    borderTop: '1px dashed var(--border-color)',
    paddingTop: '20px',
  },
  demoHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    justifyContent: 'center',
    marginBottom: '10px',
  },
  demoTitle: {
    fontSize: '11px',
    fontWeight: 700,
    color: 'var(--text-muted)',
    letterSpacing: '1px',
  },
  demoGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '8px',
  },
  demoBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '4px',
    fontSize: '11px',
    padding: '8px 4px',
  },
  shakeAnimation: {
    animation: 'shake 0.4s ease-in-out',
  }
};

// CSS animations injection
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      20%, 60% { transform: translateX(-6px); }
      40%, 80% { transform: translateX(6px); }
    }
    @keyframes rotateBlob {
      0% { transform: rotate(0deg) scale(1); }
      50% { transform: rotate(180deg) scale(1.15); }
      100% { transform: rotate(360deg) scale(1); }
    }
    .auth-glass-card {
      background: rgba(17, 24, 39, 0.55) !important;
      backdrop-filter: blur(12px) !important;
      border: 1px solid rgba(255, 255, 255, 0.08) !important;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.4) !important;
    }
    [data-theme='light'] .auth-glass-card, .light .auth-glass-card {
      background: rgba(255, 255, 255, 0.65) !important;
      border: 1px solid rgba(15, 23, 42, 0.08) !important;
      box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.1) !important;
    }
    .auth-brand-panel div[style*="blob1"] {
      animation: rotateBlob 20s infinite alternate ease-in-out;
    }
    .auth-brand-panel div[style*="blob2"] {
      animation: rotateBlob 25s infinite alternate-reverse ease-in-out;
    }
    @media (max-width: 900px) {
      .auth-brand-panel {
        display: none !important;
      }
      div[style*="authContainer"] {
        grid-template-columns: 1fr !important;
      }
      .auth-glass-card div[style*="mobileLogoHeader"] {
        display: flex !important;
      }
    }
  `;
  document.head.appendChild(style);
}
