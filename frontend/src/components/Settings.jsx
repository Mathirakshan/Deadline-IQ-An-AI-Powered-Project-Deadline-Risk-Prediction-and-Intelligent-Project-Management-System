import React, { useState } from 'react';
import {
  RiCheckLine,
  RiLockPasswordLine,
  RiNotification3Line,
  RiPaletteLine,
  RiSave3Line,
  RiUserLine,
} from '@remixicon/react';
import { Avatar } from '@/components/base/avatar/avatar';
import { Button } from '@/components/base/buttons/button';
import { Input } from '@/components/base/input/input';
import { SegmentedControl, SegmentedControlItem } from '@/components/base/segmented-control/segmented-control';
import { Select, SelectItem } from '@/components/base/select/select';
import { SwitchCard } from '@/components/base/switch/switch-card';
import { toast } from '@/components/base/toast/toast';
import { ThemeToggle } from '@/components/application/theme/theme-toggle';
import { useApp } from '@/context/AppContext';
import { ACCENT_PRESETS, applyAccentPreset, getSavedAccentPreset } from '@/utils/accent';
import { cx } from '@/utils/cx';
import { getInitials } from '@/utils/formatters';

export default function Settings() {
  const {
    currentUser,
    updateUser,
    changePassword,
    preferences,
    updatePreferences,
    alerts,
    updateAlerts,
  } = useApp();

  const [activeTab, setActiveTab] = useState('profile');

  // Profile fields
  const [name, setName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [department, setDepartment] = useState(currentUser?.department || '');
  const [skills, setSkills] = useState(
    Array.isArray(currentUser?.skills) ? currentUser.skills.join(', ') : currentUser?.skills || '',
  );
  const [savingProfile, setSavingProfile] = useState(false);

  // Appearance fields
  const [accentPreset, setAccentPreset] = useState(() => getSavedAccentPreset());

  // Security fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateUser(currentUser.id, {
        name,
        email,
        phone,
        department,
        skills: skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      toast.success('Profile updated');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAccentSelect = (presetId) => {
    setAccentPreset(presetId);
    applyAccentPreset(presetId);
    toast.success('Accent theme updated');
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      toast.error('Please fill in all password fields');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await changePassword(currentPassword, newPassword);
      if (res?.success) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        toast.success('Password changed successfully');
      } else {
        toast.error(res?.message || 'Failed to change password');
      }
    } catch {
      toast.error('Could not update password');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          aria-label="Settings section"
          selectedKeys={[activeTab]}
          onSelectionChange={(keys) => {
            const next = [...keys][0];
            if (next) setActiveTab(String(next));
          }}
        >
          <SegmentedControlItem id="profile">
            <span className="inline-flex items-center gap-1.5">
              <RiUserLine className="size-4" aria-hidden />
              Profile
            </span>
          </SegmentedControlItem>
          <SegmentedControlItem id="appearance">
            <span className="inline-flex items-center gap-1.5">
              <RiPaletteLine className="size-4" aria-hidden />
              Appearance
            </span>
          </SegmentedControlItem>
          <SegmentedControlItem id="notifications">
            <span className="inline-flex items-center gap-1.5">
              <RiNotification3Line className="size-4" aria-hidden />
              Alerts
            </span>
          </SegmentedControlItem>
          <SegmentedControlItem id="security">
            <span className="inline-flex items-center gap-1.5">
              <RiLockPasswordLine className="size-4" aria-hidden />
              Security
            </span>
          </SegmentedControlItem>
        </SegmentedControl>
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="flex max-w-2xl flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-xs"
        >
          <div className="flex items-center gap-4">
            <Avatar
              size="lg"
              color="blue"
              src={currentUser?.avatar}
              alt={currentUser?.name}
              initials={getInitials(currentUser?.name)}
              className="size-16"
            />
            <div>
              <h3 className="text-title-3-semibold text-text-primary">{currentUser?.name}</h3>
              <p className="text-body-2-regular text-text-secondary">
                {currentUser?.role} • {currentUser?.email}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Full name" value={name} onChange={setName} isRequired />
            <Input label="Email address" type="email" value={email} onChange={setEmail} isRequired />
            <Input label="Phone" value={phone} onChange={setPhone} />
            <Input label="Department" value={department} onChange={setDepartment} />
          </div>

          <Input
            label="Skills (comma-separated)"
            value={skills}
            onChange={setSkills}
            placeholder="React, Node.js, TiDB, Risk Analysis"
          />

          <div className="flex justify-end">
            <Button type="submit" leadingIcon={RiSave3Line} disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save profile'}
            </Button>
          </div>
        </form>
      )}

      {/* Appearance Tab */}
      {activeTab === 'appearance' && (
        <div className="flex max-w-2xl flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-xs">
          <div>
            <h3 className="text-title-3-semibold text-text-primary">Theme & Accent</h3>
            <p className="text-body-2-regular text-text-secondary">
              BoardUI semantic tokens flip automatically between light and dark mode.
            </p>
          </div>

          <div className="rounded-2xl border border-separator-border bg-background-secondary-default p-2">
            <ThemeToggle />
          </div>

          {/* Runtime OKLCH Accent Color Switcher */}
          <div className="flex flex-col gap-2.5">
            <p className="text-body-2-medium text-text-primary">Brand accent ramp</p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {ACCENT_PRESETS.map((preset) => {
                const selected = accentPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleAccentSelect(preset.id)}
                    className={cx(
                      'flex cursor-pointer flex-col items-center gap-2 rounded-2xl border p-3 transition-colors duration-150',
                      selected
                        ? 'border-border-focus-ring bg-background-secondary-default'
                        : 'border-separator-border bg-background-primary-default hover:bg-background-secondary-hover',
                    )}
                  >
                    <span
                      className="flex size-8 items-center justify-center rounded-full"
                      style={{ backgroundColor: preset.swatch }}
                    >
                      {selected && <RiCheckLine className="size-4 text-text-white" aria-hidden />}
                    </span>
                    <span className="text-caption-1-medium text-text-primary">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Currency display"
              selectedKey={preferences?.currency || 'USD'}
              onSelectionChange={(key) => {
                updatePreferences({ currency: String(key) });
                toast.success('Currency updated');
              }}
              className="w-full gap-1.5"
              triggerClassName="w-full"
              popoverClassName="w-(--trigger-width)"
            >
              <SelectItem id="USD" textValue="USD ($)">USD ($)</SelectItem>
              <SelectItem id="EUR" textValue="EUR (€)">EUR (€)</SelectItem>
              <SelectItem id="GBP" textValue="GBP (£)">GBP (£)</SelectItem>
              <SelectItem id="INR" textValue="INR (₹)">INR (₹)</SelectItem>
            </Select>

            <Select
              label="Time zone"
              selectedKey={preferences?.timeZone || 'UTC'}
              onSelectionChange={(key) => updatePreferences({ timeZone: String(key) })}
              className="w-full gap-1.5"
              triggerClassName="w-full"
              popoverClassName="w-(--trigger-width)"
            >
              <SelectItem id="UTC" textValue="UTC">UTC</SelectItem>
              <SelectItem id="America/New_York" textValue="America/New_York">Eastern Time (ET)</SelectItem>
              <SelectItem id="Europe/London" textValue="Europe/London">London (GMT)</SelectItem>
              <SelectItem id="Asia/Kolkata" textValue="Asia/Kolkata">India (IST)</SelectItem>
            </Select>
          </div>

          <SwitchCard
            title="Compact layout density"
            description="Reduce table cell padding and page margins to fit more data on screen."
            isSelected={Boolean(preferences?.compactMode)}
            onChange={(checked) => updatePreferences({ compactMode: checked })}
          />

          <SwitchCard
            title="Interface animations"
            description="Enable BoardUI transitions, blur-in menus, and progress sweeps."
            isSelected={preferences?.animations !== false}
            onChange={(checked) => updatePreferences({ animations: checked })}
          />
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="flex max-w-2xl flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-xs">
          <div className="mb-1">
            <h3 className="text-title-3-semibold text-text-primary">Alert Preferences</h3>
            <p className="text-body-2-regular text-text-secondary">
              Choose which deadline, defect, and report alerts you receive.
            </p>
          </div>
          {[
            { key: 'deadlineAlerts', title: 'Deadline risk alerts', desc: 'Notify when any active project enters medium or high risk.' },
            { key: 'bugAlerts', title: 'Critical bug notifications', desc: 'Alert immediately when critical severity defects are opened.' },
            { key: 'emailAlerts', title: 'Email digest notifications', desc: 'Receive summary alerts via your verified email address.' },
            { key: 'weeklyReports', title: 'Weekly portfolio snapshots', desc: 'Compile weekly delivery health reports automatically.' },
            { key: 'monthlyReports', title: 'Monthly executive summary', desc: 'High-level trend report across all clients and budgets.' },
          ].map((item) => (
            <SwitchCard
              key={item.key}
              title={item.title}
              description={item.desc}
              isSelected={alerts?.[item.key] !== false}
              onChange={(checked) => {
                updateAlerts({ [item.key]: checked });
                toast.success('Alert preference saved');
              }}
            />
          ))}
        </div>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <form
          onSubmit={handleSavePassword}
          className="flex max-w-xl flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-xs"
        >
          <div>
            <h3 className="text-title-3-semibold text-text-primary">Change Password</h3>
            <p className="text-body-2-regular text-text-secondary">
              Use a strong password of at least 8 characters.
            </p>
          </div>
          <Input
            label="Current password"
            type="password"
            value={currentPassword}
            onChange={setCurrentPassword}
            isRequired
          />
          <Input
            label="New password"
            type="password"
            value={newPassword}
            onChange={setNewPassword}
            isRequired
          />
          <Input
            label="Confirm new password"
            type="password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            isRequired
          />
          <div className="flex justify-end pt-1">
            <Button type="submit" leadingIcon={RiLockPasswordLine} disabled={savingPassword}>
              {savingPassword ? 'Updating...' : 'Update password'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
