import React, { createContext, useState, useEffect, useContext, useCallback, useMemo } from 'react';
import { API_BASE_URL } from '../config/api';

const AppContext = createContext(null);

// Helper to format dates
const getRelativeDate = (daysOffset) => {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().split('T')[0];
};

// Initial Mock Users (TASK 2 - enriched with skills, department, phone, status, joiningDate)
const INITIAL_USERS = [
  { 
    id: 'usr-1', 
    name: 'Alex Admin', 
    email: 'admin@deadlineiq.com', 
    password: 'admin123', 
    role: 'Admin', 
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    phone: '+1 (555) 019-2831',
    department: 'Management',
    skills: ['Risk Assessment', 'Strategic Planning', 'Governance', 'Project Delivery'],
    joiningDate: '2023-11-01',
    status: 'Active'
  },
  { 
    id: 'usr-2', 
    name: 'Peter Manager', 
    email: 'pm@deadlineiq.com', 
    password: 'pm123456', 
    role: 'Project Manager', 
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    phone: '+1 (555) 014-9922',
    department: 'Product Delivery',
    skills: ['Agile Management', 'Sprint Planning', 'Resource Allocation', 'Scrum master'],
    joiningDate: '2024-01-10',
    status: 'Active'
  },
  { 
    id: 'usr-3', 
    name: 'David Developer', 
    email: 'dev@deadlineiq.com', 
    password: 'dev12345', 
    role: 'Team Member', 
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    phone: '+1 (555) 012-3847',
    department: 'Software Engineering',
    skills: ['React.js', 'Redux', 'CSS Variables', 'SVG Gauges', 'JavaScript'],
    joiningDate: '2024-02-18',
    status: 'Active'
  },
  { 
    id: 'usr-4', 
    name: 'Sarah Developer', 
    email: 'sarah@deadlineiq.com', 
    password: 'dev12345', 
    role: 'Team Member', 
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
    phone: '+1 (555) 016-4822',
    department: 'Software Engineering',
    skills: ['Node.js', 'Express.js', 'MongoDB', 'RESTful APIs', 'JWT Security'],
    joiningDate: '2024-03-01',
    status: 'Active'
  },
  { 
    id: 'usr-5', 
    name: 'Emma Designer', 
    email: 'emma@deadlineiq.com', 
    password: 'dev12345', 
    role: 'Team Member', 
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&auto=format&fit=crop&q=80',
    phone: '+1 (555) 011-8833',
    department: 'Product Design',
    skills: ['UI/UX Design', 'Figma Prototyping', 'Glassmorphism', 'Design Systems'],
    joiningDate: '2024-03-15',
    status: 'Active'
  },
  { 
    id: 'usr-6', 
    name: 'Sam Tester', 
    email: 'sam@deadlineiq.com', 
    password: 'dev12345', 
    role: 'Team Member', 
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80',
    phone: '+1 (555) 017-7744',
    department: 'Quality Assurance',
    skills: ['Manual Testing', 'Cypress Integration', 'Regression suites', 'Bug Hunting'],
    joiningDate: '2024-04-02',
    status: 'Active'
  }
];

// Initial Mock Projects (rebranded to DeadlineIQ)
const INITIAL_PROJECTS = [
  {
    id: 'proj-1',
    name: 'DeadlineIQ Analytics Dashboard',
    description: 'Continuous predictive project tracking dashboard for management, including Kanban boards and AI risk recommendations.',
    clientName: 'DeepMind Alpha Partner',
    budget: 120000,
    priority: 'High',
    startDate: getRelativeDate(-35),
    deadline: getRelativeDate(10),
    status: 'Active',
    teamMembers: ['usr-3', 'usr-4', 'usr-6'],
    managerId: 'usr-2',
    isArchived: false
  },
  {
    id: 'proj-2',
    name: 'Cloud Sync Enterprise Core',
    description: 'High-availability syncing backend system for large corporate databases and real-time collaborative file structures.',
    clientName: 'Nexus Corp',
    budget: 85000,
    priority: 'Medium',
    startDate: getRelativeDate(-20),
    deadline: getRelativeDate(30),
    status: 'Active',
    teamMembers: ['usr-3', 'usr-5'],
    managerId: 'usr-2',
    isArchived: false
  },
  {
    id: 'proj-3',
    name: 'Mobile App UX Redesign',
    description: 'Revising customer journeys and implementing responsive, glassmorphic layout updates across iOS and Android apps.',
    clientName: 'SaaSify Inc',
    budget: 45000,
    priority: 'Low',
    startDate: getRelativeDate(-5),
    deadline: getRelativeDate(45),
    status: 'Active',
    teamMembers: ['usr-4', 'usr-5'],
    managerId: 'usr-2',
    isArchived: false
  },
  {
    id: 'proj-4',
    name: 'Legacy CRM Database Migration',
    description: 'Migration of 15 years of customer records and sales logs from local servers to high-performance cloud warehouses.',
    clientName: 'Vantage Group',
    budget: 160000,
    priority: 'High',
    startDate: getRelativeDate(-90),
    deadline: getRelativeDate(-10),
    status: 'Completed',
    teamMembers: ['usr-3', 'usr-4', 'usr-5', 'usr-6'],
    managerId: 'usr-1',
    isArchived: true
  }
];

// Initial Mock Tasks
const INITIAL_TASKS = [
  // Project 1 tasks
  { id: 'tsk-1', projectId: 'proj-1', title: 'Implement State Context Flow', description: 'Create local storage hook & app context reducer for project data consistency.', assignedDeveloperId: 'usr-3', dueDate: getRelativeDate(-5), priority: 'High', status: 'Completed', estimatedHours: 16, actualHours: 18, completionPercent: 100 },
  { id: 'tsk-2', projectId: 'proj-1', title: 'Develop Custom SVG Graphs', description: 'Design pure CSS/SVG gauges and line charts for zero dependency dashboard visuals.', assignedDeveloperId: 'usr-4', dueDate: getRelativeDate(-2), priority: 'High', status: 'Completed', estimatedHours: 24, actualHours: 22, completionPercent: 100 },
  { id: 'tsk-3', projectId: 'proj-1', title: 'Setup HTML5 Drag-and-Drop Board', description: 'Construct lightweight Kanban columns supporting dragging tasks with custom HTML5 drag transfer objects.', assignedDeveloperId: 'usr-3', dueDate: getRelativeDate(2), priority: 'Medium', status: 'In Progress', estimatedHours: 32, actualHours: 28, completionPercent: 80 },
  { id: 'tsk-4', projectId: 'proj-1', title: 'Bug Fix: Settings Dark Mode Transition', description: 'Fix card shadow colors flickering when shifting settings stylesheet from dark to light.', assignedDeveloperId: 'usr-6', dueDate: getRelativeDate(3), priority: 'Low', status: 'Testing', estimatedHours: 12, actualHours: 14, completionPercent: 90 },
  { id: 'tsk-5', projectId: 'proj-1', title: 'Design PDF Report Templates', description: 'Create high fidelity printable reporting tables and summary styles.', assignedDeveloperId: 'usr-4', dueDate: getRelativeDate(6), priority: 'Medium', status: 'Todo', estimatedHours: 20, actualHours: 0, completionPercent: 0 },
  { id: 'tsk-6', projectId: 'proj-1', title: 'Security & JWT Simulation Tests', description: 'Write fake authorization checks and password hashing procedures.', assignedDeveloperId: 'usr-6', dueDate: getRelativeDate(8), priority: 'High', status: 'Todo', estimatedHours: 15, actualHours: 0, completionPercent: 0 },

  // Project 2 tasks
  { id: 'tsk-7', projectId: 'proj-2', title: 'Database Schema Design', description: 'Establish main table indexes and entity relations.', assignedDeveloperId: 'usr-3', dueDate: getRelativeDate(-10), priority: 'High', status: 'Completed', estimatedHours: 20, actualHours: 18, completionPercent: 100 },
  { id: 'tsk-8', projectId: 'proj-2', title: 'S3 Sync Adapter Logic', description: 'Code the background cloud storage upload pipes and error retries.', assignedDeveloperId: 'usr-3', dueDate: getRelativeDate(10), priority: 'High', status: 'In Progress', estimatedHours: 40, actualHours: 25, completionPercent: 50 },
  { id: 'tsk-9', projectId: 'proj-2', title: 'Design System & Figma Audit', description: 'Audit cloud assets with Design team assets.', assignedDeveloperId: 'usr-5', dueDate: getRelativeDate(15), priority: 'Low', status: 'Todo', estimatedHours: 15, actualHours: 0, completionPercent: 0 },

  // Project 3 tasks
  { id: 'tsk-10', projectId: 'proj-3', title: 'Wireframes Design Approval', description: 'Submit updated wireframes and color guides to client.', assignedDeveloperId: 'usr-5', dueDate: getRelativeDate(-1), priority: 'Medium', status: 'Completed', estimatedHours: 20, actualHours: 24, completionPercent: 100 },
  { id: 'tsk-11', projectId: 'proj-3', title: 'Implement Profile Screens', description: 'Code layout for profile viewing and editing screens.', assignedDeveloperId: 'usr-4', dueDate: getRelativeDate(25), priority: 'Low', status: 'Todo', estimatedHours: 30, actualHours: 0, completionPercent: 0 }
];

