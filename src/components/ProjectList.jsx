import React, { useState, useMemo, useCallback } from 'react';
import { useApp, calculateProjectRisk } from '../context/AppContext';
import { 
  Plus, 
  Search, 
  Filter, 
  Eye, 
  Edit3, 
  Archive, 
  Trash2, 
  Shield, 
  User, 
  X,
  AlertTriangle,
  FolderOpen
} from 'lucide-react';

export default function ProjectList({ setCurrentPage, setSelectedProjectId }) {
  const { 
    projects, 
    tasks, 
    bugs, 
    users, 
    progressLogs, 
    currentUser, 
    addProject, 
    updateProject, 
    deleteProject, 
    archiveProject, 
    unarchiveProject 
  } = useApp();

  // Search & Filtering States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('Active'); // 'Active' | 'Completed' | 'Archived' | 'All'
  const [priorityFilter, setPriorityFilter] = useState('All'); // 'High' | 'Medium' | 'Low' | 'All'
  const [sortBy, setSortBy] = useState('deadline'); // 'deadline' | 'progress' | 'risk' | 'budget'

  // Modal States
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState(null);

  // Form States
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    clientName: '',
    budget: '',
    priority: 'Medium',
    startDate: '',
    deadline: '',
    status: 'Active',
    teamMembers: []
  });

  // Calculate project metrics including risk levels
  const computedProjects = useMemo(() => {
    return projects.map(proj => {
      const projTasks = tasks.filter(t => t.projectId === proj.id);
      const completed = projTasks.filter(t => t.status === 'Completed').length;
      const total = projTasks.length;
      const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
      
      const riskDetails = calculateProjectRisk(proj, tasks, bugs, proj.teamMembers, progressLogs);

      const manager = users.find(u => u.id === proj.managerId) || { name: 'Unassigned', avatar: '' };

      return {
        ...proj,
        progress,
        manager,
        riskScore: riskDetails.riskScore,
        riskLevel: riskDetails.riskLevel
      };
    });
  }, [projects, tasks, bugs, users, progressLogs]);

  // Filtered and Sorted Projects list
  const filteredProjects = useMemo(() => {
    let result = computedProjects;

    // Search filter
    if (searchTerm.trim()) {
      const query = searchTerm.toLowerCase();
      result = result.filter(p => 
        p.name.toLowerCase().includes(query) || 
        p.clientName.toLowerCase().includes(query) ||
        p.manager.name.toLowerCase().includes(query)
      );
    }

    // Status filter
    if (statusFilter === 'Active') {
      result = result.filter(p => !p.isArchived && p.status === 'Active');
    } else if (statusFilter === 'Completed') {
      result = result.filter(p => !p.isArchived && p.status === 'Completed');
    } else if (statusFilter === 'Archived') {
      result = result.filter(p => p.isArchived);
    }

    // Priority filter
    if (priorityFilter !== 'All') {
      result = result.filter(p => p.priority === priorityFilter);
    }

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'deadline') {
        return new Date(a.deadline) - new Date(b.deadline);
      }
      if (sortBy === 'progress') {
        return b.progress - a.progress;
      }
      if (sortBy === 'risk') {
        return b.riskScore - a.riskScore;
      }
      if (sortBy === 'budget') {
        return b.budget - a.budget;
      }
      return 0;
    });

    return result;
  }, [computedProjects, searchTerm, statusFilter, priorityFilter, sortBy]);

  // Team members mapping
  const availableDevelopers = useMemo(() => {
    return users.filter(u => u.role === 'Team Member');
  }, [users]);

  // Form actions
  const openCreateModal = () => {
    setFormData({
      name: '',
      description: '',
      clientName: '',
      budget: '',
      priority: 'Medium',
      startDate: new Date().toISOString().split('T')[0],
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: 'Active',
      teamMembers: []
    });
    setCreateModalOpen(true);
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    addProject(formData);
    setCreateModalOpen(false);
  };

  const openEditModal = (proj) => {
    setProjectToEdit(proj.id);
    setFormData({
      name: proj.name,
      description: proj.description,
      clientName: proj.clientName,
      budget: proj.budget,
      priority: proj.priority,
      startDate: proj.startDate,
      deadline: proj.deadline,
      status: proj.status,
      teamMembers: proj.teamMembers
    });
    setEditModalOpen(true);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    updateProject(projectToEdit, formData);
    setEditModalOpen(false);
  };

  const handleMemberToggle = (userId) => {
    setFormData(prev => {
      const exists = prev.teamMembers.includes(userId);
      const updated = exists 
        ? prev.teamMembers.filter(id => id !== userId)
        : [...prev.teamMembers, userId];
      return { ...prev, teamMembers: updated };
    });
  };

  const isManagerOrAdmin = currentUser?.role === 'Admin' || currentUser?.role === 'Project Manager';

  return (
    <div style={styles.container}>
      {/* Search and Filters Bar */}
      <div className="card" style={styles.filterCard}>
        <div style={styles.filterGrid}>
          {/* Search Input */}
          <div style={styles.searchWrapper}>
            <Search size={18} style={styles.searchIcon} />
            <input 
              type="text" 
              className="form-input" 
              placeholder="Search by name, client, manager..."
              style={styles.searchInput}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Status Select */}
          <div style={styles.selectWrapper}>
            <Filter size={14} style={styles.selectIcon} />
            <select 
              className="form-input" 
              style={styles.selectField}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="Active">Active Projects</option>
              <option value="Completed">Completed Projects</option>
              <option value="Archived">Archived Projects</option>
              <option value="All">All Projects</option>
            </select>
          </div>

          {/* Priority Select */}
          <div style={styles.selectWrapper}>
            <Filter size={14} style={styles.selectIcon} />
            <select 
              className="form-input" 
              style={styles.selectField}
              value={priorityFilter}
              onChange={e => setPriorityFilter(e.target.value)}
            >
              <option value="All">All Priorities</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
          </div>

          {/* Sort By Select */}
          <div style={styles.selectWrapper}>
            <select 
              className="form-input" 
              style={styles.selectFieldSolo}
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
            >
              <option value="deadline">Sort by Deadline</option>
              <option value="progress">Sort by Progress</option>
              <option value="risk">Sort by Risk Score</option>
              <option value="budget">Sort by Budget</option>
            </select>
          </div>
        </div>

        {/* Add Project trigger */}
        {isManagerOrAdmin && (
          <button 
            className="btn btn-primary" 
            style={styles.addBtn}
            onClick={openCreateModal}
          >
            <Plus size={16} />
            <span>New Project</span>
          </button>
        )}
      </div>

      {/* Projects Table List */}
      {filteredProjects.length === 0 ? (
        <div className="card" style={styles.emptyState}>
          <FolderOpen size={48} style={{ color: 'var(--text-muted)' }} />
          <h3 style={{ marginTop: '12px' }}>No projects match your filter query</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
            Try resetting your search query or filters.
          </p>
        </div>
      ) : (
        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Manager</th>
                <th>Team</th>
                <th>Progress</th>
                <th>Deadline</th>
                <th>Risk Score</th>
                <th>Status</th>
                <th className="no-print">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProjects.map(proj => (
                <tr key={proj.id}>
                  {/* Project Info */}
                  <td>
                    <div style={styles.projTitleCol}>
                      <button 
                        style={styles.projLink} 
                        onClick={() => { setSelectedProjectId(proj.id); setCurrentPage('risk'); }}
                      >
                        {proj.name}
                      </button>
                      <span style={styles.clientLabel}>{proj.clientName}</span>
                    </div>
                  </td>

                  {/* Manager */}
                  <td>
                    <div style={styles.avatarNameRow}>
                      <img src={proj.manager.avatar} alt="" style={styles.tableAvatar} />
                      <span>{proj.manager.name}</span>
                    </div>
                  </td>

                  {/* Team Avatars overlapping */}
                  <td>
                    <div style={styles.avatarStack}>
                      {proj.teamMembers.slice(0, 3).map((memId, idx) => {
                        const member = users.find(u => u.id === memId);
                        if (!member) return null;
                        return (
                          <img 
                            key={memId} 
                            src={member.avatar} 
                            alt={member.name} 
                            style={{...styles.stackAvatar, zIndex: 3 - idx, marginLeft: idx > 0 ? '-10px' : '0'}}
                            title={member.name}
                          />
                        );
                      })}
                      {proj.teamMembers.length > 3 && (
                        <div style={styles.stackMore}>+{proj.teamMembers.length - 3}</div>
                      )}
                      {proj.teamMembers.length === 0 && (
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>None</span>
                      )}
                    </div>
                  </td>

                  {/* Visual Progress Bar */}
                  <td>
                    <div style={styles.progressCol}>
                      <div style={styles.progressBarWrapper}>
                        <div style={{...styles.progressBar, width: `${proj.progress}%`}} />
                      </div>
                      <span style={styles.progressText}>{proj.progress}%</span>
                    </div>
                  </td>

                  {/* Deadline */}
                  <td>
                    <span style={{ fontWeight: 500 }}>{proj.deadline}</span>
                  </td>

                  {/* Calculated Risk score */}
                  <td>
                    <div style={styles.riskBadgeCol}>
                      <span className={`badge ${
                        proj.riskLevel === 'High' ? 'badge-danger' :
                        proj.riskLevel === 'Medium' ? 'badge-warning' : 'badge-success'
                      }`}>
                        {proj.riskLevel} ({proj.riskScore}%)
                      </span>
                    </div>
                  </td>

                  {/* Project Status */}
                  <td>
                    <span className={`badge ${
                      proj.status === 'Completed' ? 'badge-success' : 'badge-info'
                    }`}>
                      {proj.status}
                    </span>
                  </td>

                  {/* Action buttons */}
                  <td className="no-print">
                    <div style={styles.actionsCell}>
                      <button 
                        style={styles.actionIconBtn} 
                        title="View Details"
                        onClick={() => { setSelectedProjectId(proj.id); setCurrentPage('risk'); }}
                      >
                        <Eye size={16} />
                      </button>
                      
                      {isManagerOrAdmin && (
                        <button 
                          style={styles.actionIconBtn} 
                          title="Edit Settings"
                          onClick={() => openEditModal(proj)}
                        >
                          <Edit3 size={16} />
                        </button>
                      )}

                      {isManagerOrAdmin && !proj.isArchived && (
                        <button 
                          style={styles.actionIconBtn} 
                          title="Archive Project"
                          onClick={() => archiveProject(proj.id)}
                        >
                          <Archive size={16} style={{ color: 'var(--text-muted)' }} />
                        </button>
                      )}

                      {isManagerOrAdmin && proj.isArchived && (
                        <button 
                          style={styles.actionIconBtn} 
                          title="Unarchive Project"
                          onClick={() => unarchiveProject(proj.id)}
                        >
                          <FolderOpen size={16} style={{ color: 'var(--status-success)' }} />
                        </button>
                      )}

                      {currentUser?.role === 'Admin' && (
                        <button 
                          style={{...styles.actionIconBtn, color: 'var(--status-danger)'}} 
                          title="Delete Project Permanently"
                          onClick={() => {
                            if (window.confirm(`Are you absolutely sure you want to permanently delete "${proj.name}"? This action is irreversible.`)) {
                              deleteProject(proj.id);
                            }
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CREATE PROJECT MODAL */}
      {createModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={styles.modalContentExtended}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Create New Project Pipeline</h3>
              <button style={styles.modalCloseBtn} onClick={() => setCreateModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleCreateSubmit} style={styles.modalForm}>
              <div style={styles.formRow2}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Project Name</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. Analytics Engine" 
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Client Name</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="e.g. Google DeepMind"
                    value={formData.clientName}
                    onChange={e => setFormData({...formData, clientName: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea 
                  className="form-input" 
                  style={{ height: '70px', resize: 'none' }}
                  placeholder="Outline the core delivery objectives..."
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                />
              </div>

              <div style={styles.formRow3}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Budget ($)</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    placeholder="e.g. 50000"
                    value={formData.budget}
                    onChange={e => setFormData({...formData, budget: e.target.value})}
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Priority</label>
                  <select 
                    className="form-input"
                    value={formData.priority}
                    onChange={e => setFormData({...formData, priority: e.target.value})}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Status</label>
                  <select 
                    className="form-input"
                    value={formData.status}
                    onChange={e => setFormData({...formData, status: e.target.value})}
                  >
                    <option value="Active">Active</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div style={styles.formRow2}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Start Date</label>
                  <input 
                    type="date" 
                    className="form-input"
                    value={formData.startDate}
                    onChange={e => setFormData({...formData, startDate: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Deadline</label>
                  <input 
                    type="date" 
                    className="form-input"
                    value={formData.deadline}
                    onChange={e => setFormData({...formData, deadline: e.target.value})}
                    required
                  />
                </div>
              </div>

              {/* Assign team members */}
              <div className="form-group">
                <label className="form-label">Assign Team Developers</label>
                <div style={styles.devListCheckboxGrid}>
                  {availableDevelopers.map(dev => {
                    const isChecked = formData.teamMembers.includes(dev.id);
                    return (
                      <label 
                        key={dev.id} 
                        style={{
                          ...styles.devSelectCard,
                          ...(isChecked ? styles.devSelectCardChecked : {})
                        }}
                      >
                        <input 
                          type="checkbox"
                          style={{ display: 'none' }}
                          checked={isChecked}
                          onChange={() => handleMemberToggle(dev.id)}
                        />
                        <img src={dev.avatar} alt="" style={styles.tableAvatar} />
                        <span style={styles.devCardName}>{dev.name.split(' ')[0]}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={styles.modalFooter}>
                <button type="button" className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Pipeline
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT PROJECT MODAL */}
      {editModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={styles.modalContentExtended}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Edit Project Settings</h3>
              <button style={styles.modalCloseBtn} onClick={() => setEditModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleEditSubmit} style={styles.modalForm}>
              <div style={styles.formRow2}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Project Name</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Client Name</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={formData.clientName}
                    onChange={e => setFormData({...formData, clientName: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea 
                  className="form-input" 
                  style={{ height: '70px', resize: 'none' }}
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                />
              </div>

              <div style={styles.formRow3}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Budget ($)</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    value={formData.budget}
                    onChange={e => setFormData({...formData, budget: e.target.value})}
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Priority</label>
                  <select 
                    className="form-input"
                    value={formData.priority}
                    onChange={e => setFormData({...formData, priority: e.target.value})}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Status</label>
                  <select 
                    className="form-input"
                    value={formData.status}
                    onChange={e => setFormData({...formData, status: e.target.value})}
                  >
                    <option value="Active">Active</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div style={styles.formRow2}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Start Date</label>
                  <input 
                    type="date" 
                    className="form-input"
                    value={formData.startDate}
                    onChange={e => setFormData({...formData, startDate: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Deadline</label>
                  <input 
                    type="date" 
                    className="form-input"
                    value={formData.deadline}
                    onChange={e => setFormData({...formData, deadline: e.target.value})}
                    required
                  />
                </div>
              </div>

              {/* Assign team members */}
              <div className="form-group">
                <label className="form-label">Assign Team Developers</label>
                <div style={styles.devListCheckboxGrid}>
                  {availableDevelopers.map(dev => {
                    const isChecked = formData.teamMembers.includes(dev.id);
                    return (
                      <label 
                        key={dev.id} 
                        style={{
                          ...styles.devSelectCard,
                          ...(isChecked ? styles.devSelectCardChecked : {})
                        }}
                      >
                        <input 
                          type="checkbox"
                          style={{ display: 'none' }}
                          checked={isChecked}
                          onChange={() => handleMemberToggle(dev.id)}
                        />
                        <img src={dev.avatar} alt="" style={styles.tableAvatar} />
                        <span style={styles.devCardName}>{dev.name.split(' ')[0]}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={styles.modalFooter}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  filterCard: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
    padding: '16px 20px',
  },
  filterGrid: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap',
    flexGrow: 1,
    maxWidth: '850px',
  },
  searchWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    flexGrow: 1,
    minWidth: '220px',
  },
  searchIcon: {
    position: 'absolute',
    left: '12px',
    color: 'var(--text-muted)',
  },
  searchInput: {
    paddingLeft: '40px',
    paddingTop: '8px',
    paddingBottom: '8px',
  },
  selectWrapper: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    minWidth: '150px',
  },
  selectIcon: {
    position: 'absolute',
    left: '12px',
    color: 'var(--text-muted)',
    pointerEvents: 'none',
  },
  selectField: {
    paddingLeft: '32px',
    paddingTop: '8px',
    paddingBottom: '8px',
  },
  selectFieldSolo: {
    paddingTop: '8px',
    paddingBottom: '8px',
  },
  addBtn: {
    padding: '8px 16px',
    fontSize: '14px',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 20px',
    textAlign: 'center',
  },
  projTitleCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  projLink: {
    background: 'none',
    border: 'none',
    color: 'var(--color-blue)',
    fontWeight: 600,
    fontSize: '14.5px',
    cursor: 'pointer',
    textAlign: 'left',
    padding: 0,
  },
  clientLabel: {
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  avatarNameRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  tableAvatar: {
    width: '24px',
    height: '24px',
    borderRadius: 'var(--radius-full)',
    objectFit: 'cover',
  },
  avatarStack: {
    display: 'flex',
    alignItems: 'center',
  },
  stackAvatar: {
    width: '24px',
    height: '24px',
    borderRadius: 'var(--radius-full)',
    border: '2px solid var(--bg-secondary)',
    objectFit: 'cover',
  },
  stackMore: {
    width: '24px',
    height: '24px',
    borderRadius: 'var(--radius-full)',
    border: '2px solid var(--bg-secondary)',
    backgroundColor: 'var(--bg-tertiary)',
    color: 'var(--text-secondary)',
    fontSize: '10px',
    fontWeight: 'bold',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: '-8px',
    zIndex: 4,
  },
  progressCol: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    minWidth: '120px',
  },
  progressBarWrapper: {
    flexGrow: 1,
    height: '6px',
    backgroundColor: 'var(--bg-tertiary)',
    borderRadius: 'var(--radius-full)',
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    background: 'var(--gradient-accent)',
    borderRadius: 'var(--radius-full)',
  },
  progressText: {
    fontSize: '12px',
    fontWeight: 600,
    color: 'var(--text-secondary)',
  },
  riskBadgeCol: {
    minWidth: '110px',
  },
  actionsCell: {
    display: 'flex',
    gap: '4px',
  },
  actionIconBtn: {
    background: 'none',
    border: '1px solid var(--border-color)',
    padding: '6px',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.15s ease',
  },
  modalContentExtended: {
    maxWidth: '680px',
  },
  modalHeader: {
    padding: '18px 24px',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: '18px',
    fontWeight: 700,
    fontFamily: 'var(--font-heading)',
  },
  modalCloseBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer',
  },
  modalForm: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    maxHeight: '75vh',
    overflowY: 'auto',
  },
  formRow2: {
    display: 'flex',
    gap: '16px',
  },
  formRow3: {
    display: 'flex',
    gap: '12px',
  },
  devListCheckboxGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
    gap: '8px',
    maxHeight: '120px',
    overflowY: 'auto',
    padding: '4px',
  },
  devSelectCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '6px 10px',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    cursor: 'pointer',
    userSelect: 'none',
    backgroundColor: 'var(--bg-primary)',
    transition: 'all 0.15s ease',
  },
  devSelectCardChecked: {
    borderColor: 'var(--color-purple)',
    backgroundColor: 'var(--color-purple-light)',
  },
  devCardName: {
    fontSize: '13px',
    fontWeight: 500,
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    marginTop: '24px',
    borderTop: '1px solid var(--border-color)',
    paddingTop: '18px',
  }
};
