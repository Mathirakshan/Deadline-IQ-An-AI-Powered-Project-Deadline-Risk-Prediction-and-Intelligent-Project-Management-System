import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  RiLightbulbLine,
  RiRadarLine,
  RiRefreshLine,
  RiSave3Line,
} from '@remixicon/react';
import { AgentThinking } from '@/components/application/agent-thinking/agent-thinking';
import { Accordion, AccordionItem } from '@/components/base/accordion/accordion';
import { Chip } from '@/components/base/badges/chip';
import { Button } from '@/components/base/buttons/button';
import { Meter } from '@/components/base/meter/meter';
import { Select, SelectItem } from '@/components/base/select/select';
import { Slider } from '@/components/base/slider/slider';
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
import { formatDate, getRiskChipColor } from '@/utils/formatters';

export default function RiskPrediction({ selectedProjectId, setSelectedProjectId }) {
  const { projects, tasks, bugs, progressLogs, fetchAllData } = useApp();
  const activeProjects = useMemo(() => projects.filter((p) => !p.isArchived), [projects]);

  const [projectId, setProjectId] = useState(() => {
    if (selectedProjectId) return selectedProjectId;
    return activeProjects.length > 0 ? activeProjects[0].id : '';
  });

  const [history, setHistory] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);

  // What-If simulator parameters
  const [extraDevs, setExtraDevs] = useState(0);
  const [extraDays, setExtraDays] = useState(0);
  const [bugsResolved, setBugsResolved] = useState(0);
  const [scopeChangePct, setScopeChangePct] = useState(0);

  useEffect(() => {
    if (selectedProjectId) setProjectId(selectedProjectId);
  }, [selectedProjectId]);

  const fetchPredictionHistory = useCallback(async () => {
    const token = localStorage.getItem('deadlineiq_token');
    if (!token || !projectId) return;
    try {
      const response = await fetch(`${API_BASE_URL}/predictions?project_id=${projectId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (result.success) setHistory(result.data || []);
    } catch (err) {
      console.error('Failed to load prediction history', err);
    }
  }, [projectId]);

  useEffect(() => {
    fetchPredictionHistory();
  }, [fetchPredictionHistory]);

  const project = useMemo(
    () => activeProjects.find((p) => p.id === projectId),
    [activeProjects, projectId],
  );

  const baselineRisk = useMemo(() => {
    if (!project) return null;
    return calculateProjectRisk(project, tasks, bugs, project.teamMembers, progressLogs);
  }, [project, tasks, bugs, progressLogs]);

  const simulatedRisk = useMemo(() => {
    if (!project || !baselineRisk) return null;
    const adjustedDeadline = new Date(project.deadline);
    adjustedDeadline.setDate(adjustedDeadline.getDate() + extraDays);

    const simulatedProject = {
      ...project,
      deadline: adjustedDeadline.toISOString().split('T')[0],
    };

    const simulatedTeam = [
      ...(project.teamMembers || []),
      ...Array.from({ length: extraDevs }, (_, i) => `sim-dev-${i}`),
    ];

    const projBugs = bugs.filter((b) => b.projectId === project.id && b.status !== 'Resolved');
    const resolvedIds = new Set(projBugs.slice(0, bugsResolved).map((b) => b.id));
    const simulatedBugs = bugs.map((b) =>
      resolvedIds.has(b.id) ? { ...b, status: 'Resolved' } : b,
    );

    const baseCalc = calculateProjectRisk(
      simulatedProject,
      tasks,
      simulatedBugs,
      simulatedTeam,
      progressLogs,
    );

    const scopePenalty = Math.round(scopeChangePct * 0.45);
    const adjustedScore = Math.max(0, Math.min(100, baseCalc.riskScore + scopePenalty));
    const adjustedLevel = adjustedScore >= 65 ? 'High' : adjustedScore >= 35 ? 'Medium' : 'Low';

    return {
      ...baseCalc,
      riskScore: adjustedScore,
      riskLevel: adjustedLevel,
      delta: adjustedScore - baselineRisk.riskScore,
    };
  }, [project, baselineRisk, extraDevs, extraDays, bugsResolved, scopeChangePct, tasks, bugs, progressLogs]);

  const maxOpenBugs = useMemo(
    () => Math.max(0, bugs.filter((b) => b.projectId === projectId && b.status !== 'Resolved').length),
    [bugs, projectId],
  );

  const handleRunSimulation = () => {
    setAnalyzing(true);
    setTimeout(() => {
      setAnalyzing(false);
      toast.success('AI Risk Simulation complete', {
        description: simulatedRisk
          ? `Projected risk score: ${simulatedRisk.riskScore}% (${simulatedRisk.riskLevel})`
          : undefined,
      });
    }, 1100);
  };

  const handleSavePrediction = async () => {
    const token = localStorage.getItem('deadlineiq_token');
    if (!token || !simulatedRisk || !projectId) {
      toast.error('Select a project and sign in to persist predictions');
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(`${API_BASE_URL}/predictions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          project_id: projectId,
          risk_score: simulatedRisk.riskScore,
          risk_level: simulatedRisk.riskLevel,
          predicted_delay_days: Math.max(0, Math.round((simulatedRisk.riskScore / 100) * 14)),
          risk_factors: simulatedRisk.diagnostics ? [simulatedRisk.diagnostics] : [],
          recommendations: simulatedRisk.recommendations || [],
        }),
      });
      const result = await response.json();
      if (result.success) {
        toast.success('Prediction saved to database');
        fetchPredictionHistory();
        if (fetchAllData) await fetchAllData();
      } else {
        toast.error(result.message || 'Failed to save prediction');
      }
    } catch {
      toast.error('Network error while saving prediction');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setExtraDevs(0);
    setExtraDays(0);
    setBugsResolved(0);
    setScopeChangePct(0);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <Select
            aria-label="Select project for risk simulation"
            selectedKey={projectId}
            onSelectionChange={(key) => {
              const next = String(key);
              setProjectId(next);
              setSelectedProjectId?.(next);
              handleReset();
            }}
            triggerClassName="min-w-[240px]"
          >
            {activeProjects.map((p) => (
              <SelectItem key={p.id} id={p.id} textValue={p.name}>
                {p.name}
              </SelectItem>
            ))}
          </Select>

          {analyzing && (
            <AgentThinking variant="wave" tone="accent" label="Simulating delivery risk" showTimer />
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" leadingIcon={RiRefreshLine} onClick={handleReset}>
            Reset
          </Button>
          <Button variant="secondary" leadingIcon={RiRadarLine} onClick={handleRunSimulation}>
            Run Analysis
          </Button>
          <Button leadingIcon={RiSave3Line} onClick={handleSavePrediction} disabled={saving || !simulatedRisk}>
            {saving ? 'Saving...' : 'Save Snapshot'}
          </Button>
        </div>
      </div>

      {/* Main Split: Simulator Sliders + Live Risk Result */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-xs lg:col-span-6">
          <div>
            <h3 className="text-title-3-semibold text-text-primary">What-If Scenario Simulator</h3>
            <p className="text-body-2-regular text-text-secondary">
              Adjust staffing, deadline buffer, defect triage, or scope to forecast risk impact in real time.
            </p>
          </div>

          <Slider
            label="Add engineers to team"
            value={extraDevs}
            onChange={(v) => setExtraDevs(Number(v))}
            minValue={0}
            maxValue={6}
            step={1}
          />

          <Slider
            label="Extend target deadline (days)"
            value={extraDays}
            onChange={(v) => setExtraDays(Number(v))}
            minValue={-14}
            maxValue={45}
            step={1}
          />

          <Slider
            label="Resolve open bugs now"
            value={bugsResolved}
            onChange={(v) => setBugsResolved(Number(v))}
            minValue={0}
            maxValue={Math.max(1, maxOpenBugs)}
            step={1}
          />

          <Slider
            label="Scope change (%)"
            value={scopeChangePct}
            onChange={(v) => setScopeChangePct(Number(v))}
            minValue={-30}
            maxValue={50}
            step={5}
          />
        </div>

        <div className="flex flex-col gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-6 shadow-xs lg:col-span-6">
          {simulatedRisk && baselineRisk ? (
            <>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-body-2-medium text-text-secondary">Projected Risk Score</p>
                  <div className="mt-1 flex items-center gap-3">
                    <span className="text-display-4-semibold text-text-primary tabular-nums">
                      {simulatedRisk.riskScore}%
                    </span>
                    <Chip variant="bold" color={getRiskChipColor(simulatedRisk.riskLevel)}>
                      {simulatedRisk.riskLevel} Risk
                    </Chip>
                    {simulatedRisk.delta !== 0 && (
                      <Chip variant="caption" color={simulatedRisk.delta < 0 ? 'lime' : 'rose'}>
                        {simulatedRisk.delta > 0 ? `+${simulatedRisk.delta}%` : `${simulatedRisk.delta}%`} vs baseline
                      </Chip>
                    )}
                  </div>
                </div>
                <Chip variant="caption" color="soft">
                  Baseline {baselineRisk.riskScore}%
                </Chip>
              </div>

              <Meter
                label="Baseline vs. Simulated Exposure"
                value={simulatedRisk.riskScore}
                valueLabel={`${simulatedRisk.riskScore} / 100`}
                tone={
                  simulatedRisk.riskScore >= 65
                    ? 'error'
                    : simulatedRisk.riskScore >= 35
                      ? 'warning'
                      : 'default'
                }
              />

              <div className="rounded-2xl bg-background-secondary-default p-4 text-body-2-regular text-text-secondary">
                {simulatedRisk.diagnostics}
              </div>

              <Accordion defaultExpandedKeys={['recommendations']}>
                <AccordionItem id="recommendations" title="AI Mitigation Recommendations">
                  <div className="flex flex-col gap-2">
                    {(simulatedRisk.recommendations || []).map((rec, i) => (
                      <div key={i} className="flex items-start gap-2 text-body-2-regular text-text-primary">
                        <RiLightbulbLine className="mt-0.5 size-4 shrink-0 text-accent-600" aria-hidden />
                        <span>{rec}</span>
                      </div>
                    ))}
                  </div>
                </AccordionItem>
              </Accordion>
            </>
          ) : (
            <p className="text-body-regular text-text-tertiary">Select an active project to simulate risk.</p>
          )}
        </div>
      </div>

      {/* Persisted Prediction History Table */}
      <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default shadow-xs">
        <div className="px-5 py-4">
          <h3 className="text-title-3-semibold text-text-primary">Saved Prediction Snapshots</h3>
          <p className="text-body-2-regular text-text-secondary">
            Historical risk runs persisted in TiDB / MySQL
          </p>
        </div>
        <Table aria-label="Prediction history">
          <TableHeader>
            <TableColumn isRowHeader>Date</TableColumn>
            <TableColumn>Risk Level</TableColumn>
            <TableColumn>Score</TableColumn>
            <TableColumn>Delay Estimate</TableColumn>
            <TableColumn>Primary Note</TableColumn>
          </TableHeader>
          <TableBody>
            {history.length === 0 ? (
              <TableRow>
                <TableCell>No saved snapshots yet.</TableCell>
                <TableCell>—</TableCell>
                <TableCell>—</TableCell>
                <TableCell>—</TableCell>
                <TableCell>Click &ldquo;Save Snapshot&rdquo; to record this forecast.</TableCell>
              </TableRow>
            ) : (
              history.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{formatDate(item.createdAt || item.prediction_date)}</TableCell>
                  <TableCell>
                    <Chip variant="caption" color={getRiskChipColor(item.risk_level)}>
                      {item.risk_level}
                    </Chip>
                  </TableCell>
                  <TableCell className="tabular-nums">{item.risk_score}%</TableCell>
                  <TableCell className="tabular-nums">{item.predicted_delay_days || 0} days</TableCell>
                  <TableCell className="max-w-md truncate">
                    {Array.isArray(item.risk_factors) ? item.risk_factors[0] || '—' : '—'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
