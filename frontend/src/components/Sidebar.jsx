import React from 'react';
import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiCloseLine,
  RiDashboardLine,
  RiFileChartLine,
  RiFolder3Line,
  RiKanbanView,
  RiLogoutBoxRLine,
  RiRadarLine,
  RiSearchLine,
  RiSettings3Line,
  RiTeamLine,
} from '@remixicon/react';
import { Avatar } from '@/components/base/avatar/avatar';
import { Counter } from '@/components/base/badges/counter';
import { Button } from '@/components/base/buttons/button';
import { Kbd } from '@/components/base/kbd/kbd';
import { ThemeToggle } from '@/components/application/theme/theme-toggle';
import { LogoIcon } from '@/components/LogoIcon';
import { useApp } from '@/context/AppContext';
import { cx } from '@/utils/cx';
import { getInitials } from '@/utils/formatters';

export default function Sidebar({
  currentPage,
  setCurrentPage,
  sidebarOpen,
  setSidebarOpen,
  onOpenCommandPalette,
}) {
  const {
    currentUser,
    logout,
    preferences,
    updatePreferences,
    projects,
    tasks,
    bugs,
  } = useApp();

  const collapsed = preferences?.sidebarCollapse || false;
  const openTasksCount = tasks.filter((t) => t.status !== 'Completed').length;
  const activeProjectsCount = projects.filter((p) => !p.isArchived && p.status === 'Active').length;
  const openBugsCount = bugs.filter((b) => b.status !== 'Resolved').length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: RiDashboardLine },
    {
      id: 'projects',
      label: 'Projects',
      icon: RiFolder3Line,
      count: activeProjectsCount || undefined,
    },
    {
      id: 'tasks',
      label: 'Tasks Board',
      icon: RiKanbanView,
      count: openTasksCount || undefined,
    },
    { id: 'teams', label: 'Teams', icon: RiTeamLine },
    {
      id: 'risk',
      label: 'Risk Engine',
      icon: RiRadarLine,
      count: openBugsCount || undefined,
    },
    { id: 'reports', label: 'Reports', icon: RiFileChartLine },
    { id: 'settings', label: 'Settings', icon: RiSettings3Line },
  ];

  const handleNav = (id) => {
    setCurrentPage(id);
    setSidebarOpen(false);
  };

  const toggleCollapse = () => {
    updatePreferences({ sidebarCollapse: !collapsed });
  };

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cx(
          'fixed inset-y-3 start-3 z-50 flex flex-col rounded-3xl border border-separator-border bg-background-primary-default shadow-sidebar transition-[width,translate] duration-200 ease-out',
          collapsed ? 'w-[72px]' : 'w-[252px]',
          sidebarOpen ? 'translate-x-0' : '-translate-x-[calc(100%+24px)] lg:translate-x-0',
        )}
      >
        {/* Brand Header */}
        <div className={cx('flex items-center justify-between px-4 pt-4 pb-3', collapsed && 'justify-center px-2')}>
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-status-blue-background">
              <LogoIcon size={20} className="text-status-blue-text" />
            </span>
            {!collapsed && (
              <span className="truncate text-headline-semibold text-text-primary">DeadlineIQ</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
            className="flex size-7 items-center justify-center rounded-lg text-foreground-icon-secondary transition-colors duration-150 hover:bg-background-secondary-hover lg:hidden"
          >
            <RiCloseLine className="size-4" />
          </button>
        </div>

        {/* Quick Search / Command Palette Trigger */}
        <div className={cx('px-3 pb-3', collapsed && 'px-2')}>
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Quick search"
            title="Search or run a command (Ctrl+K)"
            className={cx(
              'flex w-full cursor-pointer items-center rounded-2lg bg-background-secondary-default text-text-tertiary transition-colors duration-150 hover:bg-background-secondary-hover hover:text-text-secondary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
              collapsed ? 'justify-center p-2' : 'justify-between gap-2 px-2.5 py-2',
            )}
          >
            <span className="flex items-center gap-2">
              <RiSearchLine className="size-4 shrink-0 text-foreground-icon-tertiary" aria-hidden />
              {!collapsed && <span className="text-body-2-regular">Quick search...</span>}
            </span>
            {!collapsed && <Kbd>⌘K</Kbd>}
          </button>
        </div>

        {/* Main Navigation */}
        <nav className={cx('flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-1', collapsed && 'px-2')}>
          {!collapsed && (
            <p className="px-2 pb-1 text-caption-2-semibold uppercase tracking-wide text-text-tertiary">
              Workspace
            </p>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                title={collapsed ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={cx(
                  'group flex w-full cursor-pointer items-center rounded-2lg text-body-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                  collapsed ? 'justify-center p-2.5' : 'justify-between gap-2.5 px-2.5 py-2',
                  isActive
                    ? 'bg-button-primary text-text-white shadow-nav-selected'
                    : 'text-text-secondary hover:bg-background-secondary-hover hover:text-text-primary active:bg-background-tertiary-default',
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon
                    className={cx(
                      'size-[18px] shrink-0 transition-colors duration-150',
                      isActive ? 'text-text-white' : 'text-foreground-icon-secondary group-hover:text-foreground-icon-primary',
                    )}
                    aria-hidden
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && item.count !== undefined && (
                  <Counter color={isActive ? 'blue' : 'neutral'}>{item.count}</Counter>
                )}
              </button>
            );
          })}
        </nav>

        {/* Theme & Footer Controls */}
        <div className={cx('flex flex-col gap-2 border-t border-separator-border p-3', collapsed && 'items-center px-2')}>
          <ThemeToggle collapsed={collapsed} />

          {currentUser && (
            <div
              className={cx(
                'flex items-center rounded-2xl bg-background-secondary-default p-2',
                collapsed ? 'justify-center p-1.5' : 'justify-between gap-2',
              )}
            >
              <button
                type="button"
                onClick={() => handleNav('settings')}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-start outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring rounded-xl"
              >
                <Avatar
                  size="sm"
                  color="blue"
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  initials={getInitials(currentUser.name)}
                />
                {!collapsed && (
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-body-2-medium text-text-primary">{currentUser.name}</p>
                    <p className="truncate text-caption-2-regular text-text-tertiary">{currentUser.role}</p>
                  </div>
                )}
              </button>
              {!collapsed && (
                <Button
                  variant="secondary"
                  size="small"
                  iconOnly
                  leadingIcon={RiLogoutBoxRLine}
                  aria-label="Sign out"
                  title="Sign out"
                  onClick={logout}
                />
              )}
            </div>
          )}

          {collapsed && currentUser && (
            <Button
              variant="secondary"
              size="small"
              iconOnly
              leadingIcon={RiLogoutBoxRLine}
              aria-label="Sign out"
              title="Sign out"
              onClick={logout}
            />
          )}
        </div>

        {/* Desktop Collapse Toggle */}
        <button
          type="button"
          onClick={toggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="no-print absolute -end-3 top-14 hidden size-6 cursor-pointer items-center justify-center rounded-full border border-border-button-default bg-background-primary-default text-foreground-icon-secondary shadow-xs transition-colors duration-150 hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring lg:flex"
        >
          {collapsed ? <RiArrowRightSLine className="size-3.5" /> : <RiArrowLeftSLine className="size-3.5" />}
        </button>
      </aside>
    </>
  );
}