// Initial Mock Bugs
const INITIAL_BUGS = [
  { id: 'bug-1', projectId: 'proj-1', title: 'Notification panel overflows on mobile screens', severity: 'High', assignedDeveloperId: 'usr-6', status: 'Open', resolutionDate: null },
  { id: 'bug-2', projectId: 'proj-1', title: 'Risk score outputs negative values if total tasks are 0', severity: 'Critical', assignedDeveloperId: 'usr-3', status: 'In Progress', resolutionDate: null },
  { id: 'bug-3', projectId: 'proj-2', title: 'Connection leak in cloud socket pool', severity: 'Critical', assignedDeveloperId: 'usr-3', status: 'Open', resolutionDate: null },
  { id: 'bug-4', projectId: 'proj-1', title: 'Incorrect badge text color in light theme', severity: 'Low', assignedDeveloperId: 'usr-4', status: 'Resolved', resolutionDate: getRelativeDate(-2) }
];

// Initial Daily Progress Logs
const INITIAL_PROGRESS_LOGS = [
  { id: 'log-1', developerId: 'usr-3', date: getRelativeDate(-1), hoursWorked: 8, tasksCompleted: 1, bugsFixed: 1, bugsCreated: 0, comments: 'Finished state context setup and debugged risk score logic.' },
  { id: 'log-2', developerId: 'usr-4', date: getRelativeDate(-1), hoursWorked: 7.5, tasksCompleted: 1, bugsFixed: 0, bugsCreated: 1, comments: 'Developed charts. Found bug with notification overlap.' },
  { id: 'log-3', developerId: 'usr-6', date: getRelativeDate(-2), hoursWorked: 6, tasksCompleted: 0, bugsFixed: 1, bugsCreated: 0, comments: 'Patched dark mode badge color anomalies.' }
];

// Initial Notifications (rebranded to DeadlineIQ)
const INITIAL_NOTIFICATIONS = [
  { id: 'not-1', title: 'DeadlineIQ Risk level escalated to HIGH!', type: 'Risk Alert', projectId: 'proj-1', time: getRelativeDate(0) + ' 10:30 AM', read: false },
  { id: 'not-2', title: 'Critical Bug assigned: Socket Pool Leak', type: 'Bug Alert', projectId: 'proj-2', time: getRelativeDate(-1) + ' 4:15 PM', read: false },
  { id: 'not-3', title: 'State Context Flow task marked Completed by David', type: 'Task Alert', projectId: 'proj-1', time: getRelativeDate(-1) + ' 6:00 PM', read: true }
];

