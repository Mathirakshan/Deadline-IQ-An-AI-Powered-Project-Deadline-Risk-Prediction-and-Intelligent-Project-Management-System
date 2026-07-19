import React, { useMemo } from 'react';
import { useApp, calculateProjectRisk } from '../context/AppContext';
import { 
  Calendar, 
  DollarSign, 
  AlertCircle, 
  CheckCircle2, 
  Users, 
  PlayCircle,
  Briefcase,
  Layers,
  ArrowLeft,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';

export default function ProjectDetails({ projectId, onBack, setCurrentPage }) {
  const { projects, tasks, bugs, users, progressLogs } = useApp();

  // Find target project
  const project = useMemo(() => {
    return projects.find(p => p.id === projectId);
  }, [projects, projectId]);

  // Compute stats for this specific project
  const stats = useMemo(() => {
    if (!project) return null;

    const projTasks = tasks.filter(t => t.projectId === project.id);
    const totalTasks = projTasks.length;
    const completedTasks = projTasks.filter(t => t.status === 'Completed').length;
    const testingTasks = projTasks.filter(t => t.status === 'Testing').length;
    const inProgressTasks = projTasks.filter(t => t.status === 'In Progress').length;
    const todoTasks = projTasks.filter(t => t.status === 'Todo').length;
    const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const projectBugs = bugs.filter(b => b.projectId === project.id);
    const openBugs = projectBugs.filter(b => b.status !== 'Resolved').length;

    // Timeline calculation
    const start = new Date(project.startDate);
    const deadline = new Date(project.deadline);
    const today = new Date();
    const totalDays = Math.max(1, Math.round((deadline - start) / (1000 * 60 * 60 * 24)));
    const elapsedDays = Math.max(0, Math.round((today - start) / (1000 * 60 * 60 * 24)));
    const remainingDays = Math.round((deadline - today) / (1000 * 60 * 60 * 24));
    const timeProgress = Math.min(100, Math.round((elapsedDays / totalDays) * 100));

    // Risk details
    const risk = calculateProjectRisk(project, tasks, bugs, project.teamMembers, progressLogs);

    // Team members list
    const team = project.teamMembers.map(id => users.find(u => u.id === id)).filter(Boolean);
    const manager = users.find(u => u.id === project.managerId) || { name: 'Unassigned', avatar: '' };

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
      elapsedDays,
      remainingDays,
      timeProgress,
      risk,
      team,
      manager
    };
  }, [project, tasks, bugs, users, progressLogs]);

  if (!project) {
    return (
      <div className="card" style={styles.errorState}>
        <h3>Project not found</h3>
        <button className="btn btn-secondary" style={{ marginTop: '16px' }} onClick={onBack}>
          <ArrowLeft size={16} />
          <span>Back to Portfolio</span>
        </button>
      </div>
    );
  }

  const {
    projTasks,
    totalTasks,
    completedTasks,
    testingTasks,
    inProgressTasks,
    todoTasks,
    progress,
    openBugs,
    remainingDays,
    timeProgress,
    risk,
    team,
    manager
  } = stats;

  return (
    <div style={styles.container}>
      {/* Page Title & Navigation */}
      <div style={styles.header}>
        <button style={styles.backBtn} onClick={onBack}>
          <ArrowLeft size={18} />
          <span>Back to Projects</span>
        </button>
        <span style={styles.clientSubtitle}>{project.clientName}</span>
        <h2 style={styles.title}>{project.name}</h2>
      </div>

      {/* Overview Cards Row */}
      <div style={styles.summaryGrid}>
        <div className="card" style={styles.summaryCard}>
          <div style={styles.cardHeader}>
            <Calendar size={18} style={{ color: 'var(--color-blue)' }} />
            <span style={styles.cardLabel}>Timeline</span>
          </div>
          <div style={styles.cardVal}>{project.startDate} to {project.deadline}</div>
          <div style={styles.timelineWrapper}>
            <div style={styles.timelineTracks}>
              <div style={{...styles.timelineBar, width: `${timeProgress}%`}} />
            </div>
            <div style={styles.timelineMeta}>
              <span>{timeProgress}% Time Elapsed</span>
              <span>{remainingDays >= 0 ? `${remainingDays} days remaining` : `${Math.abs(remainingDays)} days overdue`}</span>
            </div>
          </div>
        </div>

        <div className="card" style={styles.summaryCard}>
          <div style={styles.cardHeader}>
            <DollarSign size={18} style={{ color: 'var(--status-success)' }} />
            <span style={styles.cardLabel}>Financials & Scope</span>
          </div>
          <div style={styles.cardVal}>${project.budget.toLocaleString()}</div>
          <div style={styles.subtext}>{totalTasks} Total Tasks defined, {openBugs} Open bugs</div>
        </div>

        <div className="card" style={styles.summaryCard}>
          <div style={styles.cardHeader}>
            <ShieldAlert size={18} style={{ color: 'var(--status-danger)' }} />
            <span style={styles.cardLabel}>AI Risk Diagnosis</span>
          </div>
          <div style={{
            ...styles.cardVal, 
            color: risk.riskLevel === 'Critical' ? '#dc2626' :
                   risk.riskLevel === 'High' ? 'var(--status-danger)' : 
                   risk.riskLevel === 'Medium' ? 'var(--status-warning)' : 'var(--status-success)'
          }}>
            {risk.riskLevel} Risk ({risk.riskScore}%)
          </div>
          <button 
            style={styles.riskLinkBtn}
            onClick={() => setCurrentPage('risk')}
          >
            <span>Analyze Details</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Grid: Left Column (Overview, Team, Timeline), Right Column (Tasks list) */}
      <div className="layout-grid" style={styles.layoutGrid}>
        
        {/* Left Column */}
        <div style={styles.leftCol}>
          {/* Project Details Description */}
          <div className="card" style={styles.descCard}>
            <h3 style={styles.sectionTitle}>Project Overview</h3>
            <p style={styles.description}>{project.description || 'No description provided.'}</p>
            
            <div style={styles.managerBlock}>
              <span style={styles.metaLabel}>Project Manager:</span>
              <div style={styles.managerDetail}>
                <img src={manager.avatar} alt="" style={styles.managerAvatar} />
                <span style={styles.managerName}>{manager.name}</span>
              </div>
            </div>
          </div>

          {/* Assigned Team */}
          <div className="card" style={styles.teamCard}>
            <h3 style={styles.sectionTitle}>Assigned Developers ({team.length})</h3>
            <div style={styles.teamList}>
              {team.length === 0 ? (
                <p style={styles.emptyText}>No developers assigned yet.</p>
              ) : (
                team.map(dev => (
                  <div key={dev.id} style={styles.teamMemberItem}>
                    <img src={dev.avatar} alt={dev.name} style={styles.devAvatar} />
                    <div style={styles.devMeta}>
                      <span style={styles.devName}>{dev.name}</span>
                      <span style={styles.devRole}>{dev.role}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Tasks breakdown list */}
        <div className="card" style={styles.rightCol}>
          <div style={styles.tasksHeader}>
            <h3 style={styles.sectionTitle}>Deliverable Tasks Breakdown ({projTasks.length})</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => setCurrentPage('tasks')}>
              <span>Open Kanban</span>
            </button>
          </div>

          <div style={styles.taskList}>
            {projTasks.length === 0 ? (
              <p style={styles.emptyText}>No tasks created for this project yet.</p>
            ) : (
              projTasks.map(task => {
                const dev = users.find(u => u.id === task.assignedDeveloperId);
                return (
                  <div key={task.id} style={styles.taskItem}>
                    <div style={styles.taskCore}>
                      <span style={styles.taskTitle}>{task.title}</span>
                      <div style={styles.taskMetaRow}>
                        <span style={styles.taskDevName}>
                          Assigned: {dev ? dev.name.split(' ')[0] : 'Unassigned'}
                        </span>
                        <span>•</span>
                        <span style={styles.taskHours}>
                          Est: {task.estimatedHours}h | Act: {task.actualHours}h
                        </span>
                      </div>
                    </div>
                    <div style={styles.taskBadges}>
                      <span className={`badge ${
                        task.status === 'Completed' ? 'badge-success' : 
                        task.status === 'Testing' ? 'badge-info' : 
                        task.status === 'In Progress' ? 'badge-warning' : 'badge-info'
                      }`}>
                        {task.status}
                      </span>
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
  header: {
    display: 'flex',
    flexDirection: 'column',
  },
  backBtn: {
    alignSelf: 'flex-start',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    background: 'none',
    border: 'none',
    color: 'var(--color-blue)',
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: '14px',
    padding: 0,
    marginBottom: '12px',
  },
  clientSubtitle: {
    fontSize: '13px',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    fontWeight: 600,
    color: 'var(--text-muted)',
  },
  title: {
    fontFamily: 'var(--font-heading)',
    fontSize: '28px',
    fontWeight: 800,
  },
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
    gap: '20px',
  },
  summaryCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  cardLabel: {
    fontSize: '13px',
    fontWeight: 600,
    textTransform: 'uppercase',
    color: 'var(--text-muted)',
    letterSpacing: '0.5px',
  },
  cardVal: {
    fontSize: '20px',
    fontWeight: 700,
    color: 'var(--text-primary)',
  },
  timelineWrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  timelineTracks: {
    height: '6px',
    backgroundColor: 'var(--bg-tertiary)',
    borderRadius: 'var(--radius-full)',
    overflow: 'hidden',
  },
  timelineBar: {
    height: '100%',
    backgroundColor: 'var(--color-blue)',
    borderRadius: 'var(--radius-full)',
  },
  timelineMeta: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '11px',
    color: 'var(--text-secondary)',
  },
  subtext: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
  },
  riskLinkBtn: {
    alignSelf: 'flex-start',
    background: 'none',
    border: 'none',
    color: 'var(--color-purple)',
    cursor: 'pointer',
    fontWeight: 600,
    fontSize: '13px',
    display: 'flex',
    alignItems: 'center',
    gap: '2px',
    padding: 0,
  },
  layoutGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1.5fr',
    gap: '20px',
  },
  leftCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  descCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  sectionTitle: {
    fontSize: '16px',
    fontWeight: 700,
    fontFamily: 'var(--font-heading)',
    marginBottom: '4px',
  },
  description: {
    fontSize: '14.5px',
    color: 'var(--text-secondary)',
    lineHeight: 1.6,
  },
  managerBlock: {
    borderTop: '1px solid var(--border-color)',
    paddingTop: '14px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  metaLabel: {
    fontSize: '13px',
    color: 'var(--text-muted)',
    fontWeight: 500,
  },
  managerDetail: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  managerAvatar: {
    width: '28px',
    height: '28px',
    borderRadius: 'var(--radius-full)',
  },
  managerName: {
    fontSize: '14px',
    fontWeight: 600,
  },
  teamCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  teamList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  teamMemberItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  devAvatar: {
    width: '36px',
    height: '36px',
    borderRadius: 'var(--radius-full)',
  },
  devMeta: {
    display: 'flex',
    flexDirection: 'column',
  },
  devName: {
    fontSize: '14px',
    fontWeight: 600,
  },
  devRole: {
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  rightCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  tasksHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '12px',
  },
  taskList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  emptyText: {
    color: 'var(--text-muted)',
    fontSize: '13px',
    textAlign: 'center',
    padding: '20px 0',
  },
  taskItem: {
    padding: '14px',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'var(--bg-primary)',
  },
  taskCore: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  taskTitle: {
    fontSize: '14px',
    fontWeight: 600,
  },
  taskMetaRow: {
    display: 'flex',
    gap: '8px',
    fontSize: '11.5px',
    color: 'var(--text-muted)',
  },
  taskDevName: {
    fontWeight: 500,
  },
  taskHours: {
    fontFamily: 'monospace',
  },
  errorState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px',
  },
};
