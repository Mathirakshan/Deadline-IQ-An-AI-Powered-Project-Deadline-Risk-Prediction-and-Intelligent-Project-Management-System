import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Lock, 
  Mail, 
  User as UserIcon, 
  Shield, 
  Zap, 
  Eye, 
  EyeOff, 
  ChevronRight, 
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  KeyRound,
  ArrowLeft,
} from 'lucide-react';
import { LogoIcon } from './LogoIcon';

export default function Auth() {
  const { 
    login, register, theme,
    verifyEmailOTP, resendVerificationOTP,
    requestPasswordReset, verifyPasswordResetCode, performPasswordReset,
  } = useApp();

  // Tab state: 'login' | 'register' | 'verify-email' | 'forgot' | 'forgot-otp' | 'reset-password' | 'reset-success'
  const [tab, setTab] = useState('login');

  // Shared fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('Team Member');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // OTP input (6 separate digit boxes)
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const otpRefs = useRef([]);

  // Password reset fields
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Countdown timer for OTP resend cooldown
  const [resendCountdown, setResendCountdown] = useState(0);
  const countdownRef = useRef(null);

  // Validation and animations
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [shake, setShake] = useState(false);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const clearMessages = () => { setError(''); setSuccessMsg(''); };

  const switchTab = useCallback((newTab) => {
    clearMessages();
    setOtpDigits(['', '', '', '', '', '']);
    setTab(newTab);
  }, []);

  /** Starts a countdown timer for the resend button */
  const startResendCountdown = useCallback((seconds = 60) => {
    setResendCountdown(seconds);
    if (countdownRef.current) clearInterval(countdownRef.current);
    if (seconds <= 0) return;
    countdownRef.current = setInterval(() => {
      setResendCountdown(prev => {
        if (prev <= 1) { clearInterval(countdownRef.current); return 0; }
        return prev - 1;
      });
    }, 1000);
  }, []);

  useEffect(() => () => { if (countdownRef.current) clearInterval(countdownRef.current); }, []);

  /** OTP digit input handler — auto-advance to next box on input */
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return; // digits only
    const digits = [...otpDigits];
    digits[index] = value.slice(-1);
    setOtpDigits(digits);
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtpDigits(pasted.split(''));
      otpRefs.current[5]?.focus();
    }
  };

  const getOtpCode = () => otpDigits.join('');

  // ─── FORM SUBMIT HANDLER ───────────────────────────────────────────────────
  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    clearMessages();

    // LOGIN
    if (tab === 'login') {
      if (!email || !password) { setError('Please fill in all fields.'); triggerShake(); return; }
      setLoading(true);
      try {
        const res = await login(email, password);
        if (!res.success) {
          if (res.emailNotVerified) {
            setLoading(false);
            startResendCountdown(0);
            switchTab('verify-email');
            setSuccessMsg('Your email is not yet verified. A verification code was sent to your inbox.');
            return;
          }
          setError(res.message || 'Login failed. Please check your credentials.');
          triggerShake();
        }
      } catch {
        setError('Could not connect to the authentication server.');
        triggerShake();
      } finally {
        setLoading(false);
      }

    // REGISTER
    } else if (tab === 'register') {
      if (!name || !email || !password) { setError('Please fill in all fields.'); triggerShake(); return; }
      if (password.length < 8) { setError('Password must be at least 8 characters long.'); triggerShake(); return; }
      setLoading(true);
      try {
        const res = await register(name, email, password, role);
        if (!res.success) {
          setError(res.message);
          triggerShake();
        } else if (res.requiresEmailVerification) {
          startResendCountdown(60);
          switchTab('verify-email');
          setSuccessMsg(`A 6-digit code was sent to ${res.email || email}. Enter it below to activate your account.`);
        }
      } catch {
        setError('Could not connect to the authentication server.');
        triggerShake();
      } finally {
        setLoading(false);
      }

    // VERIFY EMAIL
    } else if (tab === 'verify-email') {
      const code = getOtpCode();
      if (code.length < 6) { setError('Please enter all 6 digits of the verification code.'); triggerShake(); return; }
      setLoading(true);
      try {
        const res = await verifyEmailOTP(email, code);
        if (!res.success) {
          setError(res.message || 'Incorrect or expired code.');
          triggerShake();
          setOtpDigits(['', '', '', '', '', '']);
          otpRefs.current[0]?.focus();
        } else {
          clearMessages();
          switchTab('login');
          setSuccessMsg('✓ Email verified successfully! You can now sign in.');
        }
      } catch {
        setError('Could not connect to server.');
        triggerShake();
      } finally {
        setLoading(false);
      }

    // FORGOT PASSWORD — Step 1: Enter email
    } else if (tab === 'forgot') {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!email || !emailRegex.test(email)) { setError('Please enter a valid email address.'); triggerShake(); return; }
      setLoading(true);
      try {
        await requestPasswordReset(email);
        startResendCountdown(60);
        switchTab('forgot-otp');
        setSuccessMsg('If an account exists for this email, a reset code has been sent. Check your inbox.');
      } catch {
        setError('Could not connect to server.');
        triggerShake();
      } finally {
        setLoading(false);
      }

    // FORGOT PASSWORD — Step 2: Enter OTP
    } else if (tab === 'forgot-otp') {
      const code = getOtpCode();
      if (code.length < 6) { setError('Please enter all 6 digits of the reset code.'); triggerShake(); return; }
      setLoading(true);
      try {
        const res = await verifyPasswordResetCode(email, code);
        if (!res.success) {
          setError(res.message || 'Incorrect or expired reset code.');
          triggerShake();
          setOtpDigits(['', '', '', '', '', '']);
          otpRefs.current[0]?.focus();
        } else {
          switchTab('reset-password');
          clearMessages();
        }
      } catch {
        setError('Could not connect to server.');
        triggerShake();
      } finally {
        setLoading(false);
      }

    // RESET PASSWORD — Step 3: New password
    } else if (tab === 'reset-password') {
      if (!newPassword || !confirmPassword) { setError('Please fill in both password fields.'); triggerShake(); return; }
      if (newPassword.length < 8) { setError('Password must be at least 8 characters long.'); triggerShake(); return; }
      if (newPassword !== confirmPassword) { setError('Passwords do not match.'); triggerShake(); return; }
      const code = getOtpCode();
      setLoading(true);
      try {
        const res = await performPasswordReset(email, code, newPassword);
        if (!res.success) {
          setError(res.message || 'Password reset failed. Please start over.');
          triggerShake();
        } else {
          switchTab('reset-success');
        }
      } catch {
        setError('Could not connect to server.');
        triggerShake();
      } finally {
        setLoading(false);
      }
    }
  }, [tab, email, password, name, role, newPassword, confirmPassword, otpDigits, login, register, verifyEmailOTP, requestPasswordReset, verifyPasswordResetCode, performPasswordReset, startResendCountdown, switchTab]);

  // Resend OTP handler
  const handleResend = useCallback(async () => {
    if (resendCountdown > 0 || loading) return;
    clearMessages();
    setLoading(true);
    try {
      if (tab === 'verify-email') {
        await resendVerificationOTP(email);
        setSuccessMsg('A new verification code has been sent to your email.');
      } else if (tab === 'forgot-otp') {
        await requestPasswordReset(email);
        setSuccessMsg('A new reset code has been sent to your email.');
      }
      setOtpDigits(['', '', '', '', '', '']);
      startResendCountdown(60);
    } catch {
      setError('Could not resend code. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [tab, email, resendCountdown, loading, resendVerificationOTP, requestPasswordReset, startResendCountdown]);

  // ─── PAGE TITLES & SUBTITLES ──────────────────────────────────────────────
  const getTitle = () => {
    switch(tab) {
      case 'login': return 'Sign in to workspace';
      case 'register': return 'Create your account';
      case 'verify-email': return 'Verify Your Email';
      case 'forgot': return 'Forgot Password';
      case 'forgot-otp': return 'Enter Reset Code';
      case 'reset-password': return 'Create New Password';
      case 'reset-success': return 'Password Reset!';
      default: return '';
    }
  };

  const getSubtitle = () => {
    switch(tab) {
      case 'login': return 'Enter your credentials to access planning grids.';
      case 'register': return 'Get started with a free team account.';
      case 'verify-email': return `We sent a 6-digit code to ${email || 'your email'}.`;
      case 'forgot': return 'Enter your email to receive a secure reset code.';
      case 'forgot-otp': return `Enter the 6-digit code sent to ${email || 'your email'}.`;
      case 'reset-password': return 'Choose a strong new password for your account.';
      case 'reset-success': return 'Your password has been updated successfully.';
      default: return '';
    }
  };

  const isOtpScreen = tab === 'verify-email' || tab === 'forgot-otp';

  return (
    <div style={styles.authContainer}>
      {/* LEFT PANEL: Brand illustration */}
      <div style={styles.brandPanel} className="auth-brand-panel">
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

      {/* RIGHT PANEL: Auth forms */}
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
          {/* Mobile logo */}
          <div style={styles.mobileLogoHeader}>
            <LogoIcon size={28} />
            <span style={styles.mobileBrandName}>DeadlineIQ</span>
          </div>

          {/* Avatar icon */}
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
              {isOtpScreen ? (
                <KeyRound size={36} style={{ color: 'var(--color-purple)' }} />
              ) : tab === 'reset-success' ? (
                <CheckCircle2 size={36} style={{ color: '#10b981' }} />
              ) : (
                <UserIcon size={36} style={{ color: 'var(--text-muted)' }} />
              )}
            </div>
          </div>

          <h3 style={styles.formTitle}>{getTitle()}</h3>
          <p style={styles.formSubtitle}>{getSubtitle()}</p>

          {/* Login / Register Tab Selector */}
          {(tab === 'login' || tab === 'register') && (
            <div style={styles.tabs}>
              <button 
                type="button" 
                id="auth-tab-login"
                style={{...styles.tabButton, ...(tab === 'login' ? styles.activeTab : {})}}
                onClick={() => { switchTab('login'); }}
              >
                Log In
              </button>
              <button 
                type="button"
                id="auth-tab-register"
                style={{...styles.tabButton, ...(tab === 'register' ? styles.activeTab : {})}}
                onClick={() => { switchTab('register'); }}
              >
                Register
              </button>
            </div>
          )}

          {/* Error / Success Alerts */}
          {error && (
            <div style={styles.errorAlert}>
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

          {/* ── FORM ──────────────────────────────────────────────────────── */}
          <form onSubmit={handleSubmit} style={styles.form}>

            {/* ── REGISTER FIELDS ── */}
            {tab === 'register' && (
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <div style={styles.inputWrapper}>
                  <UserIcon size={16} style={styles.inputIcon} />
                  <input
                    id="register-name"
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

            {/* ── EMAIL FIELD (login, register, forgot) ── */}
            {(tab === 'login' || tab === 'register' || tab === 'forgot') && (
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <div style={styles.inputWrapper}>
                  <Mail size={16} style={styles.inputIcon} />
                  <input
                    id={`auth-email-${tab}`}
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
            )}

            {/* ── PASSWORD FIELD (login, register) ── */}
            {(tab === 'login' || tab === 'register') && (
              <div className="form-group">
                <label className="form-label">Password</label>
                <div style={styles.inputWrapper}>
                  <Lock size={16} style={styles.inputIcon} />
                  <input
                    id={`auth-password-${tab}`}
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

            {/* ── ROLE SELECTOR (register) ── */}
            {tab === 'register' && (
              <div className="form-group">
                <label className="form-label">Default Workspace Role</label>
                <div style={styles.inputWrapper}>
                  <Shield size={16} style={styles.inputIcon} />
                  <select
                    id="register-role"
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

            {/* ── REMEMBER ME + FORGOT PASSWORD (login) ── */}
            {tab === 'login' && (
              <div style={styles.row}>
                <label style={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    id="login-remember-me"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                    style={styles.checkbox}
                  />
                  Remember Me
                </label>
                <button
                  type="button"
                  id="login-forgot-btn"
                  style={styles.linkButton}
                  onClick={() => { switchTab('forgot'); }}
                >
                  Forgot Password?
                </button>
              </div>
            )}

            {/* ── OTP DIGIT BOXES (verify-email, forgot-otp) ── */}
            {isOtpScreen && (
              <div style={styles.otpSection}>
                <label style={{ ...styles.formLabel, display: 'block', marginBottom: '12px' }}>
                  {tab === 'verify-email' ? 'Verification Code' : 'Reset Code'}
                </label>
                <div style={styles.otpRow} onPaste={handleOtpPaste}>
                  {otpDigits.map((digit, i) => (
                    <input
                      key={i}
                      id={`otp-digit-${i}`}
                      ref={el => otpRefs.current[i] = el}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={e => handleOtpChange(i, e.target.value)}
                      onKeyDown={e => handleOtpKeyDown(i, e)}
                      style={{
                        ...styles.otpBox,
                        borderColor: digit ? 'var(--color-purple)' : 'var(--border-color)',
                        boxShadow: digit ? '0 0 0 2px rgba(139, 92, 246, 0.15)' : 'none',
                      }}
                      autoComplete="one-time-code"
                    />
                  ))}
                </div>

                {/* Resend code row */}
                <div style={styles.resendRow}>
                  {resendCountdown > 0 ? (
                    <span style={styles.countdownText}>
                      Resend code in {resendCountdown}s
                    </span>
                  ) : (
                    <button
                      type="button"
                      id="otp-resend-btn"
                      style={styles.resendBtn}
                      onClick={handleResend}
                      disabled={loading}
                    >
                      <RefreshCw size={13} style={{ marginRight: '5px' }} />
                      Resend Code
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* ── NEW PASSWORD FIELDS (reset-password) ── */}
            {tab === 'reset-password' && (
              <>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <div style={styles.inputWrapper}>
                    <Lock size={16} style={styles.inputIcon} />
                    <input
                      id="reset-new-password"
                      type={showPassword ? 'text' : 'password'}
                      className="form-input"
                      placeholder="At least 8 characters"
                      style={{...styles.inputWithIcon, paddingRight: '40px'}}
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      required
                    />
                    <button type="button" style={styles.eyeBtn} onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm Password</label>
                  <div style={styles.inputWrapper}>
                    <Lock size={16} style={styles.inputIcon} />
                    <input
                      id="reset-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      className="form-input"
                      placeholder="Repeat your new password"
                      style={{...styles.inputWithIcon, paddingRight: '40px'}}
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      required
                    />
                    <button type="button" style={styles.eyeBtn} onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* ── RESET SUCCESS SCREEN ── */}
            {tab === 'reset-success' && (
              <div style={styles.successCard}>
                <CheckCircle2 size={48} style={{ color: '#10b981', marginBottom: '12px' }} />
                <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: 0 }}>
                  Your password has been reset successfully. You can now log in with your new password.
                </p>
              </div>
            )}

            {/* ── SUBMIT BUTTON ── */}
            {tab !== 'reset-success' && (
              <button
                type="submit"
                id={`auth-submit-${tab}`}
                className="btn btn-primary"
                style={styles.submitBtn}
                disabled={loading}
              >
                {loading ? (
                  <div style={styles.loaderRow}>
                    <div style={styles.spinner} />
                    <span>Processing...</span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>
                      {tab === 'login' && 'Sign In'}
                      {tab === 'register' && 'Create Account'}
                      {tab === 'verify-email' && 'Verify Email'}
                      {tab === 'forgot' && 'Send Reset Code'}
                      {tab === 'forgot-otp' && 'Verify Code'}
                      {tab === 'reset-password' && 'Reset Password'}
                    </span>
                    <ChevronRight size={16} />
                  </div>
                )}
              </button>
            )}

            {/* ── BACK / NAVIGATION BUTTONS ── */}
            {tab === 'reset-success' && (
              <button
                type="button"
                id="reset-success-login-btn"
                className="btn btn-primary"
                style={styles.submitBtn}
                onClick={() => {
                  switchTab('login');
                  setNewPassword('');
                  setConfirmPassword('');
                }}
              >
                Back to Sign In
              </button>
            )}

            {(tab === 'forgot' || tab === 'forgot-otp' || tab === 'reset-password') && (
              <button
                type="button"
                id="auth-back-btn"
                style={styles.backButton}
                onClick={() => {
                  if (tab === 'forgot') switchTab('login');
                  else if (tab === 'forgot-otp') switchTab('forgot');
                  else if (tab === 'reset-password') switchTab('forgot-otp');
                }}
              >
                <ArrowLeft size={13} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                {tab === 'forgot' ? 'Back to Sign In' : 'Go Back'}
              </button>
            )}

            {tab === 'verify-email' && (
              <button
                type="button"
                id="verify-email-back-btn"
                style={styles.backButton}
                onClick={() => switchTab('login')}
              >
                <ArrowLeft size={13} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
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
  formLabel: {
    fontSize: '13px',
    fontWeight: 600,
    color: 'var(--text-secondary)',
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
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  // OTP-specific styles
  otpSection: {
    marginBottom: '8px',
  },
  otpRow: {
    display: 'flex',
    gap: '10px',
    justifyContent: 'center',
    margin: '0 0 12px 0',
  },
  otpBox: {
    width: '48px',
    height: '56px',
    textAlign: 'center',
    fontSize: '22px',
    fontWeight: 700,
    fontFamily: 'var(--font-mono, monospace)',
    backgroundColor: 'var(--bg-tertiary)',
    border: '2px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)',
    outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s',
    caretColor: 'transparent',
  },
  resendRow: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: '6px',
  },
  resendBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--color-blue)',
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: '13px',
    display: 'flex',
    alignItems: 'center',
  },
  countdownText: {
    fontSize: '13px',
    color: 'var(--text-muted)',
  },
  successCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    padding: '20px 0',
    gap: '8px',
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
    input[id^="otp-digit-"] {
      appearance: textfield;
      -moz-appearance: textfield;
    }
    input[id^="otp-digit-"]::-webkit-inner-spin-button,
    input[id^="otp-digit-"]::-webkit-outer-spin-button {
      appearance: none;
      -webkit-appearance: none;
    }
    input[id^="otp-digit-"]:focus {
      border-color: var(--color-purple) !important;
      box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.2) !important;
      outline: none;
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
