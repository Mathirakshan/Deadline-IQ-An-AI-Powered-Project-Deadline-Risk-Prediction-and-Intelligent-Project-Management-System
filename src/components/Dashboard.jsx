import React, { useMemo, useState } from 'react';
import { useApp, calculateProjectRisk } from '../context/AppContext';
import { 
  FolderKanban, 
  Activity, 
  AlertOctagon, 
  CheckCircle2, 
  Clock, 
  ChevronRight, 
  ArrowUpRight,
  TrendingUp,
  UserCheck,
  Send,
  Plus
} from 'lucide-react';

export default function Dashboard({ setCurrentPage, setSelectedProjectId }) {
  const { 
    projects, 
    tasks, 
    bugs, 
    currentUser, 
    progressLogs, 
    submitDailyProgress 
  } = useApp();

  // Developers' Daily Progress input on dashboard
  const [dailyHours, setDailyHours] = useState('8');
  const [dailyCompletedTasks, setDailyCompletedTasks] = useState('0');
  const [dailyBugsFixed, setDailyBugsFixed] = useState('0');
  const [dailyBugsCreated, setDailyBugsCreated] = useState('0');
  const [dailyComments, setDailyComments] = useState('');
  const [logSubmitted, setLogSubmitted] = useState(false);

  // Memoized computations to prevent unnecessary re-renders
  const metrics = useMemo(() => {
    const activeProjectsList = projects.filter(p => !p.isArchived && p.status === 'Active');
    const completedProjectsList = projects.filter(p => p.status === 'Completed');
    
    // Evaluate risk for each active project
    const riskEvaluations = activeProjectsList.map(proj => {
      return {
        ...proj,
        risk: calculateProjectRisk(proj, tasks, bugs, proj.teamMembers, progressLogs)
      };
    });

    const highRiskCount = riskEvaluations.filter(r => r.risk.riskLevel === 'High').length;
    const medRiskCount = riskEvaluations.filter(r => r.risk.riskLevel === 'Medium').length;
    const lowRiskCount = riskEvaluations.filter(r => r.risk.riskLevel === 'Low').length;

    // Delayed Projects (Deadline passed, not Completed)
    const today = new Date();
    const delayedCount = activeProjectsList.filter(p => new Date(p.deadline) < today).length;

    // Developer Performance (average completion percentage of tasks)
    const activeTasks = tasks.filter(t => t.status !== 'Completed');
    
    return {
      total: projects.filter(p => !p.isArchived).length,
      active: activeProjectsList.length,
      completed: completedProjectsList.length,
      delayed: delayedCount,
      highRisk: highRiskCount,
      medRisk: medRiskCount,
      lowRisk: lowRiskCount,
      riskEvaluations
    };
  }, [projects, tasks, bugs, progressLogs]);

  // Today's tasks for current developer, or all active tasks if manager/admin
  const todaysTasks = useMemo(() => {
    const userTasks = currentUser.role === 'Team Member'
      ? tasks.filter(t => t.assignedDeveloperId === currentUser.id && t.status !== 'Completed')
      : tasks.filter(t => t.status !== 'Completed');
      
    // Sort by priority (High first) and due date
    const priorityWeight = { 'High': 3, 'Medium': 2, 'Low': 1 };
    return userTasks
      .sort((a, b) => {
        if (priorityWeight[b.priority] !== priorityWeight[a.priority]) {
          return priorityWeight[b.priority] - priorityWeight[a.priority];
        }
        return new Date(a.dueDate) - new Date(b.dueDate);
      })
      .slice(0, 5); // limit to top 5
  }, [tasks, currentUser]);

  // Upcoming deadlines (Active projects sorted by closest deadline)
  const upcomingDeadlines = useMemo(() => {
    return projects
      .filter(p => !p.isArchived && p.status === 'Active')
      .map(p => {
        const remainingDays = Math.round((new Date(p.deadline) - new Date()) / (1000 * 60 * 60 * 24));
        return { ...p, remainingDays };
      })
      .sort((a, b) => a.remainingDays - b.remainingDays)
      .slice(0, 4);
  }, [projects]);

  // Handle Project click to drill down details
  const viewProject = (projId) => {
    setSelectedProjectId(projId);
    setCurrentPage('projects');
  };

  const handleDailySubmit = (e) => {
    e.preventDefault();
    submitDailyProgress({
      hoursWorked: dailyHours,
      tasksCompleted: dailyCompletedTasks,
      bugsFixed: dailyBugsFixed,
      bugsCreated: dailyBugsCreated,
      comments: dailyComments
    });
    setDailyComments('');
    setDailyHours('8');
    setDailyCompletedTasks('0');
    setDailyBugsFixed('0');
    setDailyBugsCreated('0');
    setLogSubmitted(true);
    setTimeout(() => setLogSubmitted(false), 3000);
  };

  return (
    <div style={styles.container}>
      {/* Welcome Bar */}
      <div style={styles.welcomeBar}>
        <div>
          <h2 style={styles.welcomeTitle}>Welcome back, {currentUser?.name}!</h2>
          <p style={styles.welcomeText}>
            {currentUser?.role === 'Admin' && "You have full administrator access. System security status is operational."}
            {currentUser?.role === 'Project Manager' && "DeadlineIQ analyzed 3 active pipelines. High deadline risk detected on 1 project."}
            {currentUser?.role === 'Team Member' && `You have ${todaysTasks.length} pending task(s) assigned for today.`}
          </p>
        </div>
        {currentUser?.role !== 'Team Member' && (
          <button className="btn btn-primary" onClick={() => setCurrentPage('projects')}>
            <Plus size={16} />
            <span>Create Project</span>
          </button>
        )}
      </div>

      {/* Statistics Cards Grid */}
      <div style={styles.statsGrid}>
        <div className="card card-interactive" style={styles.statCard} onClick={() => setCurrentPage('projects')}>
          <div style={styles.statHeader}>
            <span style={styles.statLabel}>Total Projects</span>
            <div style={{...styles.statIconWrapper, backgroundColor: 'var(--color-blue-light)', color: 'var(--color-blue)'}}>
              <FolderKanban size={20} />
            </div>
          </div>
          <div style={styles.statValue}>{metrics.total}</div>
          <div style={styles.statSub}>{metrics.active} active running</div>
        </div>

        <div className="card card-interactive" style={styles.statCard} onClick={() => setCurrentPage('projects')}>
          <div style={styles.statHeader}>
            <span style={styles.statLabel}>High Risk Pipelines</span>
            <div style={{...styles.statIconWrapper, backgroundColor: 'var(--status-danger-bg)', color: 'var(--status-danger)'}}>
              <AlertOctagon size={20} />
            </div>
          </div>
          <div style={{...styles.statValue, color: metrics.highRisk > 0 ? 'var(--status-danger)' : 'inherit'}}>{metrics.highRisk}</div>
          <div style={styles.statSub}>{metrics.medRisk} medium risk projects</div>
        </div>

        <div className="card card-interactive" style={styles.statCard} onClick={() => setCurrentPage('projects')}>
          <div style={styles.statHeader}>
            <span style={styles.statLabel}>Delayed Projects</span>
            <div style={{...styles.statIconWrapper, backgroundColor: 'var(--status-warning-bg)', color: 'var(--status-warning)'}}>
              <Clock size={20} />
            </div>
          </div>
          <div style={{...styles.statValue, color: metrics.delayed > 0 ? 'var(--status-warning)' : 'inherit'}}>{metrics.delayed}</div>
          <div style={styles.statSub}>Overdue based on target date</div>
        </div>

        <div className="card card-interactive" style={styles.statCard} onClick={() => setCurrentPage('projects')}>
          <div style={styles.statHeader}>
            <span style={styles.statLabel}>Completed Systems</span>
            <div style={{...styles.statIconWrapper, backgroundColor: 'var(--status-success-bg)', color: 'var(--status-success)'}}>
              <CheckCircle2 size={20} />
            </div>
          </div>
          <div style={styles.statValue}>{metrics.completed}</div>
          <div style={styles.statSub}>Archived & finalized</div>
        </div>
      </div>

      {/* Main Charts & Calculations Row */}
      <div className="dashboard-grid" style={styles.dashboardGrid}>
        
        {/* Project Progress Chart (Custom SVG implementation for zero rerender lag) */}
        <div className="card" style={styles.chartCard}>
          <div style={styles.cardHeader}>
            <h3 style={styles.cardTitle}>Project Completion Velocity</h3>
            <span style={styles.cardSubtitle}>Real-time tasks completion progress</span>
          </div>
          <div style={styles.chartContainer}>
            {projects.filter(p => !p.isArchived).map(proj => {
              const projTasks = tasks.filter(t => t.projectId === proj.id);
              const completed = projTasks.filter(t => t.status === 'Completed').length;
              const total = projTasks.length;
              const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
              
              return (
                <div key={proj.id} style={styles.chartRow}>
                  <div style={styles.chartLabelRow}>
                    <button style={styles.projectLinkBtn} onClick={() => viewProject(proj.id)}>
                      {proj.name}
                      <ArrowUpRight size={13} style={{ marginLeft: '4px', opacity: 0.7 }} />
                    </button>
                    <span style={styles.chartPctText}>{pct}%</span>
                  </div>
                  {/* Custom SVG Bar */}
                  <svg width="100%" height="8" style={styles.svgBar}>
                    <rect width="100%" height="8" rx="4" fill="var(--bg-tertiary)" />
                    <rect 
                      width={`${pct}%`} 
                      height="8" 
                      rx="4" 
                      fill="url(#progressGradient)" 
                      style={{ transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)' }}
                    />
                    <defs>
                      <linearGradient id="progressGradient" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="var(--color-blue)" />
                        <stop offset="100%" stopColor="var(--color-purple)" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              );
            })}
          </div>
        </div>

        {/* Risk Distribution Chart (Pie/Donut Custom SVG implementation) */}
        <div className="card" style={styles.chartCard}>
          <div style={styles.cardHeader}>
            <h3 style={styles.cardTitle}>Deadline Risk Share</h3>
            <span style={styles.cardSubtitle}>Aggregate health status of active projects</span>
          </div>
          <div style={styles.donutRow}>
            {/* Custom SVG Donut */}
            <div style={styles.donutContainer}>
              <svg width="120" height="120" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15.915" fill="none" stroke="var(--bg-tertiary)" strokeWidth="4.2" />
                {/* Low Risk Arc */}
                {metrics.active > 0 && (
                  <circle 
                    cx="18" cy="18" r="15.915" 
                    fill="none" 
                    stroke="var(--status-success)" 
                    strokeWidth="4.2" 
                    strokeDasharray={`${(metrics.lowRisk / metrics.active) * 100} ${100 - (metrics.lowRisk / metrics.active) * 100}`} 
                    strokeDashoffset="25" 
                  />
                )}
                {/* Medium Risk Arc */}
                {metrics.active > 0 && metrics.medRisk > 0 && (
                  <circle 
                    cx="18" cy="18" r="15.915" 
                    fill="none" 
                    stroke="var(--status-warning)" 
                    strokeWidth="4.2" 
                    strokeDasharray={`${(metrics.medRisk / metrics.active) * 100} ${100 - (metrics.medRisk / metrics.active) * 100}`} 
                    strokeDashoffset={25 - ((metrics.lowRisk / metrics.active) * 100)} 
                  />
                )}
                {/* High Risk Arc */}
                {metrics.active > 0 && metrics.highRisk > 0 && (
                  <circle 
                    cx="18" cy="18" r="15.915" 
                    fill="none" 
                    stroke="var(--status-danger)" 
                    strokeWidth="4.2" 
                    strokeDasharray={`${(metrics.highRisk / metrics.active) * 100} ${100 - (metrics.highRisk / metrics.active) * 100}`} 
                    strokeDashoffset={25 - (((metrics.lowRisk + metrics.medRisk) / metrics.active) * 100)} 
                  />
                )}
              </svg>
              <div style={styles.donutCenter}>
                <div style={styles.donutCenterValue}>{metrics.active}</div>
                <div style={styles.donutCenterLabel}>Active</div>
              </div>
            </div>

            {/* Donut Legend */}
            <div style={styles.donutLegend}>
              <div style={styles.legendItem}>
                <div style={{...styles.legendDot, backgroundColor: 'var(--status-success)'}} />
                <span style={styles.legendLabel}>Low Risk</span>
                <span style={styles.legendVal}>{metrics.lowRisk}</span>
              </div>
              <div style={styles.legendItem}>
                <div style={{...styles.legendDot, backgroundColor: 'var(--status-warning)'}} />
                <span style={styles.legendLabel}>Medium Risk</span>
                <span style={styles.legendVal}>{metrics.medRisk}</span>
              </div>
              <div style={styles.legendItem}>
                <div style={{...styles.legendDot, backgroundColor: 'var(--status-danger)'}} />
                <span style={styles.legendLabel}>High Risk</span>
                <span style={styles.legendVal}>{metrics.highRisk}</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Grid: Developers Form / Task List & Upcoming Deadlines */}
      <div className="split-grid" style={styles.splitGrid}>
        
        {/* Developer Log / Task Checklist */}
        <div className="card" style={styles.tasksCard}>
          <div style={styles.cardHeaderRow}>
            <div style={styles.cardHeader}>
              <h3 style={styles.cardTitle}>
                {currentUser?.role === 'Team Member' ? "My Active Tasks" : "Critical Tasks Queue"}
              </h3>
              <span style={styles.cardSubtitle}>Sorted by urgency and due date</span>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => setCurrentPage('tasks')}>
              <span>View Board</span>
              <ChevronRight size={14} />
            </button>
          </div>

          <div style={styles.taskList}>
            {todaysTasks.length === 0 ? (
              <div style={styles.emptyTasks}>No pending tasks assigned currently! Great job.</div>
            ) : (
              todaysTasks.map(task => (
                <div key={task.id} style={styles.taskItem}>
                  <div style={styles.taskTitleRow}>
                    <span style={styles.taskName}>{task.title}</span>
                    <span className={`badge ${
                      task.priority === 'High' ? 'badge-danger' : 
                      task.priority === 'Medium' ? 'badge-warning' : 'badge-info'
                    }`}>
                      {task.priority}
                    </span>
                  </div>
                  <div style={styles.taskFooterRow}>
                    <span style={styles.taskDueDate}>Due: {task.dueDate}</span>
                    <span style={styles.taskProj}>
                      {projects.find(p => p.id === task.projectId)?.name || 'Project'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Quick Daily Progress Report block for developers directly on dashboard */}
          {currentUser?.role === 'Team Member' && (
            <div style={styles.developerLogSection}>
              <div style={styles.devLogHeader}>
                <UserCheck size={16} style={{ color: 'var(--color-purple)' }} />
                <span style={styles.devLogTitle}>Submit Daily Progress Log</span>
              </div>
              
              {logSubmitted ? (
                <div style={styles.logSuccessAlert}>
                  Daily progress log successfully submitted to Project Manager!
                </div>
              ) : (
                <form onSubmit={handleDailySubmit} style={styles.devLogForm}>
                  <div style={styles.devLogGrid} className="dev-log-grid">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '11px' }}>Hours worked</label>
                      <input 
                        type="number" 
                        className="form-input" 
                        style={styles.devLogInput}
                        min="1" max="24"
                        value={dailyHours}
                        onChange={e => setDailyHours(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '11px' }}>Tasks Completed</label>
                      <input 
                        type="number" 
                        className="form-input" 
                        style={styles.devLogInput}
                        min="0"
                        value={dailyCompletedTasks}
                        onChange={e => setDailyCompletedTasks(e.target.value)}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '11px' }}>Bugs Fixed</label>
                      <input 
                        type="number" 
                        className="form-input" 
                        style={styles.devLogInput}
                        min="0"
                        value={dailyBugsFixed}
                        onChange={e => setDailyBugsFixed(e.target.value)}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '11px' }}>Bugs Created</label>
                      <input 
                        type="number" 
                        className="form-input" 
                        style={styles.devLogInput}
                        min="0"
                        value={dailyBugsCreated}
                        onChange={e => setDailyBugsCreated(e.target.value)}
                      />
                    </div>
                  </div>
                  
                  <div className="form-group" style={{ marginTop: '8px', marginBottom: '8px' }}>
                    <input 
                      type="text" 
                      className="form-input" 
                      placeholder="Comment e.g. Patched core routing logic..." 
                      style={{ fontSize: '13px', padding: '8px 12px' }}
                      value={dailyComments}
                      onChange={e => setDailyComments(e.target.value)}
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm" style={styles.devLogSubmit}>
                    <Send size={12} />
                    <span>Submit Daily Report</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Upcoming Deadlines Cards */}
        <div className="card" style={styles.deadlinesCard}>
          <div style={styles.cardHeader}>
            <h3 style={styles.cardTitle}>Upcoming Milestones</h3>
            <span style={styles.cardSubtitle}>Approaching schedule deadlines</span>
          </div>

          <div style={styles.deadlineList}>
            {upcomingDeadlines.length === 0 ? (
              <div style={styles.emptyDeadlines}>No active projects with deadlines.</div>
            ) : (
              upcomingDeadlines.map(proj => {
                const days = proj.remainingDays;
                const isOverdue = days < 0;
                const isUrgent = days <= 7;
                
                return (
                  <div key={proj.id} className="card-interactive" style={styles.deadlineItem} onClick={() => viewProject(proj.id)}>
                    <div style={styles.deadlineInfo}>
                      <span style={styles.deadlineProjName}>{proj.name}</span>
                      <span style={styles.deadlineDateVal}>Due: {proj.deadline}</span>
                    </div>
                    <div style={styles.deadlineBadgeCol}>
                      {isOverdue ? (
                        <span className="badge badge-danger">Overdue</span>
                      ) : isUrgent ? (
                        <span className="badge badge-danger" style={{ animation: 'pulse 1.5s infinite' }}>{days} days left</span>
                      ) : (
                        <span className="badge badge-info">{days} days left</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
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
    gap: '24px',
  },
  welcomeBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
  },
  welcomeTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '24px',
    fontWeight: 700,
  },
  welcomeText: {
    color: 'var(--text-secondary)',
    fontSize: '14px',
    marginTop: '2px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '20px',
  },
  statCard: {
    display: 'flex',
    flexDirection: 'column',
    cursor: 'pointer',
  },
  statHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
  },
  statLabel: {
    fontSize: '14px',
    color: 'var(--text-secondary)',
    fontWeight: 500,
  },
  statIconWrapper: {
    width: '38px',
    height: '38px',
    borderRadius: 'var(--radius-sm)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: '28px',
    fontWeight: 700,
    fontFamily: 'var(--font-heading)',
    lineHeight: 1,
    marginBottom: '4px',
  },
  statSub: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    fontWeight: 500,
  },
  dashboardGrid: {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    gap: '20px',
  },
  chartCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
  },
  cardHeader: {
    display: 'flex',
    flexDirection: 'column',
  },
  cardHeaderRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px',
  },
  cardTitle: {
    fontSize: '16px',
    fontWeight: 600,
    fontFamily: 'var(--font-heading)',
  },
  cardSubtitle: {
    fontSize: '12px',
    color: 'var(--text-muted)',
  },
  chartContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  chartRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  chartLabelRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  projectLinkBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-primary)',
    fontWeight: 500,
    cursor: 'pointer',
    fontSize: '13px',
    display: 'inline-flex',
    alignItems: 'center',
    padding: 0,
    textAlign: 'left',
  },
  projectLinkBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-primary)',
    fontWeight: 500,
    cursor: 'pointer',
    fontSize: '13px',
    display: 'inline-flex',
    alignItems: 'center',
    padding: 0,
  },
  chartPctText: {
    fontSize: '12px',
    fontWeight: 600,
    color: 'var(--color-purple)',
  },
  svgBar: {
    borderRadius: '4px',
  },
  donutRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
    gap: '16px',
    height: '100%',
  },
  donutContainer: {
    position: 'relative',
    width: '120px',
    height: '120px',
  },
  donutCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenterValue: {
    fontSize: '24px',
    fontWeight: 800,
    lineHeight: 1,
  },
  donutCenterLabel: {
    fontSize: '10px',
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
  },
  donutLegend: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
  },
  legendDot: {
    width: '10px',
    height: '10px',
    borderRadius: 'var(--radius-full)',
  },
  legendLabel: {
    color: 'var(--text-secondary)',
    minWidth: '90px',
  },
  legendVal: {
    fontWeight: 700,
  },
  splitGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '20px',
  },
  tasksCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  taskList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  emptyTasks: {
    padding: '20px',
    textAlign: 'center',
    color: 'var(--text-muted)',
    fontSize: '13px',
    border: '1px dashed var(--border-color)',
    borderRadius: 'var(--radius-sm)',
  },
  taskItem: {
    padding: '12px',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    backgroundColor: 'var(--bg-primary)',
  },
  taskTitleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '10px',
  },
  taskName: {
    fontSize: '13.5px',
    fontWeight: 600,
  },
  taskFooterRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  developerLogSection: {
    marginTop: '16px',
    borderTop: '1px dashed var(--border-color)',
    paddingTop: '16px',
  },
  devLogHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    marginBottom: '10px',
  },
  devLogTitle: {
    fontSize: '13px',
    fontWeight: 600,
    color: 'var(--text-secondary)',
  },
  logSuccessAlert: {
    backgroundColor: 'var(--status-success-bg)',
    color: 'var(--status-success)',
    padding: '10px',
    borderRadius: 'var(--radius-sm)',
    fontSize: '12px',
    fontWeight: 500,
    textAlign: 'center',
  },
  devLogForm: {
    display: 'flex',
    flexDirection: 'column',
  },
  devLogGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '8px',
  },
  devLogInput: {
    padding: '6px 8px',
    fontSize: '13px',
    textAlign: 'center',
  },
  devLogSubmit: {
    alignSelf: 'flex-end',
    padding: '6px 12px',
  },
  deadlinesCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  deadlineList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  emptyDeadlines: {
    padding: '24px',
    textAlign: 'center',
    color: 'var(--text-muted)',
    fontSize: '13px',
  },
  deadlineItem: {
    padding: '14px',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    cursor: 'pointer',
    transition: 'border-color 0.2s',
  },
  deadlineInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  deadlineProjName: {
    fontSize: '13.5px',
    fontWeight: 600,
  },
  deadlineDateVal: {
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  deadlineBadgeCol: {
    textAlign: 'right',
  },
};
