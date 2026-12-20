import React, { useMemo, useState } from 'react';
import {
  RiAddLine,
  RiAlertLine,
  RiArrowRightUpLine,
  RiCheckboxCircleLine,
  RiFolder3Line,
  RiRadarLine,
  RiSendPlaneLine,
  RiTimeLine,
  RiUserFollowLine,
} from '@remixicon/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Chip } from '@/components/base/badges/chip';
import { Counter } from '@/components/base/badges/counter';
import { Button } from '@/components/base/buttons/button';
import { LinkButton } from '@/components/base/buttons/link-button';
import { Input } from '@/components/base/input/input';
import { NumberField } from '@/components/base/number-field/number-field';
import { ProgressBar } from '@/components/base/progress/progress';
import { toast } from '@/components/base/toast/toast';
import { useApp, calculateProjectRisk } from '@/context/AppContext';
import { cx } from '@/utils/cx';
import { daysUntil, formatDate, getPriorityChipColor, getRiskChipColor } from '@/utils/formatters';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-2xl border border-border-button-default bg-background-primary-default px-3 py-2 shadow-dropdown">
      {label && <p className="mb-1 text-caption-1-semibold text-text-primary">{label}</p>}
      {payload.map((entry, idx) => (
        <p key={idx} className="text-body-2-regular text-text-secondary tabular-nums">
          {entry.name}: <span className="text-body-2-medium text-text-primary">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

export default function Dashboard({ setCurrentPage, setSelectedProjectId }) {
  const {
    projects,
    tasks,
    bugs,
    users,
    currentUser,
    progressLogs,
    submitDailyProgress,
  } = useApp();

  const [dailyHours, setDailyHours] = useState(8);
  const [dailyCompletedTasks, setDailyCompletedTasks] = useState(0);
  const [dailyBugsFixed, setDailyBugsFixed] = useState(0);
  const [dailyBugsCreated, setDailyBugsCreated] = useState(0);
  const [dailyComments, setDailyComments] = useState('');
  const [submittingLog, setSubmittingLog] = useState(false);

  const metrics = useMemo(() => {
    const nonArchived = projects.filter((p) => !p.isArchived);
    const activeList = nonArchived.filter((p) => p.status === 'Active');
    const completedList = projects.filter((p) => p.status === 'Completed');

    const riskEvaluations = activeList.map((proj) => ({
      ...proj,
      risk: calculateProjectRisk(proj, tasks, bugs, proj.teamMembers, progressLogs),
    }));

    const highRisk = riskEvaluations.filter((r) => r.risk.riskLevel === 'High' || r.risk.riskLevel === 'Critical').length;
    const medRisk = riskEvaluations.filter((r) => r.risk.riskLevel === 'Medium').length;
    const lowRisk = riskEvaluations.filter((r) => r.risk.riskLevel === 'Low' || r.risk.riskLevel === 'Normal').length;

    const delayed = activeList.filter((p) => {
      const d = daysUntil(p.deadline);
      return d !== null && d < 0;
    }).length;

    const totalTasks = tasks.length;
    const doneTasks = tasks.filter((t) => t.status === 'Completed').length;
    const completionRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    return {
      total: nonArchived.length,
      active: activeList.length,
      completed: completedList.length,
      delayed,
      highRisk,
      medRisk,
      lowRisk,
      completionRate,
      doneTasks,
      totalTasks,
      riskEvaluations,
    };
  }, [projects, tasks, bugs, progressLogs]);

  const velocityChartData = useMemo(() => {
    return projects
      .filter((p) => !p.isArchived)
      .slice(0, 6)
      .map((proj) => {
        const projTasks = tasks.filter((t) => t.projectId === proj.id);
        const completed = projTasks.filter((t) => t.status === 'Completed').length;
        const open = projTasks.length - completed;
        return {
          name: proj.name.length > 16 ? `${proj.name.slice(0, 14)}…` : proj.name,
          fullName: proj.name,
          Completed: completed,
          Remaining: open,
        };
      });
  }, [projects, tasks]);

  const riskPieData = useMemo(
    () => [
      { name: 'Low Risk', value: metrics.lowRisk, color: 'var(--color-status-lime-text)' },
      { name: 'Medium Risk', value: metrics.medRisk, color: 'var(--color-status-yellow-text)' },
      { name: 'High Risk', value: metrics.highRisk, color: 'var(--color-status-rose-text)' },
    ].filter((d) => d.value > 0),
    [metrics.lowRisk, metrics.medRisk, metrics.highRisk],
  );

  const todaysTasks = useMemo(() => {
    const userTasks =
      currentUser?.role === 'Team Member'
        ? tasks.filter((t) => t.assignedDeveloperId === currentUser.id && t.status !== 'Completed')
        : tasks.filter((t) => t.status !== 'Completed');

    const weight = { Critical: 4, High: 3, Medium: 2, Low: 1 };
    return [...userTasks]
      .sort((a, b) => {
        const diff = (weight[b.priority] || 0) - (weight[a.priority] || 0);
        if (diff !== 0) return diff;
        return new Date(a.dueDate) - new Date(b.dueDate);
      })
      .slice(0, 5);
  }, [tasks, currentUser]);

  const upcomingDeadlines = useMemo(() => {
    return projects
      .filter((p) => !p.isArchived && p.status === 'Active')
      .map((p) => ({
        ...p,
        remainingDays: daysUntil(p.deadline),
        risk: calculateProjectRisk(p, tasks, bugs, p.teamMembers, progressLogs),
      }))
      .sort((a, b) => (a.remainingDays ?? 999) - (b.remainingDays ?? 999))
      .slice(0, 5);
  }, [projects, tasks, bugs, progressLogs]);

  const viewProject = (projId) => {
    setSelectedProjectId(projId);
    setCurrentPage('projects');
  };

  const handleDailySubmit = async (e) => {
    e.preventDefault();
    if (!dailyComments.trim()) {
      toast.error('Please add a brief note about your progress today.');
      return;
    }
    setSubmittingLog(true);
    try {
      await submitDailyProgress({
        hoursWorked: dailyHours,
        tasksCompleted: dailyCompletedTasks,
        bugsFixed: dailyBugsFixed,
        bugsCreated: dailyBugsCreated,
        comments: dailyComments.trim(),
      });
      setDailyComments('');
      setDailyHours(8);
      setDailyCompletedTasks(0);
      setDailyBugsFixed(0);
      setDailyBugsCreated(0);
      toast.success('Daily progress log submitted', {
        description: 'Your project manager can now see this update in team telemetry.',
      });
    } catch {
      toast.error('Failed to submit daily progress log');
    } finally {
      setSubmittingLog(false);
    }
  };

  const statCards = [
    {
      label: 'Active Projects',
      value: metrics.total,
      meta: `${metrics.active} running`,
      chip: { label: `${metrics.completionRate}% done`, color: 'blue' },
      icon: RiFolder3Line,
      onClick: () => setCurrentPage('projects'),
    },
    {
      label: 'High Risk Pipelines',
      value: metrics.highRisk,
      meta: `${metrics.medRisk} medium risk`,
      chip: {
        label: metrics.highRisk > 0 ? 'Attention' : 'Healthy',
        color: metrics.highRisk > 0 ? 'rose' : 'lime',
      },
      icon: RiAlertLine,
      onClick: () => setCurrentPage('risk'),
    },
    {
      label: 'Delayed Milestones',
      value: metrics.delayed,
      meta: 'Past target deadline',
      chip: {
        label: metrics.delayed > 0 ? 'Overdue' : 'On track',
        color: metrics.delayed > 0 ? 'yellow' : 'lime',
      },
      icon: RiTimeLine,
      onClick: () => setCurrentPage('projects'),
    },
    {
      label: 'Tasks Completed',
      value: `${metrics.doneTasks}/${metrics.totalTasks}`,
      meta: `${metrics.completed} projects shipped`,
      chip: { label: `${users.length} members`, color: 'purple' },
      icon: RiCheckboxCircleLine,
      onClick: () => setCurrentPage('tasks'),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-title-1-medium text-text-primary">
            Welcome back, {currentUser?.name?.split(' ')[0]}
          </h2>
          <p className="text-body-regular text-text-secondary">
            {currentUser?.role === 'Admin' && 'Full workspace oversight across projects, risk scores, and team capacity.'}
            {currentUser?.role === 'Project Manager' && `Tracking ${metrics.active} active project(s) with ${metrics.highRisk} flagged at high deadline risk.`}
            {currentUser?.role === 'Team Member' && `You have ${todaysTasks.length} priority task(s) in your active queue today.`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" leadingIcon={RiRadarLine} onClick={() => setCurrentPage('risk')}>
            Risk Simulator
          </Button>
          {currentUser?.role !== 'Team Member' && (
            <Button leadingIcon={RiAddLine} onClick={() => setCurrentPage('projects')}>
              New Project
            </Button>
          )}
        </div>
      </div>

      {/* BoardUI KPI Stat Cards Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="group flex cursor-pointer flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5 text-start shadow-xs transition-colors duration-150 hover:border-border-button-hover hover:bg-background-primary-hover outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-medium text-text-secondary">{card.label}</span>
                <span className="flex size-9 items-center justify-center rounded-xl bg-background-secondary-default text-foreground-icon-secondary transition-colors duration-150 group-hover:text-foreground-icon-primary">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div className="flex flex-col gap-0.5">
                  <span className="text-title-1-semibold text-text-primary tabular-nums">{card.value}</span>
                  <span className="text-caption-1-regular text-text-tertiary">{card.meta}</span>
                </div>
                <Chip variant="caption" color={card.chip.color}>
                  {card.chip.label}
                </Chip>
              </div>
            </button>
          );
        })}
      </div>

      {/* Charts Row: Task Velocity Bar Chart + Risk Distribution Donut */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-xs lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-title-3-semibold text-text-primary">Project Task Velocity</h3>
              <p className="text-body-2-regular text-text-secondary">
                Completed vs. remaining tasks across active portfolios
              </p>
            </div>
            <div className="flex items-center gap-4 text-caption-1-medium text-text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-chart-1" aria-hidden="true" />
                Completed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-chart-track ring-1 ring-border-button-default" aria-hidden="true" />
                Remaining
              </span>
            </div>
          </div>

          <div className="h-[240px] w-full">
            {velocityChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-2xl bg-background-secondary-default text-body-2-regular text-text-tertiary">
                No active projects to plot yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={velocityChartData} barGap={6} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-separator-border)" />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--color-text-tertiary)', fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    tick={{ fill: 'var(--color-text-tertiary)', fontSize: 12 }}
                  />
                  <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'var(--color-chart-cursor)' }} />
                  <Bar dataKey="Completed" stackId="a" fill="var(--color-chart-1)" radius={[4, 4, 4, 4]} />
                  <Bar dataKey="Remaining" stackId="a" fill="var(--color-chart-track)" stroke="var(--color-border-button-default)" strokeWidth={1} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Individual Project Progress Bars */}
          <div className="grid gap-3 border-t border-separator-border pt-4 sm:grid-cols-2">
            {projects
              .filter((p) => !p.isArchived)
              .slice(0, 4)
              .map((proj) => {
                const projTasks = tasks.filter((t) => t.projectId === proj.id);
                const done = projTasks.filter((t) => t.status === 'Completed').length;
                const pct = projTasks.length > 0 ? Math.round((done / projTasks.length) * 100) : 0;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => viewProject(proj.id)}
                    className="flex cursor-pointer flex-col gap-2 rounded-2xl bg-background-secondary-default p-3 text-start transition-colors duration-150 hover:bg-background-secondary-hover"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-body-2-medium text-text-primary">{proj.name}</span>
                      <RiArrowRightUpLine className="size-4 shrink-0 text-foreground-icon-tertiary" aria-hidden />
                    </div>
                    <ProgressBar aria-label={`${proj.name} completion`} value={pct} />
                  </button>
                );
              })}
          </div>
        </div>

        {/* Risk Distribution Donut Card */}
        <div className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-xs lg:col-span-4">
          <div>
            <h3 className="text-title-3-semibold text-text-primary">Deadline Risk Share</h3>
            <p className="text-body-2-regular text-text-secondary">
              AI-assessed health across {metrics.active} active project(s)
            </p>
          </div>

          <div className="relative mx-auto flex h-[200px] w-full max-w-[220px] items-center justify-center">
            {riskPieData.length === 0 ? (
              <p className="text-body-2-regular text-text-tertiary">No active data</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={riskPieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={62}
                    outerRadius={86}
                    paddingAngle={4}
                    strokeWidth={0}
                  >
                    {riskPieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-title-1-semibold text-text-primary tabular-nums">{metrics.active}</span>
              <span className="text-caption-1-medium text-text-tertiary">Active</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {[
              { label: 'Low Risk', value: metrics.lowRisk, color: 'lime' },
              { label: 'Medium Risk', value: metrics.medRisk, color: 'yellow' },
              { label: 'High Risk', value: metrics.highRisk, color: 'rose' },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded-2xl bg-background-secondary-default px-3.5 py-2.5"
              >
                <Chip variant="caption" color={row.color}>
                  {row.label}
                </Chip>
                <span className="text-body-medium text-text-primary tabular-nums">{row.value}</span>
              </div>
            ))}
          </div>

          <Button variant="secondary" className="mt-auto w-full" onClick={() => setCurrentPage('risk')}>
            Open Risk Engine
          </Button>
        </div>
      </div>

      {/* Bottom Split: Priority Tasks / Daily Log & Upcoming Milestones */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Priority Tasks Queue */}
        <div className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-title-3-semibold text-text-primary">
                {currentUser?.role === 'Team Member' ? 'My Active Tasks' : 'Critical Tasks Queue'}
              </h3>
              <p className="text-body-2-regular text-text-secondary">
                Sorted by priority and upcoming due date
              </p>
            </div>
            <LinkButton onClick={() => setCurrentPage('tasks')}>Open board</LinkButton>
          </div>

          <div className="flex flex-col gap-2">
            {todaysTasks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-separator-border px-4 py-8 text-center text-body-2-regular text-text-tertiary">
                No pending tasks right now. Everything is up to date.
              </div>
            ) : (
              todaysTasks.map((task) => {
                const proj = projects.find((p) => p.id === task.projectId);
                return (
                  <div
                    key={task.id}
                    onClick={() => setCurrentPage('tasks')}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && setCurrentPage('tasks')}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-separator-border bg-background-secondary-default p-3.5 transition-colors duration-150 hover:border-border-button-hover hover:bg-background-secondary-hover"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-body-medium text-text-primary">{task.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-caption-1-regular text-text-tertiary">
                        <span>{proj?.name || 'Project'}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <RiTimeLine className="size-3.5" aria-hidden />
                          Due {formatDate(task.dueDate)}
                        </span>
                      </div>
                    </div>
                    <Chip variant="caption" color={getPriorityChipColor(task.priority)}>
                      {task.priority}
                    </Chip>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Daily Progress Log Form */}
          <div className="border-t border-separator-border pt-4">
            <div className="mb-3 flex items-center gap-2">
              <RiUserFollowLine className="size-4 text-accent-600" aria-hidden />
              <h4 className="text-body-medium text-text-primary">Submit Daily Progress Log</h4>
            </div>
            <form onSubmit={handleDailySubmit} className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <NumberField
                  label="Hours"
                  value={dailyHours}
                  onChange={setDailyHours}
                  minValue={0.5}
                  maxValue={24}
                  step={0.5}
                />
                <NumberField
                  label="Tasks done"
                  value={dailyCompletedTasks}
                  onChange={setDailyCompletedTasks}
                  minValue={0}
                  maxValue={50}
                />
                <NumberField
                  label="Bugs fixed"
                  value={dailyBugsFixed}
                  onChange={setDailyBugsFixed}
                  minValue={0}
                  maxValue={50}
                />
                <NumberField
                  label="New bugs"
                  value={dailyBugsCreated}
                  onChange={setDailyBugsCreated}
                  minValue={0}
                  maxValue={50}
                />
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <Input
                  label="Update note"
                  placeholder="Shipped API fixes, reviewed Kanban drawer..."
                  value={dailyComments}
                  onChange={setDailyComments}
                  className="flex-1"
                  isRequired
                />
                <Button type="submit" leadingIcon={RiSendPlaneLine} disabled={submittingLog}>
                  {submittingLog ? 'Saving...' : 'Submit'}
                </Button>
              </div>
            </form>
          </div>
        </div>

        {/* Upcoming Milestones Card */}
        <div className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-title-3-semibold text-text-primary">Upcoming Milestones</h3>
              <p className="text-body-2-regular text-text-secondary">
                Active projects sorted by nearest target deadline
              </p>
            </div>
            <Counter color="neutral">{upcomingDeadlines.length}</Counter>
          </div>

          <div className="flex flex-col gap-2.5">
            {upcomingDeadlines.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-separator-border px-4 py-10 text-center text-body-2-regular text-text-tertiary">
                No active milestones scheduled yet.
              </div>
            ) : (
              upcomingDeadlines.map((proj) => {
                const days = proj.remainingDays;
                const isOverdue = days !== null && days < 0;
                const isUrgent = days !== null && days <= 7;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => viewProject(proj.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl border border-separator-border bg-background-secondary-default p-4 text-start transition-colors duration-150 hover:border-border-button-hover hover:bg-background-secondary-hover outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={cx(
                            'size-2 shrink-0 rounded-full',
                            proj.risk.riskLevel === 'High' || proj.risk.riskLevel === 'Critical'
                              ? 'bg-status-rose-text'
                              : proj.risk.riskLevel === 'Medium'
                                ? 'bg-status-yellow-text'
                                : 'bg-status-lime-text',
                          )}
                          aria-hidden="true"
                        />
                        <p className="truncate text-body-medium text-text-primary">{proj.name}</p>
                      </div>
                      <p className="mt-1 text-caption-1-regular text-text-tertiary">
                        {proj.clientName} • Target {formatDate(proj.deadline)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Chip variant="caption" color={isOverdue || isUrgent ? 'rose' : 'cyan'}>
                        {isOverdue ? `${Math.abs(days)}d overdue` : `${days}d left`}
                      </Chip>
                      <Chip variant="caption" color={getRiskChipColor(proj.risk.riskLevel)}>
                        Risk {proj.risk.riskScore}%
                      </Chip>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
