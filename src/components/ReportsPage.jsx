import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useApp, calculateProjectRisk } from '../context/AppContext';
import { 
  FileText, 
  Printer, 
  Download, 
  Calendar, 
  Award, 
  AlertTriangle, 
  TrendingUp,
  BarChart4,
  Bug,
  Users,
  Clock,
  Briefcase,
  Layers,
  ArrowRight,
  TrendingDown,
  DollarSign,
  Trash2
} from 'lucide-react';

export default function ReportsPage() {
  const { projects, tasks, bugs, users, progressLogs } = useApp();

  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id || '');
  const [activeReportTab, setActiveReportTab] = useState('executive'); // 'executive' | 'productivity' | 'risk' | 'bugs'
  const [reportsHistory, setReportsHistory] = useState([]);

  // Fetch reports history from backend MySQL
  const fetchReportsHistory = useCallback(async () => {
    const token = localStorage.getItem('deadlineiq_token');
    if (!token || !selectedProjectId) return;
    try {
      const response = await fetch(`http://localhost:5000/api/v1/reports?project_id=${selectedProjectId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        setReportsHistory(result.data);
      }
    } catch (err) {
      console.error('Failed to load reports history', err);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    fetchReportsHistory();
  }, [fetchReportsHistory]);

  const handleSaveReport = async () => {
    const token = localStorage.getItem('deadlineiq_token');
    if (!token || !reportData) return;
    try {
      const typeMapping = {
        'executive': 'Executive Overview',
        'risk': 'Risk Analysis',
        'productivity': 'Resource Utilization',
        'bugs': 'Sprint Summary'
      };
      const response = await fetch(`http://localhost:5000/api/v1/reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          project_id: selectedProjectId,
          report_type: typeMapping[activeReportTab] || 'Risk Analysis',
          report_data: reportData
        })
      });
      const result = await response.json();
      if (result.success) {
        alert("Report persisted to MySQL database successfully.");
        fetchReportsHistory();
      } else {
        alert(result.message || "Failed to save report.");
      }
    } catch (err) {
      console.error('Failed to save report', err);
    }
  };

  const handleDeleteReport = async (reportId) => {
    const token = localStorage.getItem('deadlineiq_token');
    if (!token) return;
    if (!window.confirm("Are you sure you want to permanently delete this report from the database?")) return;
    try {
      const response = await fetch(`http://localhost:5000/api/v1/reports/${reportId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        alert("Report deleted from MySQL.");
        fetchReportsHistory();
      }
    } catch (err) {
      console.error('Failed to delete report', err);
    }
  };

  // Current Project details
  const currentProject = useMemo(() => {
    return projects.find(p => p.id === selectedProjectId);
  }, [projects, selectedProjectId]);

  // Aggregate project statistics for reports
  const reportData = useMemo(() => {
    if (!currentProject) return null;

    const projTasks = tasks.filter(t => t.projectId === currentProject.id);
    const totalT = projTasks.length;
    const completedT = projTasks.filter(t => t.status === 'Completed').length;
    const pendingT = totalT - completedT;

    const projBugs = bugs.filter(b => b.projectId === currentProject.id);
    const activeBugsList = projBugs.filter(b => b.status !== 'Resolved');

    // Call advanced calculator
    const risk = calculateProjectRisk(currentProject, tasks, bugs, currentProject.teamMembers, progressLogs);

    // Logs related to project
    const logs = progressLogs.filter(log => currentProject.teamMembers.includes(log.developerId));
    const totalHoursLogged = logs.reduce((sum, log) => sum + log.hoursWorked, 0);
    const totalBugsFixed = logs.reduce((sum, log) => sum + log.bugsFixed, 0);

    return {
      totalTasks: totalT,
      completedTasks: completedT,
      pendingTasks: pendingT,
      projTasks,
      activeBugs: activeBugsList.length,
      activeBugsList,
      allBugs: projBugs,
      riskScore: risk.riskScore,
      riskLevel: risk.riskLevel,
      diagnostics: risk.diagnostics,
      estCompDate: risk.estimatedCompletionDate,
      recommendations: risk.recommendations,
      totalHoursLogged,
      totalBugsFixed,
      stats: risk.stats
    };
  }, [currentProject, tasks, bugs, progressLogs]);

  // Print Report Handler
  const handlePrint = () => {
    window.print();
  };

  // Export CSV Handler (TASK 4)
  const handleExportCSV = () => {
    if (!currentProject || !reportData) return;

    let csvContent = "data:text/csv;charset=utf-8,";
    
    // Header
    csvContent += `DeadlineIQ Operational Audit Report\n`;
    csvContent += `Generated,${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}\n`;
    csvContent += `Project Name,${currentProject.name}\n`;
    csvContent += `Client,${currentProject.clientName}\n`;
    csvContent += `Timeline,${currentProject.startDate} to ${currentProject.deadline}\n`;
    csvContent += `Budget,${currentProject.budget}\n`;
    csvContent += `AI Risk Score,${reportData.riskScore}%\n`;
    csvContent += `AI Risk Level,${reportData.riskLevel}\n\n`;

    // Metrics Row
    csvContent += "METRIC,VALUE\n";
    csvContent += `Task Completion,${reportData.stats.taskCompletionPercent}%\n`;
    csvContent += `Timeline Progress,${reportData.stats.timeProgressPercent}%\n`;
    csvContent += `Delayed Tasks,${reportData.stats.delayedTasks}\n`;
    csvContent += `Attendance Yield,${reportData.stats.attendance}%\n`;
    csvContent += `Productivity Score,${reportData.stats.productivity}%\n`;
    csvContent += `Team Velocity,${reportData.stats.teamVelocity} tasks/day\n`;
    csvContent += `Burndown Velocity Required,${reportData.stats.burnDownRate} hrs/day\n`;
    csvContent += `Resource Utilization,${reportData.stats.resourceUtilization}%\n`;
    csvContent += `Sprint Completion Rate,${reportData.stats.sprintCompletionPercent}%\n`;
    csvContent += `Budget Utilization,${reportData.stats.budgetUtilization}%\n`;
    csvContent += `Team Workload,${reportData.stats.teamWorkload} tasks/dev\n`;
    csvContent += `Average Task Completion Speed,${reportData.stats.avgCompletionTime} hrs\n\n`;

    // Tasks Grid
    csvContent += "TASK NAME,PRIORITY,DUE DATE,COMPLETENESS,STATUS\n";
    reportData.projTasks.forEach(t => {
      csvContent += `"${t.title.replace(/"/g, '""')}",${t.priority},${t.dueDate},${t.completionPercent}%,${t.status}\n`;
    });
    
    csvContent += "\nBUG BACKLOG,SEVERITY,STATUS\n";
    reportData.allBugs.forEach(b => {
      csvContent += `"${b.title.replace(/"/g, '""')}",${b.severity},${b.status}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `DeadlineIQ_Report_${currentProject.id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // SVGs Chart components designed inline for print-readiness
  const renderBugSeverityPie = () => {
    if (!reportData) return null;
    const bugsList = reportData.allBugs;
    if (bugsList.length === 0) {
      return <div style={styles.chartEmpty}>No bugs reported in project.</div>;
    }
    const critical = bugsList.filter(b => b.severity === 'Critical').length;
    const high = bugsList.filter(b => b.severity === 'High').length;
    const medium = bugsList.filter(b => b.severity === 'Medium').length;
    const low = bugsList.filter(b => b.severity === 'Low').length;
    
    // Draw a horizontal bar stack representing severity distribution
    const total = bugsList.length;
    const critPct = (critical / total) * 100;
    const highPct = (high / total) * 100;
    const medPct = (medium / total) * 100;
    const lowPct = (low / total) * 100;

    return (
      <div style={styles.customChartContainer}>
        <div style={styles.chartLegend}>
          <div style={styles.legendItem}>
            <span style={{...styles.legendDot, backgroundColor: '#dc2626'}} />
            <span>Critical: {critical} ({Math.round(critPct)}%)</span>
          </div>
          <div style={styles.legendItem}>
            <span style={{...styles.legendDot, backgroundColor: 'var(--status-danger)'}} />
            <span>High: {high} ({Math.round(highPct)}%)</span>
          </div>
          <div style={styles.legendItem}>
            <span style={{...styles.legendDot, backgroundColor: 'var(--status-warning)'}} />
            <span>Medium: {medium} ({Math.round(medPct)}%)</span>
          </div>
          <div style={styles.legendItem}>
            <span style={{...styles.legendDot, backgroundColor: 'var(--status-success)'}} />
            <span>Low: {low} ({Math.round(lowPct)}%)</span>
          </div>
        </div>
        
        {/* SVG Horizontal Stacked bar */}
        <svg width="100%" height="32" style={{ borderRadius: 'var(--radius-sm)', marginTop: '12px' }}>
          <rect x="0" y="0" width={`${critPct}%`} height="32" fill="#dc2626" />
          <rect x={`${critPct}%`} y="0" width={`${highPct}%`} height="32" fill="var(--status-danger)" />
          <rect x={`${critPct + highPct}%`} y="0" width={`${medPct}%`} height="32" fill="var(--status-warning)" />
          <rect x={`${critPct + highPct + medPct}%`} y="0" width={`${lowPct}%`} height="32" fill="var(--status-success)" />
        </svg>
      </div>
    );
  };

  const renderThroughputBarChart = () => {
    if (!reportData) return null;
    const team = currentProject.teamMembers;
    if (team.length === 0) {
      return <div style={styles.chartEmpty}>No team members assigned.</div>;
    }

    return (
      <div style={styles.customChartContainer}>
        <div style={styles.barChartGrid}>
          {team.map(devId => {
            const dev = users.find(u => u.id === devId);
            if (!dev) return null;
            const devTasks = tasks.filter(t => t.assignedDeveloperId === dev.id && t.projectId === currentProject.id);
            const total = devTasks.length;
            const completed = devTasks.filter(t => t.status === 'Completed').length;
            const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
            
            return (
              <div key={devId} style={styles.barChartRow}>
                <div style={styles.barChartLabel}>
                  <span style={styles.barChartName}>{dev.name.split(' ')[0]}</span>
                  <span style={styles.barChartCount}>{completed}/{total} tasks</span>
                </div>
                <div style={styles.barChartTrack}>
                  <div style={{...styles.barChartFill, width: `${percentage}%`}} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderTimeBurndownLine = () => {
    if (!reportData) return null;
    const elapsed = reportData.stats.timeProgressPercent;
    const done = reportData.stats.taskCompletionPercent;

    return (
      <div style={styles.customChartContainer}>
        {/* Simple Dual Axis comparison line gauge */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
              <span>Timeline Consumption:</span>
              <span>{elapsed}% Elapsed</span>
            </div>
            <div style={styles.barChartTrack}>
              <div style={{...styles.barChartFill, width: `${elapsed}%`, background: 'linear-gradient(90deg, var(--color-blue), var(--color-purple))'}} />
            </div>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
              <span>Task Burn-down Progress:</span>
              <span>{done}% Completed</span>
            </div>
            <div style={styles.barChartTrack}>
              <div style={{...styles.barChartFill, width: `${done}%`, background: 'linear-gradient(90deg, #10b981, #059669)'}} />
            </div>
          </div>
          {elapsed > done && (
            <div style={styles.burnDownWarning}>
              <AlertTriangle size={14} />
              <span><b>Timeline Deficit:</b> Project has consumed timeline {Math.round(elapsed - done)}% faster than tasks have been completed.</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div style={styles.container}>
      {/* Target selector and Actions Bar */}
      <div className="card no-print" style={styles.controlBar}>
        <div style={styles.controlLeft}>
          <label style={styles.controlLabel}>Target Project Audit:</label>
          <select 
            className="form-input" 
            style={styles.projectSelect}
            value={selectedProjectId}
            onChange={e => setSelectedProjectId(e.target.value)}
          >
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <div style={styles.controlRight}>
          <button className="btn btn-secondary" onClick={handleExportCSV}>
            <Download size={15} />
            <span>Export CSV</span>
          </button>
          
          <button className="btn btn-secondary" onClick={handleSaveReport} style={{ backgroundColor: 'var(--color-blue)', color: 'white' }}>
            <FileText size={15} />
            <span>Persist Report to MySQL</span>
          </button>
          
          <button className="btn btn-primary" onClick={handlePrint}>
            <Printer size={15} />
            <span>Print / PDF Report</span>
          </button>
        </div>
      </div>

      {/* Tabs Selector on screen */}
      <div className="no-print" style={styles.reportTabs}>
        <button 
          style={{...styles.reportTabBtn, ...(activeReportTab === 'executive' ? styles.reportTabBtnActive : {})}}
          onClick={() => setActiveReportTab('executive')}
        >
          <Briefcase size={16} />
          <span>Executive Audit</span>
        </button>
        <button 
          style={{...styles.reportTabBtn, ...(activeReportTab === 'productivity' ? styles.reportTabBtnActive : {})}}
          onClick={() => setActiveReportTab('productivity')}
        >
          <Award size={16} />
          <span>Productivity & Velocity</span>
        </button>
        <button 
          style={{...styles.reportTabBtn, ...(activeReportTab === 'risk' ? styles.reportTabBtnActive : {})}}
          onClick={() => setActiveReportTab('risk')}
        >
          <TrendingUp size={16} />
          <span>Risk & Burndown</span>
        </button>
        <button 
          style={{...styles.reportTabBtn, ...(activeReportTab === 'bugs' ? styles.reportTabBtnActive : {})}}
          onClick={() => setActiveReportTab('bugs')}
        >
          <Bug size={16} />
          <span>Bug Quality Logs</span>
        </button>
      </div>

      {/* MySQL Saved Reports Archive List */}
      <div className="card no-print" style={{ ...styles.controlBar, flexDirection: 'column', gap: '12px', padding: '16px 20px', marginBottom: '20px' }}>
        <h3 style={{ ...styles.sheetSectionTitle, margin: 0, fontSize: '14px', fontWeight: 700 }}>MySQL Saved Reports Archive</h3>
        <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)' }}>Historical report snapshots stored in database</p>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
          {reportsHistory.length === 0 ? (
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No saved reports in archive.</span>
          ) : (
            reportsHistory.map((report) => (
              <div 
                key={report.id} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '10px', 
                  backgroundColor: 'var(--bg-tertiary)', 
                  padding: '8px 12px', 
                  borderRadius: 'var(--radius-sm)', 
                  fontSize: '12px',
                  border: '1px solid var(--border-color)' 
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: 600 }}>{report.report_type}</span>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{new Date(report.generated_at).toLocaleString()}</span>
                </div>
                <button 
                  className="btn btn-secondary btn-sm" 
                  style={{ padding: '2px 6px', color: 'var(--status-danger)', border: 'none', background: 'transparent' }} 
                  onClick={() => handleDeleteReport(report.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* RENDERABLE AUDIT SHEET (optimised for print layout) */}
      {currentProject && reportData ? (
        <div className="card" style={styles.reportSheet} id="printable-report-sheet">
          
          {/* Header block visible only in print view */}
          <div style={styles.reportSheetHeader} className="print-header-only">
            <div>
              <h2 style={styles.sheetBrand}>DeadlineIQ Operational Audit</h2>
              <span style={styles.sheetSubtitle}>Predict. Plan. Deliver. — SaaS System Audit Report</span>
            </div>
            <div style={styles.sheetDateRow}>
              <span>Date Generated: {new Date().toLocaleDateString()}</span>
            </div>
          </div>

          <div style={styles.sheetDivider} />

          {/* Project Details section */}
          <div style={styles.reportMetaSection}>
            <h3 style={styles.sheetSectionTitle}>Project Metadata Scope</h3>
            <div className="table-container" style={{ border: 'none', boxShadow: 'none' }}>
              <table style={styles.reportMetaTable}>
                <tbody>
                  <tr>
                    <td><b>Project Name:</b></td>
                    <td>{currentProject.name}</td>
                    <td><b>Start Date:</b></td>
                    <td>{currentProject.startDate}</td>
                  </tr>
                  <tr>
                    <td><b>Client Name:</b></td>
                    <td>{currentProject.clientName}</td>
                    <td><b>Target Deadline:</b></td>
                    <td>{currentProject.deadline}</td>
                  </tr>
                  <tr>
                    <td><b>Financial Budget:</b></td>
                    <td>${currentProject.budget.toLocaleString()}</td>
                    <td><b>Schedule Priority:</b></td>
                    <td>{currentProject.priority}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* DYNAMIC SCREEN CONTENT OR FULL PRINT CONTENT */}
          {/* Tab 1: Executive Audit Summary */}
          {(activeReportTab === 'executive' || window.matchMedia('print').matches) && (
            <div style={styles.reportContentSection}>
              <h3 style={styles.sheetSectionTitle}>Executive Summary</h3>
              
              <div style={styles.metricsSummaryRow} className="reports-metrics-grid">
                <div style={styles.sheetMetricCard}>
                  <span style={styles.sheetMetricVal}>{reportData.stats.taskCompletionPercent}%</span>
                  <span style={styles.sheetMetricLabel}>Scope Completed</span>
                </div>
                <div style={styles.sheetMetricCard}>
                  <span style={{...styles.sheetMetricVal, color: reportData.riskLevel === 'Critical' || reportData.riskLevel === 'High' ? 'var(--status-danger)' : 'var(--status-success)'}}>
                    {reportData.riskScore}%
                  </span>
                  <span style={styles.sheetMetricLabel}>AI Risk Index ({reportData.riskLevel})</span>
                </div>
                <div style={styles.sheetMetricCard}>
                  <span style={styles.sheetMetricVal}>{reportData.stats.delayedTasks}</span>
                  <span style={styles.sheetMetricLabel}>Delayed Tasks</span>
                </div>
                <div style={styles.sheetMetricCard}>
                  <span style={styles.sheetMetricVal}>{reportData.stats.teamWorkload} tsk/dev</span>
                  <span style={styles.sheetMetricLabel}>Team Workload Balance</span>
                </div>
              </div>

              {/* Weekly & Monthly summaries */}
              <div style={styles.splitGridSection}>
                <div style={styles.splitGridCol}>
                  <h4 style={styles.sheetTableTitle}>Weekly Progression Summary</h4>
                  <p style={styles.summaryParagraph}>
                    During the last 7 calendar days, the engineering team has achieved a <b>Sprint Completion Rate of {reportData.stats.sprintCompletionPercent}%</b>. Total billable hours spent relative to estimated tasks is running at an efficiency yield of <b>{reportData.stats.productivity}%</b>. Active code review shows bug density is balanced, with <b>{reportData.totalBugsFixed} defects resolved</b>.
                  </p>
                </div>
                <div style={styles.splitGridCol}>
                  <h4 style={styles.sheetTableTitle}>Monthly Performance Projections</h4>
                  <p style={styles.summaryParagraph}>
                    Looking ahead at target deadlines, at current velocity ({reportData.stats.teamVelocity} tasks/day), the project has an estimated completion date of <b>{reportData.estCompDate}</b>. Resource capacity utilization stands at <b>{reportData.stats.resourceUtilization}%</b>, while financial budget consumption has used <b>{reportData.stats.budgetUtilization}%</b> of the overall budget limit.
                  </p>
                </div>
              </div>

              <div style={{ marginTop: '20px' }}>
                <h4 style={styles.sheetTableTitle}>AI Diagnostic Diagnostics</h4>
                <div style={styles.auditDiagnosticsBox}>
                  <p>{reportData.diagnostics}</p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Productivity Analysis */}
          {(activeReportTab === 'productivity' || window.matchMedia('print').matches) && (
            <div style={styles.reportContentSection}>
              <h3 style={styles.sheetSectionTitle}>Productivity & Resource Performance</h3>
              
              <div style={styles.metricsSummaryRow}>
                <div style={styles.sheetMetricCard}>
                  <span style={styles.sheetMetricVal}>{currentProject.teamMembers.length}</span>
                  <span style={styles.sheetMetricLabel}>Assigned Team Size</span>
                </div>
                <div style={styles.sheetMetricCard}>
                  <span style={styles.sheetMetricVal}>{reportData.totalHoursLogged} hrs</span>
                  <span style={styles.sheetMetricLabel}>Total Hours Logged</span>
                </div>
                <div style={styles.sheetMetricCard}>
                  <span style={styles.sheetMetricVal}>{reportData.stats.productivity}%</span>
                  <span style={styles.sheetMetricLabel}>Developer Productivity</span>
                </div>
                <div style={styles.sheetMetricCard}>
                  <span style={styles.sheetMetricVal}>{reportData.stats.attendance}%</span>
                  <span style={styles.sheetMetricLabel}>Team Attendance Yield</span>
                </div>
              </div>

              <div style={styles.splitGridSection}>
                <div style={styles.splitGridCol}>
                  <h4 style={styles.sheetTableTitle}>Developer Task Throughput</h4>
                  {renderThroughputBarChart()}
                </div>
                <div style={styles.splitGridCol}>
                  <h4 style={styles.sheetTableTitle}>Resource Utilization Audit</h4>
                  <p style={styles.summaryParagraph}>
                    Resource utilization is <b>{reportData.stats.resourceUtilization}%</b> against a baseline capacity of 6 productive hours/day. If utilization exceeds 100%, developer burnout and task blockages are predicted. Current workload distribution is <b>{reportData.stats.teamWorkload} tasks/developer</b>, and average task completion takes <b>{reportData.stats.avgCompletionTime} hours</b> of coding time.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Deadline Risk & Burndown */}
          {(activeReportTab === 'risk' || window.matchMedia('print').matches) && (
            <div style={styles.reportContentSection}>
              <h3 style={styles.sheetSectionTitle}>Deadline Risk & Burn-Down Audit</h3>
              
              <div style={styles.metricsSummaryRow}>
                <div style={styles.sheetMetricCard}>
                  <span style={{...styles.sheetMetricVal, color: getRiskColor(reportData.riskLevel)}}>{reportData.riskScore}%</span>
                  <span style={styles.sheetMetricLabel}>AI Risk Index Probability</span>
                </div>
                <div style={styles.sheetMetricCard}>
                  <span style={styles.sheetMetricVal}>{reportData.stats.burnDownRate} hrs/day</span>
                  <span style={styles.sheetMetricLabel}>Burndown Target Speed</span>
                </div>
                <div style={styles.sheetMetricCard}>
                  <span style={styles.sheetMetricVal}>{reportData.stats.delayedTasks} tasks</span>
                  <span style={styles.sheetMetricLabel}>Delayed Overdue Tasks</span>
                </div>
                <div style={styles.sheetMetricCard}>
                  <span style={styles.sheetMetricVal}>{reportData.stats.teamVelocity} tsk/day</span>
                  <span style={styles.sheetMetricLabel}>Active Velocity Speed</span>
                </div>
              </div>

              <div style={styles.splitGridSection}>
                <div style={styles.splitGridCol}>
                  <h4 style={styles.sheetTableTitle}>Schedule burn-down vs Timeline</h4>
                  {renderTimeBurndownLine()}
                </div>
                <div style={styles.splitGridCol}>
                  <h4 style={styles.sheetTableTitle}>Upcoming Milestone Deadlines</h4>
                  <div style={styles.reportTasksList}>
                    {reportData.projTasks.filter(t => t.status !== 'Completed').slice(0, 3).map(task => (
                      <div key={task.id} style={styles.reportTaskRowItem}>
                        <span style={styles.reportTaskText}>{task.title}</span>
                        <span style={styles.reportTaskBadge}>{task.dueDate}</span>
                      </div>
                    ))}
                    {reportData.projTasks.filter(t => t.status !== 'Completed').length === 0 && (
                      <div style={styles.chartEmpty}>All scheduled tasks completed.</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Bug Quality Logs */}
          {(activeReportTab === 'bugs' || window.matchMedia('print').matches) && (
            <div style={styles.reportContentSection}>
              <h3 style={styles.sheetSectionTitle}>Bug Quality & Defect Backlog</h3>
              
              <div style={styles.metricsSummaryRow}>
                <div style={styles.sheetMetricCard}>
                  <span style={styles.sheetMetricVal}>{reportData.allBugs.length}</span>
                  <span style={styles.sheetMetricLabel}>Total Reported Defects</span>
                </div>
                <div style={styles.sheetMetricCard}>
                  <span style={{...styles.sheetMetricVal, color: reportData.activeBugs > 0 ? 'var(--status-danger)' : 'inherit'}}>
                    {reportData.activeBugs}
                  </span>
                  <span style={styles.sheetMetricLabel}>Active Defects Open</span>
                </div>
                <div style={styles.sheetMetricCard}>
                  <span style={styles.sheetMetricVal}>{reportData.totalBugsFixed}</span>
                  <span style={styles.sheetMetricLabel}>Bugs Fixed This Sprint</span>
                </div>
                <div style={styles.sheetMetricCard}>
                  <span style={styles.sheetMetricVal}>
                    {reportData.allBugs.length > 0 ? Math.round((reportData.totalBugsFixed / Math.max(1, reportData.allBugs.length)) * 100) : 100}%
                  </span>
                  <span style={styles.sheetMetricLabel}>Quality Defect Resolution Rate</span>
                </div>
              </div>

              <div style={styles.splitGridSection}>
                <div style={styles.splitGridCol}>
                  <h4 style={styles.sheetTableTitle}>Defect Severity Breakdown</h4>
                  {renderBugSeverityPie()}
                </div>
                <div style={styles.splitGridCol}>
                  <h4 style={styles.sheetTableTitle}>Active Defect Backlog</h4>
                  <div className="table-container" style={{ border: 'none', boxShadow: 'none' }}>
                    <table style={styles.sheetReportTable}>
                      <thead>
                        <tr>
                          <th>Defect description</th>
                          <th>Severity</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportData.activeBugsList.slice(0, 3).map(bug => (
                          <tr key={bug.id}>
                            <td>{bug.title}</td>
                            <td><span className={`badge ${bug.severity === 'Critical' || bug.severity === 'High' ? 'badge-danger' : 'badge-warning'}`}>{bug.severity}</span></td>
                            <td>{bug.status}</td>
                          </tr>
                        ))}
                        {reportData.activeBugsList.length === 0 && (
                          <tr>
                            <td colSpan="3" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No open bugs. Code quality stable.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* AI Recommendations section (Always printed, visible on all tabs) */}
          <div style={{ marginTop: '30px' }} className="always-print-sec">
            <h3 style={styles.sheetSectionTitle}>AI Diagnostics Recommendations</h3>
            <div style={styles.reportRecommendations}>
              {reportData.recommendations.map((rec, index) => (
                <div key={index} style={styles.recItem}>
                  <div style={styles.recDot} />
                  <span style={styles.recText}>{rec}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={styles.sheetDivider} />
          
          <div style={styles.sheetFooter}>
            <span>Report compiled by DeadlineIQ Predictive Diagnostics suite. All analytics are computed from team logs in the local database.</span>
          </div>
        </div>
      ) : (
        <div className="card" style={styles.emptyState}>
          <h3>Select a project from the Portfolio control bar above to load report views.</h3>
        </div>
      )}

    </div>
  );
}

const getRiskColor = (level) => {
  switch (level) {
    case 'Critical': return '#dc2626';
    case 'High': return 'var(--status-danger)';
    case 'Medium': return 'var(--status-warning)';
    default: return 'var(--status-success)';
  }
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  controlBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    flexWrap: 'wrap',
    gap: '16px',
  },
  controlLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap',
  },
  controlLabel: {
    fontSize: '14px',
    fontWeight: 600,
  },
  projectSelect: {
    paddingTop: '6px',
    paddingBottom: '6px',
    minWidth: '220px',
  },
  controlRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  reportTabs: {
    display: 'flex',
    gap: '8px',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '2px',
    overflowX: 'auto',
  },
  reportTabBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '10px 16px',
    background: 'none',
    border: 'none',
    borderBottom: '2px solid transparent',
    color: 'var(--text-secondary)',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    whiteSpace: 'nowrap',
  },
  reportTabBtnActive: {
    color: 'var(--color-purple)',
    borderBottomColor: 'var(--color-purple)',
    fontWeight: 600,
  },
  reportSheet: {
    padding: '40px',
    boxShadow: 'var(--shadow-lg)',
    backgroundColor: 'var(--bg-secondary)',
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  reportSheetHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: '16px',
  },
  sheetBrand: {
    fontFamily: 'var(--font-heading)',
    fontSize: '22px',
    fontWeight: 800,
    color: 'var(--text-primary)',
  },
  sheetSubtitle: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    fontWeight: 600,
  },
  sheetDateRow: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    fontWeight: 500,
  },
  sheetDivider: {
    height: '1px',
    backgroundColor: 'var(--border-color)',
  },
  sheetSectionTitle: {
    fontSize: '15px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    color: 'var(--color-purple)',
    marginBottom: '14px',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '6px',
  },
  reportMetaSection: {
    display: 'flex',
    flexDirection: 'column',
  },
  reportMetaTable: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13.5px',
    '& td': {
      padding: '8px 12px',
      borderBottom: '1px solid var(--border-color)',
    }
  },
  metricsSummaryRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '16px',
    marginBottom: '24px',
  },
  sheetMetricCard: {
    backgroundColor: 'var(--bg-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px',
  },
  sheetMetricVal: {
    fontSize: '22px',
    fontWeight: 800,
    fontFamily: 'var(--font-heading)',
  },
  sheetMetricLabel: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    fontWeight: 600,
    textAlign: 'center',
  },
  splitGridSection: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '24px',
    marginTop: '20px',
  },
  splitGridCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  sheetTableTitle: {
    fontSize: '14px',
    fontWeight: 700,
    color: 'var(--text-primary)',
    borderBottom: '1px dashed var(--border-color)',
    paddingBottom: '4px',
    marginBottom: '8px',
  },
  summaryParagraph: {
    fontSize: '13.5px',
    lineHeight: 1.6,
    color: 'var(--text-secondary)',
  },
  auditDiagnosticsBox: {
    backgroundColor: 'var(--bg-primary)',
    border: '1px solid var(--border-color)',
    padding: '16px',
    borderRadius: 'var(--radius-sm)',
    fontSize: '13.5px',
    lineHeight: 1.5,
    color: 'var(--text-secondary)',
  },
  customChartContainer: {
    backgroundColor: 'var(--bg-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-md)',
    padding: '16px',
  },
  chartLegend: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '12px',
    fontSize: '12px',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  legendDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
  },
  chartEmpty: {
    fontSize: '13px',
    color: 'var(--text-muted)',
    textAlign: 'center',
    padding: '20px 0',
  },
  barChartGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  barChartRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  barChartLabel: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '12px',
  },
  barChartName: {
    fontWeight: 600,
  },
  barChartCount: {
    color: 'var(--text-muted)',
  },
  barChartTrack: {
    height: '8px',
    backgroundColor: 'var(--bg-tertiary)',
    borderRadius: 'var(--radius-full)',
    overflow: 'hidden',
  },
  barChartFill: {
    height: '100%',
    backgroundColor: 'var(--color-purple)',
    borderRadius: 'var(--radius-full)',
  },
  burnDownWarning: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: 'var(--status-danger-bg)',
    color: 'var(--status-danger)',
    padding: '10px 12px',
    borderRadius: 'var(--radius-sm)',
    fontSize: '12px',
    marginTop: '6px',
  },
  reportTasksList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  reportTaskRowItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 12px',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--bg-primary)',
  },
  reportTaskText: {
    fontSize: '13px',
    fontWeight: 500,
  },
  reportTaskBadge: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    backgroundColor: 'var(--bg-tertiary)',
    padding: '2px 6px',
    borderRadius: '4px',
  },
  sheetReportTable: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px',
    textAlign: 'left',
    '& th': {
      backgroundColor: 'var(--bg-tertiary)',
      padding: '10px 12px',
      fontWeight: 600,
      borderBottom: '1px solid var(--border-color)',
    },
    '& td': {
      padding: '10px 12px',
      borderBottom: '1px solid var(--border-color)',
    }
  },
  reportRecommendations: {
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
  sheetFooter: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    textAlign: 'center',
    marginTop: '20px',
  },
  emptyState: {
    padding: '40px',
    textAlign: 'center',
    color: 'var(--text-muted)',
  }
};

// CSS Injection for print layout page rules
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent += `
    #printable-report-sheet table {
      width: 100%;
      border-collapse: collapse;
    }
    #printable-report-sheet table td, #printable-report-sheet table th {
      padding: 10px 12px;
      border-bottom: 1px solid var(--border-color);
    }
    #printable-report-sheet table th {
      background-color: var(--bg-tertiary);
      font-weight: 600;
    }
    .print-header-only {
      display: none;
    }
    
    @media print {
      body {
        background-color: white !important;
        color: black !important;
      }
      .page-body {
        padding: 0 !important;
      }
      #root {
        padding: 0 !important;
      }
      #printable-report-sheet {
        border: none !important;
        padding: 0 !important;
        box-shadow: none !important;
        background-color: white !important;
        width: 100% !important;
        max-width: 100% !important;
      }
      .print-header-only {
        display: flex !important;
      }
      .no-print, header, aside, .btn, button {
        display: none !important;
      }
      .reportContentSection {
        display: block !important;
        page-break-inside: avoid !important;
        margin-bottom: 30px !important;
      }
      .always-print-sec {
        display: block !important;
        page-break-inside: avoid !important;
      }
    }
    @media (max-width: 768px) {
      div[style*="metricsSummaryRow"] {
        grid-template-columns: repeat(2, 1fr) !important;
      }
      div[style*="splitGridSection"] {
        grid-template-columns: 1fr !important;
      }
    }
    @media (max-width: 480px) {
      div[style*="metricsSummaryRow"] {
        grid-template-columns: 1fr !important;
      }
    }
  `;
  document.head.appendChild(style);
}
