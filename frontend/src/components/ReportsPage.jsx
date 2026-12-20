import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  RiDeleteBinLine,
  RiDownload2Line,
  RiPrinterLine,
  RiSave3Line,
} from '@remixicon/react';
import { Chip } from '@/components/base/badges/chip';
import { Button } from '@/components/base/buttons/button';
import { Meter } from '@/components/base/meter/meter';
import {
  AlertDialog,
} from '@/components/base/modal/modal';
import { ProgressBar } from '@/components/base/progress/progress';
import { SegmentedControl, SegmentedControlItem } from '@/components/base/segmented-control/segmented-control';
import { Select, SelectItem } from '@/components/base/select/select';
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from '@/components/base/table/table';
import { toast } from '@/components/base/toast/toast';
import { API_BASE_URL } from '@/config/api';
import { useApp, calculateProjectRisk } from '@/context/AppContext';
import {
  exportToCsv,
  formatCurrency,
  formatDate,
  getPriorityChipColor,
  getRiskChipColor,
} from '@/utils/formatters';

export default function ReportsPage() {
  const { projects, tasks, bugs, users, progressLogs, preferences } = useApp();
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id || '');
  const [activeReportTab, setActiveReportTab] = useState('executive');
  const [reportsHistory, setReportsHistory] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchReportsHistory = useCallback(async () => {
    const token = localStorage.getItem('deadlineiq_token');
    if (!token || !selectedProjectId) return;
    try {
      const response = await fetch(`${API_BASE_URL}/reports?project_id=${selectedProjectId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (result.success) setReportsHistory(result.data || []);
    } catch (err) {
      console.error('Failed to load reports history', err);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    fetchReportsHistory();
  }, [fetchReportsHistory]);

  const currentProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId),
    [projects, selectedProjectId],
  );

  const reportData = useMemo(() => {
    if (!currentProject) return null;
    const projTasks = tasks.filter((t) => t.projectId === currentProject.id);
    const completed = projTasks.filter((t) => t.status === 'Completed').length;
    const pending = projTasks.length - completed;
    const completionRate = projTasks.length > 0 ? Math.round((completed / projTasks.length) * 100) : 0;

    const projBugs = bugs.filter((b) => b.projectId === currentProject.id);
    const openBugs = projBugs.filter((b) => b.status !== 'Resolved');
    const resolvedBugs = projBugs.length - openBugs.length;

    const risk = calculateProjectRisk(currentProject, tasks, bugs, currentProject.teamMembers, progressLogs);
    const team = (currentProject.teamMembers || []).map((id) => users.find((u) => u.id === id)).filter(Boolean);

    const estHours = projTasks.reduce((s, t) => s + (Number(t.estimatedHours) || 0), 0);
    const actualHours = projTasks.reduce((s, t) => s + (Number(t.actualHours) || 0), 0);

    return {
      projTasks,
      completed,
      pending,
      completionRate,
      projBugs,
      openBugs,
      resolvedBugs,
      risk,
      team,
      estHours,
      actualHours,
      healthScore: Math.max(0, 100 - risk.riskScore),
    };
  }, [currentProject, tasks, bugs, users, progressLogs]);

  const handleSaveReport = async () => {
    const token = localStorage.getItem('deadlineiq_token');
    if (!token || !reportData || !selectedProjectId) {
      toast.error('Please select a project and sign in to save reports');
      return;
    }
    setSaving(true);
    try {
      const typeMapping = {
        executive: 'Executive Overview',
        risk: 'Risk Analysis',
        productivity: 'Resource Utilization',
        bugs: 'Sprint Summary',
      };
      const response = await fetch(`${API_BASE_URL}/reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          project_id: selectedProjectId,
          report_type: typeMapping[activeReportTab] || 'Executive Overview',
          report_data: {
            completionRate: reportData.completionRate,
            healthScore: reportData.healthScore,
            riskLevel: reportData.risk.riskLevel,
            riskScore: reportData.risk.riskScore,
            openBugs: reportData.openBugs.length,
            estHours: reportData.estHours,
            actualHours: reportData.actualHours,
          },
        }),
      });
      const result = await response.json();
      if (result.success) {
        toast.success('Report saved to database');
        fetchReportsHistory();
      } else {
        toast.error(result.message || 'Failed to save report');
      }
    } catch {
      toast.error('Network error while saving report');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    const token = localStorage.getItem('deadlineiq_token');
    if (!token || !deleteTarget) return;
    try {
      const response = await fetch(`${API_BASE_URL}/reports/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (result.success) {
        toast.success('Report deleted');
        fetchReportsHistory();
      }
    } catch {
      toast.error('Failed to delete report');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleExportCsv = () => {
    if (!currentProject || !reportData) return;
    const rows = reportData.projTasks.map((t) => {
      const assignee = users.find((u) => u.id === t.assignedDeveloperId)?.name || 'Unassigned';
      return [t.title, t.status, t.priority, assignee, t.dueDate, t.estimatedHours || 0, t.actualHours || 0];
    });
    exportToCsv(
      `${currentProject.name.toLowerCase().replace(/\s+/g, '-')}-report.csv`,
      ['Task', 'Status', 'Priority', 'Assignee', 'Due Date', 'Estimated Hours', 'Actual Hours'],
      rows,
    );
    toast.success('CSV report exported');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <Select
            aria-label="Select project for report"
            selectedKey={selectedProjectId}
            onSelectionChange={(key) => setSelectedProjectId(String(key))}
            triggerClassName="min-w-[220px]"
          >
            {projects.map((p) => (
              <SelectItem key={p.id} id={p.id} textValue={p.name}>
                {p.name}
              </SelectItem>
            ))}
          </Select>

          <SegmentedControl
            aria-label="Report section"
            selectedKeys={[activeReportTab]}
            onSelectionChange={(keys) => {
              const next = [...keys][0];
              if (next) setActiveReportTab(String(next));
            }}
          >
            <SegmentedControlItem id="executive">Executive</SegmentedControlItem>
            <SegmentedControlItem id="risk">Risk</SegmentedControlItem>
            <SegmentedControlItem id="productivity">Velocity</SegmentedControlItem>
            <SegmentedControlItem id="bugs">Defects</SegmentedControlItem>
          </SegmentedControl>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" leadingIcon={RiDownload2Line} onClick={handleExportCsv} disabled={!reportData}>
            Export CSV
          </Button>
          <Button variant="secondary" leadingIcon={RiPrinterLine} onClick={() => window.print()} disabled={!reportData}>
            Print
          </Button>
          <Button leadingIcon={RiSave3Line} onClick={handleSaveReport} disabled={saving || !reportData}>
            {saving ? 'Saving...' : 'Save Snapshot'}
          </Button>
        </div>
      </div>

      {currentProject && reportData ? (
        <>
          {/* Executive Summary Metrics */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Health Score', value: `${reportData.healthScore}/100`, chip: `${reportData.risk.riskLevel} Risk`, color: getRiskChipColor(reportData.risk.riskLevel) },
              { label: 'Task Completion', value: `${reportData.completionRate}%`, chip: `${reportData.completed}/${reportData.projTasks.length}`, color: 'blue' },
              { label: 'Budget Scope', value: formatCurrency(currentProject.budget, preferences?.currency), chip: currentProject.status, color: 'lime' },
              { label: 'Open Defects', value: reportData.openBugs.length, chip: `${reportData.resolvedBugs} resolved`, color: reportData.openBugs.length > 0 ? 'yellow' : 'lime' },
            ].map((item) => (
              <div
                key={item.label}
                className="flex flex-col gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-body-2-medium text-text-secondary">{item.label}</span>
                  <Chip variant="caption" color={item.color}>{item.chip}</Chip>
                </div>
                <p className="text-title-1-semibold text-text-primary tabular-nums">{item.value}</p>
              </div>
            ))}
          </div>

          {/* Active Tab Content */}
          <div className="flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-title-2-medium text-text-primary">{currentProject.name}</h3>
                <p className="text-body-2-regular text-text-secondary">
                  Client: {currentProject.clientName || 'Internal'} • Target: {formatDate(currentProject.deadline)}
                </p>
              </div>
              <Chip variant="bold" color={getRiskChipColor(reportData.risk.riskLevel)}>
                Risk {reportData.risk.riskScore}%
              </Chip>
            </div>

            {activeReportTab === 'executive' && (
              <div className="grid gap-4 md:grid-cols-2">
                <ProgressBar label="Deliverables completed" value={reportData.completionRate} />
                <Meter
                  label="Effort logged vs estimated"
                  value={Math.min(100, reportData.estHours > 0 ? Math.round((reportData.actualHours / reportData.estHours) * 100) : 0)}
                  valueLabel={`${reportData.actualHours}h / ${reportData.estHours}h`}
                />
                <div className="md:col-span-2 rounded-2xl bg-background-secondary-default p-4 text-body-2-regular text-text-secondary">
                  {reportData.risk.diagnostics}
                </div>
              </div>
            )}

            {activeReportTab === 'risk' && (
              <div className="flex flex-col gap-3">
                <Meter
                  label="Composite Risk Exposure"
                  value={reportData.risk.riskScore}
                  valueLabel={`${reportData.risk.riskScore}%`}
                  tone={reportData.risk.riskScore >= 65 ? 'error' : reportData.risk.riskScore >= 35 ? 'warning' : 'default'}
                />
                <div className="grid gap-2">
                  {(reportData.risk.recommendations || []).map((rec, i) => (
                    <div key={i} className="rounded-2xl border border-separator-border bg-background-secondary-default p-3.5 text-body-2-regular text-text-primary">
                      {rec}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeReportTab === 'productivity' && (
              <Table aria-label="Task velocity breakdown">
                <TableHeader>
                  <TableColumn isRowHeader>Task</TableColumn>
                  <TableColumn>Assignee</TableColumn>
                  <TableColumn>Priority</TableColumn>
                  <TableColumn>Status</TableColumn>
                  <TableColumn>Hours</TableColumn>
                </TableHeader>
                <TableBody>
                  {reportData.projTasks.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="text-body-medium text-text-primary">{t.title}</TableCell>
                      <TableCell>{users.find((u) => u.id === t.assignedDeveloperId)?.name || 'Unassigned'}</TableCell>
                      <TableCell>
                        <Chip variant="caption" color={getPriorityChipColor(t.priority)}>{t.priority}</Chip>
                      </TableCell>
                      <TableCell>{t.status}</TableCell>
                      <TableCell className="tabular-nums">{t.actualHours || 0} / {t.estimatedHours || 0}h</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {activeReportTab === 'bugs' && (
              <Table aria-label="Defects summary">
                <TableHeader>
                  <TableColumn isRowHeader>Bug Title</TableColumn>
                  <TableColumn>Severity</TableColumn>
                  <TableColumn>Status</TableColumn>
                  <TableColumn>Assigned</TableColumn>
                </TableHeader>
                <TableBody>
                  {reportData.projBugs.length === 0 ? (
                    <TableRow>
                      <TableCell>No defects logged for this project.</TableCell>
                      <TableCell>—</TableCell>
                      <TableCell>—</TableCell>
                      <TableCell>—</TableCell>
                    </TableRow>
                  ) : (
                    reportData.projBugs.map((bug) => (
                      <TableRow key={bug.id}>
                        <TableCell className="text-body-medium text-text-primary">{bug.title}</TableCell>
                        <TableCell>
                          <Chip variant="caption" color={getPriorityChipColor(bug.severity)}>{bug.severity}</Chip>
                        </TableCell>
                        <TableCell>{bug.status}</TableCell>
                        <TableCell>{users.find((u) => u.id === bug.assignedDeveloperId)?.name || 'Unassigned'}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </div>

          {/* Saved Reports History */}
          <div className="no-print overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default shadow-xs">
            <div className="px-5 py-4">
              <h3 className="text-title-3-semibold text-text-primary">Saved Reports History</h3>
              <p className="text-body-2-regular text-text-secondary">Snapshots persisted to TiDB / MySQL</p>
            </div>
            <Table aria-label="Saved reports">
              <TableHeader>
                <TableColumn isRowHeader>Report Type</TableColumn>
                <TableColumn>Generated</TableColumn>
                <TableColumn>Actions</TableColumn>
              </TableHeader>
              <TableBody>
                {reportsHistory.length === 0 ? (
                  <TableRow>
                    <TableCell>No saved report snapshots yet.</TableCell>
                    <TableCell>—</TableCell>
                    <TableCell>—</TableCell>
                  </TableRow>
                ) : (
                  reportsHistory.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="text-body-medium text-text-primary">{r.report_type}</TableCell>
                      <TableCell>{formatDate(r.createdAt)}</TableCell>
                      <TableCell>
                        <Button
                          variant="secondary"
                          size="small"
                          iconOnly
                          leadingIcon={RiDeleteBinLine}
                          aria-label="Delete report"
                          onClick={() => setDeleteTarget(r)}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </>
      ) : (
        <p className="text-body-regular text-text-tertiary">Select a project to inspect reports.</p>
      )}

      <AlertDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete saved report?"
        description={`Permanently delete this "${deleteTarget?.report_type || ''}" snapshot?`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
