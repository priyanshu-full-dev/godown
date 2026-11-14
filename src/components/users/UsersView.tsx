'use client';

import React, { useState, useMemo } from 'react';
import { 
  UserCog, 
  Plus, 
  Search, 
  Phone, 
  Shield, 
  ShieldCheck, 
  ShieldAlert, 
  Edit3, 
  Trash2, 
  X, 
  AlertCircle, 
  CheckCircle2, 
  Eye, 
  EyeOff, 
  Building2,
  Lock,
  User as UserIcon,
  Check
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export interface UserItem {
  id: string;
  name: string;
  phone: string;
  role: 'admin' | 'manager' | 'staff';
  branch: string;
  isActive: boolean;
  allowedMenus?: string[];
  createdAt?: string;
  updatedAt?: string;
}

interface UsersViewProps {
  initialUsers: UserItem[];
}

export const MENU_DEFINITIONS = [
  { id: 'billing', label: 'Billing & Challan', desc: 'Create, search and print delivery challans' },
  { id: 'parties', label: 'Parties', desc: 'Customer, dealer & transport directory' },
  { id: 'sales-persons', label: 'Sales Persons', desc: 'Sales representatives selectable on Challans' },
  { id: 'products', label: 'Products', desc: 'Warehouse catalog, categories and inventory' },
  { id: 'attendance', label: 'Attendance', desc: 'Employee attendance, shifts and roster' },
  { id: 'users', label: 'Users & Logins', desc: 'Create and manage user login accounts' },
];

export default function UsersView({ initialUsers }: UsersViewProps) {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserItem[]>(initialUsers);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<'all' | 'admin' | 'manager' | 'staff'>('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState<'admin' | 'manager' | 'staff'>('staff');
  const [formBranch, setFormBranch] = useState('Delhi');
  const [formIsActive, setFormIsActive] = useState(true);
  const [formAllowedMenus, setFormAllowedMenus] = useState<string[]>(['billing', 'parties', 'products']);
  const [showPassword, setShowPassword] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  const handleOpenCreateModal = () => {
    setEditingUser(null);
    setFormName('');
    setFormPhone('');
    setFormPassword('');
    setFormRole('staff');
    setFormBranch('Delhi');
    setFormIsActive(true);
    setFormAllowedMenus(['billing', 'parties', 'products']);
    setShowPassword(false);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (u: UserItem) => {
    setEditingUser(u);
    setFormName(u.name);
    setFormPhone(u.phone);
    setFormPassword(''); // blank means don't change
    setFormRole(u.role);
    setFormBranch(u.branch || 'Delhi');
    setFormIsActive(u.isActive !== false);
    setFormAllowedMenus(
      Array.isArray(u.allowedMenus) && u.allowedMenus.length > 0
        ? u.allowedMenus
        : (u.role === 'admin' ? MENU_DEFINITIONS.map(m => m.id) : ['billing', 'parties', 'products'])
    );
    setShowPassword(false);
    setFormError(null);
    setIsModalOpen(true);
  };

  // Change role and auto-suggest menus
  const handleRoleChange = (role: 'admin' | 'manager' | 'staff') => {
    setFormRole(role);
    if (role === 'admin') {
      setFormAllowedMenus(MENU_DEFINITIONS.map(m => m.id));
    } else if (role === 'manager') {
      setFormAllowedMenus(['billing', 'parties', 'products', 'attendance']);
    } else {
      setFormAllowedMenus(['billing', 'parties', 'products']);
    }
  };

  const toggleMenuPermission = (menuId: string) => {
    setFormAllowedMenus(prev => {
      if (prev.includes(menuId)) {
        if (prev.length <= 1) {
          alert('User must have access to at least 1 menu.');
          return prev;
        }
        return prev.filter(m => m !== menuId);
      }
      return [...prev, menuId];
    });
  };

  const handleSubmitUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formName.trim()) {
      setFormError('Full name is required.');
      return;
    }

    const cleanPhone = formPhone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (!editingUser && (!formPassword || formPassword.length < 4)) {
      setFormError('Password must be at least 4 characters long.');
      return;
    }

    if (formAllowedMenus.length === 0) {
      setFormError('Please select at least one menu for the user.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: Record<string, unknown> = {
        name: formName.trim(),
        phone: cleanPhone,
        role: formRole,
        branch: formBranch.trim() || 'Delhi',
        isActive: formIsActive,
        allowedMenus: formAllowedMenus
      };

      if (formPassword.trim()) {
        payload.password = formPassword.trim();
      }

      if (editingUser) {
        // UPDATE
        const res = await fetch(`/api/users/${editingUser.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to update user');
        }

        setUsers(prev => prev.map(u => u.id === editingUser.id ? data.data : u));
        showToast(`User "${payload.name}" updated successfully`);
      } else {
        // CREATE
        const res = await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to create user');
        }

        setUsers(prev => [data.data, ...prev]);
        showToast(`New user "${payload.name}" created successfully`);
      }

      setIsModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error saving user';
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteUser = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete user "${name}"? This action cannot be undone.`)) {
      return;
    }

    setDeletingId(id);
    try {
      const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.success) {
        setUsers(prev => prev.filter(u => u.id !== id));
        showToast(`User "${name}" deleted`);
      } else {
        alert(data.error || 'Failed to delete user');
      }
    } catch (err) {
      console.error('Delete error:', err);
    } finally {
      setDeletingId(null);
    }
  };

  // Filtered list
  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchesRole = selectedRoleFilter === 'all' || u.role === selectedRoleFilter;
      const lower = searchTerm.toLowerCase();
      const matchesSearch = !searchTerm.trim() || 
        u.name.toLowerCase().includes(lower) ||
        u.phone.includes(searchTerm) ||
        u.branch.toLowerCase().includes(lower);
      return matchesRole && matchesSearch;
    });
  }, [users, searchTerm, selectedRoleFilter]);

  // Counts
  const totalCount = users.length;
  const adminCount = users.filter(u => u.role === 'admin').length;
  const managerCount = users.filter(u => u.role === 'manager').length;
  const staffCount = users.filter(u => u.role === 'staff').length;

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[0.68rem] font-bold bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30">
            <ShieldCheck size={11} />
            <span>Admin</span>
          </span>
        );
      case 'manager':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[0.68rem] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
            <ShieldAlert size={11} />
            <span>Manager</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[0.68rem] font-bold bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30">
            <Shield size={11} />
            <span>Staff</span>
          </span>
        );
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto pb-12">
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 size={16} />
          <span>{successToast}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
            <UserCog size={24} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              Users & Logins
            </h1>
            <p className="text-xs text-text-muted mt-0.5">
              Create warehouse users, manage credentials, and assign menu permissions
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateModal}
          className="btn-primary py-2 px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-lg hover:shadow-xl transition-all"
        >
          <Plus size={16} />
          <span>+ Create User</span>
        </button>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
            <UserIcon size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] text-text-muted font-medium truncate">Total Users</span>
            <span className="text-lg sm:text-xl font-bold text-text-primary leading-tight">
              {totalCount}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
            <ShieldCheck size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] text-text-muted font-medium truncate">Admins</span>
            <span className="text-lg sm:text-xl font-bold text-purple-600 dark:text-purple-400 leading-tight">
              {adminCount}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <ShieldAlert size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] text-text-muted font-medium truncate">Managers</span>
            <span className="text-lg sm:text-xl font-bold text-amber-500 leading-tight">
              {managerCount}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <Shield size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] text-text-muted font-medium truncate">Staff Accounts</span>
            <span className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 leading-tight">
              {staffCount}
            </span>
          </div>
        </div>
      </div>

      {/* Users Table Panel */}
      <div className="glass-panel rounded-3xl border border-glass-border overflow-hidden shadow-lg flex flex-col">
        {/* Search & Role Filter Tabs */}
        <div className="p-3.5 sm:p-4 border-b border-glass-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" size={15} />
            <input
              type="text"
              placeholder="Search user by name, mobile, branch..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="glass-input !pl-10 pr-8 py-2 rounded-xl text-xs font-medium w-full"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Role Filters */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/5 border border-glass-border self-start sm:self-auto text-xs font-semibold">
            {(['all', 'admin', 'manager', 'staff'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setSelectedRoleFilter(r)}
                className={`py-1 px-3 rounded-lg capitalize transition-colors ${
                  selectedRoleFilter === r
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                {r === 'all' ? `All (${totalCount})` : r}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-glass-border bg-white/[0.02] text-[0.68rem] uppercase tracking-wider font-semibold text-text-muted">
                <th className="py-3 px-4">User Name</th>
                <th className="py-3 px-4">Mobile / Login ID</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Allowed Menus</th>
                <th className="py-3 px-4">Branch</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border/40 text-xs">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-text-muted">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-text-muted">
                        <UserCog size={24} />
                      </div>
                      <span className="font-semibold text-sm text-text-primary">No Users Found</span>
                      <p className="text-xs max-w-sm">
                        {searchTerm
                          ? `No user matches "${searchTerm}". Try a different search.`
                          : 'No user accounts found. Click "+ Create User" to add one.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isCurrent = currentUser?.phone === u.phone;
                  const userMenus = Array.isArray(u.allowedMenus) && u.allowedMenus.length > 0
                    ? u.allowedMenus
                    : (u.role === 'admin' ? MENU_DEFINITIONS.map(m => m.id) : ['billing', 'parties', 'products']);

                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-white/[0.02] transition-colors group"
                    >
                      {/* Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                            {u.name.slice(0, 2)}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold text-text-primary text-xs sm:text-sm flex items-center gap-1.5">
                              {u.name}
                              {isCurrent && (
                                <span className="text-[0.62rem] py-0.2 px-1.5 rounded-md bg-blue-500/20 text-blue-500 font-bold">
                                  You
                                </span>
                              )}
                            </span>
                            <span className="text-[0.68rem] text-text-muted">
                              {u.createdAt ? `Joined ${new Date(u.createdAt).toLocaleDateString('en-IN')}` : 'Active User'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Phone / Mobile */}
                      <td className="py-3.5 px-4 font-mono font-semibold">
                        <a
                          href={`tel:${u.phone}`}
                          className="flex items-center gap-1.5 text-blue-500 hover:underline"
                        >
                          <Phone size={13} className="shrink-0" />
                          <span>+91 {u.phone}</span>
                        </a>
                      </td>

                      {/* Role */}
                      <td className="py-3.5 px-4">
                        {getRoleBadge(u.role)}
                      </td>

                      {/* Allowed Menus */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {userMenus.length === MENU_DEFINITIONS.length ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[0.65rem] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              <Check size={10} />
                              <span>All Menus ({userMenus.length})</span>
                            </span>
                          ) : (
                            userMenus.map((mId) => {
                              const found = MENU_DEFINITIONS.find(m => m.id === mId);
                              return (
                                <span 
                                  key={mId} 
                                  className="px-1.5 py-0.5 rounded bg-white/5 border border-glass-border text-[0.65rem] text-text-secondary font-medium"
                                >
                                  {found?.label || mId}
                                </span>
                              );
                            })
                          )}
                        </div>
                      </td>

                      {/* Branch */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 text-text-secondary">
                          <Building2 size={13} className="shrink-0 text-text-muted" />
                          <span className="font-medium">{u.branch || 'Delhi'}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {u.isActive !== false ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-[0.72rem]">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-500 font-semibold text-[0.72rem]">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            <span>Disabled</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(u)}
                            className="p-1.5 rounded-lg text-text-muted hover:text-blue-500 hover:bg-blue-500/10 cursor-pointer transition-colors"
                            title="Edit User, Permissions or Password"
                          >
                            <Edit3 size={15} />
                          </button>

                          <button
                            type="button"
                            disabled={deletingId === u.id || (u.role === 'admin' && adminCount <= 1)}
                            onClick={() => handleDeleteUser(u.id, u.name)}
                            className="p-1.5 rounded-lg text-text-muted hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                            title={u.role === 'admin' && adminCount <= 1 ? "Cannot delete only admin" : "Delete User"}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE / EDIT USER MODAL */}
      {isModalOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200"
          onClick={() => setIsModalOpen(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-bg-secondary border border-glass-border rounded-3xl p-5 sm:p-7 shadow-2xl flex flex-col gap-5 max-h-[92vh] overflow-y-auto"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-glass-border">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-500 flex items-center justify-center">
                  <UserCog size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-base sm:text-lg text-text-primary">
                    {editingUser ? 'Edit User & Permissions' : 'Create New User'}
                  </h3>
                  <p className="text-[0.68rem] text-text-muted">
                    Warehouse staff login credentials & menu access control
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmitUser} className="flex flex-col gap-4">
              {/* Name */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="glass-input text-xs font-medium py-2.5 rounded-xl"
                  autoFocus
                />
              </div>

              {/* Mobile Number - Clean Input Group (Fixes Alignment Issue) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary flex items-center justify-between">
                  <span>Mobile Number (Login ID) *</span>
                  <span className="text-[0.68rem] text-text-muted">Used to sign in</span>
                </label>
                <div className="flex items-center rounded-xl overflow-hidden border border-glass-border focus-within:border-blue-500 bg-black/20 dark:bg-black/25 transition-colors">
                  <span className="px-3.5 py-2.5 bg-white/5 border-r border-glass-border text-xs font-mono text-text-muted font-bold select-none shrink-0">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210"
                    className="w-full bg-transparent px-3 py-2.5 text-xs font-mono font-semibold text-text-primary outline-none"
                  />
                </div>
              </div>

              {/* Password - Clean Input Group (Fixes Alignment Issue) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary flex items-center justify-between">
                  <span>Password {editingUser ? '(Leave empty to keep existing)' : '*'}</span>
                  <span className="text-[0.68rem] text-text-muted">Min. 4 characters</span>
                </label>
                <div className="flex items-center rounded-xl overflow-hidden border border-glass-border focus-within:border-blue-500 bg-black/20 dark:bg-black/25 transition-colors">
                  <span className="pl-3.5 pr-2 text-text-muted select-none shrink-0 flex items-center">
                    <Lock size={15} />
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required={!editingUser}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder={editingUser ? '•••••••• (unchanged)' : 'Enter strong password'}
                    className="w-full bg-transparent py-2.5 pr-2 text-xs font-mono text-text-primary outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="px-3.5 py-2.5 text-text-muted hover:text-text-primary cursor-pointer shrink-0 transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Role Selection */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">Role *</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'admin', label: 'Admin', desc: 'All menus & full control' },
                    { id: 'manager', label: 'Manager', desc: 'Challan & operations' },
                    { id: 'staff', label: 'Staff', desc: 'Custom allowed menus' }
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleRoleChange(r.id as 'admin' | 'manager' | 'staff')}
                      className={`p-2.5 rounded-xl border text-left flex flex-col gap-0.5 transition-all cursor-pointer ${
                        formRole === r.id
                          ? 'border-blue-500 bg-blue-500/10 text-text-primary shadow-xs'
                          : 'border-glass-border hover:bg-white/5 text-text-muted'
                      }`}
                    >
                      <span className="text-xs font-bold capitalize text-text-primary">{r.label}</span>
                      <span className="text-[0.65rem] text-text-muted leading-tight">{r.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* MENU PERMISSION SELECTOR (User Requirement: "manu select karne ka option do jisse manu usko de dake baki ka nhi") */}
              <div className="flex flex-col gap-2.5 p-3.5 rounded-2xl bg-blue-500/[0.04] border border-blue-500/20">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold text-text-primary flex items-center gap-1.5">
                      <ShieldCheck size={14} className="text-blue-500" />
                      <span>Select Allowed Menus (Permissions)</span>
                    </label>
                    <p className="text-[0.68rem] text-text-muted">
                      User will ONLY see the checked menus in the sidebar. Unchecked menus are hidden.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormAllowedMenus(MENU_DEFINITIONS.map(m => m.id))}
                      className="text-[0.68rem] text-blue-500 hover:underline font-semibold cursor-pointer"
                    >
                      All
                    </button>
                    <span className="text-text-muted text-xs">•</span>
                    <button
                      type="button"
                      onClick={() => setFormAllowedMenus(['billing'])}
                      className="text-[0.68rem] text-text-muted hover:text-text-primary font-semibold cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                  {MENU_DEFINITIONS.map((menu) => {
                    const isChecked = formAllowedMenus.includes(menu.id);
                    return (
                      <label
                        key={menu.id}
                        className={`p-2.5 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-all ${
                          isChecked 
                            ? 'bg-blue-500/10 border-blue-500/35 text-text-primary shadow-2xs' 
                            : 'bg-black/10 dark:bg-black/20 border-glass-border hover:bg-white/5 text-text-muted'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleMenuPermission(menu.id)}
                          className="mt-0.5 w-4 h-4 rounded text-blue-600 cursor-pointer shrink-0 accent-blue-600"
                        />
                        <div className="flex flex-col min-w-0">
                          <span className={`text-xs font-semibold ${isChecked ? 'text-text-primary' : 'text-text-secondary'}`}>
                            {menu.label}
                          </span>
                          <span className="text-[0.65rem] text-text-muted leading-tight">
                            {menu.desc}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Branch & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-text-secondary">Warehouse Branch</label>
                  <input
                    type="text"
                    value={formBranch}
                    onChange={(e) => setFormBranch(e.target.value)}
                    placeholder="Delhi"
                    className="glass-input text-xs py-2 rounded-xl"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-text-secondary">Account Status</label>
                  <select
                    value={formIsActive ? 'active' : 'disabled'}
                    onChange={(e) => setFormIsActive(e.target.value === 'active')}
                    className="glass-input text-xs py-2 rounded-xl bg-bg-secondary cursor-pointer"
                  >
                    <option value="active">Active (Can Log In)</option>
                    <option value="disabled">Disabled (Blocked)</option>
                  </select>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-glass-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="py-2 px-4 rounded-xl text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary py-2 px-5 rounded-xl text-xs font-semibold cursor-pointer shadow-md flex items-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={15} />
                      <span>{editingUser ? 'Save Changes' : 'Create User'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
