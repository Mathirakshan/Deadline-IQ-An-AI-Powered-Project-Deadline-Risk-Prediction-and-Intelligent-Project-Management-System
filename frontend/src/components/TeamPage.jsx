import React, { useState, useMemo } from 'react';
import {
  RiAddLine,
  RiBriefcaseLine,
  RiDeleteBinLine,
  RiEditLine,
  RiMailLine,
  RiPhoneLine,
} from '@remixicon/react';
import { Avatar } from '@/components/base/avatar/avatar';
import { Chip } from '@/components/base/badges/chip';
import { Counter } from '@/components/base/badges/counter';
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
import { SearchField } from '@/components/base/search-field/search-field';
import { Select, SelectItem } from '@/components/base/select/select';
import { toast } from '@/components/base/toast/toast';
import { useApp } from '@/context/AppContext';
import { getInitials } from '@/utils/formatters';

export default function TeamPage() {
  const { users, currentUser, tasks, progressLogs, projects, addUser, updateUser, deleteUser } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');

  const [selectedMember, setSelectedMember] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Team Member',
    department: 'Software Engineering',
    phone: '',
    skills: '',
    status: 'Active',
  });

  const canManage = currentUser?.role === 'Admin' || currentUser?.role === 'Project Manager';

  const enrichedUsers = useMemo(() => {
    return users.map((u) => {
      const userTasks = tasks.filter((t) => t.assignedDeveloperId === u.id);
      const completed = userTasks.filter((t) => t.status === 'Completed').length;
      const active = userTasks.length - completed;
      const userLogs = progressLogs.filter((l) => l.developerId === u.id);
      const hours = userLogs.reduce((sum, l) => sum + (Number(l.hoursWorked) || 0), 0);
      const memberProjects = projects.filter((p) => (p.teamMembers || []).includes(u.id));
      const workload = Math.min(100, active * 20);
      return {
        ...u,
        totalTasks: userTasks.length,
        completedTasks: completed,
        activeTasks: active,
        hoursLogged: hours,
        projectCount: memberProjects.length,
        workload,
        skillsList: Array.isArray(u.skills)
          ? u.skills
          : typeof u.skills === 'string' && u.skills.trim()
            ? u.skills.split(',').map((s) => s.trim()).filter(Boolean)
            : [],
      };
    });
  }, [users, tasks, progressLogs, projects]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedUsers.filter((u) => {
      if (roleFilter !== 'All' && u.role !== roleFilter) return false;
      if (q) {
        const hay = `${u.name} ${u.email} ${u.department || ''} ${u.skillsList.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedUsers, searchQuery, roleFilter]);

  const openCreate = () => {
    setEditingMember(null);
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'Team Member',
      department: 'Software Engineering',
      phone: '',
      skills: '',
      status: 'Active',
    });
    setModalOpen(true);
  };

  const openEdit = (member) => {
    setEditingMember(member);
    setFormData({
      name: member.name || '',
      email: member.email || '',
      password: '',
      role: member.role || 'Team Member',
      department: member.department || '',
      phone: member.phone || '',
      skills: member.skillsList.join(', '),
      status: member.status || 'Active',
    });
    setSelectedMember(null);
    setModalOpen(true);
  };

  const handleSave = async (e, close) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error('Name and email are required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...formData,
        skills: formData.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (editingMember) {
        await updateUser(editingMember.id, payload);
        toast.success('Member updated', { description: payload.name });
      } else {
        await addUser({
          ...payload,
          password: payload.password || 'Welcome@123',
        });
        toast.success('Member added', { description: payload.name });
      }
      close();
    } catch {
      toast.error('Failed to save member');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteUser(deleteTarget.id);
    toast.success('Member removed', { description: deleteTarget.name });
    setDeleteTarget(null);
    setSelectedMember(null);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-xs">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <SearchField
            aria-label="Search team members"
            placeholder="Search name, role, or skill..."
            value={searchQuery}
            onChange={setSearchQuery}
            className="w-full sm:w-80"
          />
          <Select
            aria-label="Filter by role"
            selectedKey={roleFilter}
            onSelectionChange={(key) => setRoleFilter(String(key))}
          >
            <SelectItem id="All" textValue="All roles">All roles</SelectItem>
            <SelectItem id="Admin" textValue="Admin">Admin</SelectItem>
            <SelectItem id="Project Manager" textValue="Project Manager">Project Manager</SelectItem>
            <SelectItem id="Team Member" textValue="Team Member">Team Member</SelectItem>
          </Select>
          <div className="flex items-center gap-1.5 text-body-2-medium text-text-secondary">
            <span>Members</span>
            <Counter color="neutral">{filteredUsers.length}</Counter>
          </div>
        </div>
        {canManage && (
          <Button leadingIcon={RiAddLine} onClick={openCreate}>
            Add Member
          </Button>
        )}
      </div>

      {/* Team Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredUsers.map((member) => (
          <div
            key={member.id}
            onClick={() => setSelectedMember(member)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && setSelectedMember(member)}
            className="flex cursor-pointer flex-col gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5 shadow-xs transition-colors duration-150 hover:border-border-button-hover hover:bg-background-primary-hover outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar
                  size="lg"
                  color={member.role === 'Admin' ? 'pink' : member.role === 'Project Manager' ? 'blue' : 'lime'}
                  src={member.avatar}
                  alt={member.name}
                  initials={getInitials(member.name)}
                />
                <div className="min-w-0">
                  <p className="truncate text-headline-semibold text-text-primary">{member.name}</p>
                  <p className="truncate text-caption-1-regular text-text-tertiary">
                    {member.department || 'Product Team'}
                  </p>
                </div>
              </div>
              <Chip
                variant="caption"
                color={
                  member.role === 'Admin'
                    ? 'rose'
                    : member.role === 'Project Manager'
                      ? 'blue'
                      : 'lime'
                }
              >
                {member.role}
              </Chip>
            </div>

            <Meter
              label="Active workload"
              value={member.workload}
              valueLabel={`${member.activeTasks} open task(s)`}
              tone={member.workload >= 80 ? 'error' : member.workload >= 60 ? 'warning' : 'default'}
            />

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-background-secondary-default p-2.5 text-center">
                <p className="text-body-medium text-text-primary tabular-nums">{member.projectCount}</p>
                <p className="text-caption-2-regular text-text-tertiary">Projects</p>
              </div>
              <div className="rounded-2xl bg-background-secondary-default p-2.5 text-center">
                <p className="text-body-medium text-text-primary tabular-nums">{member.completedTasks}</p>
                <p className="text-caption-2-regular text-text-tertiary">Done</p>
              </div>
              <div className="rounded-2xl bg-background-secondary-default p-2.5 text-center">
                <p className="text-body-medium text-text-primary tabular-nums">{member.hoursLogged}h</p>
                <p className="text-caption-2-regular text-text-tertiary">Logged</p>
              </div>
            </div>

            {member.skillsList.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {member.skillsList.slice(0, 4).map((skill) => (
                  <Chip key={skill} variant="caption" color="soft">
                    {skill}
                  </Chip>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Contributor Profile Drawer */}
      <Drawer
        isOpen={Boolean(selectedMember)}
        onOpenChange={(open) => !open && setSelectedMember(null)}
        placement="end"
        size="md"
      >
        {({ close }) =>
          selectedMember ? (
            <>
              <DrawerHeader title={selectedMember.name} description={selectedMember.role} />
              <DrawerBody>
                <div className="flex flex-col gap-5">
                  <div className="flex items-center gap-3.5">
                    <Avatar
                      size="lg"
                      color="blue"
                      src={selectedMember.avatar}
                      alt={selectedMember.name}
                      initials={getInitials(selectedMember.name)}
                      className="size-14"
                    />
                    <div>
                      <p className="text-headline-semibold text-text-primary">{selectedMember.name}</p>
                      <p className="text-body-2-regular text-text-secondary">
                        {selectedMember.department || 'Product Team'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5 rounded-2xl bg-background-secondary-default p-4">
                    <div className="flex items-center gap-2 text-body-2-regular text-text-secondary">
                      <RiMailLine className="size-4 text-foreground-icon-tertiary" aria-hidden />
                      <span>{selectedMember.email}</span>
                    </div>
                    {selectedMember.phone && (
                      <div className="flex items-center gap-2 text-body-2-regular text-text-secondary">
                        <RiPhoneLine className="size-4 text-foreground-icon-tertiary" aria-hidden />
                        <span>{selectedMember.phone}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-body-2-regular text-text-secondary">
                      <RiBriefcaseLine className="size-4 text-foreground-icon-tertiary" aria-hidden />
                      <span>Status: {selectedMember.status || 'Active'}</span>
                    </div>
                  </div>

                  <Meter
                    label="Capacity load"
                    value={selectedMember.workload}
                    valueLabel={`${selectedMember.workload}%`}
                    tone={selectedMember.workload >= 80 ? 'error' : selectedMember.workload >= 60 ? 'warning' : 'default'}
                  />

                  <div className="flex flex-col gap-2">
                    <p className="text-body-2-medium text-text-primary">Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedMember.skillsList.length > 0 ? (
                        selectedMember.skillsList.map((skill) => (
                          <Chip key={skill} variant="caption" color="blue">{skill}</Chip>
                        ))
                      ) : (
                        <span className="text-body-2-regular text-text-tertiary">No skills listed yet.</span>
                      )}
                    </div>
                  </div>
                </div>
              </DrawerBody>
              <DrawerFooter>
                {canManage && selectedMember.id !== currentUser?.id && (
                  <Button variant="danger" onClick={() => setDeleteTarget(selectedMember)}>
                    Remove
                  </Button>
                )}
                <Button variant="secondary" onClick={close}>Close</Button>
                {canManage && (
                  <Button leadingIcon={RiEditLine} onClick={() => openEdit(selectedMember)}>
                    Edit
                  </Button>
                )}
              </DrawerFooter>
            </>
          ) : null
        }
      </Drawer>

      {/* Add / Edit Member Modal */}
      <Modal isOpen={modalOpen} onOpenChange={setModalOpen} size="md">
        {({ close }) => (
          <>
            <ModalHeader
              title={editingMember ? 'Edit Member' : 'Add Team Member'}
              description="Manage contributor profile, role permissions, and skill tags."
            />
            <ModalBody>
              <form id="member-form" onSubmit={(e) => handleSave(e, close)} className="flex flex-col gap-4">
                <Input
                  label="Full name"
                  value={formData.name}
                  onChange={(val) => setFormData((prev) => ({ ...prev, name: val }))}
                  isRequired
                />
                <Input
                  label="Email address"
                  type="email"
                  value={formData.email}
                  onChange={(val) => setFormData((prev) => ({ ...prev, email: val }))}
                  isRequired
                />
                {!editingMember && (
                  <Input
                    label="Temporary password"
                    type="password"
                    placeholder="Minimum 8 characters"
                    value={formData.password}
                    onChange={(val) => setFormData((prev) => ({ ...prev, password: val }))}
                  />
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    label="Role"
                    selectedKey={formData.role}
                    onSelectionChange={(key) => setFormData((prev) => ({ ...prev, role: String(key) }))}
                    className="w-full gap-1.5"
                    triggerClassName="w-full"
                    popoverClassName="w-(--trigger-width)"
                  >
                    <SelectItem id="Team Member" textValue="Team Member">Team Member</SelectItem>
                    <SelectItem id="Project Manager" textValue="Project Manager">Project Manager</SelectItem>
                    <SelectItem id="Admin" textValue="Admin">Admin</SelectItem>
                  </Select>
                  <Input
                    label="Department"
                    value={formData.department}
                    onChange={(val) => setFormData((prev) => ({ ...prev, department: val }))}
                  />
                </div>
                <Input
                  label="Phone"
                  value={formData.phone}
                  onChange={(val) => setFormData((prev) => ({ ...prev, phone: val }))}
                />
                <Input
                  label="Skills (comma-separated)"
                  placeholder="React, Node.js, TiDB, Design Systems"
                  value={formData.skills}
                  onChange={(val) => setFormData((prev) => ({ ...prev, skills: val }))}
                />
              </form>
            </ModalBody>
            <ModalFooter>
              <Button variant="secondary" onClick={close}>Cancel</Button>
              <Button type="submit" form="member-form" disabled={saving}>
                {saving ? 'Saving...' : editingMember ? 'Save changes' : 'Add member'}
              </Button>
            </ModalFooter>
          </>
        )}
      </Modal>

      <AlertDialog
        isOpen={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Remove team member?"
        description={`Remove "${deleteTarget?.name || ''}" from DeadlineIQ workspace?`}
        confirmLabel="Remove"
        cancelLabel="Cancel"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
