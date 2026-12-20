import React, { useState, useMemo, useCallback } from 'react';
import {
  RiAddLine,
  RiCalendarLine,
  RiDeleteBinLine,
  RiEditLine,
  RiTimeLine,
} from '@remixicon/react';
import { Avatar } from '@/components/base/avatar/avatar';
import { Chip } from '@/components/base/badges/chip';
import { Counter } from '@/components/base/badges/counter';
import { StatusDot } from '@/components/base/badges/status-dot';
import { Button } from '@/components/base/buttons/button';
import { Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components/base/drawer/drawer';
import { Input } from '@/components/base/input/input';
import { Meter } from '@/components/base/meter/meter';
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
import { Select, SelectItem } from '@/components/base/select/select';
import { Slider } from '@/components/base/slider/slider';
import { Textarea } from '@/components/base/textarea/textarea';
import { toast } from '@/components/base/toast/toast';
import { useApp } from '@/context/AppContext';
import { cx } from '@/utils/cx';
import { formatDate, getInitials, getPriorityChipColor } from '@/utils/formatters';

const COLUMNS = [
  { id: 'Todo', label: 'To Do', dot: 'indigo' },
  { id: 'In Progress', label: 'In Progress', dot: 'yellow' },
  { id: 'Testing', label: 'Testing', dot: 'yellow' },
  { id: 'Completed', label: 'Completed', dot: 'green' },
];

export default function TaskBoard() {
  const { projects, tasks, users, addTask, updateTask, deleteTask } = useApp();
  const activeProjects = useMemo(() => projects.filter((p) => !p.isArchived), [projects]);

  const [selectedProjectId, setSelectedProjectId] = useState(
    () => (activeProjects.length > 0 ? activeProjects[0].id : ''),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [dragOverCol, setDragOverCol] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [drawerTask, setDrawerTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    assignedDeveloperId: '',
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    priority: 'Medium',
    status: 'Todo',
    estimatedHours: 8,
    actualHours: 0,
    completionPercent: 0,
  });

  const projectTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (selectedProjectId && t.projectId !== selectedProjectId) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (q) {
        const hay = `${t.title} ${t.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, selectedProjectId, searchQuery, priorityFilter]);

  const columnsData = useMemo(
    () =>
      COLUMNS.reduce((acc, col) => {
        acc[col.id] = projectTasks.filter((t) => t.status === col.id);
        return acc;
      }, {}),
    [projectTasks],
  );

  const handleDragStart = useCallback((e, taskId) => {
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleDragOver = useCallback((e, colId) => {
    e.preventDefault();
    setDragOverCol(colId);
  }, []);

  const handleDrop = useCallback(
    async (e, targetStatus) => {
      e.preventDefault();
      setDragOverCol(null);
      const taskId = e.dataTransfer.getData('text/plain');
      if (!taskId) return;
      const existing = tasks.find((t) => t.id === taskId);
      if (!existing || existing.status === targetStatus) return;
      await updateTask(taskId, {
        status: targetStatus,
        completionPercent: targetStatus === 'Completed' ? 100 : existing.completionPercent,
      });
      toast.success(`Moved to ${targetStatus}`, { description: existing.title });
    },
    [tasks, updateTask],
  );

  const openCreateModal = (columnStatus = 'Todo') => {
    setEditingTask(null);
    setFormData({
      title: '',
      description: '',
      assignedDeveloperId: users[0]?.id || '',
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
      priority: 'Medium',
      status: columnStatus,
      estimatedHours: 8,
      actualHours: 0,
      completionPercent: columnStatus === 'Completed' ? 100 : 0,
    });
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setFormData({
      title: task.title || '',
      description: task.description || '',
      assignedDeveloperId: task.assignedDeveloperId || users[0]?.id || '',
      dueDate: task.dueDate || new Date().toISOString().split('T')[0],
      priority: task.priority || 'Medium',
      status: task.status || 'Todo',
      estimatedHours: Number(task.estimatedHours) || 0,
      actualHours: Number(task.actualHours) || 0,
      completionPercent: Number(task.completionPercent) || 0,
    });
    setDrawerTask(null);
    setModalOpen(true);
  };

  const handleSave = async (e, close) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error('Task title is required');
      return;
    }
    if (!selectedProjectId && !editingTask) {
      toast.error('Please select a project first');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...formData,
        projectId: editingTask ? editingTask.projectId : selectedProjectId,
        estimatedHours: Number(formData.estimatedHours) || 0,
        actualHours: Number(formData.actualHours) || 0,
        completionPercent: Number(formData.completionPercent) || 0,
      };
      if (editingTask) {
        await updateTask(editingTask.id, payload);
        toast.success('Task updated', { description: payload.title });
      } else {
        await addTask(payload);
        toast.success('Task created', { description: payload.title });
      }
      close();
    } catch {
      toast.error('Failed to save task');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteTask(deleteTarget.id);
    toast.success('Task deleted', { description: deleteTarget.title });
    setDeleteTarget(null);
    setDrawerTask(null);
  };

  const activeDrawerTask = drawerTask ? tasks.find((t) => t.id === drawerTask.id) || drawerTask : null;

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-xs">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <Select
            aria-label="Select project board"
            selectedKey={selectedProjectId}
            onSelectionChange={(key) => setSelectedProjectId(String(key))}
            triggerClassName="min-w-[220px]"
          >
            {activeProjects.map((p) => (
              <SelectItem key={p.id} id={p.id} textValue={p.name}>
                {p.name}
              </SelectItem>
            ))}
          </Select>

          <SearchField
            aria-label="Search tasks"
            placeholder="Filter tasks..."
            value={searchQuery}
            onChange={setSearchQuery}
            className="w-full sm:w-56"
          />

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
        </div>

        <Button leadingIcon={RiAddLine} onClick={() => openCreateModal('Todo')}>
          New Task
        </Button>
      </div>

      {/* Kanban Columns */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const items = columnsData[col.id] || [];
          const isOver = dragOverCol === col.id;
          return (
            <section
              key={col.id}
              onDragOver={(e) => handleDragOver(e, col.id)}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => handleDrop(e, col.id)}
              className={cx(
                'flex min-h-[380px] flex-col gap-3 rounded-2-5xl border p-3.5 transition-colors duration-150',
                isOver
                  ? 'border-border-focus-ring bg-accent-50/40'
                  : 'border-separator-border bg-background-secondary-default',
              )}
            >
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <StatusDot color={col.dot} />
                  <h3 className="text-body-medium text-text-primary">{col.label}</h3>
                  <Counter color="neutral">{items.length}</Counter>
                </div>
                <Button
                  variant="secondary"
                  size="xs"
                  iconOnly
                  leadingIcon={RiAddLine}
                  aria-label={`Add task to ${col.label}`}
                  onClick={() => openCreateModal(col.id)}
                />
              </div>

              <div className="flex flex-1 flex-col gap-2.5">
                {items.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-separator-border px-3 py-8 text-center text-caption-1-regular text-text-tertiary">
                    Drop a task here
                  </div>
                ) : (
                  items.map((task) => {
                    const assignee = users.find((u) => u.id === task.assignedDeveloperId);
                    const pct = Number(task.completionPercent) || (task.status === 'Completed' ? 100 : 0);
                    return (
                      <article
                        key={task.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task.id)}
                        onClick={() => setDrawerTask(task)}
                        className="group flex cursor-pointer flex-col gap-3 rounded-2xl border border-border-button-default bg-background-primary-default p-3.5 shadow-2xs transition-colors duration-150 hover:border-border-button-hover active:bg-background-primary-active"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Chip variant="caption" color={getPriorityChipColor(task.priority)}>
                            {task.priority}
                          </Chip>
                          <div className="flex items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                            <Button
                              variant="secondary"
                              size="xs"
                              iconOnly
                              leadingIcon={RiEditLine}
                              aria-label="Edit task"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditModal(task);
                              }}
                            />
                            <Button
                              variant="secondary"
                              size="xs"
                              iconOnly
                              leadingIcon={RiDeleteBinLine}
                              aria-label="Delete task"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget(task);
                              }}
                            />
                          </div>
                        </div>

                        <div>
                          <h4 className="text-body-medium text-text-primary">{task.title}</h4>
                          {task.description && (
                            <p className="mt-1 line-clamp-2 text-caption-1-regular text-text-secondary">
                              {task.description}
                            </p>
                          )}
                        </div>

                        <ProgressBar aria-label={`${task.title} completion`} value={pct} />

                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <div className="flex items-center gap-1.5 text-caption-1-regular text-text-tertiary">
                            <RiCalendarLine className="size-3.5" aria-hidden />
                            <span>{formatDate(task.dueDate)}</span>
                          </div>
                          {assignee && (
                            <Avatar
                              size="xs"
                              color="blue"
                              src={assignee.avatar}
                              alt={assignee.name}
                              initials={getInitials(assignee.name)}
                              title={assignee.name}
                            />
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Slide-out Task Detail Drawer (new BoardUI feature!) */}
      <Drawer
        isOpen={Boolean(activeDrawerTask)}
        onOpenChange={(open) => !open && setDrawerTask(null)}
        placement="end"
        size="md"
      >
        {({ close }) =>
          activeDrawerTask ? (
            <>
              <DrawerHeader
                title={activeDrawerTask.title}
                description={`Due ${formatDate(activeDrawerTask.dueDate)}`}
              />
              <DrawerBody>
                <div className="flex flex-col gap-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip variant="caption" color={getPriorityChipColor(activeDrawerTask.priority)}>
                      {activeDrawerTask.priority} priority
                    </Chip>
                    <Chip variant="caption" color={activeDrawerTask.status === 'Completed' ? 'lime' : 'blue'}>
                      {activeDrawerTask.status}
                    </Chip>
                  </div>

                  <p className="rounded-2xl bg-background-secondary-default p-3.5 text-body-2-regular text-text-secondary">
                    {activeDrawerTask.description || 'No description added yet.'}
                  </p>

                  <Select
                    label="Move status"
                    selectedKey={activeDrawerTask.status}
                    onSelectionChange={async (key) => {
                      const next = String(key);
                      await updateTask(activeDrawerTask.id, {
                        status: next,
                        completionPercent: next === 'Completed' ? 100 : activeDrawerTask.completionPercent,
                      });
                      toast.success(`Status set to ${next}`);
                    }}
                    className="w-full gap-1.5"
                    triggerClassName="w-full"
                    popoverClassName="w-(--trigger-width)"
                  >
                    {COLUMNS.map((c) => (
                      <SelectItem key={c.id} id={c.id} textValue={c.label}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </Select>

                  <div className="flex flex-col gap-3 rounded-2xl border border-separator-border p-4">
                    <Meter
                      label="Completion progress"
                      value={Number(activeDrawerTask.completionPercent) || 0}
                      valueLabel={`${activeDrawerTask.completionPercent || 0}%`}
                    />
                    <div className="flex items-center justify-between text-body-2-regular text-text-secondary">
                      <span className="inline-flex items-center gap-1.5">
                        <RiTimeLine className="size-4 text-foreground-icon-tertiary" aria-hidden />
                        Logged / Estimated
                      </span>
                      <span className="text-body-2-medium text-text-primary tabular-nums">
                        {activeDrawerTask.actualHours || 0}h / {activeDrawerTask.estimatedHours || 0}h
                      </span>
                    </div>
                  </div>

                  {(() => {
                    const dev = users.find((u) => u.id === activeDrawerTask.assignedDeveloperId);
                    return (
                      <div className="flex items-center justify-between rounded-2xl bg-background-secondary-default p-3.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            size="md"
                            color="blue"
                            src={dev?.avatar}
                            alt={dev?.name}
                            initials={getInitials(dev?.name || 'U')}
                          />
                          <div>
                            <p className="text-body-2-medium text-text-primary">{dev?.name || 'Unassigned'}</p>
                            <p className="text-caption-1-regular text-text-tertiary">{dev?.role || 'Contributor'}</p>
                          </div>
                        </div>
                        <Chip variant="caption" color="soft">Assignee</Chip>
                      </div>
                    );
                  })()}
                </div>
              </DrawerBody>
              <DrawerFooter>
                <Button variant="danger" onClick={() => setDeleteTarget(activeDrawerTask)}>
                  Delete
                </Button>
                <Button variant="secondary" onClick={close}>Close</Button>
                <Button onClick={() => openEditModal(activeDrawerTask)}>Edit Task</Button>
              </DrawerFooter>
            </>
          ) : null
        }
      </Drawer>

      {/* Create / Edit Task Modal */}
      <Modal isOpen={modalOpen} onOpenChange={setModalOpen} size="md">
        {({ close }) => (
          <>
            <ModalHeader
              title={editingTask ? 'Edit Task' : 'Create Task'}
              description="Assign ownership, estimate effort, and track delivery status."
            />
            <ModalBody>
              <form id="task-form" onSubmit={(e) => handleSave(e, close)} className="flex flex-col gap-4">
                <Input
                  label="Task title"
                  placeholder="Build TiDB TLS connection pool"
                  value={formData.title}
                  onChange={(val) => setFormData((prev) => ({ ...prev, title: val }))}
                  isRequired
                />
                <Textarea
                  label="Description"
                  placeholder="Add acceptance criteria or technical notes..."
                  value={formData.description}
                  onChange={(val) => setFormData((prev) => ({ ...prev, description: val }))}
                  rows={3}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    label="Assignee"
                    selectedKey={formData.assignedDeveloperId}
                    onSelectionChange={(key) => setFormData((prev) => ({ ...prev, assignedDeveloperId: String(key) }))}
                    className="w-full gap-1.5"
                    triggerClassName="w-full"
                    popoverClassName="w-(--trigger-width)"
                  >
                    {users.map((u) => (
                      <SelectItem key={u.id} id={u.id} textValue={u.name}>
                        {u.name}
                      </SelectItem>
                    ))}
                  </Select>
                  <Input
                    label="Due date"
                    type="date"
                    value={formData.dueDate}
                    onChange={(val) => setFormData((prev) => ({ ...prev, dueDate: val }))}
                    isRequired
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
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
                    {COLUMNS.map((c) => (
                      <SelectItem key={c.id} id={c.id} textValue={c.label}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </Select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <NumberField
                    label="Estimated hours"
                    value={formData.estimatedHours}
                    onChange={(val) => setFormData((prev) => ({ ...prev, estimatedHours: val }))}
                    minValue={0}
                  />
                  <NumberField
                    label="Actual hours"
                    value={formData.actualHours}
                    onChange={(val) => setFormData((prev) => ({ ...prev, actualHours: val }))}
                    minValue={0}
                  />
                </div>
                <Slider
                  label="Completion percent"
                  value={formData.completionPercent}
                  onChange={(val) => setFormData((prev) => ({ ...prev, completionPercent: Number(val) }))}
                  minValue={0}
                  maxValue={100}
                  step={5}
                />
              </form>
            </ModalBody>
            <ModalFooter>
              <Button variant="secondary" onClick={close}>Cancel</Button>
              <Button type="submit" form="task-form" disabled={saving}>
                {saving ? 'Saving...' : editingTask ? 'Save changes' : 'Create task'}
              </Button>
            </ModalFooter>
          </>
        )}
      </Modal>

      <AlertDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete task?"
        description={`Remove "${deleteTarget?.title || ''}" permanently from this project board?`}
        confirmLabel="Delete task"
        cancelLabel="Cancel"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
