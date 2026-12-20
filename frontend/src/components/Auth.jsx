import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  RiArrowLeftLine,
  RiCheckboxCircleLine,
  RiErrorWarningLine,
  RiEyeLine,
  RiEyeOffLine,
  RiKey2Line,
  RiLockPasswordLine,
  RiMailLine,
  RiRadarLine,
  RiRefreshLine,
  RiShieldCheckLine,
  RiTeamLine,
  RiUserLine,
} from '@remixicon/react';
import { Button } from '@/components/base/buttons/button';
import { LinkButton } from '@/components/base/buttons/link-button';
import { Checkbox } from '@/components/base/checkbox/checkbox';
import { Input } from '@/components/base/input/input';
import { InputOtp } from '@/components/base/input-otp/input-otp';
import { Select, SelectItem } from '@/components/base/select/select';
import { SegmentedControl, SegmentedControlItem } from '@/components/base/segmented-control/segmented-control';
import { Chip } from '@/components/base/badges/chip';
import { toast } from '@/components/base/toast/toast';
import { ThemeToggle } from '@/components/application/theme/theme-toggle';
import { LogoIcon } from '@/components/LogoIcon';
import { useApp } from '@/context/AppContext';

export default function Auth() {
  const {
    login,
    register,
    verifyEmailOTP,
    resendVerificationOTP,
    requestPasswordReset,
    verifyPasswordResetCode,
    performPasswordReset,
  } = useApp();

  const [tab, setTab] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('Team Member');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [otpValue, setOtpValue] = useState('');
  const [verifiedResetCode, setVerifiedResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [resendCountdown, setResendCountdown] = useState(0);
  const countdownRef = useRef(null);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const clearMessages = () => {
    setError('');
    setSuccessMsg('');
  };

  const switchTab = useCallback((nextTab, { keepOtp = false } = {}) => {
    clearMessages();
    if (!keepOtp) setOtpValue('');
    setTab(nextTab);
  }, []);

  const startResendCountdown = useCallback((seconds = 60) => {
    setResendCountdown(seconds);
    if (countdownRef.current) clearInterval(countdownRef.current);
    if (seconds <= 0) return;
    countdownRef.current = setInterval(() => {
      setResendCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  useEffect(() => () => {
    if (countdownRef.current) clearInterval(countdownRef.current);
  }, []);

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    switchTab('login');
    toast.info('Demo credentials filled', { description: `Ready to sign in as ${demoEmail}` });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearMessages();

    if (tab === 'login') {
      if (!email || !password) {
        setError('Please enter both your email and password.');
        return;
      }
      setLoading(true);
      try {
        const res = await login(email, password);
        if (!res.success) {
          if (res.emailNotVerified) {
            startResendCountdown(0);
            switchTab('verify-email');
            setSuccessMsg('Your email is not verified yet. Enter the 6-digit code sent to your inbox.');
            return;
          }
          setError(res.message || 'Invalid credentials. Please try again.');
        } else {
          toast.success('Welcome back to DeadlineIQ');
        }
      } catch {
        setError('Could not connect to the backend server.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (tab === 'register') {
      if (!name || !email || !password) {
        setError('Please complete all required fields.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      setLoading(true);
      try {
        const res = await register(name, email, password, role);
        if (!res.success) {
          setError(res.message || 'Registration failed.');
        } else if (res.requiresEmailVerification) {
          startResendCountdown(60);
          switchTab('verify-email');
          setSuccessMsg(`A 6-digit code was sent to ${res.email || email}.`);
          toast.success('Verification code sent');
        } else {
          toast.success('Account created successfully');
        }
      } catch {
        setError('Could not connect to the backend server.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (tab === 'verify-email') {
      if (otpValue.length < 6) {
        setError('Please enter all 6 digits of the verification code.');
        return;
      }
      setLoading(true);
      try {
        const res = await verifyEmailOTP(email, otpValue);
        if (!res.success) {
          setError(res.message || 'Incorrect or expired verification code.');
          setOtpValue('');
        } else {
          switchTab('login');
          setSuccessMsg('Email verified successfully. You can now sign in.');
          toast.success('Email verified');
        }
      } catch {
        setError('Could not connect to server.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (tab === 'forgot') {
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError('Please enter a valid email address.');
        return;
      }
      setLoading(true);
      try {
        await requestPasswordReset(email);
        startResendCountdown(60);
        switchTab('forgot-otp');
        setSuccessMsg('If an account exists for that email, a 6-digit reset code has been sent.');
      } catch {
        setError('Could not connect to server.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (tab === 'forgot-otp') {
      if (otpValue.length < 6) {
        setError('Please enter all 6 digits of the reset code.');
        return;
      }
      setLoading(true);
      try {
        const res = await verifyPasswordResetCode(email, otpValue);
        if (!res.success) {
          setError(res.message || 'Incorrect or expired reset code.');
          setOtpValue('');
        } else {
          setVerifiedResetCode(otpValue);
          switchTab('reset-password', { keepOtp: true });
        }
      } catch {
        setError('Could not connect to server.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (tab === 'reset-password') {
      if (!newPassword || !confirmPassword) {
        setError('Please fill in both password fields.');
        return;
      }
      if (newPassword.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setLoading(true);
      try {
        const codeToUse = verifiedResetCode || otpValue;
        const res = await performPasswordReset(email, codeToUse, newPassword);
        if (!res.success) {
          setError(res.message || 'Password reset failed. Please start over.');
        } else {
          setVerifiedResetCode('');
          setNewPassword('');
          setConfirmPassword('');
          switchTab('reset-success');
          toast.success('Password updated');
        }
      } catch {
        setError('Could not connect to server.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleResend = async () => {
    if (resendCountdown > 0 || loading) return;
    clearMessages();
    setLoading(true);
    try {
      if (tab === 'verify-email') {
        const res = await resendVerificationOTP(email);
        if (res?.success) {
          startResendCountdown(60);
          setSuccessMsg('A new verification code has been sent.');
        } else {
          setError(res?.message || 'Could not resend verification code.');
        }
      } else {
        await requestPasswordReset(email);
        startResendCountdown(60);
        setSuccessMsg('A new reset code has been sent.');
      }
    } catch {
      setError('Could not reach server.');
    } finally {
      setLoading(false);
    }
  };

  const isAuthTabs = tab === 'login' || tab === 'register';

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background-full p-4 sm:p-6">
      {/* Top Bar */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-xl bg-status-blue-background">
            <LogoIcon size={20} className="text-status-blue-text" />
          </span>
          <span className="text-headline-semibold text-text-primary">DeadlineIQ</span>
        </div>
        <ThemeToggle collapsed />
      </div>

      <div className="grid w-full max-w-5xl items-center gap-8 lg:grid-cols-12">
        {/* Left Feature Highlights */}
        <div className="hidden flex-col gap-6 lg:col-span-6 lg:flex">
          <Chip variant="caption" color="blue" className="w-fit">
            AI Deadline Risk Intelligence
          </Chip>
          <div className="flex flex-col gap-2">
            <h1 className="text-display-4-semibold text-text-primary">
              Predict slippage before it hits the sprint.
            </h1>
            <p className="text-headline-regular text-text-secondary">
              Plan projects, coordinate engineering teams on a drag-and-drop board, and run live deadline risk simulations backed by TiDB Cloud.
            </p>
          </div>
          <div className="grid gap-3 pt-2">
            {[
              {
                icon: RiRadarLine,
                title: 'AI What-If Risk Simulator',
                desc: 'Test staffing, deadline, and bug-fix tradeoffs before committing.',
              },
              {
                icon: RiTeamLine,
                title: 'Real-Time Team Telemetry',
                desc: 'Track velocity, daily progress logs, and active workloads in one place.',
              },
              {
                icon: RiShieldCheckLine,
                title: 'Secure OTP & Role Access',
                desc: '6-digit email verification, password reset, and Admin / Manager / Member roles.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-2xl border border-separator-border bg-background-primary-default p-4"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-primary">
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-body-medium text-text-primary">{item.title}</p>
                    <p className="text-body-2-regular text-text-secondary">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="mx-auto w-full max-w-[440px] lg:col-span-6">
          <div className="flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-xs sm:p-7">
            {/* Header */}
            <div className="flex flex-col gap-1">
              <h2 className="text-title-2-medium text-text-primary">
                {tab === 'login' && 'Sign in to DeadlineIQ'}
                {tab === 'register' && 'Create your workspace account'}
                {tab === 'verify-email' && 'Verify your email'}
                {tab === 'forgot' && 'Reset your password'}
                {tab === 'forgot-otp' && 'Enter reset code'}
                {tab === 'reset-password' && 'Choose a new password'}
                {tab === 'reset-success' && 'Password updated'}
              </h2>
              <p className="text-body-regular text-text-secondary">
                {tab === 'login' && 'Enter your credentials to access your dashboard.'}
                {tab === 'register' && 'Get started with predictive project delivery.'}
                {tab === 'verify-email' && `Enter the 6-digit code sent to ${email}.`}
                {tab === 'forgot' && 'We will send a 6-digit verification code to your email.'}
                {tab === 'forgot-otp' && `Check ${email} for your 6-digit reset code.`}
                {tab === 'reset-password' && 'Must be at least 8 characters long.'}
                {tab === 'reset-success' && 'Your password has been changed successfully.'}
              </p>
            </div>

            {isAuthTabs && (
              <SegmentedControl
                aria-label="Authentication mode"
                selectedKeys={[tab]}
                onSelectionChange={(keys) => {
                  const next = [...keys][0];
                  if (next) switchTab(String(next));
                }}
                className="w-full"
              >
                <SegmentedControlItem id="login" className="flex-1 justify-center">
                  Sign in
                </SegmentedControlItem>
                <SegmentedControlItem id="register" className="flex-1 justify-center">
                  Create account
                </SegmentedControlItem>
              </SegmentedControl>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl bg-status-rose-background p-3 text-body-2-medium text-status-rose-text"
              >
                <RiErrorWarningLine className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-2xl bg-status-lime-background p-3 text-body-2-medium text-status-lime-text"
              >
                <RiCheckboxCircleLine className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{successMsg}</span>
              </div>
            )}

            {tab === 'reset-success' ? (
              <Button className="w-full" onClick={() => switchTab('login')}>
                Back to sign in
              </Button>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                {tab === 'register' && (
                  <Input
                    label="Full name"
                    placeholder="Alex Morgan"
                    leadingIcon={RiUserLine}
                    value={name}
                    onChange={setName}
                    isRequired
                  />
                )}

                {(tab === 'login' || tab === 'register' || tab === 'forgot') && (
                  <Input
                    label="Email address"
                    type="email"
                    placeholder="name@company.com"
                    leadingIcon={RiMailLine}
                    value={email}
                    onChange={setEmail}
                    isRequired
                  />
                )}

                {(tab === 'login' || tab === 'register') && (
                  <Input
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={tab === 'register' ? 'At least 8 characters' : 'Enter your password'}
                    leadingIcon={RiLockPasswordLine}
                    trailingAddon={
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="flex size-7 cursor-pointer items-center justify-center rounded-md text-foreground-icon-tertiary transition-colors hover:text-foreground-icon-primary"
                      >
                        {showPassword ? <RiEyeOffLine className="size-4" /> : <RiEyeLine className="size-4" />}
                      </button>
                    }
                    value={password}
                    onChange={setPassword}
                    isRequired
                  />
                )}

                {tab === 'register' && (
                  <Select
                    label="Role"
                    selectedKey={role}
                    onSelectionChange={(key) => setRole(String(key))}
                    className="w-full gap-1.5"
                    triggerClassName="w-full"
                    popoverClassName="w-(--trigger-width)"
                  >
                    <SelectItem id="Team Member" textValue="Team Member">Team Member</SelectItem>
                    <SelectItem id="Project Manager" textValue="Project Manager">Project Manager</SelectItem>
                    <SelectItem id="Admin" textValue="Admin">Admin</SelectItem>
                  </Select>
                )}

                {(tab === 'verify-email' || tab === 'forgot-otp') && (
                  <div className="flex flex-col items-center gap-3 py-2">
                    <InputOtp
                      length={6}
                      groupEvery={3}
                      value={otpValue}
                      onChange={setOtpValue}
                      isInvalid={Boolean(error)}
                      aria-label="6-digit verification code"
                    />
                    <div className="flex items-center gap-2 text-body-2-regular text-text-tertiary">
                      <span>Didn&apos;t receive a code?</span>
                      <LinkButton
                        variant="primary"
                        size="small"
                        onClick={handleResend}
                        isDisabled={resendCountdown > 0 || loading}
                        leadingIcon={RiRefreshLine}
                      >
                        {resendCountdown > 0 ? `Resend in ${resendCountdown}s` : 'Resend code'}
                      </LinkButton>
                    </div>
                  </div>
                )}

                {tab === 'reset-password' && (
                  <>
                    <Input
                      label="New password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Minimum 8 characters"
                      leadingIcon={RiKey2Line}
                      value={newPassword}
                      onChange={setNewPassword}
                      isRequired
                    />
                    <Input
                      label="Confirm new password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Repeat new password"
                      leadingIcon={RiLockPasswordLine}
                      value={confirmPassword}
                      onChange={setConfirmPassword}
                      isRequired
                    />
                  </>
                )}

                {tab === 'login' && (
                  <div className="flex items-center justify-between gap-2">
                    <Checkbox isSelected={rememberMe} onChange={setRememberMe}>
                      Remember me
                    </Checkbox>
                    <LinkButton
                      variant="primary"
                      size="small"
                      onClick={() => switchTab('forgot')}
                    >
                      Forgot password?
                    </LinkButton>
                  </div>
                )}

                <Button type="submit" disabled={loading} className="w-full">
                  {loading && 'Please wait...'}
                  {!loading && tab === 'login' && 'Sign in'}
                  {!loading && tab === 'register' && 'Create account'}
                  {!loading && tab === 'verify-email' && 'Verify email'}
                  {!loading && tab === 'forgot' && 'Send reset code'}
                  {!loading && tab === 'forgot-otp' && 'Verify reset code'}
                  {!loading && tab === 'reset-password' && 'Update password'}
                </Button>

                {!isAuthTabs && (
                  <Button
                    variant="ghost"
                    leadingIcon={RiArrowLeftLine}
                    onClick={() => switchTab('login')}
                    className="w-full"
                  >
                    Back to sign in
                  </Button>
                )}
              </form>
            )}

            {/* Quick Demo Account Pills */}
            {tab === 'login' && (
              <div className="flex flex-col gap-2 border-t border-separator-border pt-4">
                <p className="text-caption-2-semibold uppercase tracking-wide text-text-tertiary">
                  Quick demo accounts
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => fillDemo('admin@deadlineiq.com', 'admin123')}
                  >
                    Admin
                  </Button>
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => fillDemo('pm@deadlineiq.com', 'pm123456')}
                  >
                    Manager
                  </Button>
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => fillDemo('dev@deadlineiq.com', 'dev12345')}
                  >
                    Developer
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