// TASK 3 - Advanced AI Risk Calculator Engine
export const calculateProjectRisk = (project, tasks, bugs, teamMembers = [], progressLogs = []) => {
  // If completed, risk is 0
  if (project.status === 'Completed') {
    return {
      riskScore: 0,
      riskLevel: 'Low',
      estimatedCompletionDate: project.deadline,
      diagnostics: 'Project has completed successfully. All deliverables are complete and active bugs resolved.',
      recommendations: ['Project is completed successfully. Archive when ready.']
    };
  }

  const activeMembers = teamMembers.length > 0 ? teamMembers : project.teamMembers;
  const projectTasks = tasks.filter(t => t.projectId === project.id);
  const totalTasks = projectTasks.length;
  const completedTasks = projectTasks.filter(t => t.status === 'Completed').length;
  const pendingTasks = totalTasks - completedTasks;
  const taskCompletionPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const projectBugs = bugs.filter(b => b.projectId === project.id && b.status !== 'Resolved');
  const criticalBugsCount = projectBugs.filter(b => b.severity === 'Critical').length;
  const highBugsCount = projectBugs.filter(b => b.severity === 'High').length;
  const normalBugsCount = projectBugs.filter(b => b.severity === 'Medium').length;
  const lowBugsCount = projectBugs.filter(b => b.severity === 'Low').length;

  const start = new Date(project.startDate);
  const deadline = new Date(project.deadline);
  const today = new Date();
  
  const totalDays = Math.max(1, Math.round((deadline - start) / (1000 * 60 * 60 * 24)));
  const daysPassed = Math.max(0, Math.round((today - start) / (1000 * 60 * 60 * 24)));
  const daysRemaining = Math.max(1, Math.round((deadline - today) / (1000 * 60 * 60 * 24)));
  const timeProgressPercent = Math.min(100, Math.round((daysPassed / totalDays) * 100));

  const teamSize = activeMembers.length || 1;
  
  // Calculate developer stats from progress logs
  const projectDevLogs = progressLogs.filter(log => activeMembers.includes(log.developerId));
  
  // 1. Attendance Yield
  let attendance = 95;
  if (projectDevLogs.length > 0) {
    const activeDays = new Set(projectDevLogs.map(l => l.date)).size || 1;
    const expectedHours = activeDays * teamSize * 8;
    const actualHoursLogged = projectDevLogs.reduce((sum, log) => sum + log.hoursWorked, 0);
    attendance = Math.max(50, Math.min(100, Math.round((actualHoursLogged / Math.max(1, expectedHours)) * 100)));
  }

  // 2. Developer Productivity & Average Task Completion Time
  let avgCompletionTime = 15; // default fallback hours
  let productivity = 100;
  const completedProjectTasks = projectTasks.filter(t => t.status === 'Completed' && t.actualHours > 0);
  if (completedProjectTasks.length > 0) {
    const totalEstHours = completedProjectTasks.reduce((sum, t) => sum + (t.estimatedHours || 8), 0);
    const totalActHours = completedProjectTasks.reduce((sum, t) => sum + t.actualHours, 0);
    avgCompletionTime = Math.round(totalActHours / completedProjectTasks.length);
    productivity = Math.max(40, Math.min(150, Math.round((totalEstHours / Math.max(1, totalActHours)) * 100)));
  }

  // 3. Team Velocity (tasks completed per day)
  const teamVelocity = daysPassed > 0 ? (completedTasks / daysPassed) : completedTasks;

  // 4. Delayed Tasks (due date in past and not Completed)
  const delayedTasks = projectTasks.filter(t => t.status !== 'Completed' && new Date(t.dueDate) < today).length;

  // 5. Burn-down rate
  const remainingHours = projectTasks.reduce((sum, task) => {
    if (task.status === 'Completed') return sum;
    const est = task.estimatedHours || 15;
    const donePercent = task.completionPercent || 0;
    return sum + (est * (1 - donePercent / 100));
  }, 0);
  const burnDownRate = Math.round((remainingHours / daysRemaining) * 10) / 10;

  // 6. Resource utilization (remaining hours vs capacity)
  const developerHoursAvailable = daysRemaining * teamSize * 6;
  const resourceUtilization = Math.round((remainingHours / Math.max(1, developerHoursAvailable)) * 100);

  // 7. Budget utilization ($65/hour average rate)
  const hoursSpent = projectTasks.reduce((sum, t) => sum + (t.actualHours || 0), 0) + 
                     projectDevLogs.reduce((sum, l) => sum + l.hoursWorked, 0);
  const budgetSpent = hoursSpent * 65; 
  const budgetUtilization = project.budget > 0 ? Math.round((budgetSpent / project.budget) * 100) : 0;

  // 8. Team Workload
  const teamWorkload = Math.round((pendingTasks / Math.max(1, teamSize)) * 10) / 10;

  // 9. Sprint Completion Target (simulated weekly targets based on logs)
  const recentCompletions = projectDevLogs.reduce((sum, l) => sum + (l.tasksCompleted || 0), 0);
  const sprintCompletionPercent = Math.min(100, Math.round(((recentCompletions + 1) / Math.max(1, pendingTasks + recentCompletions)) * 100));

  // Risk Score Algorithm:
  let riskScore = 10;

  // Timeline Slippage (Max 30 pts)
  const timelineSlippage = timeProgressPercent - taskCompletionPercent;
  if (timelineSlippage > 0) {
    riskScore += timelineSlippage * 0.45;
  }

  // Proximity to Deadline (Max 15 pts)
  if (daysRemaining < 14) {
    riskScore += (14 - daysRemaining) * 1.1;
  }

  // Bug Backlog (Max 20 pts)
  const bugScore = (criticalBugsCount * 12) + (highBugsCount * 6) + (normalBugsCount * 2) + (lowBugsCount * 0.5);
  riskScore += Math.min(20, bugScore * 1.2);

  // Resource Constraints & Workload (Max 15 pts)
  if (remainingHours > developerHoursAvailable) {
    riskScore += Math.min(15, (remainingHours / Math.max(1, developerHoursAvailable) - 1) * 20);
  }

  // Team Size & Knowledge Silo (Max 10 pts)
  if (teamSize < 2) {
    riskScore += 10; // high single point of failure
  } else if (teamWorkload > 4) {
    riskScore += 5; // overloaded team
  }

  // Productivity & Attendance Penalties (Max 10 pts)
  if (productivity < 90) {
    riskScore += (90 - productivity) * 0.25;
  }
  if (attendance < 90) {
    riskScore += (90 - attendance) * 0.25;
  }

  // Bound the score
  riskScore = Math.max(0, Math.min(100, Math.round(riskScore)));

  // Determine Risk Level
  let riskLevel = 'Low';
  if (riskScore >= 85) riskLevel = 'Critical';
  else if (riskScore >= 65) riskLevel = 'High';
  else if (riskScore >= 35) riskLevel = 'Medium';

  // AI Diagnostics text generator (Dynamic explanatory paragraph)
  let diagnostics = '';
  if (riskScore < 30) {
    diagnostics = `This project has completed ${taskCompletionPercent}% of work, while ${timeProgressPercent}% of the timeline has elapsed. Team productivity remains highly efficient at ${productivity}% with a team velocity of ${Math.round(teamVelocity * 100) / 100} tasks per day. The quality backlog is minimal, suggesting a 98% probability of on-time delivery.`;
  } else {
    const slippageText = timelineSlippage > 0 
      ? `This project has completed ${taskCompletionPercent}% of work while ${timeProgressPercent}% of the timeline has already elapsed, representing a timeline slippage of ${Math.round(timelineSlippage)}%. ` 
      : `This project is ${taskCompletionPercent}% complete with ${daysRemaining} days remaining on schedule. `;
    const bugText = projectBugs.length > 0 
      ? `Quality reports show ${projectBugs.length} open bugs, including ${criticalBugsCount} critical severity defect leaks. `
      : '';
    const productivityText = productivity < 100 
      ? `Team developer productivity has dropped by ${100 - productivity}%, extending average task completions to ${avgCompletionTime} hours. `
      : '';
    const resourceText = remainingHours > developerHoursAvailable 
      ? `Current prediction indicates a ${riskScore}% probability of deadline delay as the remaining work requires ${Math.round(remainingHours)} hours, which exceeds the team's available capacity of ${Math.round(developerHoursAvailable)} hours.` 
      : `Current prediction indicates a ${riskScore}% probability of deadline delay.`;

    diagnostics = `${slippageText}${bugText}${productivityText}${resourceText}`;
  }

  // Recommendations generator
  const recommendations = [];
  if (riskScore < 35) {
    recommendations.push('Project is on track. Maintain current developer velocity.');
    recommendations.push('Perform routine regression bug checks before milestones.');
  } else {
    if (criticalBugsCount > 0 || highBugsCount > 0) {
      recommendations.push(`Resolve the ${criticalBugsCount + highBugsCount} active critical/high bugs immediately to restore pipeline speed.`);
    }
    if (remainingHours > developerHoursAvailable) {
      const neededDevs = Math.ceil((remainingHours - developerHoursAvailable) / (daysRemaining * 6));
      recommendations.push(`Increase resource size: assign at least ${Math.min(4, neededDevs)} additional developer(s) to match the required workload.`);
      recommendations.push('Reduce scope: defer low-priority tasks to post-release to secure core timeline.');
    }
    if (timelineSlippage > 15) {
      recommendations.push('Enforce daily standups and attendance checks to maximize developer availability.');
      recommendations.push('Hold a sprint planning session to prioritize critical path tasks.');
    }
    if (teamSize < 2) {
      recommendations.push('Single developer risk: assign a backup developer to prevent critical knowledge silos.');
    }
    if (delayedTasks > 0) {
      recommendations.push(`Re-schedule and allocate extra focus to the ${delayedTasks} delayed deliverables.`);
    }
    if (budgetUtilization > 85 && taskCompletionPercent < 70) {
      recommendations.push('Budget alert: cost utilization exceeds progress. Review rate cards and billing hours.');
    }
  }

  return {
    riskScore,
    riskLevel,
    estimatedCompletionDate: new Date(today.getTime() + (daysRemaining * 1.2 * 24 * 60 * 60 * 1000)).toISOString().split('T')[0],
    diagnostics,
    recommendations,
    stats: {
      taskCompletionPercent,
      timeProgressPercent,
      delayedTasks,
      attendance,
      productivity,
      teamVelocity: Math.round(teamVelocity * 100) / 100,
      burnDownRate,
      resourceUtilization,
      budgetUtilization,
      teamWorkload,
      avgCompletionTime,
      sprintCompletionPercent
    }
  };
};

