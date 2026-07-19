import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Auth from './components/Auth';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import ProjectList from './components/ProjectList';
import ProjectDetails from './components/ProjectDetails';
import TaskBoard from './components/TaskBoard';
import RiskPrediction from './components/RiskPrediction';
import TeamPage from './components/TeamPage';
import ReportsPage from './components/ReportsPage';
import Settings from './components/Settings';
import ErrorBoundary from './components/ErrorBoundary';

function AppContent() {
  const { 
    currentUser, 
    currentPage, 
    setCurrentPage, 
    selectedProjectId, 
    setSelectedProjectId,
    preferences,
    updatePreferences
  } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const collapsed = preferences?.sidebarCollapse || false;

  // Auto-collapse sidebar on smaller screens (between 1024px and 1200px)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 1024 && window.innerWidth <= 1200) {
        if (!collapsed) {
          updatePreferences({ sidebarCollapse: true });
        }
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [collapsed, updatePreferences]);

  if (!currentUser) {
    return <Auth />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return (
          <Dashboard 
            setCurrentPage={setCurrentPage} 
            setSelectedProjectId={setSelectedProjectId} 
          />
        );
      case 'projects':
        if (selectedProjectId) {
          return (
            <ProjectDetails 
              projectId={selectedProjectId} 
              onBack={() => setSelectedProjectId(null)} 
              setCurrentPage={setCurrentPage} 
            />
          );
        }
        return (
          <ProjectList 
            setCurrentPage={setCurrentPage} 
            setSelectedProjectId={setSelectedProjectId} 
          />
        );
      case 'tasks':
        return <TaskBoard />;
      case 'teams':
        return <TeamPage />;
      case 'risk':
        return (
          <RiskPrediction 
            selectedProjectId={selectedProjectId} 
            setSelectedProjectId={setSelectedProjectId} 
          />
        );
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <Settings />;
      default:
        return (
          <Dashboard 
            setCurrentPage={setCurrentPage} 
            setSelectedProjectId={setSelectedProjectId} 
          />
        );
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar Nav */}
      <Sidebar 
        currentPage={currentPage} 
        setCurrentPage={setCurrentPage} 
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />
      
      {/* Main Page Area */}
      <div className={`main-content ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <Navbar 
          setSidebarOpen={setSidebarOpen} 
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
        />
        <main className="page-body">
          <ErrorBoundary key={currentPage} onReset={() => setCurrentPage('dashboard')}>
            {renderPage()}
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
