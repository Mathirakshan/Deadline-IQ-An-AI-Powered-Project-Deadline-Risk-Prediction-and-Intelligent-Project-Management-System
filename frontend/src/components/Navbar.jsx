import React, { useMemo, useState } from 'react';
import {
  RiAlertLine,
  RiArrowLeftLine,
  RiArrowRightLine,
  RiBriefcaseLine,
  RiBugLine,
  RiCheckboxCircleLine,
  RiLogoutBoxRLine,
  RiMenuLine,
  RiNotification3Line,
  RiSearchLine,
  RiSettings3Line,
  RiShieldUserLine,
  RiUserLine,
} from '@remixicon/react';
import { Avatar } from '@/components/base/avatar/avatar';
import { Chip } from '@/components/base/badges/chip';
import { Counter } from '@/components/base/badges/counter';
import { Button } from '@/components/base/buttons/button';
import { Kbd } from '@/components/base/kbd/kbd';
import { Popover, PopoverHeader, PopoverTrigger } from '@/components/base/popover/popover';
import { SegmentedControl, SegmentedControlItem } from '@/components/base/segmented-control/segmented-control';
import { toast } from '@/components/base/toast/toast';
import { useApp } from '@/context/AppContext';
import { cx } from '@/utils/cx';
import { getInitials } from '@/utils/formatters';

const PAGE_META = {
  dashboard: { title: 'Overview', subtitle: 'Real-time portfolio velocity and deadline risk telemetry' },
  projects: { title: 'Projects', subtitle: 'Track milestones, budgets, and delivery health across clients' },
  tasks: { title: 'Tasks Board', subtitle: 'Drag tasks across columns or open any card for full details' },
  teams: { title: 'Team Directory', subtitle: 'Monitor workload distribution, skills, and contributor output' },
  risk: { title: 'Risk Engine', subtitle: 'Simulate delivery scenarios and persist AI risk predictions' },
  reports: { title: 'Reports', subtitle: 'Executive summaries, CSV exports, and print-ready snapshots' },
  settings: { title: 'Settings', subtitle: 'Manage profile, appearance, security, and alert rules' },
};

