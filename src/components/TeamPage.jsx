import React, { useState, useMemo, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Award, 
  CheckSquare, 
  Clock, 
  Bug, 
  ThumbsUp, 
  Calendar, 
  Plus, 
  Edit, 
  Trash2, 
  UserCheck, 
  UserX, 
  X, 
  Mail, 
  Phone, 
  Briefcase, 
  Grid, 
  User, 
  Upload, 
  Search,
  BookOpen,
  Info,
  Check,
  Save
} from 'lucide-react';

// Canvas Client-Side Image Compression Helper
const compressImage = (file, maxWidth = 160, maxHeight = 160, quality = 0.8) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

export default function TeamPage() {
  const { 
    users, 
    currentUser, 
    tasks, 
    progressLogs, 
    bugs, 
    projects, 
    updateProject,
    addUser, 
    updateUser, 
    deleteUser 
  } = useApp();

  // Search & Filtering States
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('All'); // 'All' | 'Admin' | 'Project Manager' | 'Team Member'
  const [statusFilter, setStatusFilter] = useState('All'); // 'All' | 'Active' | 'Inactive'

  // Modal control states
  const [crudModalOpen, setCrudModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null); // null means "Create" mode
  const [viewProfileUser, setViewProfileUser] = useState(null); // holds user object to view detail profile modal
  
  // Drag and drop states for modal
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);

  // Form states for creating/editing users
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'Team Member',
    department: 'Engineering',
    skills: '',
    joiningDate: '',
    status: 'Active',
    avatar: ''
  });

  // Project Allocations (for Project Managers & Admins)
  const myProjects = useMemo(() => {
    if (currentUser.role === 'Admin') {
      return projects.filter(p => !p.isArchived);
    }
    if (currentUser.role === 'Project Manager') {
      return projects.filter(p => p.managerId === currentUser.id && !p.isArchived);
    }
    return [];
  }, [projects, currentUser]);

  const [selectedProjectId, setSelectedProjectId] = useState(myProjects[0]?.id || '');
  const activeProject = useMemo(() => {
    return projects.find(p => p.id === selectedProjectId);
  }, [projects, selectedProjectId]);

  // Aggregate stats per team member
  const memberStats = useMemo(() => {
    return users.map(user => {
      const userTasks = tasks.filter(t => t.assignedDeveloperId === user.id);
      const activeTasks = userTasks.filter(t => t.status !== 'Completed').length;
      const completedTasks = userTasks.filter(t => t.status === 'Completed').length;

      const devLogs = progressLogs.filter(log => log.developerId === user.id);
      const totalHours = devLogs.reduce((sum, log) => sum + log.hoursWorked, 0);
      const bugsFixed = devLogs.reduce((sum, log) => sum + log.bugsFixed, 0);

      // Productivity indicator
      const productivity = userTasks.length > 0 
        ? Math.min(100, Math.round(((completedTasks + 1) / Math.max(1, userTasks.length)) * 100))
        : 95; 

      const attendance = devLogs.length > 0 ? 96 : 98; 

      // Find projects this user is assigned to
      const assignedProjectsList = projects.filter(p => p.teamMembers.includes(user.id));

      return {
        ...user,
        activeTasks,
        completedTasks,
        totalHours,
        bugsFixed,
        productivity,
        attendance,
        assignedProjectsList
      };
    });
  }, [users, tasks, progressLogs, projects]);

  // Filtered member directory list
  const filteredMembers = useMemo(() => {
    return memberStats.filter(m => {
      const matchesSearch = m.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            m.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            m.department.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesRole = roleFilter === 'All' || m.role === roleFilter;
      const matchesStatus = statusFilter === 'All' || m.status === statusFilter;
      
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [memberStats, searchTerm, roleFilter, statusFilter]);

  // Trigger modal for creation
  const handleOpenCreate = () => {
    setEditingUserId(null);
    setUploadError('');
    setFormData({
      name: '',
      email: '',
      phone: '',
      role: 'Team Member',
      department: 'Engineering',
      skills: '',
      joiningDate: new Date().toISOString().split('T')[0],
      status: 'Active',
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=new`
    });
    setCrudModalOpen(true);
  };

  // Trigger modal for editing
  const handleOpenEdit = (member, e) => {
    e.stopPropagation(); // Avoid triggering profile view modal
    setEditingUserId(member.id);
    setUploadError('');
    setFormData({
      name: member.name,
      email: member.email,
      phone: member.phone || '',
      role: member.role,
      department: member.department || 'Engineering',
      skills: Array.isArray(member.skills) ? member.skills.join(', ') : '',
      joiningDate: member.joiningDate || new Date().toISOString().split('T')[0],
      status: member.status || 'Active',
      avatar: member.avatar
    });
    setCrudModalOpen(true);
  };

  // Image Upload Handlers inside modal
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setUploadError('Only JPG, PNG and WEBP file types are accepted.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setUploadError('Max file size 5MB.');
        return;
      }
      try {
        const compressed = await compressImage(file);
        setFormData(prev => ({ ...prev, avatar: compressed }));
      } catch (err) {
        setUploadError('Image processing error.');
      }
    }
  };

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setUploadError('Only JPG, PNG and WEBP file types are accepted.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setUploadError('Max file size 5MB.');
        return;
      }
      try {
        const compressed = await compressImage(file);
        setFormData(prev => ({ ...prev, avatar: compressed }));
      } catch (err) {
        setUploadError('Image processing error.');
      }
    }
  };

  // CRUD Submission Handler
  const handleCrudSubmit = async (e) => {
    e.preventDefault();
    setUploadError('');

    // Form Validations (TASK 2)
    if (!formData.name.trim()) {
      alert('Name is required.');
      return;
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      alert('Please enter a valid email address.');
      return;
    }
    // Simple phone validator: must contain at least 7 digits if provided
    if (formData.phone && formData.phone.replace(/\D/g, '').length < 7) {
      alert('Please enter a valid phone number.');
      return;
    }

    const skillsArray = formData.skills ? formData.skills.split(',').map(s => s.trim()).filter(Boolean) : [];
    const payload = {
      ...formData,
      skills: skillsArray
    };

    if (editingUserId) {
      // Edit User
      const res = await updateUser(editingUserId, payload);
      if (res.success) {
        setCrudModalOpen(false);
      } else {
        alert(res.message || 'Failed to update user.');
      }
    } else {
      // Create User
      const res = await addUser(payload);
      if (res.success) {
        setCrudModalOpen(false);
      } else {
        alert(res.message || 'Failed to create user.');
      }
    }
  };

  // Delete User Handler
  const handleDeleteUser = (userId, name, e) => {
    e.stopPropagation();
    if (confirm(`Are you sure you want to permanently remove "${name}" from DeadlineIQ database?`)) {
      deleteUser(userId);
      // Close profile detail modal if active
      if (viewProfileUser?.id === userId) {
        setViewProfileUser(null);
      }
    }
  };

  // PM Project Allocations Handlers
  const handleRemoveFromProject = (userId) => {
    if (!activeProject) return;
    const updatedMembers = activeProject.teamMembers.filter(id => id !== userId);
    updateProject(activeProject.id, { teamMembers: updatedMembers });
  };

  const handleAddToProject = (e) => {
    const userId = e.target.value;
    if (!activeProject || !userId) return;
    if (activeProject.teamMembers.includes(userId)) return;
    
    const updatedMembers = [...activeProject.teamMembers, userId];
    updateProject(activeProject.id, { teamMembers: updatedMembers });
    e.target.value = ''; // Reset select
  };

  // Get active candidates (Active status users who are NOT in project)
  const candidateUsers = useMemo(() => {
    if (!activeProject) return [];
    return memberStats.filter(m => m.status === 'Active' && !activeProject.teamMembers.includes(m.id));
  }, [memberStats, activeProject]);

  return (
    <div style={styles.container}>
      
      {/* Search & Actions Header Row */}
      <div style={styles.topBar}>
        <div style={styles.searchBarCol}>
          <Search size={16} style={styles.searchIcon} />
          <input 
            type="text" 
            placeholder="Search team by name, email, or department..." 
            style={styles.searchInput}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>

        <div style={styles.filterGroup}>
          <select 
            className="form-input" 
            style={styles.filterSelect}
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value)}
          >
            <option value="All">All Roles</option>
            <option value="Admin">Admin</option>
            <option value="Project Manager">Project Manager</option>
            <option value="Team Member">Developer</option>
          </select>

          <select 
            className="form-input" 
            style={styles.filterSelect}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Active">Active only</option>
            <option value="Inactive">Inactive only</option>
          </select>

          {currentUser.role === 'Admin' && (
            <button className="btn btn-primary" onClick={handleOpenCreate}>
              <Plus size={16} />
              <span>Add Member</span>
            </button>
          )}
        </div>
      </div>

      {/* Project Allocation Matrix Drawer Panel (Task 2 PM feature) */}
      {myProjects.length > 0 && (
        <div className="card" style={styles.allocationCard}>
          <div style={styles.cardHeader}>
            <Briefcase size={18} style={{ color: 'var(--color-purple)' }} />
            <h3 style={styles.cardTitle}>Project Team Allocation Manager</h3>
          </div>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '-8px' }}>
            As a Project Manager, assign or remove active developers from projects you manage.
          </p>

          <div style={styles.allocationRow}>
            <div style={{ flex: 1, minWidth: '220px' }}>
              <label className="form-label">Select Managed Project:</label>
              <select 
                className="form-input"
                value={selectedProjectId}
                onChange={e => setSelectedProjectId(e.target.value)}
              >
                {myProjects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {activeProject && (
              <div style={{ flex: 1, minWidth: '220px' }}>
                <label className="form-label">Allocate Developer to Project:</label>
                <select 
                  className="form-input"
                  onChange={handleAddToProject}
                  defaultValue=""
                >
                  <option value="" disabled>-- Select Developer to Assign --</option>
                  {candidateUsers.map(cand => (
                    <option key={cand.id} value={cand.id}>{cand.name} ({cand.department})</option>
                  ))}
                  {candidateUsers.length === 0 && (
                    <option disabled>No unassigned active candidates available</option>
                  )}
                </select>
              </div>
            )}
          </div>

          {activeProject && (
            <div style={styles.allocatedGrid}>
              {activeProject.teamMembers.length === 0 ? (
                <div style={styles.emptyAllocations}>
                  No developers allocated to this project yet. Use the selector above to assign.
                </div>
              ) : (
                activeProject.teamMembers.map(devId => {
                  const m = memberStats.find(u => u.id === devId);
                  if (!m) return null;
                  return (
                    <div key={devId} style={styles.allocatedItem}>
                      <img src={m.avatar} alt="" style={styles.allocatedAvatar} />
                      <div style={styles.allocatedMeta}>
                        <span style={styles.allocatedName}>{m.name}</span>
                        <span style={styles.allocatedDept}>{m.role} • {m.department}</span>
                      </div>
                      <button 
                        style={styles.allocatedRemoveBtn}
                        onClick={() => handleRemoveFromProject(devId)}
                        title="Remove from Project"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}

      {/* Main Team Directory Grid */}
      <div style={styles.grid}>
        {filteredMembers.map(member => (
          <div 
            key={member.id} 
            className="card card-interactive" 
            style={{
              ...styles.card,
              borderTop: member.status === 'Inactive' ? '4px solid var(--text-muted)' : '4px solid var(--color-purple)'
            }}
            onClick={() => setViewProfileUser(member)}
          >
            {/* Top row with Avatar */}
            <div style={styles.cardTop}>
              <img src={member.avatar} alt={member.name} style={styles.avatar} />
              <div style={styles.meta}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h3 style={styles.name}>{member.name}</h3>
                  <span className={`badge ${member.status === 'Active' ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '10px' }}>
                    {member.status}
                  </span>
                </div>
                <span style={styles.role}>{member.role} • {member.department}</span>
              </div>
            </div>

            {/* Metrics List */}
            <div style={styles.statsContainer}>
              <div style={styles.statRow}>
                <div style={styles.statItem}>
                  <CheckSquare size={14} style={{ color: 'var(--color-blue)' }} />
                  <span style={styles.statLabel}>Active Tasks:</span>
                </div>
                <span style={styles.statVal}>{member.activeTasks}</span>
              </div>

              <div style={styles.statRow}>
                <div style={styles.statItem}>
                  <Clock size={14} style={{ color: 'var(--color-purple)' }} />
                  <span style={styles.statLabel}>Hours:</span>
                </div>
                <span style={styles.statVal}>{member.totalHours} hrs</span>
              </div>

              <div style={styles.statRow}>
                <div style={styles.statItem}>
                  <Bug size={14} style={{ color: 'var(--status-danger)' }} />
                  <span style={styles.statLabel}>Bugs Fixed:</span>
                </div>
                <span style={styles.statVal}>{member.bugsFixed}</span>
              </div>

              <div style={styles.statRow}>
                <div style={styles.statItem}>
                  <Award size={14} style={{ color: 'var(--status-success)' }} />
                  <span style={styles.statLabel}>Productivity:</span>
                </div>
                <span style={{...styles.statVal, color: 'var(--status-success)', fontWeight: 700}}>{member.productivity}%</span>
              </div>
            </div>

            {/* Skills Tag row */}
            <div style={styles.skillsTagRow}>
              {member.skills?.slice(0, 3).map((skill, i) => (
                <span key={i} style={styles.skillTag}>{skill}</span>
              ))}
              {member.skills?.length > 3 && (
                <span style={styles.skillTag}>+{member.skills.length - 3} more</span>
              )}
              {(!member.skills || member.skills.length === 0) && (
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontStyle: 'italic' }}>No skills cataloged</span>
              )}
            </div>

            {/* Performance Footer */}
            <div style={styles.footer}>
              {currentUser.role === 'Admin' ? (
                <div style={styles.adminActionRow} onClick={e => e.stopPropagation()}>
                  <button 
                    className="btn btn-secondary btn-sm" 
                    style={styles.actionBtn}
                    onClick={(e) => handleOpenEdit(member, e)}
                    title="Edit Member"
                  >
                    <Edit size={13} />
                    <span>Edit</span>
                  </button>
                  {member.id !== currentUser.id && (
                    <button 
                      className="btn btn-danger btn-sm" 
                      style={{...styles.actionBtn, backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--status-danger)', borderColor: 'rgba(239, 68, 68, 0.2)'}}
                      onClick={(e) => handleDeleteUser(member.id, member.name, e)}
                      title="Delete Member"
                    >
                      <Trash2 size={13} />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <ThumbsUp size={13} style={{ color: 'var(--text-muted)' }} />
                  <span style={styles.footerText}>
                    {member.activeTasks === 0 ? "Fully available for feature work" : `Driving ${member.activeTasks} deliveries`}
                  </span>
                </>
              )}
            </div>
          </div>
        ))}
        {filteredMembers.length === 0 && (
          <div style={styles.emptySearchState}>
            <h3>No team members found matching active search filters.</h3>
          </div>
        )}
      </div>

      {/* CRUD CREATION / EDITING MODAL (TASK 2) */}
      {crudModalOpen && (
        <div className="modal-overlay" onClick={() => setCrudModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>{editingUserId ? 'Edit Team Member' : 'Create New Team Member'}</h3>
              <button style={styles.modalCloseBtn} onClick={() => setCrudModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleCrudSubmit} style={styles.modalForm}>
              
              {/* Image upload with canvas compression */}
              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label className="form-label">Profile avatar</label>
                <div 
                  style={{
                    ...styles.dropZone,
                    ...(dragActive ? styles.dropZoneActive : {})
                  }}
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current.click()}
                >
                  <img src={formData.avatar} alt="Preview" style={styles.avatarPreview} />
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                    Drag & Drop or <span style={{ color: 'var(--color-purple)', fontWeight: 600 }}>Browse</span>
                  </div>
                  <input 
                    ref={fileInputRef}
                    type="file" 
                    style={{ display: 'none' }} 
                    onChange={handleFileChange}
                    accept="image/png, image/jpeg, image/webp"
                  />
                </div>
                {uploadError && <span style={styles.modalUploadError}>{uploadError}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input 
                  type="text" className="form-input" required
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  placeholder="e.g. David Tenant"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email address</label>
                <input 
                  type="email" className="form-input" required
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  placeholder="e.g. tenant@deadlineiq.com"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input 
                  type="text" className="form-input"
                  value={formData.phone}
                  onChange={e => setFormData({...formData, phone: e.target.value})}
                  placeholder="e.g. +1 (555) 019-2244"
                />
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Default Role</label>
                  <select 
                    className="form-input"
                    value={formData.role}
                    onChange={e => setFormData({...formData, role: e.target.value})}
                  >
                    <option value="Admin">Admin</option>
                    <option value="Project Manager">Project Manager</option>
                    <option value="Team Member">Team Member</option>
                  </select>
                </div>

                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Account Status</label>
                  <select 
                    className="form-input"
                    value={formData.status}
                    onChange={e => setFormData({...formData, status: e.target.value})}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Department</label>
                <input 
                  type="text" className="form-input"
                  value={formData.department}
                  onChange={e => setFormData({...formData, department: e.target.value})}
                  placeholder="e.g. QA, Engineering, Design"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Skills (comma-separated)</label>
                <input 
                  type="text" className="form-input"
                  value={formData.skills}
                  onChange={e => setFormData({...formData, skills: e.target.value})}
                  placeholder="React.js, Figma, Node.js"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Joining Date</label>
                <input 
                  type="date" className="form-input"
                  value={formData.joiningDate}
                  onChange={e => setFormData({...formData, joiningDate: e.target.value})}
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
                <Save size={16} />
                <span>{editingUserId ? 'Save Changes' : 'Create Team Member'}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DETAIL PROFILE VIEW MODAL (TASK 2 - View Member Profile) */}
      {viewProfileUser && (
        <div className="modal-overlay" onClick={() => setViewProfileUser(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Team Member Profile</h3>
              <button style={styles.modalCloseBtn} onClick={() => setViewProfileUser(null)}>
                <X size={20} />
              </button>
            </div>

            <div style={styles.profileDetailBody}>
              {/* Header profile row */}
              <div style={styles.profileHeaderBlock}>
                <img src={viewProfileUser.avatar} alt="" style={styles.profileLargeAvatar} />
                <div style={styles.profileHeaderMeta}>
                  <h2 style={styles.profileDetailName}>{viewProfileUser.name}</h2>
                  <span className={`badge ${viewProfileUser.status === 'Active' ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '10px', alignSelf: 'flex-start', margin: '4px 0' }}>
                    {viewProfileUser.status}
                  </span>
                  <span style={styles.profileDetailSub}>{viewProfileUser.role} • {viewProfileUser.department}</span>
                </div>
              </div>

              <div style={styles.profileSectionDivider} />

              {/* Core metadata details */}
              <div style={styles.profileDetailsList}>
                <div style={styles.profileDetailRow}>
                  <Mail size={15} style={{ color: 'var(--text-muted)' }} />
                  <span><b>Email:</b> {viewProfileUser.email}</span>
                </div>
                <div style={styles.profileDetailRow}>
                  <Phone size={15} style={{ color: 'var(--text-muted)' }} />
                  <span><b>Phone:</b> {viewProfileUser.phone || 'N/A'}</span>
                </div>
                <div style={styles.profileDetailRow}>
                  <Calendar size={15} style={{ color: 'var(--text-muted)' }} />
                  <span><b>Joining Date:</b> {viewProfileUser.joiningDate || 'N/A'}</span>
                </div>
              </div>

              <div style={styles.profileSectionDivider} />

              {/* Skills Tags list */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                  <BookOpen size={15} style={{ color: 'var(--color-purple)' }} />
                  <span style={styles.profileSectionHeader}>Expertise & Skills</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {viewProfileUser.skills?.map((skill, idx) => (
                    <span key={idx} style={styles.skillTagLarge}>{skill}</span>
                  ))}
                  {(!viewProfileUser.skills || viewProfileUser.skills.length === 0) && (
                    <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontStyle: 'italic' }}>No cataloged skills for member.</span>
                  )}
                </div>
              </div>

              <div style={styles.profileSectionDivider} />

              {/* Active Allocated Projects list */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                  <Briefcase size={15} style={{ color: 'var(--color-blue)' }} />
                  <span style={styles.profileSectionHeader}>Assigned Projects Allocation</span>
                </div>
                <div style={styles.profileProjList}>
                  {viewProfileUser.assignedProjectsList?.map(proj => (
                    <div key={proj.id} style={styles.profileProjRow}>
                      <span style={styles.profileProjName}>{proj.name}</span>
                      <span className="badge badge-success" style={{ fontSize: '9px' }}>{proj.status}</span>
                    </div>
                  ))}
                  {(!viewProfileUser.assignedProjectsList || viewProfileUser.assignedProjectsList.length === 0) && (
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', fontStyle: 'italic' }}>Not allocated to any active project schedules.</div>
                  )}
                </div>
              </div>

              {currentUser.role === 'Admin' && (
                <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                  <button 
                    className="btn btn-secondary" 
                    style={{ flex: 1 }}
                    onClick={(e) => { setViewProfileUser(null); handleOpenEdit(viewProfileUser, e); }}
                  >
                    <Edit size={14} />
                    <span>Edit Profile</span>
                  </button>
                  {viewProfileUser.id !== currentUser.id && (
                    <button 
                      className="btn btn-danger"
                      style={{ flex: 1, backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--status-danger)', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                      onClick={(e) => { handleDeleteUser(viewProfileUser.id, viewProfileUser.name, e); }}
                    >
                      <Trash2 size={14} />
                      <span>Remove Member</span>
                    </button>
                  )}
                </div>
              )}

            </div>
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
    gap: '24px',
  },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '16px',
    flexWrap: 'wrap',
  },
  searchBarCol: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    flexGrow: 1,
    maxWidth: '460px',
  },
  searchIcon: {
    position: 'absolute',
    left: '12px',
    color: 'var(--text-muted)',
  },
  searchInput: {
    width: '100%',
    padding: '10px 14px 10px 38px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-secondary)',
    outline: 'none',
    fontSize: '14.5px',
    color: 'var(--text-primary)',
  },
  filterGroup: {
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  filterSelect: {
    paddingTop: '8px',
    paddingBottom: '8px',
    minWidth: '150px',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
    gap: '20px',
  },
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    padding: '24px',
    cursor: 'pointer',
  },
  cardTop: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '16px',
  },
  avatar: {
    width: '56px',
    height: '56px',
    borderRadius: 'var(--radius-full)',
    objectFit: 'cover',
    border: '2px solid var(--border-color)',
    backgroundColor: 'var(--bg-tertiary)',
  },
  meta: {
    display: 'flex',
    flexDirection: 'column',
  },
  name: {
    fontSize: '16px',
    fontWeight: 700,
    fontFamily: 'var(--font-heading)',
  },
  role: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    fontWeight: 500,
    marginTop: '2px',
  },
  statsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  statRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  statLabel: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
  },
  statVal: {
    fontSize: '13px',
    fontWeight: 600,
  },
  skillsTagRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    borderTop: '1px dashed var(--border-color)',
    paddingTop: '12px',
    marginTop: '4px',
  },
  skillTag: {
    fontSize: '10.5px',
    backgroundColor: 'var(--bg-tertiary)',
    padding: '2px 8px',
    borderRadius: '4px',
    color: 'var(--text-secondary)',
    fontWeight: 500,
  },
  footer: {
    borderTop: '1px solid var(--border-color)',
    paddingTop: '12px',
    marginTop: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  footerText: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    fontWeight: 500,
  },
  adminActionRow: {
    display: 'flex',
    width: '100%',
    gap: '8px',
  },
  actionBtn: {
    flex: 1,
    display: 'flex',
    justifyContent: 'center',
    gap: '6px',
    padding: '6px',
    fontSize: '12px',
  },
  allocationCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    padding: '24px',
  },
  cardTitle: {
    fontSize: '15.5px',
    fontWeight: 700,
    fontFamily: 'var(--font-heading)',
  },
  allocationRow: {
    display: 'flex',
    gap: '16px',
    flexWrap: 'wrap',
  },
  allocatedGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
    gap: '12px',
    marginTop: '8px',
    borderTop: '1px dashed var(--border-color)',
    paddingTop: '16px',
  },
  allocatedItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--bg-primary)',
    position: 'relative',
  },
  allocatedAvatar: {
    width: '32px',
    height: '32px',
    borderRadius: 'var(--radius-full)',
  },
  allocatedMeta: {
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  allocatedName: {
    fontSize: '12.5px',
    fontWeight: 600,
  },
  allocatedDept: {
    fontSize: '10px',
    color: 'var(--text-muted)',
  },
  allocatedRemoveBtn: {
    position: 'absolute',
    right: '6px',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    padding: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyAllocations: {
    gridColumn: '1 / -1',
    padding: '20px 0',
    textAlign: 'center',
    color: 'var(--text-muted)',
    fontSize: '13px',
  },
  emptySearchState: {
    gridColumn: '1 / -1',
    padding: '40px',
    textAlign: 'center',
    color: 'var(--text-muted)',
  },
  // Modal layout styles
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    borderBottom: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-tertiary)',
  },
  modalTitle: {
    fontFamily: 'var(--font-heading)',
    fontSize: '16px',
    fontWeight: 700,
  },
  modalCloseBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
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
  dropZone: {
    border: '2px dashed var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '12px',
    textAlign: 'center',
    cursor: 'pointer',
    backgroundColor: 'var(--bg-primary)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '4px',
  },
  dropZoneActive: {
    borderColor: 'var(--color-purple)',
    backgroundColor: 'var(--color-purple-light)',
  },
  avatarPreview: {
    width: '48px',
    height: '48px',
    borderRadius: 'var(--radius-full)',
    objectFit: 'cover',
    border: '2px solid var(--border-color)',
    backgroundColor: 'var(--bg-tertiary)',
  },
  modalUploadError: {
    fontSize: '11px',
    color: 'var(--status-danger)',
    fontWeight: 500,
    marginTop: '2px',
  },
  profileDetailBody: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  profileHeaderBlock: {
    display: 'flex',
    alignItems: 'center',
    gap: '18px',
  },
  profileLargeAvatar: {
    width: '76px',
    height: '76px',
    borderRadius: 'var(--radius-full)',
    border: '3px solid var(--border-color)',
  },
  profileHeaderMeta: {
    display: 'flex',
    flexDirection: 'column',
  },
  profileDetailName: {
    fontFamily: 'var(--font-heading)',
    fontSize: '20px',
    fontWeight: 800,
  },
  profileDetailSub: {
    fontSize: '13px',
    color: 'var(--text-muted)',
    fontWeight: 500,
  },
  profileSectionDivider: {
    height: '1px',
    backgroundColor: 'var(--border-color)',
    margin: '4px 0',
  },
  profileDetailsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  profileDetailRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: '13.5px',
    color: 'var(--text-secondary)',
  },
  profileSectionHeader: {
    fontSize: '13px',
    fontWeight: 700,
    textTransform: 'uppercase',
    color: 'var(--text-primary)',
    letterSpacing: '0.5px',
  },
  skillTagLarge: {
    fontSize: '11.5px',
    backgroundColor: 'var(--bg-tertiary)',
    padding: '4px 10px',
    borderRadius: 'var(--radius-full)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-secondary)',
    fontWeight: 500,
  },
  profileProjList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  profileProjRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 12px',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--bg-primary)',
  },
  profileProjName: {
    fontSize: '13px',
    fontWeight: 600,
  }
};