const mapUserFromBackend = (user) => {
  if (!user) return user;
  const roleMapping = {
    'admin': 'Admin',
    'manager': 'Project Manager',
    'member': 'Team Member'
  };
  return {
    ...user,
    role: roleMapping[user.role] || user.role,
    joiningDate: user.joining_date || user.joiningDate
  };
};

const mapProjectFromBackend = (proj) => {
  if (!proj) return proj;
  const teamMembers = Array.isArray(proj.members)
    ? proj.members.map(m => m.id)
    : (Array.isArray(proj.teamMembers) ? proj.teamMembers : []);
  return {
    id: proj.id,
    name: proj.project_name,
    description: proj.description,
    clientName: proj.client_name,
    budget: Number(proj.budget) || 0,
    priority: proj.priority,
    startDate: proj.start_date,
    deadline: proj.deadline,
    status: proj.status,
    teamMembers: teamMembers,
    managerId: proj.manager_id,
    isArchived: !!proj.is_archived,
    riskScore: proj.risk_score || 0,
    riskLevel: proj.risk_level || 'Normal'
  };
};

const mapTaskFromBackend = (t) => {
  if (!t) return t;
  return {
    id: t.id,
    projectId: t.project_id,
    title: t.title,
    description: t.description,
    assignedDeveloperId: t.assigned_to,
    dueDate: t.due_date,
    priority: t.priority,
    status: t.status,
    estimatedHours: Number(t.estimated_hours) || 0,
    actualHours: Number(t.actual_hours) || 0,
    completionPercent: Number(t.completion_percent) || 0
  };
};

const mapProgressLogFromBackend = (log) => {
  if (!log) return log;
  return {
    id: log.id,
    developerId: log.developer_id,
    projectId: log.project_id,
    date: log.date,
    hoursWorked: Number(log.hours_worked) || 0,
    tasksCompleted: Number(log.tasks_completed) || 0,
    bugsFixed: Number(log.bugs_fixed) || 0,
    bugsCreated: Number(log.bugs_created) || 0,
    comments: log.comments
  };
};

const mapNotificationFromBackend = (n) => {
  if (!n) return n;
  const dateObj = new Date(n.createdAt);
  const formattedTime = isNaN(dateObj.getTime())
    ? 'Today'
    : dateObj.toLocaleDateString() + ' ' + dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return {
    id: n.id,
    title: n.title,
    type: n.type,
    projectId: n.project_id,
    time: formattedTime,
    read: !!n.read
  };
};

