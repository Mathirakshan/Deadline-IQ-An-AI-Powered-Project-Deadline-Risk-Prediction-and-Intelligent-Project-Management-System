import React, { useMemo } from 'react';
import {
  RiArrowLeftLine,
  RiBugLine,
  RiCalendarLine,
  RiCheckDoubleLine,
  RiKanbanView,
  RiMoneyDollarCircleLine,
  RiRadarLine,
  RiShieldCheckLine,
} from '@remixicon/react';
import { Avatar } from '@/components/base/avatar/avatar';
import { Chip } from '@/components/base/badges/chip';
import { Breadcrumb, BreadcrumbItem } from '@/components/base/breadcrumb/breadcrumb';
import { Button } from '@/components/base/buttons/button';
import { Meter } from '@/components/base/meter/meter';
import { ProgressBar } from '@/components/base/progress/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from '@/components/base/table/table';
import { useApp, calculateProjectRisk } from '@/context/AppContext';
import {
  daysUntil,
  formatCurrency,
  formatDate,
  getInitials,
  getPriorityChipColor,
  getRiskChipColor,
} from '@/utils/formatters';

export default function ProjectDetails({ projectId, onBack, setCurrentPage }) {
  const { projects, tasks, bugs, users, progressLogs, preferences } = useApp();

  const project = useMemo(
    () => projects.find((p) => p.id === projectId),
    [projects, projectId],
  );

  const stats = useMemo(() => {
    if (!project) return null;
    const projTasks = tasks.filter((t) => t.projectId === project.id);
    const totalTasks = projTasks.length;
    const completedTasks = projTasks.filter((t) => t.status === 'Completed').length;
    const testingTasks = projTasks.filter((t) => t.status === 'Testing').length;
    const inProgressTasks = projTasks.filter((t) => t.status === 'In Progress').length;
    const todoTasks = projTasks.filter((t) => t.status === 'Todo').length;
    const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const projectBugs = bugs.filter((b) => b.projectId === project.id);
    const openBugs = projectBugs.filter((b) => b.status !== 'Resolved').length;

    const start = new Date(project.startDate);
    const deadline = new Date(project.deadline);
    const today = new Date();
    const totalDays = Math.max(1, Math.round((deadline - start) / 86400000));
    const elapsedDays = Math.max(0, Math.round((today - start) / 86400000));
    const remainingDays = daysUntil(project.deadline);
    const timeProgress = Math.min(100, Math.round((elapsedDays / totalDays) * 100));

    const risk = calculateProjectRisk(project, tasks, bugs, project.teamMembers, progressLogs);
    const team = (project.teamMembers || []).map((id) => users.find((u) => u.id === id)).filter(Boolean);
    const manager = users.find((u) => u.id === project.managerId) || { name: 'Unassigned', avatar: '' };

    return {
      projTasks,
      totalTasks,
      completedTasks,
      testingTasks,
      inProgressTasks,
      todoTasks,
      progress,
      openBugs,
      totalDays,
      remainingDays,
      timeProgress,
      risk,
      team,
      manager,
    };
  }, [project, tasks, bugs, users, progressLogs]);

  if (!project || !stats) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-12 text-center shadow-xs">
        <p className="text-title-3-semibold text-text-primary">Project not found</p>
        <Button variant="secondary" leadingIcon={RiArrowLeftLine} onClick={onBack}>
          Back to Projects
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumb & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <Breadcrumb>
            <BreadcrumbItem onClick={onBack}>Projects</BreadcrumbItem>
            <BreadcrumbItem current>{project.name}</BreadcrumbItem>
          </Breadcrumb>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-title-1-medium text-text-primary">{project.name}</h2>
            <Chip variant="caption" color={getPriorityChipColor(project.priority)}>
              {project.priority}
            </Chip>
            <Chip variant="caption" color={getRiskChipColor(stats.risk.riskLevel)}>
              {stats.risk.riskLevel} Risk ({stats.risk.riskScore}%)
            </Chip>
          </div>
          <p className="text-body-regular text-text-secondary">
            {project.description || 'Active project portfolio managed in DeadlineIQ.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" leadingIcon={RiArrowLeftLine} onClick={onBack}>
            Back
          </Button>
          <Button variant="secondary" leadingIcon={RiKanbanView} onClick={() => setCurrentPage('tasks')}>
            Task Board
          </Button>
          <Button leadingIcon={RiRadarLine} onClick={() => setCurrentPage('risk')}>
            Analyze Risk
          </Button>
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Target Deadline',
            value: formatDate(project.deadline),
            sub: stats.remainingDays !== null && stats.remainingDays < 0
              ? `${Math.abs(stats.remainingDays)} days overdue`
              : `${stats.remainingDays ?? 0} days remaining`,
            icon: RiCalendarLine,
          },
          {
            label: 'Budget Allocated',
            value: formatCurrency(project.budget, preferences?.currency),
            sub: `Client: ${project.clientName || 'Internal'}`,
            icon: RiMoneyDollarCircleLine,
          },
          {
            label: 'Task Completion',
            value: `${stats.progress}%`,
            sub: `${stats.completedTasks} of ${stats.totalTasks} complete`,
            icon: RiCheckDoubleLine,
          },
          {
            label: 'Open Defects',
            value: stats.openBugs,
            sub: stats.openBugs > 0 ? 'Included in risk model' : 'No active bugs',
            icon: RiBugLine,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="flex flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-body-2-medium text-text-secondary">{item.label}</span>
                <Icon className="size-4 text-foreground-icon-tertiary" aria-hidden />
              </div>
              <p className="text-title-2-semibold text-text-primary tabular-nums">{item.value}</p>
              <p className="text-caption-1-regular text-text-tertiary">{item.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Health Meters + Team */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-xs lg:col-span-7">
          <div>
            <h3 className="text-title-3-semibold text-text-primary">Delivery Health</h3>
            <p className="text-body-2-regular text-text-secondary">
              Schedule burn compared against deliverable completion
            </p>
          </div>
          <ProgressBar label="Task Completion" value={stats.progress} />
          <Meter
            label="Time Elapsed"
            value={stats.timeProgress}
            valueLabel={`${stats.timeProgress}%`}
            tone={stats.timeProgress > stats.progress + 15 ? 'warning' : 'default'}
          />
          <Meter
            label="Deadline Risk Score"
            value={stats.risk.riskScore}
            valueLabel={`${stats.risk.riskScore}%`}
            tone={
              stats.risk.riskScore >= 65
                ? 'error'
                : stats.risk.riskScore >= 35
                  ? 'warning'
                  : 'default'
            }
          />
          <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4">
            {[
              { label: 'Todo', count: stats.todoTasks, color: 'neutral' },
              { label: 'In Progress', count: stats.inProgressTasks, color: 'blue' },
              { label: 'Testing', count: stats.testingTasks, color: 'yellow' },
              { label: 'Completed', count: stats.completedTasks, color: 'lime' },
            ].map((col) => (
              <div
                key={col.label}
                className="flex items-center justify-between rounded-2xl bg-background-secondary-default px-3 py-2.5"
              >
                <Chip variant="caption" color={col.color}>{col.label}</Chip>
                <span className="text-body-medium text-text-primary tabular-nums">{col.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center gap-2">
            <RiShieldCheckLine className="size-4 text-accent-600" aria-hidden />
            <h3 className="text-title-3-semibold text-text-primary">AI Risk Guidance</h3>
          </div>
          <p className="rounded-2xl bg-background-secondary-default p-3.5 text-body-2-regular text-text-secondary">
            {stats.risk.diagnostics}
          </p>
          <div className="flex flex-col gap-2">
            {(stats.risk.recommendations || []).map((rec, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 rounded-2xl border border-separator-border px-3 py-2 text-body-2-regular text-text-primary"
              >
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent-500" aria-hidden="true" />
                <span>{rec}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-separator-border pt-4">
            <p className="mb-2 text-caption-1-semibold text-text-tertiary">Assigned Team ({stats.team.length})</p>
            <div className="flex flex-wrap gap-2">
              {stats.team.map((member) => (
                <div
                  key={member.id}
                  className="inline-flex items-center gap-2 rounded-full border border-separator-border bg-background-secondary-default py-1 ps-1 pe-3"
                >
                  <Avatar
                    size="xs"
                    color="blue"
                    src={member.avatar}
                    alt={member.name}
                    initials={getInitials(member.name)}
                  />
                  <span className="text-caption-1-medium text-text-primary">{member.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tasks Breakdown Table */}
      <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default shadow-xs">
        <div className="flex items-center justify-between px-5 py-4">
          <h3 className="text-title-3-semibold text-text-primary">Project Tasks</h3>
          <Button variant="secondary" size="small" onClick={() => setCurrentPage('tasks')}>
            Open Kanban Board
          </Button>
        </div>
        <Table aria-label="Project tasks breakdown">
          <TableHeader>
            <TableColumn isRowHeader>Task</TableColumn>
            <TableColumn>Assignee</TableColumn>
            <TableColumn>Status</TableColumn>
            <TableColumn>Priority</TableColumn>
            <TableColumn>Due Date</TableColumn>
            <TableColumn>Hours</TableColumn>
          </TableHeader>
          <TableBody>
            {stats.projTasks.length === 0 ? (
              <TableRow>
                <TableCell>No tasks linked to this project yet.</TableCell>
                <TableCell>—</TableCell>
                <TableCell>—</TableCell>
                <TableCell>—</TableCell>
                <TableCell>—</TableCell>
                <TableCell>—</TableCell>
              </TableRow>
            ) : (
              stats.projTasks.map((task) => {
                const assignee = users.find((u) => u.id === task.assignedDeveloperId);
                return (
                  <TableRow key={task.id}>
                    <TableCell className="text-body-medium text-text-primary">{task.title}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar
                          size="xs"
                          color="neutral"
                          src={assignee?.avatar}
                          alt={assignee?.name}
                          initials={getInitials(assignee?.name || 'U')}
                        />
                        <span>{assignee?.name || 'Unassigned'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Chip
                        variant="caption"
                        color={
                          task.status === 'Completed'
                            ? 'lime'
                            : task.status === 'Testing'
                              ? 'yellow'
                              : task.status === 'In Progress'
                                ? 'blue'
                                : 'neutral'
                        }
                      >
                        {task.status}
                      </Chip>
                    </TableCell>
                    <TableCell>
                      <Chip variant="caption" color={getPriorityChipColor(task.priority)}>
                        {task.priority}
                      </Chip>
                    </TableCell>
                    <TableCell>{formatDate(task.dueDate)}</TableCell>
                    <TableCell className="tabular-nums">
                      {task.actualHours || 0} / {task.estimatedHours || 0}h
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
