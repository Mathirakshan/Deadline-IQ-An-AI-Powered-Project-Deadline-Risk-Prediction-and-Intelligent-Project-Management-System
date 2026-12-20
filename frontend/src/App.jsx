import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from '@/context/AppContext';
import { DirectionProvider } from '@/components/foundations/direction/direction';
import { Toaster } from '@/components/base/toast/toast';
import Auth from '@/components/Auth';
import Sidebar from '@/components/Sidebar';
import Navbar from '@/components/Navbar';
import Dashboard from '@/components/Dashboard';
import ProjectList from '@/components/ProjectList';
import ProjectDetails from '@/components/ProjectDetails';
import TaskBoard from '@/components/TaskBoard';
import RiskPrediction from '@/components/RiskPrediction';
import TeamPage from '@/components/TeamPage';
import ReportsPage from '@/components/ReportsPage';
import Settings from '@/components/Settings';
import ErrorBoundary from '@/components/ErrorBoundary';
import GlobalCommandPalette from '@/components/GlobalCommandPalette';
import { cx } from '@/utils/cx';

function AppContent() {
  const {
    currentUser,
    currentPage,
    setCurrentPage,
    selectedProjectId,
    setSelectedProjectId,
    preferences,
    updatePreferences,
  } = useApp();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const collapsed = preferences?.sidebarCollapse || false;

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 1024 && window.innerWidth <= 1220 && !collapsed) {
        updatePreferences({ sidebarCollapse: true });
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [collapsed, updatePreferences]);

  if (!currentUser) {
    return (
      <>
        <Auth />
        <Toaster />
      </>
    );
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
    <div className="min-h-screen bg-background-full text-text-primary">
      <Sidebar
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        onOpenCommandPalette={() => setPaletteOpen(true)}
      />

      <div
        className={cx(
          'flex min-h-screen flex-col transition-[margin] duration-200 ease-out',
          collapsed ? 'lg:ms-[96px]' : 'lg:ms-[276px]',
        )}
      >
        <Navbar
          setSidebarOpen={setSidebarOpen}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          onOpenCommandPalette={() => setPaletteOpen(true)}
        />

        <main className="bui-page-body mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 p-4 sm:p-6">
          <ErrorBoundary key={currentPage} onReset={() => setCurrentPage('dashboard')}>
            {renderPage()}
          </ErrorBoundary>
        </main>
      </div>

      <GlobalCommandPalette isOpen={paletteOpen} onOpenChange={setPaletteOpen} />
      <Toaster />
    </div>
  );
}

export default function App() {
  return (
    <DirectionProvider locale="en">
      <AppProvider>
        <AppContent />
      </AppProvider>
    </DirectionProvider>
  );
}