export const AppProvider = ({ children }) => {
  // Load State from localStorage (TASK 2 - Mutable Users list)
  const [users, setUsers] = useState(() => {
    const saved = localStorage.getItem('pt_users');
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });

  const [projects, setProjects] = useState(() => {
    const saved = localStorage.getItem('pt_projects');
    return saved ? JSON.parse(saved) : INITIAL_PROJECTS;
  });

  const [tasks, setTasks] = useState(() => {
    const saved = localStorage.getItem('pt_tasks');
    return saved ? JSON.parse(saved) : INITIAL_TASKS;
  });

  const [bugs, setBugs] = useState(() => {
    const saved = localStorage.getItem('pt_bugs');
    return saved ? JSON.parse(saved) : INITIAL_BUGS;
  });

  const [progressLogs, setProgressLogs] = useState(() => {
    const saved = localStorage.getItem('pt_progress_logs');
    return saved ? JSON.parse(saved) : INITIAL_PROGRESS_LOGS;
  });

  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem('pt_notifications');
    return saved ? JSON.parse(saved) : INITIAL_NOTIFICATIONS;
  });

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('pt_current_user');
      return saved ? mapUserFromBackend(JSON.parse(saved)) : null;
    } catch (e) {
      console.error('Error loading current user', e);
      return null;
    }
  });

  const [theme, setTheme] = useState('dark');

  // TASK 10 - Settings preferences states
  const [preferences, setPreferences] = useState(() => {
    try {
      const saved = localStorage.getItem('pt_preferences');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            theme: parsed.theme || 'dark',
            fontSize: parsed.fontSize || 'medium',
            compactMode: !!parsed.compactMode,
            sidebarCollapse: !!parsed.sidebarCollapse,
            animations: parsed.animations !== false,
            language: parsed.language || 'en',
            timeZone: parsed.timeZone || 'UTC',
            dateFormat: parsed.dateFormat || 'YYYY-MM-DD',
            currency: parsed.currency || 'USD'
          };
        }
      }
    } catch (e) {
      console.error('Error loading preferences', e);
    }
    return {
      theme: 'dark',
      fontSize: 'medium',
      compactMode: false,
      sidebarCollapse: false,
      animations: true,
      language: 'en',
      timeZone: 'UTC',
      dateFormat: 'YYYY-MM-DD',
      currency: 'USD'
    };
  });

  const [alerts, setAlerts] = useState(() => {
    try {
      const saved = localStorage.getItem('pt_alerts');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            emailAlerts: parsed.emailAlerts !== false,
            pushNotifications: parsed.pushNotifications !== false,
            deadlineAlerts: parsed.deadlineAlerts !== false,
            bugAlerts: parsed.bugAlerts !== false,
            weeklyReports: parsed.weeklyReports !== false,
            monthlyReports: parsed.monthlyReports !== false,
            soundNotifications: parsed.soundNotifications !== false,
            desktopNotifications: parsed.desktopNotifications !== false
          };
        }
      }
    } catch (e) {
      console.error('Error loading alerts', e);
    }
    return {
      emailAlerts: true,
      pushNotifications: true,
      deadlineAlerts: true,
      bugAlerts: true,
      weeklyReports: true,
      monthlyReports: true,
      soundNotifications: true,
      desktopNotifications: true
    };
  });

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('pt_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('pt_projects', JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem('pt_tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('pt_bugs', JSON.stringify(bugs));
  }, [bugs]);

  useEffect(() => {
    localStorage.setItem('pt_progress_logs', JSON.stringify(progressLogs));
  }, [progressLogs]);

  useEffect(() => {
    localStorage.setItem('pt_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('pt_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('pt_current_user');
    }
  }, [currentUser]);

  // Synchronize Preferences (BoardUI .dark class + boardui:theme key)
  useEffect(() => {
    localStorage.setItem('pt_preferences', JSON.stringify(preferences));
    localStorage.setItem('pt_theme', preferences.theme);
    localStorage.setItem('boardui:theme', preferences.theme);
    setTheme(preferences.theme);
    
    // Apply configurations to document
    document.documentElement.setAttribute('data-theme', preferences.theme);
    if (preferences.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    document.documentElement.setAttribute('data-font-size', preferences.fontSize);
    document.documentElement.setAttribute('data-compact-mode', preferences.compactMode ? 'true' : 'false');
    document.documentElement.setAttribute('data-animations', preferences.animations ? 'enabled' : 'disabled');
  }, [preferences]);

  // Listen for BoardUI ThemeToggle events so local state AND DB preferences stay in sync
  useEffect(() => {
    const handleBoardUiTheme = (event) => {
      const detailTheme = typeof event?.detail === 'string' ? event.detail : event?.detail?.theme;
      const next =
        detailTheme === 'light' || detailTheme === 'dark'
          ? detailTheme
          : document.documentElement.classList.contains('dark')
            ? 'dark'
            : 'light';

      setPreferences((prev) => (prev.theme === next ? prev : { ...prev, theme: next }));

      const token = localStorage.getItem('deadlineiq_token');
      if (token) {
        fetch(`${API_BASE_URL}/settings`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ preferences: { theme: next } }),
        }).catch((err) => console.error('Failed to persist theme preference', err));
      }
    };
    window.addEventListener('boardui:theme-change', handleBoardUiTheme);
    return () => window.removeEventListener('boardui:theme-change', handleBoardUiTheme);
  }, []);

  // Synchronize Alert Configs
  useEffect(() => {
    localStorage.setItem('pt_alerts', JSON.stringify(alerts));
  }, [alerts]);

  // Helper function to load all workspace data from the database
  const fetchAllData = useCallback(async () => {
    const token = localStorage.getItem('deadlineiq_token');
    if (!token) return;

    try {
      // 1. Fetch Users
      const usersRes = await fetch(`${API_BASE_URL}/auth/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const usersJson = await usersRes.json();
      let dbUsers = [];
      if (usersJson.success && Array.isArray(usersJson.data)) {
        dbUsers = usersJson.data.map(mapUserFromBackend);
        setUsers(dbUsers);
      }

      // 2. Fetch Projects
      const projRes = await fetch(`${API_BASE_URL}/projects`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const projJson = await projRes.json();
      if (projJson.success && Array.isArray(projJson.data)) {
        // If DB has zero projects (e.g. freshly seeded DB), auto-seed mock projects
        if (projJson.data.length === 0 && dbUsers.length > 0) {
          console.log("[Database Sync] Seeding initial database data...");
          const pmUser = dbUsers.find(u => u.email === 'pm@deadlineiq.com');
          const adminUser = dbUsers.find(u => u.email === 'admin@deadlineiq.com');

          for (const initialProj of INITIAL_PROJECTS) {
            const mId = initialProj.managerId === 'usr-1' ? (adminUser?.id || currentUser?.id) : (pmUser?.id || currentUser?.id);
            const pRes = await fetch(`${API_BASE_URL}/projects`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                project_name: initialProj.name,
                description: initialProj.description,
                client_name: initialProj.clientName,
                manager_id: mId,
                budget: initialProj.budget,
                priority: initialProj.priority,
                status: initialProj.status,
                start_date: initialProj.startDate,
                deadline: initialProj.deadline
              })
            });
            const pResult = await pRes.json();
            if (pResult.success) {
              const createdP = pResult.data;
              // Add project members
              for (const memMockId of initialProj.teamMembers) {
                const dbMem = dbUsers.find(du => {
                  if (memMockId === 'usr-3') return du.email === 'dev@deadlineiq.com';
                  if (memMockId === 'usr-4') return du.email === 'sarah@deadlineiq.com';
                  if (memMockId === 'usr-5') return du.email === 'emma@deadlineiq.com';
                  if (memMockId === 'usr-6') return du.email === 'sam@deadlineiq.com';
                  return false;
                });
                if (dbMem) {
                  await fetch(`${API_BASE_URL}/projects/${createdP.id}/members`, {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ user_id: dbMem.id, project_role: 'Developer' })
                  });
                }
              }

              // Seed tasks for this project
              const projTasks = INITIAL_TASKS.filter(it => it.projectId === initialProj.id);
              for (const it of projTasks) {
                const dbAssignee = dbUsers.find(du => {
                  if (it.assignedDeveloperId === 'usr-3') return du.email === 'dev@deadlineiq.com';
                  if (it.assignedDeveloperId === 'usr-4') return du.email === 'sarah@deadlineiq.com';
                  if (it.assignedDeveloperId === 'usr-5') return du.email === 'emma@deadlineiq.com';
                  if (it.assignedDeveloperId === 'usr-6') return du.email === 'sam@deadlineiq.com';
                  return false;
                });
                await fetch(`${API_BASE_URL}/tasks`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                  },
                  body: JSON.stringify({
                    project_id: createdP.id,
                    assigned_to: dbAssignee ? dbAssignee.id : null,
                    title: it.title,
                    description: it.description,
                    priority: it.priority,
                    status: it.status === 'Testing' ? 'In Progress' : (it.status === 'Todo' ? 'Todo' : it.status),
                    estimated_hours: it.estimatedHours,
                    actual_hours: it.actualHours,
                    completion_percent: it.completionPercent,
                    start_date: new Date().toISOString().split('T')[0],
                    due_date: it.dueDate
                  })
                });
              }

              // Seed bugs for this project
              const projBugs = INITIAL_BUGS.filter(ib => ib.projectId === initialProj.id);
              for (const ib of projBugs) {
                const dbAssignee = dbUsers.find(du => {
                  if (ib.assignedDeveloperId === 'usr-3') return du.email === 'dev@deadlineiq.com';
                  if (ib.assignedDeveloperId === 'usr-4') return du.email === 'sarah@deadlineiq.com';
                  if (ib.assignedDeveloperId === 'usr-5') return du.email === 'emma@deadlineiq.com';
                  if (ib.assignedDeveloperId === 'usr-6') return du.email === 'sam@deadlineiq.com';
                  return false;
                });
                await fetch(`${API_BASE_URL}/tasks`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                  },
                  body: JSON.stringify({
                    project_id: createdP.id,
                    assigned_to: dbAssignee ? dbAssignee.id : null,
                    title: `[BUG] ${ib.title}`,
                    description: `Bug Severity: ${ib.severity}`,
                    priority: ib.severity,
                    status: ib.status === 'Resolved' ? 'Completed' : (ib.status === 'In Progress' ? 'In Progress' : 'Todo'),
                    estimated_hours: 4,
                    actual_hours: 0,
                    completion_percent: ib.status === 'Resolved' ? 100 : 0,
                    start_date: new Date().toISOString().split('T')[0],
                    due_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
                  })
                });
              }
            }
          }
          // Reload project list after auto-seed
          const refetchProj = await fetch(`${API_BASE_URL}/projects`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const refetchJson = await refetchProj.json();
          if (refetchJson.success && Array.isArray(refetchJson.data)) {
            projJson.data = refetchJson.data;
          }
        }

        const dbProjects = projJson.data.map(mapProjectFromBackend);
        setProjects(dbProjects);

        // 3. Fetch Tasks and Bugs for all projects
        const allTasks = [];
        const allBugs = [];
        for (const proj of dbProjects) {
          const taskRes = await fetch(`${API_BASE_URL}/tasks?project_id=${proj.id}`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const taskJson = await taskRes.json();
          if (taskJson.success && Array.isArray(taskJson.data)) {
            taskJson.data.forEach(t => {
              if (t.title && t.title.startsWith('[BUG] ')) {
                allBugs.push({
                  id: t.id,
                  projectId: t.project_id,
                  title: t.title.replace('[BUG] ', ''),
                  severity: t.priority || 'Medium',
                  assignedDeveloperId: t.assigned_to || '',
                  status: t.status === 'Completed' ? 'Resolved' : (t.status === 'In Progress' ? 'In Progress' : 'Open'),
                  resolutionDate: t.status === 'Completed' ? t.due_date : null
                });
              } else {
                allTasks.push(mapTaskFromBackend(t));
              }
            });
          }
        }
        setTasks(allTasks);
        setBugs(allBugs);
      }

      // 4. Fetch Progress Logs
      const logsRes = await fetch(`${API_BASE_URL}/progress-logs`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const logsJson = await logsRes.json();
      if (logsJson.success && Array.isArray(logsJson.data)) {
        setProgressLogs(logsJson.data.map(mapProgressLogFromBackend));
      }

      // 5. Fetch Notifications
      const notRes = await fetch(`${API_BASE_URL}/notifications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const notJson = await notRes.json();
      if (notJson.success && Array.isArray(notJson.data)) {
        setNotifications(notJson.data.map(mapNotificationFromBackend));
      }

      // 6. Fetch Settings Preferences (preserve active theme so mutations never snap dark <-> light)
      const settingsRes = await fetch(`${API_BASE_URL}/settings`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const settingsJson = await settingsRes.json();
      if (settingsJson.success && settingsJson.data) {
        const storedTheme = localStorage.getItem('boardui:theme') || localStorage.getItem('pt_theme');
        if (settingsJson.data.preferences) {
          setPreferences((prev) => ({
            ...prev,
            ...settingsJson.data.preferences,
            theme:
              storedTheme === 'light' || storedTheme === 'dark'
                ? storedTheme
                : settingsJson.data.preferences.theme || prev.theme,
          }));
        }
        if (settingsJson.data.alerts) {
          setAlerts((prev) => ({ ...prev, ...settingsJson.data.alerts }));
        }
      }
    } catch (err) {
      console.error("Failed to load initial workspace data from database", err);
    }
  }, [currentUser]);

  // Validate JWT session token on app startup
  useEffect(() => {
    const checkAuthStatus = async () => {
      const token = localStorage.getItem('deadlineiq_token');
      if (!token) return;
      try {
        const response = await fetch(`${API_BASE_URL}/auth/profile`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const result = await response.json();
        if (response.ok && result.success) {
          setCurrentUser(mapUserFromBackend(result.data.user));
        } else {
          // Token expired or invalid
          localStorage.removeItem('deadlineiq_token');
          setCurrentUser(null);
        }
      } catch (err) {
        console.error('Initial token validation failed', err);
      }
    };
    checkAuthStatus();
  }, []);

  // Fetch all database records whenever logged in user changes
  useEffect(() => {
    if (currentUser) {
      fetchAllData();
    }
  }, [currentUser, fetchAllData]);

  const updatePreferences = useCallback(async (newPrefs) => {
    const token = localStorage.getItem('deadlineiq_token');
    setPreferences(prev => ({ ...prev, ...newPrefs }));
    if (!token) return;
    try {
      await fetch(`${API_BASE_URL}/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ preferences: newPrefs })
      });
    } catch (err) {
      console.error('Failed to update preferences in DB', err);
    }
  }, []);

  const updateAlerts = useCallback(async (newAlerts) => {
    const token = localStorage.getItem('deadlineiq_token');
    setAlerts(prev => ({ ...prev, ...newAlerts }));
    if (!token) return;
    try {
      await fetch(`${API_BASE_URL}/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ alerts: newAlerts })
      });
    } catch (err) {
      console.error('Failed to update alerts config in DB', err);
    }
  }, []);

  // TASK 6 - Navigation History Sync State
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [historyLength, setHistoryLength] = useState(1);

  // Popstate Listener
  useEffect(() => {
    const handlePop = (e) => {
      if (e.state) {
        const { page, projectId, index } = e.state;
        setCurrentPage(page || 'dashboard');
        setSelectedProjectId(projectId || null);
        if (index !== undefined) {
          setHistoryIndex(index);
        }
      }
    };
    window.addEventListener('popstate', handlePop);
    
    // Initial state setup
    window.history.replaceState({ page: 'dashboard', projectId: null, index: 0 }, '', '');
    
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  // Backward-compatible wrapped navigation setters that push to history
  const changeCurrentPage = useCallback((page) => {
    setCurrentPage(prevPage => {
      if (prevPage === page) return prevPage;
      const nextIndex = historyIndex + 1;
      let nextProjId = selectedProjectId;
      if (page !== 'projects') {
        nextProjId = null;
        setSelectedProjectId(null);
      }
      window.history.pushState({ page, projectId: nextProjId, index: nextIndex }, '', '');
      setHistoryIndex(nextIndex);
      setHistoryLength(nextIndex + 1);
      return page;
    });
  }, [historyIndex, selectedProjectId]);

  const changeSelectedProjectId = useCallback((projId) => {
    setSelectedProjectId(prevId => {
      if (prevId === projId) return prevId;
      const nextIndex = historyIndex + 1;
      window.history.pushState({ page: 'projects', projectId: projId, index: nextIndex }, '', '');
      setHistoryIndex(nextIndex);
      setHistoryLength(nextIndex + 1);
      setCurrentPage('projects');
      return projId;
    });
  }, [historyIndex]);

  const goBack = useCallback(() => {
    window.history.back();
  }, []);

  const goForward = useCallback(() => {
    window.history.forward();
  }, []);

  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex < historyLength - 1;

  // Auth Operations
  const login = useCallback(async (email, password) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      // Handle unverified email — redirect to verification screen
      if (result.code === 'EMAIL_NOT_VERIFIED') {
        return { success: false, emailNotVerified: true, email, message: result.message };
      }
      if (!response.ok || !result.success) {
        return { success: false, message: result.message || 'Login failed' };
      }
      const { user, token } = result.data;
      localStorage.setItem('deadlineiq_token', token);
      setCurrentUser(mapUserFromBackend(user));
      return { success: true };
    } catch (err) {
      console.error('Login request failed', err);
      return { success: false, message: 'Could not connect to authentication server.' };
    }
  }, []);


  const logout = useCallback(() => {
    localStorage.removeItem('deadlineiq_token');
    setCurrentUser(null);
  }, []);

  const changePassword = useCallback(async (oldPassword, newPassword) => {
    const token = localStorage.getItem('deadlineiq_token');
    if (!token) return { success: false, message: 'Authentication required.' };
    try {
      const response = await fetch(`${API_BASE_URL}/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ oldPassword, newPassword })
      });
      const result = await response.json();
      if (response.ok && result.success) {
        return { success: true };
      }
      return { success: false, message: result.message || 'Failed to change password.' };
    } catch (err) {
      console.error('Password change request failed', err);
      return { success: false, message: 'Could not connect to authentication server.' };
    }
  }, []);

  const register = useCallback(async (name, email, password, role) => {
    try {
      let formattedRole = 'member';
      if (role === 'Admin') formattedRole = 'admin';
      else if (role === 'Project Manager') formattedRole = 'manager';
      else if (role === 'Team Member') formattedRole = 'member';
      else if (role === 'member' || role === 'manager' || role === 'admin') formattedRole = role;

      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role: formattedRole }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        const errMsg = result.errors && result.errors.length > 0 ? result.errors[0] : (result.message || 'Registration failed');
        return { success: false, message: errMsg };
      }
      // Email verification is now required — do NOT auto-login
      if (result.data && result.data.requiresEmailVerification) {
        return { success: true, requiresEmailVerification: true, email: result.data.email };
      }
      return { success: true };
    } catch (err) {
      console.error('Registration failed', err);
      return { success: false, message: 'Could not connect to authentication server.' };
    }
  }, []);

  /** Verify email OTP after registration */
  const verifyEmailOTP = useCallback(async (email, code) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        return { success: false, message: result.message || 'Verification failed.' };
      }
      return { success: true, message: result.message };
    } catch (err) {
      return { success: false, message: 'Could not connect to server.' };
    }
  }, []);

  /** Resend email verification OTP */
  const resendVerificationOTP = useCallback(async (email) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/resend-verification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        return { success: false, message: result.message || 'Failed to resend code.' };
      }
      return { success: true, message: result.message };
    } catch (err) {
      return { success: false, message: 'Could not connect to server.' };
    }
  }, []);

  /** Request a password reset OTP */
  const requestPasswordReset = useCallback(async (email) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      // Always success on frontend — backend never reveals if email exists
      return { success: true, message: result.message };
    } catch (err) {
      return { success: false, message: 'Could not connect to server.' };
    }
  }, []);

  /** Verify the password reset OTP code */
  const verifyPasswordResetCode = useCallback(async (email, code) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/verify-reset-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        return { success: false, message: result.message || 'Invalid code.' };
      }
      return { success: true, message: result.message };
    } catch (err) {
      return { success: false, message: 'Could not connect to server.' };
    }
  }, []);

  /** Perform the final password reset */
  const performPasswordReset = useCallback(async (email, code, newPassword) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, newPassword }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        return { success: false, message: result.message || 'Password reset failed.' };
      }
      return { success: true, message: result.message };
    } catch (err) {
      return { success: false, message: 'Could not connect to server.' };
    }
  }, []);


  const toggleTheme = useCallback(() => {
    setPreferences(prev => {
      const nextTheme = prev.theme === 'light' ? 'dark' : 'light';
      updatePreferences({ theme: nextTheme });
      return { ...prev, theme: nextTheme };
    });
  }, [updatePreferences]);

  // Notifications Operations
  const addNotification = useCallback(async (title, type, projectId) => {
    const token = localStorage.getItem('deadlineiq_token');
    const newNotif = {
      id: `not-${Date.now()}`,
      title,
      type,
      projectId,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' Today',
      read: false
    };
    setNotifications(prev => [newNotif, ...prev]);

    if (!token) return;
    try {
      await fetch(`${API_BASE_URL}/notifications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          user_id: currentUser?.id,
          title,
          type,
          project_id: projectId
        })
      });
    } catch (err) {
      console.error('Failed to log notification', err);
    }
  }, [currentUser]);

  const markAllNotificationsRead = useCallback(async () => {
    const token = localStorage.getItem('deadlineiq_token');
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    if (!token) return;
    try {
      await fetch(`${API_BASE_URL}/notifications/read-all`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch (err) {
      console.error('Failed to mark all notifications read', err);
    }
  }, []);

  // TASK 2 - User Management Operations
  const addUser = useCallback(async (userData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: userData.name,
          email: userData.email,
          password: userData.password || 'dev12345',
          role: userData.role === 'Admin' ? 'admin' : (userData.role === 'Project Manager' ? 'manager' : 'member')
        })
      });
      const result = await response.json();
      if (result.success) {
        await fetchAllData();
        return { success: true, user: mapUserFromBackend(result.data.user) };
      }
      return { success: false, message: result.message || 'Registration failed' };
    } catch (err) {
      console.error('Failed to add user', err);
      return { success: false, message: 'Database connection failed' };
    }
  }, [fetchAllData]);

  const updateUser = useCallback(async (userId, userData) => {
    const token = localStorage.getItem('deadlineiq_token');
    if (!token) return { success: false, message: 'Authentication token missing.' };
    try {
      const response = await fetch(`${API_BASE_URL}/auth/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(userData)
      });
      const result = await response.json();
      if (result.success) {
        addNotification(`Team member profile updated.`, 'System Alert', null);
        await fetchAllData();
        const updatedUser = mapUserFromBackend(result.data);
        if (currentUser && currentUser.id === userId) {
          setCurrentUser(updatedUser);
        }
        return { success: true, user: updatedUser };
      }
      return { success: false, message: result.message || 'Failed to update user profile.' };
    } catch (err) {
      console.error('Failed to update user', err);
      return { success: false, message: 'Could not connect to database server.' };
    }
  }, [fetchAllData, addNotification, currentUser]);

  const deleteUser = useCallback(async (userId) => {
    const token = localStorage.getItem('deadlineiq_token');
    if (!token) return { success: false, message: 'Authentication token missing.' };
    try {
      const response = await fetch(`${API_BASE_URL}/auth/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        addNotification(`Team member removed.`, 'System Alert', null);
        await fetchAllData();
        return { success: true };
      }
      return { success: false, message: result.message || 'Failed to delete user.' };
    } catch (err) {
      console.error('Failed to delete user', err);
      return { success: false, message: 'Could not connect to database server.' };
    }
  }, [fetchAllData, addNotification]);

  // Project Operations
  const addProject = useCallback(async (projectData) => {
    const token = localStorage.getItem('deadlineiq_token');
    try {
      const response = await fetch(`${API_BASE_URL}/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          project_name: projectData.name,
          description: projectData.description || '',
          client_name: projectData.clientName || 'Internal Project',
          manager_id: projectData.managerId || currentUser?.id,
          budget: Number(projectData.budget) || 0,
          priority: projectData.priority || 'Medium',
          status: projectData.status || 'Active',
          start_date: projectData.startDate || new Date().toISOString().split('T')[0],
          deadline: projectData.deadline || new Date().toISOString().split('T')[0]
        })
      });
      const result = await response.json();
      if (result.success) {
        const created = result.data;
        // Assign members to project member table
        if (projectData.teamMembers && projectData.teamMembers.length > 0) {
          for (const memberId of projectData.teamMembers) {
            await fetch(`${API_BASE_URL}/projects/${created.id}/members`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({ user_id: memberId, project_role: 'Developer' })
            });
          }
        }
        
        addNotification(`Project "${projectData.name}" has been created.`, 'Project Alert', created.id);
        await fetchAllData();
        return mapProjectFromBackend(created);
      }
    } catch (err) {
      console.error('Failed to create project', err);
    }
  }, [currentUser, fetchAllData, addNotification]);

  const updateProject = useCallback(async (projectId, projectData) => {
    const token = localStorage.getItem('deadlineiq_token');
    try {
      const response = await fetch(`${API_BASE_URL}/projects/${projectId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          project_name: projectData.name,
          description: projectData.description,
          client_name: projectData.clientName,
          manager_id: projectData.managerId,
          budget: projectData.budget,
          priority: projectData.priority,
          status: projectData.status,
          start_date: projectData.startDate,
          deadline: projectData.deadline,
          is_archived: projectData.isArchived
        })
      });
      const result = await response.json();
      if (result.success) {
        // Sync members
        if (projectData.teamMembers) {
          const currentProj = projects.find(p => p.id === projectId);
          const currentMemberIds = currentProj ? currentProj.teamMembers : [];
          
          for (const oldId of currentMemberIds) {
            if (!projectData.teamMembers.includes(oldId)) {
              await fetch(`${API_BASE_URL}/projects/${projectId}/members/${oldId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
              });
            }
          }
          for (const newId of projectData.teamMembers) {
            if (!currentMemberIds.includes(newId)) {
              await fetch(`${API_BASE_URL}/projects/${projectId}/members`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ user_id: newId, project_role: 'Developer' })
              });
            }
          }
        }

        addNotification(`Project settings updated.`, 'Project Alert', projectId);
        await fetchAllData();
      }
    } catch (err) {
      console.error('Failed to update project', err);
    }
  }, [projects, fetchAllData, addNotification]);

  const deleteProject = useCallback(async (projectId) => {
    const token = localStorage.getItem('deadlineiq_token');
    try {
      const response = await fetch(`${API_BASE_URL}/projects/${projectId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        addNotification(`Project was permanently deleted.`, 'Project Alert', null);
        await fetchAllData();
      }
    } catch (err) {
      console.error('Failed to delete project', err);
    }
  }, [fetchAllData, addNotification]);

  const archiveProject = useCallback(async (projectId) => {
    await updateProject(projectId, { isArchived: true });
  }, [updateProject]);

  const unarchiveProject = useCallback(async (projectId) => {
    await updateProject(projectId, { isArchived: false });
  }, [updateProject]);

  // Task Operations
  const addTask = useCallback(async (taskData) => {
    const token = localStorage.getItem('deadlineiq_token');
    try {
      const response = await fetch(`${API_BASE_URL}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          project_id: taskData.projectId,
          assigned_to: taskData.assignedDeveloperId || null,
          title: taskData.title,
          description: taskData.description || '',
          priority: taskData.priority || 'Medium',
          status: taskData.status || 'Todo',
          estimated_hours: Number(taskData.estimatedHours) || 8,
          actual_hours: Number(taskData.actualHours) || 0,
          completion_percent: taskData.status === 'Completed' ? 100 : (Number(taskData.completionPercent) || 0),
          start_date: new Date().toISOString().split('T')[0],
          due_date: taskData.dueDate || new Date().toISOString().split('T')[0]
        })
      });
      const result = await response.json();
      if (result.success) {
        const created = result.data;
        if (taskData.assignedDeveloperId) {
          addNotification(`New task assigned: "${taskData.title}"`, 'Task Alert', taskData.projectId);
        }
        await fetchAllData();
        return mapTaskFromBackend(created);
      }
    } catch (err) {
      console.error('Failed to create task', err);
    }
  }, [fetchAllData, addNotification]);

  const updateTask = useCallback(async (taskId, taskData) => {
    const token = localStorage.getItem('deadlineiq_token');
    try {
      const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          assigned_to: taskData.assignedDeveloperId !== undefined ? (taskData.assignedDeveloperId || null) : undefined,
          title: taskData.title,
          description: taskData.description,
          priority: taskData.priority,
          status: taskData.status,
          estimated_hours: taskData.estimatedHours !== undefined ? Number(taskData.estimatedHours) : undefined,
          actual_hours: taskData.actualHours !== undefined ? Number(taskData.actualHours) : undefined,
          due_date: taskData.dueDate,
          completion_percent: taskData.completionPercent !== undefined ? Number(taskData.completionPercent) : undefined
        })
      });
      const result = await response.json();
      if (result.success) {
        if (taskData.assignedDeveloperId) {
          addNotification(`Task details updated/re-assigned.`, 'Task Alert', result.data.project_id);
        }
        await fetchAllData();
      }
    } catch (err) {
      console.error('Failed to update task', err);
    }
  }, [fetchAllData, addNotification]);

  const deleteTask = useCallback(async (taskId) => {
    const token = localStorage.getItem('deadlineiq_token');
    try {
      await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      await fetchAllData();
    } catch (err) {
      console.error('Failed to delete task', err);
    }
  }, [fetchAllData]);

  // Bug Operations
  const addBug = useCallback(async (bugData) => {
    const token = localStorage.getItem('deadlineiq_token');
    try {
      const response = await fetch(`${API_BASE_URL}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          project_id: bugData.projectId,
          assigned_to: bugData.assignedDeveloperId || null,
          title: `[BUG] ${bugData.title}`,
          description: `Bug Severity: ${bugData.severity || 'Medium'}`,
          priority: bugData.severity || 'Medium',
          status: bugData.status === 'Resolved' ? 'Completed' : (bugData.status === 'In Progress' ? 'In Progress' : 'Todo'),
          estimated_hours: 4,
          actual_hours: 0,
          completion_percent: bugData.status === 'Resolved' ? 100 : 0,
          start_date: new Date().toISOString().split('T')[0],
          due_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        })
      });
      const result = await response.json();
      if (result.success) {
        const created = result.data;
        addNotification(`New bug reported: "${bugData.title}" (${bugData.severity} severity)`, 'Bug Alert', bugData.projectId);
        if (bugData.severity === 'Critical' || bugData.severity === 'High') {
          addNotification(`Critical/High bug detected on project. Deadline risk may increase.`, 'Risk Alert', bugData.projectId);
        }
        await fetchAllData();
        return created;
      }
    } catch (err) {
      console.error('Failed to create bug', err);
    }
  }, [fetchAllData, addNotification]);

  const updateBug = useCallback(async (bugId, bugData) => {
    const token = localStorage.getItem('deadlineiq_token');
    try {
      const response = await fetch(`${API_BASE_URL}/tasks/${bugId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          assigned_to: bugData.assignedDeveloperId !== undefined ? (bugData.assignedDeveloperId || null) : undefined,
          title: bugData.title ? `[BUG] ${bugData.title}` : undefined,
          priority: bugData.severity,
          status: bugData.status === 'Resolved' ? 'Completed' : (bugData.status === 'In Progress' ? 'In Progress' : 'Todo'),
          completion_percent: bugData.status === 'Resolved' ? 100 : undefined
        })
      });
      const result = await response.json();
      if (result.success) {
        await fetchAllData();
      }
    } catch (err) {
      console.error('Failed to update bug', err);
    }
  }, [fetchAllData]);

  // Daily Progress Log
  const submitDailyProgress = useCallback(async (logData) => {
    const token = localStorage.getItem('deadlineiq_token');
    try {
      const response = await fetch(`${API_BASE_URL}/progress-logs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          project_id: logData.projectId || selectedProjectId || null,
          date: new Date().toISOString().split('T')[0],
          hours_worked: Number(logData.hoursWorked) || 8,
          tasks_completed: Number(logData.tasksCompleted) || 0,
          bugs_fixed: Number(logData.bugsFixed) || 0,
          bugs_created: Number(logData.bugsCreated) || 0,
          comments: logData.comments || ''
        })
      });
      const result = await response.json();
      if (result.success) {
        const created = result.data;
        if (created.tasks_completed > 0) {
          addNotification(`${currentUser?.name || 'Developer'} completed ${created.tasks_completed} task(s) and logged daily progress.`, 'Task Alert', null);
        }
        await fetchAllData();
      }
    } catch (err) {
      console.error('Failed to submit daily progress log', err);
    }
  }, [currentUser, selectedProjectId, fetchAllData, addNotification]);

  // Context value object
  const value = useMemo(() => ({
    users,
    projects,
    tasks,
    bugs,
    progressLogs,
    notifications,
    currentUser,
    theme,
    currentPage,
    selectedProjectId,
    setCurrentPage: changeCurrentPage,
    setSelectedProjectId: changeSelectedProjectId,
    goBack,
    goForward,
    canGoBack,
    canGoForward,
    preferences,
    updatePreferences,
    alerts,
    updateAlerts,
    addUser,
    updateUser,
    deleteUser,
    login,
    logout,
    changePassword,
    register,
    toggleTheme,
    markAllNotificationsRead,
    addProject,
    updateProject,
    deleteProject,
    archiveProject,
    unarchiveProject,
    addTask,
    updateTask,
    deleteTask,
    addBug,
    updateBug,
    submitDailyProgress,
    fetchAllData,
    // New email verification & password reset API helpers
    verifyEmailOTP,
    resendVerificationOTP,
    requestPasswordReset,
    verifyPasswordResetCode,
    performPasswordReset,
  }), [
    users, projects, tasks, bugs, progressLogs, notifications, currentUser, theme,
    currentPage, selectedProjectId, changeCurrentPage, changeSelectedProjectId,
    goBack, goForward, canGoBack, canGoForward,
    preferences, updatePreferences, alerts, updateAlerts,
    addUser, updateUser, deleteUser, login, logout, changePassword, register, toggleTheme, markAllNotificationsRead,
    addProject, updateProject, deleteProject, archiveProject, unarchiveProject,
    addTask, updateTask, deleteTask, addBug, updateBug, submitDailyProgress, fetchAllData,
    verifyEmailOTP, resendVerificationOTP, requestPasswordReset, verifyPasswordResetCode, performPasswordReset,
  ]);


  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
