import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { 
  User, 
  Lock, 
  Eye, 
  Bell, 
  Globe, 
  Palette, 
  Save, 
  Check, 
  Upload, 
  Trash2, 
  AlertCircle
} from 'lucide-react';

// Canvas Client-Side Image Compression Helper (TASK 5)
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
        
        // Scale dimensions keeping ratio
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

export default function Settings() {
  const { 
    currentUser, 
    updateUser, 
    changePassword,
    preferences, 
    updatePreferences, 
    alerts, 
    updateAlerts 
  } = useApp();

  // Profile Form States
  const [profileName, setProfileName] = useState(currentUser?.name || '');
  const [profileEmail, setProfileEmail] = useState(currentUser?.email || '');
  const [profileAvatar, setProfileAvatar] = useState(currentUser?.avatar || '');
  const [profilePhone, setProfilePhone] = useState(currentUser?.phone || '');
  const [profileDept, setProfileDept] = useState(currentUser?.department || '');
  const [profileSkills, setProfileSkills] = useState(
    currentUser?.skills ? (Array.isArray(currentUser.skills) ? currentUser.skills.join(', ') : currentUser.skills) : ''
  );
  
  // Drag and drop states
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);

  // Password States
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Preference Local States (TASK 10)
  const [themeLocal, setThemeLocal] = useState(preferences?.theme || 'dark');
  const [fontSizeLocal, setFontSizeLocal] = useState(preferences?.fontSize || 'medium');
  const [compactModeLocal, setCompactModeLocal] = useState(preferences?.compactMode || false);
  const [sidebarCollapseLocal, setSidebarCollapseLocal] = useState(preferences?.sidebarCollapse || false);
  const [animationsLocal, setAnimationsLocal] = useState(preferences?.animations !== false);
  const [languageLocal, setLanguageLocal] = useState(preferences?.language || 'en');
  const [timeZoneLocal, setTimeZoneLocal] = useState(preferences?.timeZone || 'UTC');
  const [dateFormatLocal, setDateFormatLocal] = useState(preferences?.dateFormat || 'YYYY-MM-DD');
  const [currencyLocal, setCurrencyLocal] = useState(preferences?.currency || 'USD');

  // Notification Local States (TASK 10)
  const [emailAlertsLocal, setEmailAlertsLocal] = useState(alerts?.emailAlerts !== false);
  const [pushNotifsLocal, setPushNotifsLocal] = useState(alerts?.pushNotifications !== false);
  const [deadlineAlertsLocal, setDeadlineAlertsLocal] = useState(alerts?.deadlineAlerts !== false);
  const [bugAlertsLocal, setBugAlertsLocal] = useState(alerts?.bugAlerts !== false);
  const [weeklyReportsLocal, setWeeklyReportsLocal] = useState(alerts?.weeklyReports !== false);
  const [monthlyReportsLocal, setMonthlyReportsLocal] = useState(alerts?.monthlyReports !== false);
  const [soundNotificationsLocal, setSoundNotificationsLocal] = useState(alerts?.soundNotifications !== false);
  const [desktopNotificationsLocal, setDesktopNotificationsLocal] = useState(alerts?.desktopNotifications !== false);

  // Success indicators
  const [profileSaved, setProfileSaved] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [preferencesSaved, setPreferencesSaved] = useState(false);
  const [alertsSaved, setAlertsSaved] = useState(false);

  // Sync state if context changes
  useEffect(() => {
    if (currentUser) {
      setProfileName(currentUser.name);
      setProfileEmail(currentUser.email);
      setProfileAvatar(currentUser.avatar);
      setProfilePhone(currentUser.phone || '');
      setProfileDept(currentUser.department || '');
      setProfileSkills(
        currentUser.skills ? (Array.isArray(currentUser.skills) ? currentUser.skills.join(', ') : currentUser.skills) : ''
      );
    }
  }, [currentUser]);

  // Image upload handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processImageFile = async (file) => {
    setUploadError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setUploadError('Only JPG, PNG and WEBP file types are accepted.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Maximum file size is 5MB.');
      return;
    }

    try {
      // Compress and convert to base64
      const compressedDataUrl = await compressImage(file);
      setProfileAvatar(compressedDataUrl);
    } catch (err) {
      setUploadError('Error processing image. Please try again.');
      console.error(err);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processImageFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files[0]) {
      await processImageFile(e.target.files[0]);
    }
  };

  const removeAvatar = () => {
    setProfileAvatar(`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(profileName)}`);
    setUploadError('');
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setUploadError('');
    if (!profileName.trim()) {
      alert('Full Name is required.');
      return;
    }
    if (!profileEmail.trim() || !profileEmail.includes('@')) {
      alert('Please enter a valid email address.');
      return;
    }

    const skillsArray = profileSkills.split(',').map(s => s.trim()).filter(Boolean);

    const res = await updateUser(currentUser.id, {
      name: profileName,
      email: profileEmail,
      avatar: profileAvatar,
      phone: profilePhone,
      department: profileDept,
      skills: skillsArray
    });

    if (res.success) {
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } else {
      alert(res.message || 'Error updating profile.');
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (!oldPassword.trim()) {
      alert("Please enter your current password.");
      return;
    }
    if (!newPassword.trim()) {
      alert("Please enter a new password.");
      return;
    }
    if (newPassword.length < 8) {
      alert("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      alert("New passwords do not match!");
      return;
    }
    
    const res = await changePassword(oldPassword, newPassword);
    if (res.success) {
      setPasswordSaved(true);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSaved(false), 3000);
    } else {
      alert(res.message || "Failed to update password. Verify your current password is correct.");
    }
  };

  const handlePreferencesSave = (e) => {
    e.preventDefault();
    updatePreferences({
      theme: themeLocal,
      fontSize: fontSizeLocal,
      compactMode: compactModeLocal,
      sidebarCollapse: sidebarCollapseLocal,
      animations: animationsLocal,
      language: languageLocal,
      timeZone: timeZoneLocal,
      dateFormat: dateFormatLocal,
      currency: currencyLocal
    });
    setPreferencesSaved(true);
    setTimeout(() => setPreferencesSaved(false), 3000);
  };

  const handleAlertsSave = (e) => {
    e.preventDefault();
    updateAlerts({
      emailAlerts: emailAlertsLocal,
      pushNotifications: pushNotifsLocal,
      deadlineAlerts: deadlineAlertsLocal,
      bugAlerts: bugAlertsLocal,
      weeklyReports: weeklyReportsLocal,
      monthlyReports: monthlyReportsLocal,
      soundNotifications: soundNotificationsLocal,
      desktopNotifications: desktopNotificationsLocal
    });
    setAlertsSaved(true);
    setTimeout(() => setAlertsSaved(false), 3000);
  };

  return (
    <div style={styles.container}>
      <div style={styles.settingsGrid}>
        
        {/* Profile Card */}
        <div className="card" style={styles.card}>
          <div style={styles.cardHeader}>
            <User size={18} style={{ color: 'var(--color-blue)' }} />
            <h3 style={styles.cardTitle}>Profile Information</h3>
          </div>
          
          <form onSubmit={handleProfileSave} style={styles.form}>
            {/* Avatar upload container */}
            <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label className="form-label">Profile Avatar</label>
              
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
                <img src={profileAvatar} alt="Preview" style={styles.avatarPreview} />
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Drag & Drop or <span style={{ color: 'var(--color-purple)', fontWeight: 600 }}>Browse image</span>
                </div>
                <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>JPG, PNG, WEBP (Max 5MB)</span>
                <input 
                  ref={fileInputRef}
                  type="file" 
                  style={{ display: 'none' }} 
                  onChange={handleFileChange}
                  accept="image/png, image/jpeg, image/webp"
                />
              </div>

              {uploadError && (
                <div style={styles.uploadErrorRow}>
                  <AlertCircle size={14} />
                  <span>{uploadError}</span>
                </div>
              )}

              <div style={styles.uploadButtons}>
                <button 
                  type="button" 
                  className="btn btn-secondary btn-sm" 
                  onClick={() => fileInputRef.current.click()}
                >
                  <Upload size={14} />
                  <span>Replace</span>
                </button>
                <button 
                  type="button" 
                  className="btn btn-danger btn-sm"
                  style={{ backgroundColor: 'transparent', color: 'var(--status-danger)', borderColor: 'var(--border-color)' }}
                  onClick={removeAvatar}
                >
                  <Trash2 size={14} />
                  <span>Remove</span>
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input 
                type="text" 
                className="form-input" 
                value={profileName}
                onChange={e => setProfileName(e.target.value)}
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input 
                type="email" 
                className="form-input" 
                value={profileEmail}
                onChange={e => setProfileEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="+1 (555) 000-0000"
                value={profilePhone}
                onChange={e => setProfilePhone(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Department</label>
              <input 
                type="text" 
                className="form-input" 
                value={profileDept}
                onChange={e => setProfileDept(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Professional Skills (comma separated)</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="React, Node.js, SQL"
                value={profileSkills}
                onChange={e => setProfileSkills(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={styles.saveBtn}>
              {profileSaved ? <Check size={16} /> : <Save size={16} />}
              <span>{profileSaved ? 'Profile Saved' : 'Save Changes'}</span>
            </button>
          </form>
        </div>

        {/* Password Security Card */}
        <div className="card" style={styles.card}>
          <div style={styles.cardHeader}>
            <Lock size={18} style={{ color: 'var(--status-danger)' }} />
            <h3 style={styles.cardTitle}>Security & Credentials</h3>
          </div>

          <form onSubmit={handlePasswordSave} style={styles.form}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input 
                type="password" 
                className="form-input" 
                placeholder="Enter current password"
                value={oldPassword}
                onChange={e => setOldPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">New Password</label>
              <input 
                type="password" 
                className="form-input" 
                placeholder="Enter new password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input 
                type="password" 
                className="form-input" 
                placeholder="Verify new password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" style={styles.saveBtn}>
              {passwordSaved ? <Check size={16} /> : <Save size={16} />}
              <span>{passwordSaved ? 'Password Updated' : 'Update Credentials'}</span>
            </button>
          </form>
        </div>

        {/* UI Theme preferences (TASK 10) */}
        <div className="card" style={styles.card}>
          <div style={styles.cardHeader}>
            <Palette size={18} style={{ color: 'var(--color-purple)' }} />
            <h3 style={styles.cardTitle}>Interface Preferences</h3>
          </div>

          <form onSubmit={handlePreferencesSave} style={styles.form}>
            <div className="form-group">
              <label className="form-label">Application Theme</label>
              <select 
                className="form-input"
                value={themeLocal}
                onChange={e => setThemeLocal(e.target.value)}
              >
                <option value="light">Light Theme</option>
                <option value="dark">Dark Theme (Recommended)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Scale Font Size</label>
              <select 
                className="form-input"
                value={fontSizeLocal}
                onChange={e => setFontSizeLocal(e.target.value)}
              >
                <option value="small">Small (Compressed)</option>
                <option value="medium">Medium (Standard)</option>
                <option value="large">Large (High Accessibility)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Default Language</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Globe size={16} style={{ color: 'var(--text-muted)' }} />
                <select 
                  className="form-input" 
                  value={languageLocal}
                  onChange={e => setLanguageLocal(e.target.value)}
                  style={{ flexGrow: 1 }}
                >
                  <option value="en">English (United States)</option>
                  <option value="es">Español (España)</option>
                  <option value="de">Deutsch (Deutschland)</option>
                  <option value="fr">Français (France)</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Time Zone</label>
              <select 
                className="form-input"
                value={timeZoneLocal}
                onChange={e => setTimeZoneLocal(e.target.value)}
              >
                <option value="UTC">UTC (Coordinated Universal Time)</option>
                <option value="EST">EST (Eastern Standard Time)</option>
                <option value="PST">PST (Pacific Standard Time)</option>
                <option value="IST">IST (Indian Standard Time)</option>
                <option value="GMT">GMT (Greenwich Mean Time)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Date Format</label>
              <select 
                className="form-input"
                value={dateFormatLocal}
                onChange={e => setDateFormatLocal(e.target.value)}
              >
                <option value="YYYY-MM-DD">YYYY-MM-DD (2026-07-11)</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY (11/07/2026)</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY (07/11/2026)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Local Currency Symbol</label>
              <select 
                className="form-input"
                value={currencyLocal}
                onChange={e => setCurrencyLocal(e.target.value)}
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="INR">INR (₹)</option>
                <option value="JPY">JPY (¥)</option>
              </select>
            </div>

            {/* Checkbox Layout Toggles */}
            <div style={styles.checklist}>
              <label style={styles.checkLabelInline}>
                <input 
                  type="checkbox" 
                  checked={compactModeLocal} 
                  onChange={e => setCompactModeLocal(e.target.checked)} 
                  style={styles.checkbox}
                />
                <div style={styles.checkText}>
                  <span style={styles.checkTitleInline}>Compact Page Mode</span>
                  <span style={styles.checkSubInline}>Reduce card padding and element spacing for high-density grids.</span>
                </div>
              </label>

              <label style={styles.checkLabelInline}>
                <input 
                  type="checkbox" 
                  checked={sidebarCollapseLocal} 
                  onChange={e => setSidebarCollapseLocal(e.target.checked)} 
                  style={styles.checkbox}
                />
                <div style={styles.checkText}>
                  <span style={styles.checkTitleInline}>Collapse Sidebar by Default</span>
                  <span style={styles.checkSubInline}>Minimize the navigation sidebar to slim icon view.</span>
                </div>
              </label>

              <label style={styles.checkLabelInline}>
                <input 
                  type="checkbox" 
                  checked={animationsLocal} 
                  onChange={e => setAnimationsLocal(e.target.checked)} 
                  style={styles.checkbox}
                />
                <div style={styles.checkText}>
                  <span style={styles.checkTitleInline}>Enable CSS Transitions & Animations</span>
                  <span style={styles.checkSubInline}>Support smooth animations. Turn off for high performance.</span>
                </div>
              </label>
            </div>

            <button type="submit" className="btn btn-primary" style={styles.saveBtn}>
              {preferencesSaved ? <Check size={16} /> : <Save size={16} />}
              <span>{preferencesSaved ? 'Preferences Saved' : 'Apply Settings'}</span>
            </button>
          </form>
        </div>

        {/* Notifications Checkboxes (TASK 10) */}
        <div className="card" style={styles.card}>
          <div style={styles.cardHeader}>
            <Bell size={18} style={{ color: 'var(--status-warning)' }} />
            <h3 style={styles.cardTitle}>Alert Configurations</h3>
          </div>

          <form onSubmit={handleAlertsSave} style={styles.form}>
            <div style={styles.checklist}>
              <label style={styles.checkLabel}>
                <input 
                  type="checkbox" 
                  checked={emailAlertsLocal} 
                  onChange={e => setEmailAlertsLocal(e.target.checked)} 
                  style={styles.checkbox}
                />
                <div style={styles.checkText}>
                  <span style={styles.checkTitle}>Email Updates & Alerts</span>
                  <span style={styles.checkSub}>Receive automated notification emails on direct assignments.</span>
                </div>
              </label>

              <label style={styles.checkLabel}>
                <input 
                  type="checkbox" 
                  checked={pushNotifsLocal} 
                  onChange={e => setPushNotifsLocal(e.target.checked)} 
                  style={styles.checkbox}
                />
                <div style={styles.checkText}>
                  <span style={styles.checkTitle}>Push Web Notifications</span>
                  <span style={styles.checkSub}>Receive desktop alerts when updates happen in the background.</span>
                </div>
              </label>

              <label style={styles.checkLabel}>
                <input 
                  type="checkbox" 
                  checked={deadlineAlertsLocal} 
                  onChange={e => setDeadlineAlertsLocal(e.target.checked)} 
                  style={styles.checkbox}
                />
                <div style={styles.checkText}>
                  <span style={styles.checkTitle}>Project Deadline Risk Warnings</span>
                  <span style={styles.checkSub}>Receive push updates when AI risk levels reach High or Critical status.</span>
                </div>
              </label>

              <label style={styles.checkLabel}>
                <input 
                  type="checkbox" 
                  checked={bugAlertsLocal} 
                  onChange={e => setBugAlertsLocal(e.target.checked)} 
                  style={styles.checkbox}
                />
                <div style={styles.checkText}>
                  <span style={styles.checkTitle}>Bug Tracker Quality Warnings</span>
                  <span style={styles.checkSub}>Notify when developer quality bugs or pool connection leaks are opened.</span>
                </div>
              </label>

              <label style={styles.checkLabel}>
                <input 
                  type="checkbox" 
                  checked={weeklyReportsLocal} 
                  onChange={e => setWeeklyReportsLocal(e.target.checked)} 
                  style={styles.checkbox}
                />
                <div style={styles.checkText}>
                  <span style={styles.checkTitle}>Weekly Report Audits</span>
                  <span style={styles.checkSub}>Generate and email the full weekly operations audit to client.</span>
                </div>
              </label>

              <label style={styles.checkLabel}>
                <input 
                  type="checkbox" 
                  checked={monthlyReportsLocal} 
                  onChange={e => setMonthlyReportsLocal(e.target.checked)} 
                  style={styles.checkbox}
                />
                <div style={styles.checkText}>
                  <span style={styles.checkTitle}>Monthly Executive Forecasts</span>
                  <span style={styles.checkSub}>Generate monthly deadline risk and burn-down yield analytics.</span>
                </div>
              </label>

              <label style={styles.checkLabel}>
                <input 
                  type="checkbox" 
                  checked={soundNotificationsLocal} 
                  onChange={e => setSoundNotificationsLocal(e.target.checked)} 
                  style={styles.checkbox}
                />
                <div style={styles.checkText}>
                  <span style={styles.checkTitle}>Audio Chime Notifications</span>
                  <span style={styles.checkSub}>Trigger a soft audio chime when urgent AI alerts are posted.</span>
                </div>
              </label>

              <label style={styles.checkLabel}>
                <input 
                  type="checkbox" 
                  checked={desktopNotificationsLocal} 
                  onChange={e => setDesktopNotificationsLocal(e.target.checked)} 
                  style={styles.checkbox}
                />
                <div style={styles.checkText}>
                  <span style={styles.checkTitle}>Desktop Notifications Banner</span>
                  <span style={styles.checkSub}>Display native Windows/MacOS notification popups in focus.</span>
                </div>
              </label>
            </div>

            <button type="submit" className="btn btn-primary" style={styles.saveBtn}>
              {alertsSaved ? <Check size={16} /> : <Save size={16} />}
              <span>{alertsSaved ? 'Alerts Configurations Saved' : 'Save Configurations'}</span>
            </button>
          </form>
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
  settingsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '20px',
  },
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    padding: '24px',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '12px',
  },
  cardTitle: {
    fontSize: '15px',
    fontWeight: 700,
    fontFamily: 'var(--font-heading)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  saveBtn: {
    marginTop: '12px',
    width: '100%',
  },
  checklist: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    borderTop: '1px solid var(--border-color)',
    paddingTop: '16px',
    marginTop: '8px',
  },
  checkLabel: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    cursor: 'pointer',
  },
  checkLabelInline: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    cursor: 'pointer',
  },
  checkbox: {
    marginTop: '2px',
    accentColor: 'var(--color-purple)',
    width: '16px',
    height: '16px',
    flexShrink: 0,
    cursor: 'pointer',
  },
  checkText: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  checkTitle: {
    fontSize: '13.5px',
    fontWeight: 600,
  },
  checkSub: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    lineHeight: 1.3,
  },
  checkTitleInline: {
    fontSize: '13.5px',
    fontWeight: 600,
  },
  checkSubInline: {
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  dropZone: {
    border: '2px dashed var(--border-color)',
    borderRadius: 'var(--radius-md)',
    padding: '16px',
    textAlign: 'center',
    cursor: 'pointer',
    backgroundColor: 'var(--bg-primary)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '6px',
    transition: 'all 0.15s ease',
  },
  dropZoneActive: {
    borderColor: 'var(--color-purple)',
    backgroundColor: 'var(--color-purple-light)',
  },
  avatarPreview: {
    width: '72px',
    height: '72px',
    borderRadius: 'var(--radius-full)',
    objectFit: 'cover',
    border: '3px solid var(--border-color)',
    backgroundColor: 'var(--bg-tertiary)',
  },
  uploadButtons: {
    display: 'flex',
    gap: '8px',
    justifyContent: 'center',
    marginTop: '4px',
  },
  uploadErrorRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    color: 'var(--status-danger)',
    fontSize: '11.5px',
    backgroundColor: 'var(--status-danger-bg)',
    padding: '6px 10px',
    borderRadius: 'var(--radius-sm)',
    fontWeight: 500,
  }
};
