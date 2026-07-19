import React, { useState, useMemo, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { Plus, Search, HelpCircle, CheckCircle, Edit3, Trash2, X, PlusCircle, ArrowUpRight } from 'lucide-react';

export default function TaskBoard() {
  const { 
    projects, 
    tasks, 
    users, 
    currentUser, 
    addTask, 
    updateTask, 
    deleteTask 
  } = useApp();

  const activeProjects = useMemo(() => projects.filter(p => !p.isArchived), [projects]);
  
  // Selected project for board
  const [selectedProjectId, setSelectedProjectId] = useState(() => {
    return activeProjects.length > 0 ? activeProjects[0].id : '';
  });

  // Modal States
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  
  // Form States
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    assignedDeveloperId: '',
    dueDate: '',
    priority: 'Medium',
    status: 'Todo',
    estimatedHours: '8',
    actualHours: '0',
    completionPercent: '0'
  });

  // Current Project
  const currentProject = useMemo(() => {
    return activeProjects.find(p => p.id === selectedProjectId);
  }, [activeProjects, selectedProjectId]);

  // Tasks belonging to selected project
  const projectTasks = useMemo(() => {
    return tasks.filter(t => t.projectId === selectedProjectId);
  }, [tasks, selectedProjectId]);

  // Group tasks by status columns
  const columns = useMemo(() => {
    return {
      Todo: projectTasks.filter(t => t.status === 'Todo'),
      'In Progress': projectTasks.filter(t => t.status === 'In Progress'),
      Testing: projectTasks.filter(t => t.status === 'Testing'),
      Completed: projectTasks.filter(t => t.status === 'Completed'),
    };
  }, [projectTasks]);

  // Drag and Drop implementation using standard HTML5 API
  const handleDragStart = useCallback((e, taskId) => {
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
  }, []);

  const handleDrop = useCallback((e, targetStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    if (taskId) {
      updateTask(taskId, { status: targetStatus });
    }
  }, [updateTask]);

  // Form actions
  const openCreateModal = (columnStatus = 'Todo') => {
    setEditingTask(null);
    setFormData({
      title: '',
      description: '',
      assignedDeveloperId: currentProject?.teamMembers[0] || '',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      priority: 'Medium',
      status: columnStatus,
      estimatedHours: '8',
      actualHours: '0',
      completionPercent: '0'
    });
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task.id);
    setFormData({
      title: task.title,
      description: task.description,
      assignedDeveloperId: task.assignedDeveloperId,
      dueDate: task.dueDate,
      priority: task.priority,
      status: task.status,
      estimatedHours: task.estimatedHours,
      actualHours: task.actualHours,
      completionPercent: task.completionPercent
    });
    setModalOpen(true);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (editingTask) {
      updateTask(editingTask, formData);
    } else {
      addTask({
        ...formData,
        projectId: selectedProjectId
      });
    }
    setModalOpen(false);
  };

  const isManagerOrAdmin = currentUser?.role === 'Admin' || currentUser?.role === 'Project Manager';

  return (
    <div style={styles.container}>
      {/* Project Selector Bar */}
      <div className="card" style={styles.selectorCard}>
        <div style={styles.selectorLeft}>
          <label className="form-label" style={{ marginBottom: 0, fontWeight: 600 }}>Active Project Board:</label>
          <select 
            className="form-input" 
            style={styles.projectSelect}
            value={selectedProjectId}
            onChange={e => setSelectedProjectId(e.target.value)}
          >
            {activeProjects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        {isManagerOrAdmin && selectedProjectId && (
          <button className="btn btn-primary" onClick={() => openCreateModal('Todo')}>
            <Plus size={16} />
            <span>Create Task</span>
          </button>
        )}
      </div>

      {!selectedProjectId ? (
        <div className="card" style={styles.emptyState}>
          <h3>Please create or restore a project to manage tasks.</h3>
        </div>
      ) : (
        /* Kanban Columns Grid */
        <div className="board-grid" style={styles.boardGrid}>
          {Object.entries(columns).map(([colStatus, colTasks]) => (
            <div 
              key={colStatus} 
              style={styles.column}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, colStatus)}
            >
              {/* Column Header */}
              <div style={styles.columnHeader}>
                <div style={styles.columnHeaderLeft}>
                  <span style={styles.columnDot} />
                  <span style={styles.columnTitle}>{colStatus}</span>
                </div>
                <span style={styles.columnCount}>{colTasks.length}</span>
              </div>

              {/* Tasks List */}
              <div style={styles.taskList}>
                {colTasks.map(task => {
                  const developer = users.find(u => u.id === task.assignedDeveloperId);
                  return (
                    <div 
                      key={task.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      className="card card-interactive"
                      style={styles.taskCard}
                      onClick={() => openEditModal(task)}
                    >
                      <div style={styles.taskCardTop}>
                        <span className={`badge ${
                          task.priority === 'High' ? 'badge-danger' : 
                          task.priority === 'Medium' ? 'badge-warning' : 'badge-info'
                        }`} style={{ fontSize: '10px', padding: '1px 6px' }}>
                          {task.priority}
                        </span>
                        <span style={styles.taskDueDate}>{task.dueDate}</span>
                      </div>

                      <h4 style={styles.taskTitle}>{task.title}</h4>
                      <p style={styles.taskDesc}>{task.description}</p>

                      {/* Hours progression bar */}
                      {task.status !== 'Completed' && (
                        <div style={styles.hoursProgress}>
                          <div style={styles.hoursProgressLabel}>
                            <span>Completeness</span>
                            <span>{task.completionPercent}%</span>
                          </div>
                          <div style={styles.progressBarBg}>
                            <div 
                              style={{
                                ...styles.progressBarFill, 
                                width: `${task.completionPercent}%`,
                                backgroundColor: task.completionPercent > 70 ? 'var(--status-success)' : 'var(--color-blue)'
                              }} 
                            />
                          </div>
                        </div>
                      )}

                      <div style={styles.taskCardFooter}>
                        {/* Developer info */}
                        <div style={styles.devBadge}>
                          {developer ? (
                            <>
                              <img src={developer.avatar} alt="" style={styles.devAvatar} />
                              <span style={styles.devName}>{developer.name.split(' ')[0]}</span>
                            </>
                          ) : (
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Unassigned</span>
                          )}
                        </div>

                        {/* Hours */}
                        <div style={styles.hoursInfo}>
                          <span style={styles.hoursText}>{task.estimatedHours}h est</span>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {colTasks.length === 0 && (
                  <div style={styles.emptyColumn}>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Drag tasks here</p>
                  </div>
                )}
              </div>

              {/* Quick Add at bottom of column for PM/Admin */}
              {isManagerOrAdmin && (
                <button 
                  className="quick-add-btn"
                  style={styles.quickAddBtn} 
                  onClick={() => openCreateModal(colStatus)}
                >
                  <PlusCircle size={15} />
                  <span>Add card</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* CREATE / EDIT TASK MODAL */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>{editingTask ? 'Modify Task Details' : 'Add New Task'}</h3>
              <button style={styles.modalCloseBtn} onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleFormSubmit} style={styles.modalForm}>
              <div className="form-group">
                <label className="form-label">Task Title</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Summarize the work target..." 
                  value={formData.title}
                  onChange={e => setFormData({...formData, title: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea 
                  className="form-input" 
                  style={{ height: '70px', resize: 'none' }}
                  placeholder="Provide technical specs or checklists..."
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                />
              </div>

              <div style={styles.formRow}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Assigned Developer</label>
                  <select 
                    className="form-input"
                    value={formData.assignedDeveloperId}
                    onChange={e => setFormData({...formData, assignedDeveloperId: e.target.value})}
                  >
                    <option value="">Unassigned</option>
                    {currentProject?.teamMembers.map(memId => {
                      const dev = users.find(u => u.id === memId);
                      return dev ? <option key={dev.id} value={dev.id}>{dev.name}</option> : null;
                    })}
                  </select>
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Due Date</label>
                  <input 
                    type="date" 
                    className="form-input"
                    value={formData.dueDate}
                    onChange={e => setFormData({...formData, dueDate: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div style={styles.formRow}>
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
                  <label className="form-label">Current Status</label>
                  <select 
                    className="form-input"
                    value={formData.status}
                    onChange={e => setFormData({...formData, status: e.target.value})}
                  >
                    <option value="Todo">Todo</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Testing">Testing</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div style={styles.formRow}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Estimated Hours</label>
                  <input 
                    type="number" 
                    className="form-input"
                    value={formData.estimatedHours}
                    onChange={e => setFormData({...formData, estimatedHours: e.target.value})}
                    min="1"
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Actual Hours Worked</label>
                  <input 
                    type="number" 
                    className="form-input"
                    value={formData.actualHours}
                    onChange={e => setFormData({...formData, actualHours: e.target.value})}
                    min="0"
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Completion %</label>
                  <input 
                    type="number" 
                    className="form-input"
                    value={formData.completionPercent}
                    onChange={e => setFormData({...formData, completionPercent: e.target.value})}
                    min="0" max="100"
                  />
                </div>
              </div>

              <div style={styles.modalFooter}>
                {editingTask && isManagerOrAdmin && (
                  <button 
                    type="button" 
                    className="btn btn-danger" 
                    style={{ marginRight: 'auto' }}
                    onClick={() => {
                      if (window.confirm('Are you sure you want to delete this task?')) {
                        deleteTask(editingTask);
                        setModalOpen(false);
                      }
                    }}
                  >
                    <Trash2 size={16} />
                    <span>Delete Task</span>
                  </button>
                )}
                
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingTask ? 'Update Card' : 'Add Task'}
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
  selectorCard: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    flexWrap: 'wrap',
    gap: '16px',
  },
  selectorLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap',
  },
  projectSelect: {
    paddingTop: '6px',
    paddingBottom: '6px',
    minWidth: '220px',
  },
  emptyState: {
    padding: '40px',
    textAlign: 'center',
    color: 'var(--text-muted)',
  },
  boardGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '16px',
    alignItems: 'start',
  },
  column: {
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-md)',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    minHeight: '500px',
  },
  columnHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: '8px',
    borderBottom: '1px solid var(--border-color)',
  },
  columnHeaderLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  columnDot: {
    width: '8px',
    height: '8px',
    borderRadius: 'var(--radius-full)',
    backgroundColor: 'var(--color-purple)',
  },
  columnTitle: {
    fontSize: '14.5px',
    fontWeight: 700,
    color: 'var(--text-primary)',
  },
  columnCount: {
    fontSize: '11px',
    fontWeight: 700,
    backgroundColor: 'var(--bg-tertiary)',
    padding: '2px 8px',
    borderRadius: 'var(--radius-full)',
    color: 'var(--text-secondary)',
  },
  taskList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    minHeight: '200px',
  },
  taskCard: {
    padding: '12px',
    cursor: 'grab',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  taskCardTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taskDueDate: {
    fontSize: '10px',
    color: 'var(--text-muted)',
  },
  taskTitle: {
    fontSize: '13.5px',
    fontWeight: 600,
    color: 'var(--text-primary)',
    lineHeight: 1.3,
  },
  taskDesc: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    lineHeight: 1.4,
    display: '-webkit-box',
    WebkitLineClamp: '2',
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
  hoursProgress: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  hoursProgressLabel: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '10px',
    color: 'var(--text-muted)',
  },
  progressBarBg: {
    height: '4px',
    backgroundColor: 'var(--bg-tertiary)',
    borderRadius: 'var(--radius-full)',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
  },
  taskCardFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTop: '1px solid var(--border-color)',
    paddingTop: '8px',
    marginTop: '4px',
  },
  devBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  devAvatar: {
    width: '20px',
    height: '20px',
    borderRadius: 'var(--radius-full)',
  },
  devName: {
    fontSize: '11px',
    fontWeight: 500,
    color: 'var(--text-secondary)',
  },
  hoursInfo: {
    fontSize: '10.5px',
    color: 'var(--text-muted)',
    fontWeight: 500,
  },
  emptyColumn: {
    border: '1.5px dashed var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '24px 10px',
    textAlign: 'center',
  },
  quickAddBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px',
    fontSize: '13px',
    fontWeight: 500,
    borderRadius: 'var(--radius-sm)',
    transition: 'all 0.15s ease',
  },
  modalHeader: {
    padding: '16px 20px',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: '16px',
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
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    maxHeight: '75vh',
    overflowY: 'auto',
  },
  formRow: {
    display: 'flex',
    gap: '12px',
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px',
    marginTop: '20px',
    borderTop: '1px solid var(--border-color)',
    paddingTop: '16px',
  },
};
