import React, { useState, useMemo } from 'react';
import {
  RiAddLine,
  RiArchiveLine,
  RiCalendarLine,
  RiDeleteBinLine,
  RiEditLine,
  RiEyeLine,
  RiFolderOpenLine,
  RiGridLine,
  RiInboxUnarchiveLine,
  RiListUnordered,
} from '@remixicon/react';
import { Avatar } from '@/components/base/avatar/avatar';
import { Chip } from '@/components/base/badges/chip';
import { Counter } from '@/components/base/badges/counter';
import { Button } from '@/components/base/buttons/button';
import { Checkbox } from '@/components/base/checkbox/checkbox';
import { Input } from '@/components/base/input/input';
import {
  AlertDialog,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
} from '@/components/base/modal/modal';
import { NumberField } from '@/components/base/number-field/number-field';
import { ProgressBar } from '@/components/base/progress/progress';
import { SearchField } from '@/components/base/search-field/search-field';
import { SegmentedControl, SegmentedControlItem } from '@/components/base/segmented-control/segmented-control';
import { Select, SelectItem } from '@/components/base/select/select';
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from '@/components/base/table/table';
import { Textarea } from '@/components/base/textarea/textarea';
import { toast } from '@/components/base/toast/toast';
import { useApp, calculateProjectRisk } from '@/context/AppContext';
import {
  daysUntil,
  formatCurrency,
  formatDate,
  getInitials,
  getPriorityChipColor,
  getRiskChipColor,
} from '@/utils/formatters';

const EMPTY_FORM = {
  name: '',
  description: '',
  clientName: '',
  budget: 50000,
  priority: 'Medium',
  startDate: new Date().toISOString().split('T')[0],
  deadline: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
  status: 'Active',
  teamMembers: [],
};