export default function Navbar({ setSidebarOpen, currentPage, setCurrentPage, onOpenCommandPalette }) {
  const {
    currentUser,
    notifications,
    markAllNotificationsRead,
    users,
    logout,
    goBack,
    goForward,
    canGoBack,
    canGoForward,
  } = useApp();

  const [notifFilter, setNotifFilter] = useState('all');

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const visibleNotifications = useMemo(() => {
    if (notifFilter === 'unread') {
      return notifications.filter((n) => !n.read);
    }
    return notifications;
  }, [notifications, notifFilter]);

  const meta = PAGE_META[currentPage] || PAGE_META.dashboard;

  const handleMarkRead = () => {
    markAllNotificationsRead();
    toast.success('All notifications marked as read');
  };

  const handleDemoRoleSwitch = (roleName) => {
    const targetUser = users.find((u) => u.role === roleName);
    if (!targetUser) {
      toast.error(`No user found with role ${roleName}`);
      return;
    }
    localStorage.setItem('pt_current_user', JSON.stringify(targetUser));
    toast.info(`Switching view to ${roleName}`);
    window.location.reload();
  };

  const renderNotifIcon = (type) => {
    if (type === 'Risk Alert') {
      return (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-status-rose-background text-status-rose-text">
          <RiAlertLine className="size-4" aria-hidden />
        </span>
      );
    }
    if (type === 'Bug Alert') {
      return (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-status-yellow-background text-status-yellow-text">
          <RiBugLine className="size-4" aria-hidden />
        </span>
      );
    }
    return (
      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-status-lime-background text-status-lime-text">
        <RiCheckboxCircleLine className="size-4" aria-hidden />
      </span>
    );
  };

  return (
    <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-separator-border bg-background-full/90 px-4 backdrop-blur-md sm:px-6">
      {/* Left: Mobile Menu + History Controls + Title */}
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="secondary"
          size="small"
          iconOnly
          leadingIcon={RiMenuLine}
          aria-label="Open navigation menu"
          onClick={() => setSidebarOpen((prev) => !prev)}
          className="lg:hidden"
        />

        <div className="hidden items-center rounded-2lg border border-border-button-default bg-background-primary-default p-0.5 shadow-2xs sm:flex">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={goBack}
            aria-label="Go back"
            className="flex size-7 cursor-pointer items-center justify-center rounded-md text-foreground-icon-secondary transition-colors duration-150 hover:bg-background-secondary-hover hover:text-foreground-icon-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RiArrowLeftLine className="size-4" />
          </button>
          <span className="h-4 w-px bg-separator-border" aria-hidden="true" />
          <button
            type="button"
            disabled={!canGoForward}
            onClick={goForward}
            aria-label="Go forward"
            className="flex size-7 cursor-pointer items-center justify-center rounded-md text-foreground-icon-secondary transition-colors duration-150 hover:bg-background-secondary-hover hover:text-foreground-icon-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RiArrowRightLine className="size-4" />
          </button>
        </div>

        <div className="min-w-0">
          <h1 className="truncate text-title-2-medium text-text-primary">{meta.title}</h1>
          <p className="hidden truncate text-caption-1-regular text-text-tertiary md:block">
            {meta.subtitle}
          </p>
        </div>
      </div>

      {/* Right: Command Search + Notifications Popover + Account Menu */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="hidden h-9 cursor-pointer items-center gap-2 rounded-2lg border border-border-button-default bg-background-primary-default px-3 text-body-2-regular text-text-tertiary shadow-2xs transition-colors duration-150 hover:border-border-button-hover hover:bg-background-primary-hover hover:text-text-secondary md:flex outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          <RiSearchLine className="size-4 text-foreground-icon-tertiary" aria-hidden />
          <span>Search...</span>
          <Kbd>⌘K</Kbd>
        </button>

        {/* Notifications Popover */}
        <PopoverTrigger>
          <button
            type="button"
            aria-label="Notifications"
            className="relative flex size-9 cursor-pointer items-center justify-center rounded-2lg border border-border-button-default bg-background-primary-default text-foreground-icon-secondary shadow-2xs transition-colors duration-150 hover:border-border-button-hover hover:bg-background-primary-hover hover:text-foreground-icon-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <RiNotification3Line className="size-[18px]" aria-hidden />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -end-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-button-danger px-1 text-[10px] font-semibold text-text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          <Popover className="w-[340px] sm:w-[380px]">
            <div className="flex items-start justify-between gap-3">
              <PopoverHeader
                title="Activity & Alerts"
                description={unreadCount > 0 ? `${unreadCount} unread alert(s)` : 'You are all caught up'}
              />
              {unreadCount > 0 && (
                <Button variant="ghost" size="xs" onClick={handleMarkRead}>
                  Mark all read
                </Button>
              )}
            </div>

            <div className="mt-3">
              <SegmentedControl
                aria-label="Filter notifications"
                selectedKeys={[notifFilter]}
                onSelectionChange={(keys) => {
                  const next = [...keys][0];
                  if (next) setNotifFilter(String(next));
                }}
              >
                <SegmentedControlItem id="all">
                  All ({notifications.length})
                </SegmentedControlItem>
                <SegmentedControlItem id="unread">
                  Unread ({unreadCount})
                </SegmentedControlItem>
              </SegmentedControl>
            </div>

            <div className="mt-3 flex max-h-72 flex-col gap-1.5 overflow-y-auto">
              {visibleNotifications.length === 0 ? (
                <p className="rounded-2xl bg-background-secondary-default px-4 py-8 text-center text-body-2-regular text-text-tertiary">
                  No notifications in this view.
                </p>
              ) : (
                visibleNotifications.slice(0, 12).map((notif) => (
                  <div
                    key={notif.id}
                    className={cx(
                      'flex items-start gap-3 rounded-2xl p-2.5 transition-colors duration-150',
                      notif.read
                        ? 'bg-transparent hover:bg-background-secondary-hover'
                        : 'bg-background-secondary-default',
                    )}
                  >
                    {renderNotifIcon(notif.type)}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-caption-1-semibold text-text-secondary">{notif.type}</span>
                        <span className="text-caption-2-regular text-text-tertiary">{notif.time}</span>
                      </div>
                      <p className="mt-0.5 text-body-2-regular text-text-primary">{notif.title}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Popover>
        </PopoverTrigger>

        {/* User Profile Popover */}
        <PopoverTrigger>
          <button
            type="button"
            aria-label="Account menu"
            className="flex h-9 cursor-pointer items-center gap-2 rounded-2lg border border-border-button-default bg-background-primary-default ps-1.5 pe-2.5 shadow-2xs transition-colors duration-150 hover:border-border-button-hover hover:bg-background-primary-hover outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <Avatar
              size="sm"
              color="blue"
              src={currentUser?.avatar}
              alt={currentUser?.name}
              initials={getInitials(currentUser?.name)}
            />
            <span className="hidden max-w-28 truncate text-body-medium text-text-primary sm:block">
              {currentUser?.name?.split(' ')[0]}
            </span>
            {unreadCount > 0 && <Counter color="neutral" className="hidden sm:inline-flex">{unreadCount}</Counter>}
          </button>
          <Popover className="w-[270px]">
            <div className="flex items-center gap-3 pb-3">
              <Avatar
                size="lg"
                color="blue"
                src={currentUser?.avatar}
                alt={currentUser?.name}
                initials={getInitials(currentUser?.name)}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-body-medium text-text-primary">{currentUser?.name}</p>
                <p className="truncate text-caption-1-regular text-text-tertiary">{currentUser?.email}</p>
                <div className="mt-1">
                  <Chip
                    variant="caption"
                    color={
                      currentUser?.role === 'Admin'
                        ? 'rose'
                        : currentUser?.role === 'Project Manager'
                          ? 'blue'
                          : 'lime'
                    }
                  >
                    {currentUser?.role}
                  </Chip>
                </div>
              </div>
            </div>

            <div className="border-t border-separator-border pt-2.5">
              <p className="px-2 pb-1.5 text-caption-2-semibold uppercase tracking-wide text-text-tertiary">
                Demo Perspective
              </p>
              <div className="flex flex-col gap-0.5">
                {[
                  { role: 'Admin', label: 'Admin View', icon: RiShieldUserLine },
                  { role: 'Project Manager', label: 'Manager View', icon: RiBriefcaseLine },
                  { role: 'Team Member', label: 'Developer View', icon: RiUserLine },
                ].map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.role}
                      type="button"
                      onClick={() => handleDemoRoleSwitch(opt.role)}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 text-start text-body-2-medium text-text-secondary transition-colors duration-150 hover:bg-background-secondary-hover hover:text-text-primary"
                    >
                      <Icon className="size-4 text-foreground-icon-tertiary" aria-hidden />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-2 flex flex-col gap-0.5 border-t border-separator-border pt-2">
              <button
                type="button"
                onClick={() => setCurrentPage('settings')}
                className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 text-start text-body-2-medium text-text-secondary transition-colors duration-150 hover:bg-background-secondary-hover hover:text-text-primary"
              >
                <RiSettings3Line className="size-4 text-foreground-icon-tertiary" aria-hidden />
                <span>Settings</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 text-start text-body-2-medium text-text-error-primary transition-colors duration-150 hover:bg-status-rose-background"
              >
                <RiLogoutBoxRLine className="size-4" aria-hidden />
                <span>Sign out</span>
              </button>
            </div>
          </Popover>
        </PopoverTrigger>
      </div>
    </header>
  );
}
