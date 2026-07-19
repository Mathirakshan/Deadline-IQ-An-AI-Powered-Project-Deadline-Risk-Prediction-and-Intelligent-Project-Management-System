import React, { useState, useEffect, useMemo ,useCallback} from 'react';
import { useApp, calculateProjectRisk } from '../context/AppContext';
import { 
  Sliders, 
  HelpCircle, 
  Lightbulb, 
  Calendar, 
  TrendingUp, 
  Info,
  Users,
  Bug,
  ListTodo,
  TrendingDown,
  Activity,
  DollarSign
} from 'lucide-react';

// Helper to format relative dates in simulator
const getRelativeDate = (daysOffset) => {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().split('T')[0];
};

export default function RiskPrediction({ selectedProjectId, setSelectedProjectId }) {
  const { projects, tasks, bugs, progressLogs, fetchAllData } = useApp();

  const activeProjects = useMemo(() => projects.filter(p => !p.isArchived), [projects]);

  // Selected project for analysis
  const [projectId, setProjectId] = useState(() => {
    if (selectedProjectId) return selectedProjectId;
    return activeProjects.length > 0 ? activeProjects[0].id : '';
  });

  const [history, setHistory] = useState([]);

  // Fetch prediction history for selected project
  const fetchPredictionHistory = useCallback(async () => {
    const token = localStorage.getItem('deadlineiq_token');
    if (!token || !projectId) return;
    try {
      const response = await fetch(`http://localhost:5000/api/v1/predictions?project_id=${projectId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        setHistory(result.data);
      }
    } catch (err) {
      console.error('Failed to load prediction history', err);
    }
  }, [projectId]);

  useEffect(() => {
    fetchPredictionHistory();
  }, [fetchPredictionHistory]);

  // Keep internal state aligned if parent selection changes
  useEffect(() => {
    if (selectedProjectId) {
      setProjectId(selectedProjectId);
    }
  }, [selectedProjectId]);

  // Synchronize parent state if selection changes here
  const handleProjectChange = (e) => {
    const nextId = e.target.value;
    setProjectId(nextId);
    if (setSelectedProjectId) {
      setSelectedProjectId(nextId);
    }
  };

  const handleSavePrediction = async () => {
    const token = localStorage.getItem('deadlineiq_token');
    if (!token || !outputs) return;
    try {
      const response = await fetch(`http://localhost:5000/api/v1/predictions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          project_id: projectId,
          risk_score: outputs.riskScore,
          risk_level: outputs.riskLevel,
          predicted_delay_days: Math.max(0, outputs.stats.delayedTasks * 3),
          risk_factors: outputs.diagnostics ? [outputs.diagnostics] : [],
          recommendations: outputs.recommendations
        })
      });
      const result = await response.json();
      if (result.success) {
        alert("Prediction persisted to database successfully.");
        fetchPredictionHistory();
        await fetchAllData(); // sync dashboard state
      } else {
        alert(result.message || "Failed to save prediction.");
      }
    } catch (err) {
      console.error('Failed to save prediction', err);
    }
  };

  const project = useMemo(() => {
    return activeProjects.find(p => p.id === projectId);
  }, [activeProjects, projectId]);

  // Form override inputs for What-If scenarios (TASK 3)
  const [totalTasks, setTotalTasks] = useState(10);
  const [completedTasks, setCompletedTasks] = useState(5);
  const [pendingTasks, setPendingTasks] = useState(5);
  const [bugsCount, setBugsCount] = useState(2);
  const [criticalBugs, setCriticalBugs] = useState(0);
  const [daysPassed, setDaysPassed] = useState(20);
  const [totalDays, setTotalDays] = useState(40);
  const [teamSize, setTeamSize] = useState(3);
  const [attendance, setAttendance] = useState(95);
  const [productivity, setProductivity] = useState(100);

  // Sync inputs with actual project data when selected project changes
  useEffect(() => {
    if (!project) return;
    
    const projTasks = tasks.filter(t => t.projectId === project.id);
    const totalT = projTasks.length;
    const completedT = projTasks.filter(t => t.status === 'Completed').length;
    const pendingT = totalT - completedT;

    const projBugs = bugs.filter(b => b.projectId === project.id && b.status !== 'Resolved');
    const criticalB = projBugs.filter(b => b.severity === 'Critical').length;
    const totalB = projBugs.length;

    const start = new Date(project.startDate);
    const deadline = new Date(project.deadline);
    const today = new Date();
    
    const totalD = Math.max(1, Math.round((deadline - start) / (1000 * 60 * 60 * 24)));
    const elapsedD = Math.max(0, Math.round((today - start) / (1000 * 60 * 60 * 24)));

    setTotalTasks(totalT || 5);
    setCompletedTasks(completedT || 0);
    setPendingTasks(pendingT || 5);
    setBugsCount(totalB);
    setCriticalBugs(criticalB);
    setTotalDays(totalD);
    setDaysPassed(Math.min(totalD, elapsedD));
    setTeamSize(project.teamMembers.length || 1);
    
    // Default attendance and productivity estimation based on actual logs
    const projectDevLogs = progressLogs.filter(log => project.teamMembers.includes(log.developerId));
    if (projectDevLogs.length > 0) {
      const activeDays = new Set(projectDevLogs.map(l => l.date)).size || 1;
      const expectedHours = activeDays * (project.teamMembers.length || 1) * 8;
      const actualHoursLogged = projectDevLogs.reduce((sum, log) => sum + log.hoursWorked, 0);
      const att = Math.max(50, Math.min(100, Math.round((actualHoursLogged / Math.max(1, expectedHours)) * 100)));
      setAttendance(att);
      
      const completedProjectTasks = projTasks.filter(t => t.status === 'Completed' && t.actualHours > 0);
      if (completedProjectTasks.length > 0) {
        const totalEstHours = completedProjectTasks.reduce((sum, t) => sum + (t.estimatedHours || 8), 0);
        const totalActHours = completedProjectTasks.reduce((sum, t) => sum + t.actualHours, 0);
        const prod = Math.max(40, Math.min(150, Math.round((totalEstHours / Math.max(1, totalActHours)) * 100)));
        setProductivity(prod);
      } else {
        setProductivity(100);
      }
    } else {
      setAttendance(95);
      setProductivity(100);
    }
  }, [project, tasks, bugs, progressLogs]);

  // Adjust pending tasks automatically when total or completed change
  const handleTotalTasksChange = (val) => {
    const num = Number(val);
    setTotalTasks(num);
    setPendingTasks(Math.max(0, num - completedTasks));
  };

  const handleCompletedTasksChange = (val) => {
    const num = Number(val);
    if (num > totalTasks) {
      setTotalTasks(num);
      setCompletedTasks(num);
      setPendingTasks(0);
    } else {
      setCompletedTasks(num);
      setPendingTasks(totalTasks - num);
    }
  };

  // Re-calculate output parameters dynamically in real time
  const outputs = useMemo(() => {
    if (!project) return null;

    // Simulate project elements to fit calculateProjectRisk model interface
    const simulatedProject = {
      ...project,
      teamMembers: Array.from({ length: teamSize }, (_, i) => `sim-usr-${i}`),
      startDate: new Date(Date.now() - daysPassed * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      deadline: new Date(Date.now() + (totalDays - daysPassed) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    };

    const simulatedTasks = [
      ...Array.from({ length: completedTasks }, (_, i) => ({
        id: `sim-tsk-c-${i}`, projectId: project.id, status: 'Completed', estimatedHours: 12, completionPercent: 100, actualHours: 12
      })),
      ...Array.from({ length: pendingTasks }, (_, i) => ({
        id: `sim-tsk-p-${i}`, projectId: project.id, status: 'Todo', estimatedHours: 16, completionPercent: 0, actualHours: 0
      }))
    ];

    const simulatedBugs = [
      ...Array.from({ length: criticalBugs }, (_, i) => ({
        id: `sim-bug-c-${i}`, projectId: project.id, status: 'Open', severity: 'Critical'
      })),
      ...Array.from({ length: Math.max(0, bugsCount - criticalBugs) }, (_, i) => ({
        id: `sim-bug-h-${i}`, projectId: project.id, status: 'Open', severity: 'High'
      }))
    ];

    // Simulate logs for attendance and productivity calculations
    const simulatedLogs = [];
    const simulatedDays = Math.max(1, daysPassed);
    
    // Reconstruct fake progress log hours worked based on attendance slider
    // expectedHours = simulatedDays * teamSize * 8
    const expectedHours = simulatedDays * teamSize * 8;
    const actualHoursToLog = Math.round((attendance / 100) * expectedHours);
    const hoursPerDevDay = Math.round(actualHoursToLog / (simulatedDays * teamSize) * 10) / 10;
    
    for (let d = 0; d < simulatedDays; d++) {
      for (let u = 0; u < teamSize; u++) {
        simulatedLogs.push({
          date: getRelativeDate(-d),
          developerId: `sim-usr-${u}`,
          hoursWorked: hoursPerDevDay,
          tasksCompleted: d % 3 === 0 ? 1 : 0
        });
      }
    }

    // Call advanced calculator
    const analysis = calculateProjectRisk(simulatedProject, simulatedTasks, simulatedBugs, simulatedProject.teamMembers, simulatedLogs);

    // Manual override adjustments if sliders shift from logs calculation
    // Scale productivity factor directly
    let score = analysis.riskScore;
    if (productivity < 90) {
      score += Math.round((90 - productivity) * 0.4);
    }
    score = Math.max(0, Math.min(100, score));

    let level = 'Low';
    if (score >= 85) level = 'Critical';
    else if (score >= 65) level = 'High';
    else if (score >= 35) level = 'Medium';

    return {
      ...analysis,
      riskScore: score,
      riskLevel: level
    };
  }, [project, totalTasks, completedTasks, pendingTasks, bugsCount, criticalBugs, daysPassed, totalDays, teamSize, attendance, productivity]);

  // SVG Gauge calculations
  const gaugeStrokeDash = useMemo(() => {
    if (!outputs) return '0 100';
    const radius = 15.915;
    const circ = 2 * Math.PI * radius; // ~100
    const riskVal = outputs.riskScore;
    return `${riskVal} ${100 - riskVal}`;
  }, [outputs]);

  if (!project) {
    return (
      <div className="card" style={styles.emptyState}>
        <h3>Please select or create an active project to run prediction models.</h3>
      </div>
    );
  }

  const getRiskColor = (level) => {
    switch (level) {
      case 'Critical': return '#dc2626'; // Dark Red
      case 'High': return 'var(--status-danger)'; // Red
      case 'Medium': return 'var(--status-warning)'; // Amber
      default: return 'var(--status-success)'; // Green
    }
  };

  return (
    <div style={styles.container}>
      {/* Selector card */}
      <div className="card" style={styles.selectorCard}>
        <div style={styles.selectorRow}>
          <Sliders size={18} style={{ color: 'var(--color-purple)' }} />
          <h3 style={styles.selectorTitle}>DeadlineIQ Project Simulator:</h3>
          <select 
            className="form-input" 
            style={styles.projectSelect}
            value={projectId}
            onChange={handleProjectChange}
          >
            {activeProjects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div style={styles.whatIfAlert}>
          <Info size={14} />
          <span><b>What-If Simulator Mode:</b> Drag sliders to test dynamic resource allocation or project scope shifts on risk forecast.</span>
        </div>
      </div>

      <div className="model-grid" style={styles.modelGrid}>
        
        {/* LEFT PANEL: INPUT FORM */}
        <div className="card" style={styles.leftPanel}>
          <h3 style={styles.panelTitle}>Simulation Parameters</h3>
          <p style={styles.panelSubtitle}>Tweak parameters to see immediate score projections</p>

          <div style={styles.formContainer}>
            {/* Tasks section */}
            <div className="input-section-sim" style={styles.inputSection}>
              <div style={styles.sectionHeader}>
                <ListTodo size={16} />
                <span>Task Distribution</span>
              </div>
              
              <div className="form-group">
                <div style={styles.sliderLabelRow}>
                  <span>Total Project Tasks: {totalTasks}</span>
                </div>
                <input 
                  type="range" min="1" max="100" 
                  style={styles.slider}
                  value={totalTasks}
                  onChange={e => handleTotalTasksChange(e.target.value)}
                />
              </div>

              <div className="form-group">
                <div style={styles.sliderLabelRow}>
                  <span>Completed Tasks: {completedTasks}</span>
                  <span style={styles.subtextPercentage}>({Math.round((completedTasks / totalTasks) * 100)}%)</span>
                </div>
                <input 
                  type="range" min="0" max={totalTasks}
                  style={styles.slider}
                  value={completedTasks}
                  onChange={e => handleCompletedTasksChange(e.target.value)}
                />
              </div>
            </div>

            {/* Bugs section */}
            <div className="input-section-sim" style={styles.inputSection}>
              <div style={styles.sectionHeader}>
                <Bug size={16} />
                <span>Quality Metrics & Defect Backlog</span>
              </div>
              
              <div className="form-group">
                <div style={styles.sliderLabelRow}>
                  <span>Active Bugs backlog: {bugsCount}</span>
                </div>
                <input 
                  type="range" min="0" max="30"
                  style={styles.slider}
                  value={bugsCount}
                  onChange={e => {
                    const val = Number(e.target.value);
                    setBugsCount(val);
                    if (criticalBugs > val) setCriticalBugs(val);
                  }}
                />
              </div>

              <div className="form-group">
                <div style={styles.sliderLabelRow}>
                  <span>Of which Critical bugs: {criticalBugs}</span>
                </div>
                <input 
                  type="range" min="0" max={bugsCount}
                  style={styles.slider}
                  value={criticalBugs}
                  onChange={e => setCriticalBugs(Number(e.target.value))}
                />
              </div>
            </div>

            {/* Resources / Attendance Section */}
            <div className="input-section-sim" style={styles.inputSection}>
              <div style={styles.sectionHeader}>
                <Users size={16} />
                <span>Human Resources & Productivity</span>
              </div>

              <div style={styles.formRow}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Team Size (devs)</label>
                  <input 
                    type="number" className="form-input" min="1" max="15"
                    value={teamSize}
                    onChange={e => setTeamSize(Math.max(1, Number(e.target.value)))}
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Total Days Allowed</label>
                  <input 
                    type="number" className="form-input" min="1"
                    value={totalDays}
                    onChange={e => setTotalDays(Math.max(1, Number(e.target.value)))}
                  />
                </div>
              </div>

              <div className="form-group">
                <div style={styles.sliderLabelRow}>
                  <span>Average Attendance: {attendance}%</span>
                </div>
                <input 
                  type="range" min="50" max="100"
                  style={styles.slider}
                  value={attendance}
                  onChange={e => setAttendance(Number(e.target.value))}
                />
              </div>

              <div className="form-group">
                <div style={styles.sliderLabelRow}>
                  <span>Productivity Yield: {productivity}%</span>
                </div>
                <input 
                  type="range" min="40" max="150"
                  style={styles.slider}
                  value={productivity}
                  onChange={e => setProductivity(Number(e.target.value))}
                />
              </div>
            </div>

          </div>
        </div>

        {/* RIGHT PANEL: OUTPUT SCORE & ANALYSIS */}
        <div style={styles.rightCol}>
          {/* Output Score card */}
          <div className="card" style={styles.scoreCard}>
            <h3 style={styles.panelTitle}>AI Prediction Diagnostics</h3>
            <span style={styles.panelSubtitle}>Calculated project risk metrics</span>

            <div style={styles.gaugeRow}>
              {/* SVG semi circle gauge */}
              <div style={styles.gaugeContainer}>
                <svg width="150" height="150" viewBox="0 0 36 36">
                  {/* Background Arc */}
                  <circle cx="18" cy="18" r="15.915" fill="none" stroke="var(--bg-tertiary)" strokeWidth="3" />
                  {/* Value Arc colored depending on risk level */}
                  <circle 
                    cx="18" cy="18" r="15.915" 
                    fill="none" 
                    stroke={getRiskColor(outputs?.riskLevel)} 
                    strokeWidth="3" 
                    strokeDasharray={gaugeStrokeDash} 
                    strokeDashoffset="25" 
                    style={{ transition: 'stroke-dasharray 0.5s ease' }}
                  />
                </svg>
                <div style={styles.gaugeInsideText}>
                  <span style={styles.gaugePercentage}>{outputs?.riskScore}%</span>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>RISK</span>
                </div>
              </div>

              {/* Status breakdown card */}
              <div style={styles.statusDescriptionBlock}>
                <div style={styles.badgeIndicatorRow}>
                  <span 
                    className="badge" 
                    style={{ 
                      fontSize: '14px', 
                      padding: '6px 14px',
                      backgroundColor: outputs?.riskLevel === 'Critical' ? 'rgba(220, 38, 38, 0.1)' : 
                                       outputs?.riskLevel === 'High' ? 'var(--status-danger-bg)' : 
                                       outputs?.riskLevel === 'Medium' ? 'var(--status-warning-bg)' : 'var(--status-success-bg)',
                      color: getRiskColor(outputs?.riskLevel)
                    }}
                  >
                    {outputs?.riskLevel} RISK
                  </span>
                </div>
                
                <div style={styles.estCompBlock}>
                  <Calendar size={15} style={{ color: 'var(--text-muted)' }} />
                  <div style={styles.estCompText}>
                    <span style={styles.estLabel}>Projected Delivery:</span>
                    <span style={styles.estVal}>{outputs?.estimatedCompletionDate}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* AI Diagnostics paragraph (TASK 3) */}
            <div style={styles.diagnosticsBox}>
              <h4 style={styles.diagnosticsHeader}>AI Diagnostics Summary</h4>
              <p style={styles.diagnosticsText}>{outputs?.diagnostics}</p>
            </div>

            <div style={{ marginTop: '16px' }}>
              <button 
                className="btn btn-primary" 
                onClick={handleSavePrediction} 
                style={{ width: '100%', padding: '10px 16px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}
              >
                Persist Forecast to MySQL
              </button>
            </div>
          </div>

          {/* Advanced Analytics Indicators (TASK 3 - 14 parameters display) */}
          <div className="card" style={styles.statsDetailsCard}>
            <h3 style={styles.panelTitle}>AI Evaluation Indicators</h3>
            <p style={styles.panelSubtitle}>14 project variables analyzed in real-time</p>
            
            <div style={styles.metricsGrid} className="metrics-grid">
              <div style={styles.metricItem}>
                <span style={styles.metricLabel}>Task Completeness</span>
                <span style={styles.metricValue}>{Math.round((completedTasks / totalTasks) * 100)}%</span>
              </div>
              <div style={styles.metricItem}>
                <span style={styles.metricLabel}>Timeline Elapsed</span>
                <span style={styles.metricValue}>{Math.round((daysPassed / totalDays) * 100)}%</span>
              </div>
              <div style={styles.metricItem}>
                <span style={styles.metricLabel}>Delayed Deliverables</span>
                <span style={{...styles.metricValue, color: (totalDays - daysPassed < 5) ? 'var(--status-danger)' : 'inherit'}}>
                  {outputs?.stats?.delayedTasks || 0} tasks
                </span>
              </div>
              <div style={styles.metricItem}>
                <span style={styles.metricLabel}>Defect backlog count</span>
                <span style={{...styles.metricValue, color: bugsCount > 0 ? 'var(--status-warning)' : 'inherit'}}>
                  {bugsCount} ({criticalBugs} critical)
                </span>
              </div>
              <div style={styles.metricItem}>
                <span style={styles.metricLabel}>Developer Productivity</span>
                <span style={styles.metricValue}>{productivity}%</span>
              </div>
              <div style={styles.metricItem}>
                <span style={styles.metricLabel}>Team Velocity yield</span>
                <span style={styles.metricValue}>{outputs?.stats?.teamVelocity || 0} tasks/day</span>
              </div>
              <div style={styles.metricItem}>
                <span style={styles.metricLabel}>Burn-down Rate req.</span>
                <span style={styles.metricValue}>{outputs?.stats?.burnDownRate || 0} hrs/day</span>
              </div>
              <div style={styles.metricItem}>
                <span style={styles.metricLabel}>Average Attendance</span>
                <span style={styles.metricValue}>{attendance}%</span>
              </div>
              <div style={styles.metricItem}>
                <span style={styles.metricLabel}>Deadline Proximity</span>
                <span style={{...styles.metricValue, color: (totalDays - daysPassed < 10) ? 'var(--status-danger)' : 'inherit'}}>
                  {totalDays - daysPassed} days left
                </span>
              </div>
              <div style={styles.metricItem}>
                <span style={styles.metricLabel}>Resource Utilization</span>
                <span style={{...styles.metricValue, color: (outputs?.stats?.resourceUtilization > 100) ? 'var(--status-danger)' : 'inherit'}}>
                  {outputs?.stats?.resourceUtilization || 0}%
                </span>
              </div>
              <div style={styles.metricItem}>
                <span style={styles.metricLabel}>Sprint Completion</span>
                <span style={styles.metricValue}>{outputs?.stats?.sprintCompletionPercent || 0}%</span>
              </div>
              <div style={styles.metricItem}>
                <span style={styles.metricLabel}>Budget utilization</span>
                <span style={styles.metricValue}>{outputs?.stats?.budgetUtilization || 0}%</span>
              </div>
              <div style={styles.metricItem}>
                <span style={styles.metricLabel}>Workload Balance</span>
                <span style={styles.metricValue}>{outputs?.stats?.teamWorkload || 0} tasks/dev</span>
              </div>
              <div style={styles.metricItem}>
                <span style={styles.metricLabel}>Avg Completion Speed</span>
                <span style={styles.metricValue}>{outputs?.stats?.avgCompletionTime || 0} hrs/task</span>
              </div>
            </div>
          </div>

          {/* Recommendations Card */}
          <div className="card" style={styles.recCard}>
            <div style={styles.recHeader}>
              <Lightbulb size={18} style={{ color: 'var(--status-warning)' }} />
              <h3 style={styles.recTitle}>AI Remedial Recommendations</h3>
            </div>
            
            <div style={styles.recList}>
              {outputs?.recommendations.map((rec, index) => (
                <div key={index} style={styles.recItem}>
                  <div style={styles.recDot} />
                  <span style={styles.recText}>{rec}</span>
                </div>
              ))}
            </div>
          </div>

          {/* MySQL Prediction History Log */}
          <div className="card" style={{ ...styles.statsDetailsCard, marginTop: '20px' }}>
            <h3 style={styles.panelTitle}>MySQL Prediction History Log</h3>
            <p style={styles.panelSubtitle}>Past calculated risk records stored in database</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '12px', maxHeight: '180px', overflowY: 'auto' }}>
              {history.length === 0 ? (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', padding: '10px 0' }}>No historical predictions found.</span>
              ) : (
                history.map((hist, idx) => (
                  <div key={hist.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border-color)', fontSize: '12px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span style={{ fontWeight: 600, color: getRiskColor(hist.risk_level) }}>{hist.risk_level} Risk ({hist.risk_score}%)</span>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{new Date(hist.prediction_date).toLocaleString()}</span>
                    </div>
                    <div style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>
                      <span>Delay: {hist.predicted_delay_days} days</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  selectorCard: {
    padding: '16px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  selectorRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    flexWrap: 'wrap',
  },
  selectorTitle: {
    fontSize: '15px',
    fontWeight: 700,
    fontFamily: 'var(--font-heading)',
  },
  projectSelect: {
    paddingTop: '6px',
    paddingBottom: '6px',
    minWidth: '220px',
  },
  whatIfAlert: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: 'var(--color-blue-light)',
    color: 'var(--color-blue)',
    padding: '8px 12px',
    borderRadius: 'var(--radius-sm)',
    fontSize: '12px',
  },
  emptyState: {
    padding: '40px',
    textAlign: 'center',
    color: 'var(--text-muted)',
  },
  modelGrid: {
    display: 'grid',
    gridTemplateColumns: '1.2fr 1fr',
    gap: '20px',
  },
  leftPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  panelTitle: {
    fontSize: '16px',
    fontWeight: 700,
    fontFamily: 'var(--font-heading)',
  },
  panelSubtitle: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    marginTop: '-6px',
  },
  formContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
    marginTop: '10px',
  },
  inputSection: {
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '16px',
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontWeight: 600,
    fontSize: '13px',
    color: 'var(--color-purple)',
    marginBottom: '12px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  sliderLabelRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '13px',
    fontWeight: 500,
    marginBottom: '6px',
  },
  subtextPercentage: {
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  slider: {
    width: '100%',
    accentColor: 'var(--color-purple)',
    cursor: 'pointer',
    height: '6px',
    borderRadius: 'var(--radius-full)',
  },
  formRow: {
    display: 'flex',
    gap: '12px',
  },
  rightCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  scoreCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  gaugeRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '32px',
    marginTop: '10px',
    flexWrap: 'wrap',
  },
  gaugeContainer: {
    position: 'relative',
    width: '140px',
    height: '140px',
  },
  gaugeInsideText: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gaugePercentage: {
    fontSize: '32px',
    fontWeight: 800,
    lineHeight: 1,
    fontFamily: 'var(--font-heading)',
  },
  statusDescriptionBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    alignItems: 'center',
  },
  badgeIndicatorRow: {
    display: 'flex',
    justifyContent: 'center',
  },
  estCompBlock: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: 'var(--bg-tertiary)',
    padding: '10px 14px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-color)',
  },
  estCompText: {
    display: 'flex',
    flexDirection: 'column',
  },
  estLabel: {
    fontSize: '10px',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    fontWeight: 600,
  },
  estVal: {
    fontSize: '13.5px',
    fontWeight: 700,
  },
  diagnosticsBox: {
    backgroundColor: 'var(--bg-tertiary)',
    border: '1px solid var(--border-color)',
    padding: '16px',
    borderRadius: 'var(--radius-md)',
    marginTop: '10px',
  },
  diagnosticsHeader: {
    fontSize: '13.5px',
    fontWeight: 700,
    color: 'var(--color-purple)',
    marginBottom: '8px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  diagnosticsText: {
    fontSize: '13.5px',
    lineHeight: 1.5,
    color: 'var(--text-secondary)',
  },
  statsDetailsCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '12px',
    marginTop: '10px',
  },
  metricItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    backgroundColor: 'var(--bg-tertiary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '10px 12px',
  },
  metricLabel: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  metricValue: {
    fontSize: '14.5px',
    fontWeight: 700,
    color: 'var(--text-primary)',
  },
  recCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  recHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '10px',
  },
  recTitle: {
    fontSize: '15px',
    fontWeight: 700,
    fontFamily: 'var(--font-heading)',
  },
  recList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  recItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
  },
  recDot: {
    width: '6px',
    height: '6px',
    borderRadius: 'var(--radius-full)',
    backgroundColor: 'var(--color-purple)',
    marginTop: '6px',
    flexShrink: 0,
  },
  recText: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    lineHeight: 1.4,
  },
};