export default function ProjectList({ setCurrentPage, setSelectedProjectId }) {
  const {
    projects,
    tasks,
    bugs,
    users,
    progressLogs,
    currentUser,
    preferences,
    addProject,
    updateProject,
    deleteProject,
    archiveProject,
    unarchiveProject,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('Active');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sortBy, setSortBy] = useState('deadline');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const canManage = currentUser?.role !== 'Team Member';

  const computedProjects = useMemo(() => {
    return projects.map((proj) => {
      const projTasks = tasks.filter((t) => t.projectId === proj.id);
      const completed = projTasks.filter((t) => t.status === 'Completed').length;
      const total = projTasks.length;
      const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
      const riskDetails = calculateProjectRisk(proj, tasks, bugs, proj.teamMembers, progressLogs);
      const manager = users.find((u) => u.id === proj.managerId) || { name: 'Unassigned', avatar: '' };
      return {
        ...proj,
        progress,
        completedCount: completed,
        totalCount: total,
        manager,
        riskScore: riskDetails.riskScore,
        riskLevel: riskDetails.riskLevel,
      };
    });
  }, [projects, tasks, bugs, users, progressLogs]);

  const filteredProjects = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return computedProjects
      .filter((proj) => {
        if (statusFilter === 'Archived') {
          if (!proj.isArchived) return false;
        } else if (statusFilter === 'Active') {
          if (proj.isArchived || proj.status !== 'Active') return false;
        } else if (statusFilter === 'Completed') {
          if (proj.status !== 'Completed') return false;
        }
        if (priorityFilter !== 'All' && proj.priority !== priorityFilter) return false;
        if (q) {
          const hay = `${proj.name} ${proj.clientName} ${proj.description}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'progress') return b.progress - a.progress;
        if (sortBy === 'risk') return b.riskScore - a.riskScore;
        if (sortBy === 'budget') return (Number(b.budget) || 0) - (Number(a.budget) || 0);
        return new Date(a.deadline) - new Date(b.deadline);
      });
  }, [computedProjects, searchTerm, statusFilter, priorityFilter, sortBy]);

  const openCreate = () => {
    setEditingProject(null);
    setFormData(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (proj) => {
    setEditingProject(proj);
    setFormData({
      name: proj.name || '',
      description: proj.description || '',
      clientName: proj.clientName || '',
      budget: Number(proj.budget) || 0,
      priority: proj.priority || 'Medium',
      startDate: proj.startDate || EMPTY_FORM.startDate,
      deadline: proj.deadline || EMPTY_FORM.deadline,
      status: proj.status || 'Active',
      teamMembers: Array.isArray(proj.teamMembers) ? proj.teamMembers : [],
    });
    setModalOpen(true);
  };

  const toggleMember = (memberId, checked) => {
    setFormData((prev) => ({
      ...prev,
      teamMembers: checked
        ? [...new Set([...prev.teamMembers, memberId])]
        : prev.teamMembers.filter((id) => id !== memberId),
    }));
  };

  const handleSave = async (e, close) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Project name is required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...formData,
        budget: Number(formData.budget) || 0,
      };
      if (editingProject) {
        await updateProject(editingProject.id, payload);
        toast.success('Project updated', { description: payload.name });
      } else {
        await addProject(payload);
        toast.success('Project created', { description: payload.name });
      }
      close();
    } catch {
      toast.error('Failed to save project');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProject(deleteTarget.id);
      toast.success('Project deleted', { description: deleteTarget.name });
    } catch {
      toast.error('Failed to delete project');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleView = (projId) => {
    setSelectedProjectId(projId);
    setCurrentPage('projects');
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-xs">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <SearchField
            aria-label="Search projects"
            placeholder="Search projects or clients..."
            value={searchTerm}
            onChange={setSearchTerm}
            className="w-full sm:w-64"
          />

          <SegmentedControl
            aria-label="Filter projects by status"
            selectedKeys={[statusFilter]}
            onSelectionChange={(keys) => {
              const next = [...keys][0];
              if (next) setStatusFilter(String(next));
            }}
          >
            <SegmentedControlItem id="Active">Active</SegmentedControlItem>
            <SegmentedControlItem id="Completed">Completed</SegmentedControlItem>
            <SegmentedControlItem id="Archived">Archived</SegmentedControlItem>
            <SegmentedControlItem id="All">All</SegmentedControlItem>
          </SegmentedControl>

          <Select
            aria-label="Filter by priority"
            selectedKey={priorityFilter}
            onSelectionChange={(key) => setPriorityFilter(String(key))}
          >
            <SelectItem id="All" textValue="All priorities">All priorities</SelectItem>
            <SelectItem id="High" textValue="High">High</SelectItem>
            <SelectItem id="Medium" textValue="Medium">Medium</SelectItem>
            <SelectItem id="Low" textValue="Low">Low</SelectItem>
          </Select>

          <Select
            aria-label="Sort projects"
            selectedKey={sortBy}
            onSelectionChange={(key) => setSortBy(String(key))}
          >
            <SelectItem id="deadline" textValue="Sort: Deadline">Sort: Deadline</SelectItem>
            <SelectItem id="risk" textValue="Sort: Risk Score">Sort: Risk Score</SelectItem>
            <SelectItem id="progress" textValue="Sort: Progress">Sort: Progress</SelectItem>
            <SelectItem id="budget" textValue="Sort: Budget">Sort: Budget</SelectItem>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <SegmentedControl
            aria-label="Switch layout view"
            selectedKeys={[viewMode]}
            onSelectionChange={(keys) => {
              const next = [...keys][0];
              if (next) setViewMode(String(next));
            }}
          >
            <SegmentedControlItem id="grid" aria-label="Grid view">
              <RiGridLine className="size-4" aria-hidden />
            </SegmentedControlItem>
            <SegmentedControlItem id="table" aria-label="Table view">
              <RiListUnordered className="size-4" aria-hidden />
            </SegmentedControlItem>
          </SegmentedControl>

          {canManage && (
            <Button leadingIcon={RiAddLine} onClick={openCreate}>
              New Project
            </Button>
          )}
        </div>
      </div>

      {/* Results Summary */}
      <div className="flex items-center gap-2 px-1">
        <span className="text-body-2-medium text-text-secondary">Showing projects</span>
        <Counter color="neutral">{filteredProjects.length}</Counter>
      </div>

      {/* Empty State */}
      {filteredProjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-separator-border bg-background-primary-default px-6 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-background-secondary-default text-foreground-icon-tertiary">
            <RiFolderOpenLine className="size-6" aria-hidden />
          </span>
          <div className="flex flex-col gap-1">
            <p className="text-headline-medium text-text-primary">No matching projects</p>
            <p className="text-body-regular text-text-secondary">
              Adjust your search filters or create a new project to start tracking deadlines.
            </p>
          </div>
          {canManage && (
            <Button leadingIcon={RiAddLine} onClick={openCreate}>
              Create Project
            </Button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid View */
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((proj) => {
            const days = daysUntil(proj.deadline);
            const teamAvatars = (proj.teamMembers || [])
              .map((id) => users.find((u) => u.id === id))
              .filter(Boolean);

            return (
              <div
                key={proj.id}
                className="flex flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-xs transition-colors duration-150 hover:border-border-button-hover"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => handleView(proj.id)}
                      className="cursor-pointer truncate text-start text-headline-semibold text-text-primary transition-colors hover:text-accent-600"
                    >
                      {proj.name}
                    </button>
                    <p className="mt-0.5 truncate text-caption-1-regular text-text-tertiary">
                      {proj.clientName || 'Internal Portfolio'}
                    </p>
                  </div>
                  <Chip variant="caption" color={getPriorityChipColor(proj.priority)}>
                    {proj.priority}
                  </Chip>
                </div>

                <p className="line-clamp-2 text-body-2-regular text-text-secondary">
                  {proj.description || 'No description provided yet.'}
                </p>

                <ProgressBar
                  label={`Tasks (${proj.completedCount}/${proj.totalCount})`}
                  value={proj.progress}
                />

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-2xl bg-background-secondary-default p-2.5">
                    <p className="text-caption-2-medium text-text-tertiary">Budget</p>
                    <p className="text-body-2-medium text-text-primary tabular-nums">
                      {formatCurrency(proj.budget, preferences?.currency)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-background-secondary-default p-2.5">
                    <p className="text-caption-2-medium text-text-tertiary">Deadline</p>
                    <p className="inline-flex items-center gap-1 text-body-2-medium text-text-primary">
                      <RiCalendarLine className="size-3.5 text-foreground-icon-tertiary" aria-hidden />
                      {formatDate(proj.deadline)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-separator-border pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex -space-x-2">
                      {teamAvatars.slice(0, 4).map((m) => (
                        <Avatar
                          key={m.id}
                          size="sm"
                          color="blue"
                          src={m.avatar}
                          alt={m.name}
                          initials={getInitials(m.name)}
                          className="ring-2 ring-background-primary-default"
                        />
                      ))}
                    </div>
                    <Chip variant="caption" color={getRiskChipColor(proj.riskLevel)}>
                      Risk {proj.riskScore}%
                    </Chip>
                    {days !== null && days < 0 && proj.status !== 'Completed' && (
                      <Chip variant="caption" color="rose">Overdue</Chip>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="small"
                      iconOnly
                      leadingIcon={RiEyeLine}
                      aria-label="View project"
                      onClick={() => handleView(proj.id)}
                    />
                    {canManage && (
                      <>
                        <Button
                          variant="secondary"
                          size="small"
                          iconOnly
                          leadingIcon={RiEditLine}
                          aria-label="Edit project"
                          onClick={() => openEdit(proj)}
                        />
                        <Button
                          variant="secondary"
                          size="small"
                          iconOnly
                          leadingIcon={proj.isArchived ? RiInboxUnarchiveLine : RiArchiveLine}
                          aria-label={proj.isArchived ? 'Restore project' : 'Archive project'}
                          onClick={() => {
                            if (proj.isArchived) {
                              unarchiveProject(proj.id);
                              toast.info('Project restored');
                            } else {
                              archiveProject(proj.id);
                              toast.info('Project archived');
                            }
                          }}
                        />
                        <Button
                          variant="secondary"
                          size="small"
                          iconOnly
                          leadingIcon={RiDeleteBinLine}
                          aria-label="Delete project"
                          onClick={() => setDeleteTarget(proj)}
                        />
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View using real BoardUI React Aria Table */
        <div className="overflow-hidden rounded-3xl border border-border-button-default bg-background-primary-default shadow-xs">
          <Table aria-label="Projects table">
            <TableHeader>
              <TableColumn isRowHeader>Project</TableColumn>
              <TableColumn>Client</TableColumn>
              <TableColumn>Priority</TableColumn>
              <TableColumn>Progress</TableColumn>
              <TableColumn>Risk</TableColumn>
              <TableColumn>Budget</TableColumn>
              <TableColumn>Deadline</TableColumn>
              <TableColumn>Actions</TableColumn>
            </TableHeader>
            <TableBody>
              {filteredProjects.map((proj) => (
                <TableRow key={proj.id}>
                  <TableCell>
                    <button
                      type="button"
                      onClick={() => handleView(proj.id)}
                      className="cursor-pointer text-start text-body-medium text-text-primary hover:text-accent-600"
                    >
                      {proj.name}
                    </button>
                  </TableCell>
                  <TableCell>{proj.clientName || '—'}</TableCell>
                  <TableCell>
                    <Chip variant="caption" color={getPriorityChipColor(proj.priority)}>
                      {proj.priority}
                    </Chip>
                  </TableCell>
                  <TableCell>
                    <div className="w-28">
                      <ProgressBar aria-label={`${proj.name} progress`} value={proj.progress} />
                    </div>
                  </TableCell>
                  <TableCell>
                    <Chip variant="caption" color={getRiskChipColor(proj.riskLevel)}>
                      {proj.riskLevel} ({proj.riskScore}%)
                    </Chip>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatCurrency(proj.budget, preferences?.currency)}
                  </TableCell>
                  <TableCell>{formatDate(proj.deadline)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="small"
                        iconOnly
                        leadingIcon={RiEyeLine}
                        aria-label="View project"
                        onClick={() => handleView(proj.id)}
                      />
                      {canManage && (
                        <>
                          <Button
                            variant="secondary"
                            size="small"
                            iconOnly
                            leadingIcon={RiEditLine}
                            aria-label="Edit project"
                            onClick={() => openEdit(proj)}
                          />
                          <Button
                            variant="secondary"
                            size="small"
                            iconOnly
                            leadingIcon={RiDeleteBinLine}
                            aria-label="Delete project"
                            onClick={() => setDeleteTarget(proj)}
                          />
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal isOpen={modalOpen} onOpenChange={setModalOpen} size="lg">
        {({ close }) => (
          <>
            <ModalHeader
              title={editingProject ? 'Edit Project' : 'Create Project'}
              description="Define scope, budget, target deadline, and assigned contributors."
            />
            <ModalBody>
              <form
                id="project-form"
                onSubmit={(e) => handleSave(e, close)}
                className="flex flex-col gap-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Project name"
                    placeholder="DeadlineIQ Core Upgrade"
                    value={formData.name}
                    onChange={(val) => setFormData((prev) => ({ ...prev, name: val }))}
                    isRequired
                  />
                  <Input
                    label="Client name"
                    placeholder="Nexus Corp"
                    value={formData.clientName}
                    onChange={(val) => setFormData((prev) => ({ ...prev, clientName: val }))}
                  />
                </div>

                <Textarea
                  label="Description"
                  placeholder="Outline key milestones and deliverables..."
                  value={formData.description}
                  onChange={(val) => setFormData((prev) => ({ ...prev, description: val }))}
                  rows={3}
                />

                <div className="grid gap-4 sm:grid-cols-3">
                  <NumberField
                    label="Budget"
                    value={formData.budget}
                    onChange={(val) => setFormData((prev) => ({ ...prev, budget: val }))}
                    minValue={0}
                    formatOptions={{ style: 'currency', currency: preferences?.currency || 'USD' }}
                  />
                  <Select
                    label="Priority"
                    selectedKey={formData.priority}
                    onSelectionChange={(key) => setFormData((prev) => ({ ...prev, priority: String(key) }))}
                    className="w-full gap-1.5"
                    triggerClassName="w-full"
                    popoverClassName="w-(--trigger-width)"
                  >
                    <SelectItem id="Low" textValue="Low">Low</SelectItem>
                    <SelectItem id="Medium" textValue="Medium">Medium</SelectItem>
                    <SelectItem id="High" textValue="High">High</SelectItem>
                  </Select>
                  <Select
                    label="Status"
                    selectedKey={formData.status}
                    onSelectionChange={(key) => setFormData((prev) => ({ ...prev, status: String(key) }))}
                    className="w-full gap-1.5"
                    triggerClassName="w-full"
                    popoverClassName="w-(--trigger-width)"
                  >
                    <SelectItem id="Active" textValue="Active">Active</SelectItem>
                    <SelectItem id="Completed" textValue="Completed">Completed</SelectItem>
                  </Select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Start date"
                    type="date"
                    value={formData.startDate}
                    onChange={(val) => setFormData((prev) => ({ ...prev, startDate: val }))}
                    isRequired
                  />
                  <Input
                    label="Deadline"
                    type="date"
                    value={formData.deadline}
                    onChange={(val) => setFormData((prev) => ({ ...prev, deadline: val }))}
                    isRequired
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <p className="text-body-2-medium text-text-primary">Assign team members</p>
                  <div className="grid max-h-40 gap-2 overflow-y-auto rounded-2xl border border-separator-border bg-background-secondary-default p-3 sm:grid-cols-2">
                    {users.map((u) => (
                      <Checkbox
                        key={u.id}
                        isSelected={formData.teamMembers.includes(u.id)}
                        onChange={(checked) => toggleMember(u.id, checked)}
                      >
                        <span className="truncate">{u.name}</span>
                      </Checkbox>
                    ))}
                  </div>
                </div>
              </form>
            </ModalBody>
            <ModalFooter>
              <Button variant="secondary" onClick={close}>Cancel</Button>
              <Button type="submit" form="project-form" disabled={saving}>
                {saving ? 'Saving...' : editingProject ? 'Save changes' : 'Create project'}
              </Button>
            </ModalFooter>
          </>
        )}
      </Modal>

      {/* Delete Confirmation AlertDialog */}
      <AlertDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete project?"
        description={`This will permanently remove "${deleteTarget?.name || ''}" and its associated task mappings.`}
        confirmLabel="Delete project"
        cancelLabel="Cancel"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
