import React from 'react';
import {
  RiAddLine,
  RiDashboardLine,
  RiFileChartLine,
  RiFolder3Line,
  RiKanbanView,
  RiLogoutBoxRLine,
  RiMoonLine,
  RiRadarLine,
  RiSettings3Line,
  RiSunLine,
  RiTeamLine,
} from '@remixicon/react';
import {
  CommandPalette,
  CommandPaletteItem,
  CommandPaletteSection,
} from '@/components/base/command-palette/command-palette';
import { toast } from '@/components/base/toast/toast';
import { useApp } from '@/context/AppContext';
import { applyTheme } from '@/components/application/theme/theme-toggle';

export default function GlobalCommandPalette({ isOpen, onOpenChange }) {
  const {
    projects,
    tasks,
    setCurrentPage,
    setSelectedProjectId,
    theme,
    updatePreferences,
    logout,
  } = useApp();

  const handleAction = (rawKey) => {
    const key = String(rawKey);
    if (key.startsWith('nav:')) {
      const page = key.replace('nav:', '');
      setSelectedProjectId(null);
      setCurrentPage(page);
      return;
    }
    if (key.startsWith('project:')) {
      const projectId = key.replace('project:', '');
      setSelectedProjectId(projectId);
      setCurrentPage('projects');
      return;
    }
    if (key.startsWith('task:')) {
      setCurrentPage('tasks');
      toast.info('Opened Tasks Board', { description: 'Filter or open the task drawer for full details.' });
      return;
    }
    if (key === 'action:toggle-theme') {
      const next = theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      updatePreferences({ theme: next });
      toast.info(`Switched to ${next} mode`);
      return;
    }
    if (key === 'action:create-project') {
      setSelectedProjectId(null);
      setCurrentPage('projects');
      toast.info('Click "New Project" to create a workspace project.');
      return;
    }
    if (key === 'action:risk') {
      setCurrentPage('risk');
      return;
    }
    if (key === 'action:logout') {
      logout();
    }
  };

  return (
    <CommandPalette
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      onAction={handleAction}
      placeholder="Jump to a page, project, task, or action..."
    >
      <CommandPaletteSection title="Navigation">
        <CommandPaletteItem id="nav:dashboard" icon={RiDashboardLine} shortcut="G D">
          Dashboard Overview
        </CommandPaletteItem>
        <CommandPaletteItem id="nav:projects" icon={RiFolder3Line} shortcut="G P">
          Project Portfolio
        </CommandPaletteItem>
        <CommandPaletteItem id="nav:tasks" icon={RiKanbanView} shortcut="G T">
          Tasks Board
        </CommandPaletteItem>
        <CommandPaletteItem id="nav:teams" icon={RiTeamLine} shortcut="G M">
          Team Directory
        </CommandPaletteItem>
        <CommandPaletteItem id="nav:risk" icon={RiRadarLine} shortcut="G R">
          Risk Prediction Engine
        </CommandPaletteItem>
        <CommandPaletteItem id="nav:reports" icon={RiFileChartLine}>
          Executive Reports
        </CommandPaletteItem>
        <CommandPaletteItem id="nav:settings" icon={RiSettings3Line}>
          Workspace Settings
        </CommandPaletteItem>
      </CommandPaletteSection>

      <CommandPaletteSection title="Quick Actions">
        <CommandPaletteItem id="action:create-project" icon={RiAddLine} description="Open Portfolio">
          Create new project
        </CommandPaletteItem>
        <CommandPaletteItem id="action:risk" icon={RiRadarLine} description="Simulator">
          Run AI deadline risk simulation
        </CommandPaletteItem>
        <CommandPaletteItem
          id="action:toggle-theme"
          icon={theme === 'dark' ? RiSunLine : RiMoonLine}
          description="Appearance"
        >
          Toggle {theme === 'dark' ? 'light' : 'dark'} mode
        </CommandPaletteItem>
        <CommandPaletteItem id="action:logout" icon={RiLogoutBoxRLine} description="Session">
          Sign out of DeadlineIQ
        </CommandPaletteItem>
      </CommandPaletteSection>

      {projects.length > 0 && (
        <CommandPaletteSection title="Projects">
          {projects.slice(0, 8).map((proj) => (
            <CommandPaletteItem
              key={proj.id}
              id={`project:${proj.id}`}
              icon={RiFolder3Line}
              description={proj.status}
            >
              {proj.name}
            </CommandPaletteItem>
          ))}
        </CommandPaletteSection>
      )}

      {tasks.length > 0 && (
        <CommandPaletteSection title="Recent Tasks">
          {tasks.slice(0, 6).map((task) => (
            <CommandPaletteItem
              key={task.id}
              id={`task:${task.id}`}
              icon={RiKanbanView}
              description={task.status}
            >
              {task.title}
            </CommandPaletteItem>
          ))}
        </CommandPaletteSection>
      )}
    </CommandPalette>
  );
}
