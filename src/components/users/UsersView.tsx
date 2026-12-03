'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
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
  User as UserIcon,
  Check,
  TrendingUp,
  Calendar,
  Package,
  IndianRupee,
  Printer,
  ArrowLeft,
  FileDown,
  FileText,
  ChevronRight,
  LayoutGrid,
  List,
  ChevronDown,
  ChevronUp,
  Crown
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ChallanRecord } from '../billing/BillingView';
import ChallanPrintPreview from '../billing/ChallanPrintPreview';

export interface UserItem {
  id: string;
  name: string;
  phone: string;
  role: 'super_admin' | 'admin' | 'manager' | 'staff';
  branch: string;
  isActive: boolean;
  allowedMenus?: string[];
  createdAt?: string;
  updatedAt?: string;
}

interface UsersViewProps {
  initialUsers: UserItem[];
  initialChallans?: ChallanRecord[];
  initialUserId?: string;
}

export const MENU_DEFINITIONS = [
  { id: 'overview', label: 'Overview', desc: 'Warehouse dashboard, sales metrics & KPI analytics' },
  { id: 'billing', label: 'Billing & Challan', desc: 'Create, search and print delivery challans' },
  { id: 'stock-intake', label: 'Stock Intake', desc: 'Record incoming supplier shipments & increase inventory stock' },
  { id: 'daily-expense', label: 'Daily Expense', desc: 'Log daily warehouse petty cash, tea, cartage & monthly totals' },
  { id: 'parties', label: 'Parties', desc: 'Customer, dealer & transport directory' },
  { id: 'sales-persons', label: 'Sales Persons', desc: 'Sales representatives selectable on Challans' },
  { id: 'products', label: 'Products', desc: 'Warehouse catalog, categories and inventory' },
  { id: 'attendance', label: 'Attendance', desc: 'Employee attendance, shifts and roster' },
  { id: 'users', label: 'Users & Logins', desc: 'Create and manage user login accounts' },
];

// Helper to extract month-year key and label from challan date (DD.MM.YY or YYYY-MM-DD)
function parseChallanMonthKey(dateStr?: string): { key: string; label: string; year: number; month: number } | null {
  if (!dateStr) return null;
  const str = dateStr.trim();
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Match DD.MM.YY or DD.MM.YYYY
  const dotParts = str.split('.');
  if (dotParts.length === 3) {
    const m = parseInt(dotParts[1], 10);
    let y = parseInt(dotParts[2], 10);
    if (y < 100) y += 2000;
    if (m >= 1 && m <= 12) {
      const key = `${y}-${String(m).padStart(2, '0')}`;
      return { key, label: `${monthNames[m - 1]} ${y}`, year: y, month: m };
    }
  }

  // Match YYYY-MM-DD
  const dashParts = str.split('-');
  if (dashParts.length === 3) {
    const y = parseInt(dashParts[0], 10);
    const m = parseInt(dashParts[1], 10);
    if (m >= 1 && m <= 12) {
      const key = `${y}-${String(m).padStart(2, '0')}`;
      return { key, label: `${monthNames[m - 1]} ${y}`, year: y, month: m };
    }
  }

  // Fallback Date parser
  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    const m = d.getMonth() + 1;
    const y = d.getFullYear();
    const key = `${y}-${String(m).padStart(2, '0')}`;
    return { key, label: `${monthNames[m - 1]} ${y}`, year: y, month: m };
  }

  return null;
}

export default function UsersView({ 
  initialUsers,
  initialChallans = [],
  initialUserId
}: UsersViewProps) {
  const router = useRouter();
  const { user: currentUser, refreshUser } = useAuth();
  const [users, setUsers] = useState<UserItem[]>(initialUsers);
  const [challans] = useState<ChallanRecord[]>(initialChallans);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<'all' | 'super_admin' | 'admin' | 'manager' | 'staff'>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  // Selected User for Sales History View (Derived from route param or local selection)
  const [internalSelectedUser, setInternalSelectedUser] = useState<UserItem | null>(null);
  const [userSalesSearchTerm, setUserSalesSearchTerm] = useState('');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [showPdfReport, setShowPdfReport] = useState(false);
  const [activePreviewChallan, setActivePreviewChallan] = useState<ChallanRecord | null>(null);
  const [expandedChallanKeys, setExpandedChallanKeys] = useState<Set<string>>(new Set());

  // Derive active selected user from route param or local selection
  const selectedUser = useMemo(() => {
    if (initialUserId && users.length > 0) {
      const decodedParam = decodeURIComponent(initialUserId).trim().toLowerCase();
      return users.find(
        u => u.id.toLowerCase() === decodedParam ||
             u.name.toLowerCase() === decodedParam ||
             u.phone === decodedParam
      ) || null;
    }
    return internalSelectedUser;
  }, [initialUserId, users, internalSelectedUser]);

  const handleSelectUser = (u: UserItem) => {
    setInternalSelectedUser(u);
    setSelectedMonth('all');
    router.push(`/users/${encodeURIComponent(u.id)}`);
  };

  const handleBackToUsersList = () => {
    setInternalSelectedUser(null);
    setUserSalesSearchTerm('');
    setSelectedMonth('all');
    router.push('/users');
  };

  const toggleRowExpand = (key: string) => {
    setExpandedChallanKeys(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  // Modal State for Add / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState<'super_admin' | 'admin' | 'manager' | 'staff'>('staff');
  const [formBranch, setFormBranch] = useState('Ranchi');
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
    setFormBranch('Ranchi');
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
    setFormBranch(u.branch || 'Ranchi');
    setFormIsActive(u.isActive !== false);
    setFormAllowedMenus(
      Array.isArray(u.allowedMenus) && u.allowedMenus.length > 0
        ? (u.role === 'staff' ? u.allowedMenus.filter(m => m !== 'overview') : u.allowedMenus)
        : ((u.role === 'super_admin' || u.role === 'admin') 
            ? MENU_DEFINITIONS.map(m => m.id) 
            : (u.role === 'manager'
                ? ['overview', 'billing', 'stock-intake', 'daily-expense', 'parties', 'sales-persons', 'products', 'attendance']
                : ['billing', 'parties', 'products']))
    );
    setShowPassword(false);
    setFormError(null);
    setIsModalOpen(true);
  };

  // Change role and auto-suggest menus
  const handleRoleChange = (role: 'super_admin' | 'admin' | 'manager' | 'staff') => {
    setFormRole(role);
    if (role === 'super_admin' || role === 'admin') {
      setFormAllowedMenus(MENU_DEFINITIONS.map(m => m.id));
    } else if (role === 'manager') {
      setFormAllowedMenus(['overview', 'billing', 'stock-intake', 'daily-expense', 'parties', 'sales-persons', 'products', 'attendance']);
    } else {
      setFormAllowedMenus(['billing', 'parties', 'products']);
    }
  };

  const toggleMenuPermission = (menuId: string) => {
    if (menuId === 'overview' && formRole === 'staff') {
      return; // Overview is strictly reserved for Admin & Manager
    }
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
        branch: formBranch.trim() || 'Ranchi',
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
        if (selectedUser?.id === editingUser.id) {
          setInternalSelectedUser(data.data);
        }
        await refreshUser();
        // Broadcast permission change so all open tabs update their sidebar immediately
        if (typeof window !== 'undefined') {
          localStorage.setItem('godown_permissions_updated', String(Date.now()));
        }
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
        if (selectedUser?.id === id) {
          handleBackToUsersList();
        }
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

  // Helper to compute sales and challans metrics per user
  const getUserMetrics = useMemo(() => {
    const map = new Map<string, { challansCount: number; totalPieces: number; totalRevenue: number }>();

    users.forEach(u => {
      const uNameClean = (u.name || '').trim().toLowerCase();
      // Challans where user is the dispatch person (D.P.) or sales person (S.P.)
      let userChallans = challans.filter(c => 
        (c.dispatchPerson || '').trim().toLowerCase() === uNameClean ||
        (c.salesPerson || '').trim().toLowerCase() === uNameClean
      );

      // If user is Admin or Super Admin and has no specific name match, they manage all warehouse challans
      if (userChallans.length === 0 && (u.role === 'admin' || u.role === 'super_admin')) {
        userChallans = challans;
      }

      let totalPieces = 0;
      let totalRevenue = 0;

      userChallans.forEach(c => {
        const pc = Number(c.totalPieces) || 
          (c.items ? c.items.reduce((sum, it) => sum + (Number(it.pc) || 0), 0) : 0);
        totalPieces += pc;

        const rev = Number(c.totalAmount) || 
          (c.items ? c.items.reduce((sum, it) => sum + ((Number(it.rate) || 0) * (Number(it.pc) || 0)), 0) : 0);
        totalRevenue += rev;
      });

      map.set(u.id, {
        challansCount: userChallans.length,
        totalPieces,
        totalRevenue
      });
    });

    return map;
  }, [users, challans]);

  // Available unique months for selected user
  const availableMonths = useMemo(() => {
    if (!selectedUser) return [];
    const uNameClean = (selectedUser.name || '').trim().toLowerCase();
    let userChallans = challans.filter(c => 
      (c.dispatchPerson || '').trim().toLowerCase() === uNameClean ||
      (c.salesPerson || '').trim().toLowerCase() === uNameClean
    );

    if (userChallans.length === 0 && (selectedUser.role === 'admin' || selectedUser.role === 'super_admin')) {
      userChallans = challans;
    }

    const map = new Map<string, string>();
    userChallans.forEach(c => {
      const parsed = parseChallanMonthKey(c.date);
      if (parsed) {
        map.set(parsed.key, parsed.label);
      }
    });

    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [selectedUser, challans]);

  // Challans for selected user (filtered by month & search term)
  const selectedUserChallans = useMemo(() => {
    if (!selectedUser) return [];
    const uNameClean = (selectedUser.name || '').trim().toLowerCase();
    let list = challans.filter(c => 
      (c.dispatchPerson || '').trim().toLowerCase() === uNameClean ||
      (c.salesPerson || '').trim().toLowerCase() === uNameClean
    );

    if (list.length === 0 && (selectedUser.role === 'admin' || selectedUser.role === 'super_admin')) {
      list = challans;
    }

    // Filter by selected month
    if (selectedMonth !== 'all') {
      list = list.filter(c => {
        const parsed = parseChallanMonthKey(c.date);
        return parsed && parsed.key === selectedMonth;
      });
    }

    // Filter by search term
    if (userSalesSearchTerm.trim()) {
      const lower = userSalesSearchTerm.toLowerCase();
      list = list.filter(c => 
        c.challanNo?.toLowerCase().includes(lower) ||
        c.partyName?.toLowerCase().includes(lower) ||
        c.salesPerson?.toLowerCase().includes(lower) ||
        c.dispatchPerson?.toLowerCase().includes(lower) ||
        c.items?.some(it => 
          it.code?.toLowerCase().includes(lower) || 
          it.grade?.toLowerCase().includes(lower) ||
          it.size?.toLowerCase().includes(lower)
        )
      );
    }

    return list;
  }, [selectedUser, challans, selectedMonth, userSalesSearchTerm]);

  // Stats for currently selected user
  const selectedUserStats = useMemo(() => {
    let pieces = 0;
    let revenue = 0;
    selectedUserChallans.forEach(c => {
      const pc = Number(c.totalPieces) || 
        (c.items ? c.items.reduce((s, it) => s + (Number(it.pc) || 0), 0) : 0);
      pieces += pc;

      const rev = Number(c.totalAmount) || 
        (c.items ? c.items.reduce((s, it) => s + ((Number(it.rate) || 0) * (Number(it.pc) || 0)), 0) : 0);
      revenue += rev;
    });

    return {
      challansCount: selectedUserChallans.length,
      totalPieces: pieces,
      totalRevenue: revenue
    };
  }, [selectedUserChallans]);

  // Filtered list for search and role tabs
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
  const superAdminCount = users.filter(u => u.role === 'super_admin').length;
  const adminCount = users.filter(u => u.role === 'admin').length;
  const managerCount = users.filter(u => u.role === 'manager').length;
  const staffCount = users.filter(u => u.role === 'staff').length;

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'super_admin':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[0.68rem] font-bold bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-amber-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/40 shadow-xs">
            <Crown size={11} className="text-amber-500" />
            <span>Super Admin</span>
          </span>
        );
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

  // Reusable Create/Edit User Modal
  const renderCreateEditModal = () => {
    if (!isModalOpen) return null;
    return (
      <div 
        className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200"
        onClick={() => setIsModalOpen(false)}
      >
        <div 
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-xl bg-bg-secondary border border-glass-border rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-3 max-h-[90vh] overflow-hidden"
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between pb-3 border-b border-glass-border shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-500 flex items-center justify-center shrink-0">
                <UserCog size={20} />
              </div>
              <div>
                <h3 className="font-bold text-base sm:text-lg text-text-primary">
                  {editingUser ? 'Edit User Credentials' : 'Create New User Account'}
                </h3>
                <p className="text-[0.68rem] text-text-muted">
                  Warehouse staff or manager credentials used for signing in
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
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs flex items-center gap-2 shrink-0">
              <AlertCircle size={16} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmitUser} className="flex flex-col gap-4 min-h-0 flex-1 overflow-hidden">
            {/* Scrollable Form Body */}
            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-4">
            {/* Full Name */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-text-secondary">Full Name *</label>
              <input
                type="text"
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Shruti Chakraborty / Rahul Kumar"
                className="glass-input text-xs font-medium py-2.5 rounded-xl"
                autoFocus
              />
            </div>

            {/* Mobile / Login ID */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-text-secondary">
                Mobile Number (Login ID) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted text-xs font-mono font-semibold">
                  +91
                </span>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="9876543210"
                  className="glass-input !pl-12 text-xs font-mono font-semibold tracking-wider py-2.5 rounded-xl w-full"
                />
              </div>
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-text-secondary flex items-center justify-between">
                <span>
                  Password {editingUser ? <span className="text-text-muted font-normal">(Leave blank to keep current)</span> : '*'}
                </span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required={!editingUser}
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  placeholder={editingUser ? '••••••••' : 'Set login password (min 4 characters)'}
                  className="glass-input text-xs font-medium py-2.5 rounded-xl w-full pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary cursor-pointer p-1"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Role Selection */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-text-secondary">Account Role</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { role: 'staff', label: 'Staff', desc: 'Warehouse operator' },
                  { role: 'manager', label: 'Manager', desc: 'Billing & stock' },
                  { role: 'admin', label: 'Admin', desc: 'System & user access' },
                  { role: 'super_admin', label: '👑 Super Admin', desc: 'Audit bell & Undo actions' }
                ].map((item) => (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => handleRoleChange(item.role as 'super_admin' | 'admin' | 'manager' | 'staff')}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all flex flex-col gap-1 ${
                      formRole === item.role
                        ? 'bg-purple-600/15 border-purple-500/50 shadow-xs'
                        : 'bg-white/5 border-glass-border hover:bg-white/10'
                    }`}
                  >
                    <span className="font-bold text-xs capitalize text-text-primary">{item.label}</span>
                    <span className="text-[0.62rem] text-text-muted leading-tight">{item.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Allowed Menus & Permissions */}
            <div className="flex flex-col gap-2 pt-1 border-t border-glass-border">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-text-secondary">
                  Accessible Modules & Permissions
                </label>
                <span className="text-[0.68rem] text-text-muted">
                  {formAllowedMenus.length} of {MENU_DEFINITIONS.length} allowed
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {MENU_DEFINITIONS.map((m) => {
                  const isStaffRestricted = m.id === 'overview' && formRole === 'staff';
                  const isChecked = formAllowedMenus.includes(m.id) && !isStaffRestricted;
                  return (
                    <div
                      key={m.id}
                      onClick={() => !isStaffRestricted && toggleMenuPermission(m.id)}
                      className={`p-2.5 rounded-xl border transition-all flex items-start gap-2.5 ${
                        isStaffRestricted
                          ? 'opacity-40 cursor-not-allowed bg-white/[0.01] border-glass-border'
                          : isChecked
                            ? 'cursor-pointer bg-blue-600/10 border-blue-500/40'
                            : 'cursor-pointer bg-white/[0.02] border-glass-border hover:bg-white/5 opacity-60'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isChecked ? 'bg-blue-600 border-blue-600 text-white' : 'border-glass-border bg-bg-secondary'
                      }`}>
                        {isChecked && <Check size={11} strokeWidth={3} />}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-xs text-text-primary leading-tight">{m.label}</span>
                          {isStaffRestricted && (
                            <span className="text-[0.55rem] px-1 py-0.2 rounded bg-amber-500/15 text-amber-400 font-bold">Admin/Mgr</span>
                          )}
                        </div>
                        <span className="text-[0.62rem] text-text-muted leading-tight">{m.desc}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Branch & Status */}
            <div className="grid grid-cols-2 gap-3 pt-1 border-t border-glass-border">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">Branch Hub</label>
                <input
                  type="text"
                  value={formBranch}
                  onChange={(e) => setFormBranch(e.target.value)}
                  placeholder="Ranchi"
                  className="glass-input text-xs py-2 rounded-xl"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">Account Status</label>
                <select
                  value={formIsActive ? 'active' : 'inactive'}
                  onChange={(e) => setFormIsActive(e.target.value === 'active')}
                  className="glass-input text-xs py-2 rounded-xl bg-bg-secondary cursor-pointer"
                >
                  <option value="active">Active (Can Login)</option>
                  <option value="inactive">Disabled (Blocked)</option>
                </select>
              </div>
            </div>
            </div>

            {/* Sticky Modal Actions (Always Visible!) */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-glass-border shrink-0 bg-bg-secondary">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="py-2 px-4 rounded-xl text-xs font-semibold text-text-secondary hover:text-text-primary bg-bg-tertiary hover:bg-glass-bg-hover border border-glass-border cursor-pointer transition-colors"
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
    );
  };

  // Reusable Printable Monthly Sales Statement Modal
  const renderPdfReportModal = () => {
    if (!showPdfReport || !selectedUser) return null;
    const periodLabel = selectedMonth === 'all' 
      ? 'All Recorded Months' 
      : (availableMonths.find(m => m[0] === selectedMonth)?.[1] || selectedMonth);

    return (
      <div 
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col p-2 sm:p-5 overflow-y-auto"
        onClick={() => setShowPdfReport(false)}
      >
        {/* Top Control Bar (Hidden in Print) */}
        <div 
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[840px] mx-auto mb-3 flex flex-wrap items-center justify-between gap-3 bg-bg-secondary p-3 rounded-2xl border border-glass-border shadow-lg print:hidden"
        >
          <div className="flex items-center gap-2">
            <FileDown size={18} className="text-purple-500" />
            <div>
              <span className="font-bold text-sm text-text-primary block">
                User Sales & Dispatches Statement
              </span>
              <span className="text-[0.68rem] text-text-muted">
                {selectedUser.name} ({selectedUser.role.toUpperCase()}) • Period: {periodLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-primary py-2 px-4 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Printer size={15} />
              <span>Print / Save as PDF</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPdfReport(false)}
              className="p-2 rounded-xl text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
              title="Close"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Document (A4 Style) */}
        <div 
          id="printable-sales-report"
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[840px] mx-auto bg-white text-slate-900 rounded-2xl p-6 sm:p-8 shadow-2xl border border-slate-200 font-sans text-xs"
        >
          {/* Header */}
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-3 mb-4">
            <div>
              <h1 className="text-xl font-black tracking-wide text-slate-900 uppercase">
                GODOWN WAREHOUSE
              </h1>
              <p className="text-[0.72rem] text-slate-600 font-medium">
                Warehouse Inventory & Dispatches Management
              </p>
              <p className="text-[0.68rem] text-slate-500">
                Ranchi Hub • Ph: +91 9876543210
              </p>
            </div>

            <div className="text-right">
              <span className="inline-block px-3 py-1 bg-slate-900 text-white font-bold text-xs uppercase tracking-wider rounded-md mb-1">
                User Sales Statement
              </span>
              <p className="text-[0.7rem] text-slate-600">
                Date: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </p>
              <p className="text-[0.7rem] font-bold text-slate-800">
                Period: {periodLabel}
              </p>
            </div>
          </div>

          {/* User Metadata & Summary Card */}
          <div className="grid grid-cols-2 gap-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 mb-4">
            <div>
              <span className="text-[0.65rem] font-bold text-slate-500 uppercase tracking-wider block">
                Warehouse User Details
              </span>
              <span className="text-sm font-black text-slate-900 block mt-0.5">
                {selectedUser.name} <span className="text-xs uppercase font-bold text-purple-700">({selectedUser.role})</span>
              </span>
              <span className="text-[0.72rem] text-slate-600 font-medium">
                Branch: {selectedUser.branch || 'Ranchi'} • Ph: +91 {selectedUser.phone}
              </span>
            </div>

            <div className="flex items-center justify-end gap-6 text-right">
              <div>
                <span className="text-[0.65rem] font-bold text-slate-500 uppercase tracking-wider block">
                  Total Challans
                </span>
                <span className="text-base font-black text-slate-900">
                  {selectedUserStats.challansCount}
                </span>
              </div>
              <div className="border-l border-slate-300 pl-4">
                <span className="text-[0.65rem] font-bold text-slate-500 uppercase tracking-wider block">
                  Dispatched (PC)
                </span>
                <span className="text-base font-black text-blue-700">
                  {selectedUserStats.totalPieces.toLocaleString('en-IN')} PC
                </span>
              </div>
              <div className="border-l border-slate-300 pl-4">
                <span className="text-[0.65rem] font-bold text-slate-500 uppercase tracking-wider block">
                  Total Revenue
                </span>
                <span className="text-base font-black text-emerald-800">
                  ₹{selectedUserStats.totalRevenue.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          {/* Itemized Challans Table */}
          <div className="mb-6 overflow-hidden rounded-lg border border-slate-300">
            <table className="w-full text-left border-collapse text-[0.72rem]">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold uppercase tracking-wider text-[0.65rem]">
                  <th className="py-2 px-2.5 w-8">#</th>
                  <th className="py-2 px-2.5">Challan #</th>
                  <th className="py-2 px-2.5">Date</th>
                  <th className="py-2 px-2.5">Party / Customer</th>
                  <th className="py-2 px-2.5">Products / Variations</th>
                  <th className="py-2 px-2.5 text-center">PC</th>
                  <th className="py-2 px-2.5 text-right">Amount (₹)</th>
                  <th className="py-2 px-2.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {selectedUserChallans.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-slate-500 italic">
                      No challans recorded for this user in selected period.
                    </td>
                  </tr>
                ) : (
                  selectedUserChallans.map((ch, idx) => {
                    const pc = Number(ch.totalPieces) || 
                      (ch.items ? ch.items.reduce((s, it) => s + (Number(it.pc) || 0), 0) : 0);
                    const amount = Number(ch.totalAmount) || 
                      (ch.items ? ch.items.reduce((s, it) => s + ((Number(it.rate) || 0) * (Number(it.pc) || 0)), 0) : 0);

                    return (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-2 px-2.5 font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-2 px-2.5 font-bold font-mono text-slate-900">{ch.challanNo}</td>
                        <td className="py-2 px-2.5 text-slate-700 whitespace-nowrap">{ch.date}</td>
                        <td className="py-2 px-2.5 font-semibold text-slate-900">
                          <div>{ch.partyName}</div>
                          {ch.delivery && (
                            <div className="text-[0.65rem] text-slate-500">Dest: {ch.delivery}</div>
                          )}
                        </td>
                        <td className="py-2 px-2.5 text-[0.68rem] text-slate-700">
                          {ch.items && ch.items.length > 0 ? (
                            ch.items.map((it, i) => (
                              <span key={i} className="inline-block mr-1.5 font-mono">
                                <strong>{it.code}</strong>{it.size ? ` (${it.size})` : ''}: {it.pc} PC{i < ch.items.length - 1 ? ',' : ''}
                              </span>
                            ))
                          ) : '—'}
                        </td>
                        <td className="py-2 px-2.5 text-center font-bold font-mono text-blue-700 whitespace-nowrap">
                          {pc} PC
                        </td>
                        <td className="py-2 px-2.5 text-right font-bold font-mono text-emerald-800 whitespace-nowrap">
                          ₹{amount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2 px-2.5 text-center whitespace-nowrap">
                          <span className="px-1.5 py-0.5 rounded text-[0.62rem] font-bold bg-slate-200 text-slate-800 uppercase">
                            {ch.status || 'ISSUED'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 font-bold border-t-2 border-slate-300 text-slate-900">
                  <td colSpan={5} className="py-2.5 px-2.5 uppercase tracking-wide">
                    Total Summary ({selectedUserChallans.length} Challans)
                  </td>
                  <td className="py-2.5 px-2.5 text-center font-mono text-blue-800 text-xs">
                    {selectedUserStats.totalPieces.toLocaleString('en-IN')} PC
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono text-emerald-900 text-xs">
                    ₹{selectedUserStats.totalRevenue.toLocaleString('en-IN')}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Signature & Seal Footer */}
          <div className="grid grid-cols-2 gap-10 pt-4 border-t border-slate-300 text-[0.72rem] text-slate-600">
            <div>
              <p className="font-semibold text-slate-800 mb-6">Generated By: Warehouse Admin</p>
              <div className="border-t border-dashed border-slate-400 pt-1 w-44">
                Authorized Signatory & Seal
              </div>
            </div>
            <div className="text-right">
              <p className="font-semibold text-slate-800 mb-6">Account Holder: {selectedUser.name}</p>
              <div className="border-t border-dashed border-slate-400 pt-1 w-44 ml-auto">
                Signature
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // -------------------------------------------------------------
  // VIEW 1: WHEN A USER IS SELECTED (INLINE INSIDE PAGE LAYOUT)
  // Shows User's sales & dispatches records with month filter & PDF export
  // -------------------------------------------------------------
  if (selectedUser) {
    return (
      <div className="flex flex-col gap-4 max-w-7xl mx-auto pb-12 animate-in fade-in duration-150">
        {/* Toast Notification */}
        {successToast && (
          <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-top-4 duration-200">
            <CheckCircle2 size={16} />
            <span>{successToast}</span>
          </div>
        )}

        {/* Compact Top Navigation Bar */}
        <div className="bg-bg-secondary/80 backdrop-blur-md border border-glass-border rounded-2xl p-3 sm:px-4 sm:py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          {/* Back button & User Profile Header */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleBackToUsersList}
              className="py-1.5 px-2.5 rounded-xl text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer transition-colors flex items-center gap-1.5 text-xs font-semibold shrink-0"
              title="Back to all Users"
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">Back to Users</span>
            </button>
            
            <div className="h-4 w-[1px] bg-glass-border hidden sm:block" />

            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                selectedUser.role === 'super_admin'
                  ? 'bg-gradient-to-br from-purple-500/20 to-pink-500/20 text-purple-400 border border-purple-500/40'
                  : selectedUser.role === 'admin'
                  ? 'bg-purple-500/15 text-purple-500'
                  : selectedUser.role === 'manager'
                  ? 'bg-amber-500/15 text-amber-500'
                  : 'bg-blue-500/15 text-blue-500'
              }`}>
                {selectedUser.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-sm sm:text-base text-text-primary truncate">
                    {selectedUser.name}
                  </h2>
                  {getRoleBadge(selectedUser.role)}
                </div>
                <span className="text-[0.68rem] text-text-muted truncate">
                  Branch: {selectedUser.branch || 'Ranchi'} • Mobile: +91 {selectedUser.phone}
                </span>
              </div>
            </div>
          </div>

          {/* Action Tools: Month Selector, PDF Export, Edit User */}
          <div className="flex items-center gap-2 flex-wrap ml-auto">
            {/* Month Filter Dropdown */}
            <div className="flex items-center gap-1.5 bg-bg-tertiary border border-glass-border rounded-xl px-2.5 py-1.5 text-xs">
              <Calendar size={13} className="text-purple-500 shrink-0" />
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent border-none outline-none text-xs font-semibold text-text-primary cursor-pointer pr-1"
                title="Select month to filter sales records"
              >
                <option value="all">All Months</option>
                {availableMonths.map(([key, label]) => (
                  <option key={key} value={key} className="bg-bg-secondary text-text-primary">
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {/* Export Monthly PDF Button */}
            <button
              type="button"
              onClick={() => setShowPdfReport(true)}
              className="btn-primary py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
              title="Download / Export Monthly Sales PDF Report"
            >
              <FileDown size={14} />
              <span className="hidden sm:inline">Export PDF</span>
            </button>

            {/* Edit User Button */}
            <button
              type="button"
              onClick={() => handleOpenEditModal(selectedUser)}
              className="py-1.5 px-2.5 rounded-xl border border-glass-border text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer flex items-center gap-1.5 transition-colors"
            >
              <Edit3 size={13} />
              <span className="hidden sm:inline">Edit</span>
            </button>
          </div>
        </div>

        {/* Compact 3 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
          <div className="glass-panel p-3 rounded-2xl border border-glass-border flex items-center gap-3 shadow-xs">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
              <FileText size={18} />
            </div>
            <div className="flex flex-col">
              <span className="text-[0.68rem] text-text-muted font-medium uppercase tracking-wider">
                Total Challans Handled
              </span>
              <span className="text-xl font-bold font-mono text-text-primary">
                {selectedUserStats.challansCount}
              </span>
            </div>
          </div>

          <div className="glass-panel p-3 rounded-2xl border border-glass-border flex items-center gap-3 shadow-xs">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
              <Package size={18} />
            </div>
            <div className="flex flex-col">
              <span className="text-[0.68rem] text-text-muted font-medium uppercase tracking-wider">
                Total Dispatched PC
              </span>
              <span className="text-xl font-bold font-mono text-blue-500">
                {selectedUserStats.totalPieces.toLocaleString('en-IN')} <span className="text-xs font-normal">PC</span>
              </span>
            </div>
          </div>

          <div className="glass-panel p-3 rounded-2xl border border-glass-border flex items-center gap-3 shadow-xs">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <IndianRupee size={18} />
            </div>
            <div className="flex flex-col">
              <span className="text-[0.68rem] text-text-muted font-medium uppercase tracking-wider">
                Total Sales Value
              </span>
              <span className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                ₹{selectedUserStats.totalRevenue.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        {/* Compact Table Container */}
        <div className="glass-panel rounded-2xl border border-glass-border overflow-hidden shadow-sm flex flex-col">
          {/* Table Controls / Search Bar */}
          <div className="p-3 border-b border-glass-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-white/[0.02]">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-purple-500" />
              <h3 className="font-bold text-xs sm:text-sm text-text-primary">
                Sales & Dispatches History
              </h3>
              <span className="text-[0.68rem] text-text-muted font-medium">
                ({selectedUserChallans.length} {selectedUserChallans.length === 1 ? 'challan' : 'challans'})
              </span>
            </div>

            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" size={13} />
              <input
                type="text"
                placeholder="Search by Challan #, Party, shade or S.P..."
                value={userSalesSearchTerm}
                onChange={(e) => setUserSalesSearchTerm(e.target.value)}
                style={{ paddingLeft: '2.25rem' }}
                className="glass-input !pl-9 pr-7 py-1.5 rounded-xl text-xs font-medium w-full"
              />
              {userSalesSearchTerm && (
                <button
                  type="button"
                  onClick={() => setUserSalesSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {/* FULL DATA TABLE (COMPACT SINGLE-LINE HEIGHT) */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[850px]">
              <thead>
                <tr className="border-b border-glass-border bg-white/[0.02] text-[0.65rem] uppercase tracking-wider font-semibold text-text-muted">
                  <th className="py-2.5 px-3 w-[4%]">#</th>
                  <th className="py-2.5 px-3 w-[12%]">Challan No.</th>
                  <th className="py-2.5 px-3 w-[11%]">Date</th>
                  <th className="py-2.5 px-3 w-[22%]">Party / Customer</th>
                  <th className="py-2.5 px-3 w-[26%]">Products & Variations</th>
                  <th className="py-2.5 px-3 text-center w-[9%]">Dispatched</th>
                  <th className="py-2.5 px-3 text-right w-[10%]">Amount (₹)</th>
                  <th className="py-2.5 px-3 text-center w-[7%]">Status</th>
                  <th className="py-2.5 px-3 text-right w-[6%]">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-glass-border/40 text-xs">
                {selectedUserChallans.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-text-muted">
                      <div className="flex flex-col items-center justify-center gap-1.5">
                        <FileText size={26} className="text-text-muted opacity-40" />
                        <span className="font-semibold text-xs text-text-primary">
                          {userSalesSearchTerm ? 'No matching challans found' : 'No Sales or Challans Recorded For Selected Period'}
                        </span>
                        <p className="text-[0.7rem] text-text-muted max-w-sm">
                          {userSalesSearchTerm
                            ? `No delivery challan matches "${userSalesSearchTerm}".`
                            : `Try selecting "All Months" from the dropdown above or create new challans handled by ${selectedUser.name}.`}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  selectedUserChallans.map((ch, idx) => {
                    const pc = Number(ch.totalPieces) || 
                      (ch.items ? ch.items.reduce((s, it) => s + (Number(it.pc) || 0), 0) : 0);
                    const amount = Number(ch.totalAmount) || 
                      (ch.items ? ch.items.reduce((s, it) => s + ((Number(it.rate) || 0) * (Number(it.pc) || 0)), 0) : 0);
                    const rowKey = ch.id || ch.challanNo || String(idx);
                    const isExpanded = expandedChallanKeys.has(rowKey);

                    return (
                      <React.Fragment key={rowKey}>
                        <tr
                          className={`hover:bg-purple-500/[0.03] transition-colors group cursor-pointer ${
                            isExpanded ? 'bg-purple-500/[0.04]' : ''
                          }`}
                          onClick={() => toggleRowExpand(rowKey)}
                        >
                          {/* Index */}
                          <td className="py-2 px-3 font-mono text-text-muted font-bold text-[0.7rem]">
                            {idx + 1}
                          </td>

                          {/* Challan No */}
                          <td className="py-2 px-3 font-mono font-bold text-text-primary text-xs">
                            {ch.challanNo}
                          </td>

                          {/* Date */}
                          <td className="py-2 px-3 text-text-secondary whitespace-nowrap font-medium text-[0.72rem]">
                            <div className="flex items-center gap-1">
                              <Calendar size={12} className="text-text-muted shrink-0" />
                              <span>{ch.date}</span>
                            </div>
                          </td>

                          {/* Party */}
                          <td className="py-2 px-3">
                            <div className="flex flex-col">
                              <span className="font-bold text-text-primary text-xs">
                                {ch.partyName}
                              </span>
                              {ch.delivery && (
                                <span className="text-[0.65rem] text-text-muted">
                                  Dest: {ch.delivery}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Products / Items - Clean Single-Line with Expand Trigger */}
                          <td className="py-2 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            {ch.items && ch.items.length > 0 ? (
                              <button
                                type="button"
                                onClick={() => toggleRowExpand(rowKey)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer border transition-all ${
                                  isExpanded
                                    ? 'bg-purple-600 text-white border-purple-700 shadow-xs'
                                    : 'bg-white/5 hover:bg-white/10 text-text-primary border-glass-border hover:border-purple-500/40'
                                }`}
                                title="Click to view all products & variations below"
                              >
                                <Package size={13} className={isExpanded ? 'text-white' : 'text-purple-500'} />
                                <span>{ch.items.length} {ch.items.length === 1 ? 'Product' : 'Products'}</span>
                                <span className="text-[0.68rem] opacity-75 font-mono">({pc} PC)</span>
                                {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                              </button>
                            ) : (
                              <span className="text-text-muted italic text-[0.65rem]">—</span>
                            )}
                          </td>

                          {/* Pieces */}
                          <td className="py-2 px-3 text-center font-bold text-blue-500 font-mono text-xs whitespace-nowrap">
                            {pc} PC
                          </td>

                          {/* Amount */}
                          <td className="py-2 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400 font-mono text-xs whitespace-nowrap">
                            {amount > 0 ? `₹${amount.toLocaleString('en-IN')}` : '—'}
                          </td>

                          {/* Status */}
                          <td className="py-2 px-3 text-center whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-md text-[0.62rem] font-bold bg-emerald-500/15 text-emerald-500 uppercase tracking-wider">
                              {ch.status || 'Issued'}
                            </span>
                          </td>

                          {/* Actions / Print */}
                          <td className="py-2 px-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => setActivePreviewChallan(ch)}
                              className="py-1 px-2 rounded-lg bg-white/5 hover:bg-purple-500 hover:text-white border border-glass-border text-[0.68rem] font-semibold text-text-primary inline-flex items-center gap-1 cursor-pointer transition-all shadow-xs"
                              title="View & Print Challan Slip"
                            >
                              <Printer size={11} />
                              <span>Print</span>
                            </button>
                          </td>
                        </tr>

                        {/* Collapsible Product Details Row (Shown below when clicked) */}
                        {isExpanded && (
                          <tr className="bg-bg-tertiary/70 border-b border-glass-border/60 animate-in fade-in duration-150">
                            <td colSpan={9} className="p-3 pl-4 sm:pl-10">
                              <div className="flex flex-col gap-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-[0.68rem] font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                                    <Package size={13} className="text-purple-500" />
                                    Challan #{ch.challanNo} Dispatched Products ({ch.items?.length || 0} variations • {pc} Total PC)
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => toggleRowExpand(rowKey)}
                                    className="text-[0.68rem] text-text-muted hover:text-text-primary flex items-center gap-1 cursor-pointer"
                                  >
                                    <X size={12} />
                                    <span>Close</span>
                                  </button>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                                  {ch.items?.map((it, itIdx) => (
                                    <div 
                                      key={itIdx}
                                      className="p-2 rounded-xl bg-bg-secondary border border-glass-border flex flex-col gap-0.5 shadow-2xs"
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className="font-mono font-bold text-xs text-text-primary">{it.code}</span>
                                        <span className="text-blue-500 font-bold font-mono text-xs">{it.pc} PC</span>
                                      </div>
                                      <div className="flex items-center justify-between text-[0.65rem] text-text-muted">
                                        <span>{it.size || '8x4'} • {it.grade || 'classic'}</span>
                                        {it.rate ? <span>₹{it.rate}</span> : null}
                                      </div>
                                      {it.batch && (
                                        <span className="text-[0.62rem] text-amber-500/80 font-mono">B: {it.batch}</span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
              {selectedUserChallans.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-glass-border bg-white/[0.03] font-bold text-xs">
                    <td colSpan={5} className="py-2.5 px-3 text-text-primary">
                      Total Summary ({selectedUserChallans.length} Challans)
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold font-mono text-blue-500 text-xs sm:text-sm">
                      {selectedUserStats.totalPieces.toLocaleString('en-IN')} PC
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold font-mono text-emerald-600 dark:text-emerald-400 text-xs sm:text-sm">
                      ₹{selectedUserStats.totalRevenue.toLocaleString('en-IN')}
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        {/* Modals inside Selected User View */}
        {renderCreateEditModal()}
        {renderPdfReportModal()}
        {activePreviewChallan && (
          <ChallanPrintPreview
            challan={activePreviewChallan}
            onClose={() => setActivePreviewChallan(null)}
          />
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW 2: MAIN USERS PAGE (CARDS GRID OR TABLE VIEW)
  // -------------------------------------------------------------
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
              Create warehouse users, manage credentials, and view handled sales & dispatches
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateModal}
          className="btn-primary py-2 px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-lg hover:shadow-xl transition-all"
        >
          <Plus size={16} />
          <span>Create User</span>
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
            <span className="text-[0.68rem] text-text-muted font-medium truncate">
              {superAdminCount > 0 ? 'Admins & Super' : 'Admins'}
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg sm:text-xl font-bold text-purple-600 dark:text-purple-400 leading-tight">
                {adminCount + superAdminCount}
              </span>
              {superAdminCount > 0 && (
                <span className="text-[0.65rem] font-semibold text-amber-500 flex items-center gap-0.5" title="Super Admin count">
                  <Crown size={10} /> {superAdminCount}
                </span>
              )}
            </div>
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

      {/* Control Bar: Search + Role Filter + View Mode Switcher */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white/[0.02] p-2 rounded-2xl border border-glass-border">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" size={15} />
          <input
            type="text"
            placeholder="Search user by name, mobile, branch..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '2.5rem' }}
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

        {/* Right side: Role Filter + View Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5">
          {/* Role Filter Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-glass-border text-xs font-semibold">
            {(['all', 'super_admin', 'admin', 'manager', 'staff'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setSelectedRoleFilter(r)}
                className={`py-1 px-2.5 rounded-lg capitalize transition-colors cursor-pointer ${
                  selectedRoleFilter === r
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                {r === 'all' ? `All (${totalCount})` : r === 'super_admin' ? 'Super Admin' : r}
              </button>
            ))}
          </div>

          {/* View Mode Toggle: Cards vs Table */}
          <div className="flex items-center bg-bg-secondary p-1 rounded-xl border border-glass-border">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-text-muted hover:text-text-primary'
              }`}
              title="Card Grid View"
            >
              <LayoutGrid size={14} />
              <span className="hidden sm:inline">Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-text-muted hover:text-text-primary'
              }`}
              title="Table View"
            >
              <List size={14} />
              <span className="hidden sm:inline">Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* CARDS GRID VIEW */}
      {viewMode === 'cards' ? (
        filteredUsers.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center flex flex-col items-center justify-center gap-2 border border-glass-border">
            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-text-muted">
              <UserCog size={24} />
            </div>
            <span className="font-semibold text-sm text-text-primary">No Users Found</span>
            <p className="text-xs text-text-muted max-w-sm">
              {searchTerm
                ? `No user matches "${searchTerm}".`
                : 'Click "Create User" to add your first user account.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredUsers.map((u) => {
              const metrics = getUserMetrics.get(u.id) || { challansCount: 0, totalPieces: 0, totalRevenue: 0 };
              const initials = u.name
                .split(' ')
                .map(w => w[0])
                .slice(0, 2)
                .join('')
                .toUpperCase() || 'US';
              const isCurrent = currentUser?.id === u.id;

              return (
                <div
                  key={u.id}
                  onClick={() => handleSelectUser(u)}
                  className="group relative glass-panel rounded-3xl p-5 border border-glass-border hover:border-purple-500/50 hover:shadow-xl hover:shadow-purple-500/5 transition-all duration-200 cursor-pointer flex flex-col justify-between overflow-hidden bg-gradient-to-b from-white/[0.03] to-transparent"
                >
                  {/* Accent Top Border Bar */}
                  <div className={`absolute top-0 left-0 right-0 h-1 transition-opacity ${
                    u.role === 'super_admin'
                      ? 'bg-gradient-to-r from-amber-400 via-purple-500 to-pink-500 opacity-90 group-hover:opacity-100'
                      : u.role === 'admin'
                      ? 'bg-gradient-to-r from-purple-500 to-indigo-600 opacity-70 group-hover:opacity-100'
                      : u.role === 'manager'
                      ? 'bg-gradient-to-r from-amber-500 to-orange-600 opacity-70 group-hover:opacity-100'
                      : 'bg-gradient-to-r from-blue-500 to-cyan-600 opacity-70 group-hover:opacity-100'
                  }`} />

                  {/* Header Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center font-bold text-base shadow-sm shrink-0 group-hover:scale-105 transition-transform ${
                        u.role === 'super_admin'
                          ? 'bg-gradient-to-br from-purple-500/25 via-pink-500/25 to-amber-500/25 text-purple-300 border-purple-500/40 shadow-purple-500/20'
                          : u.role === 'admin'
                          ? 'bg-purple-500/20 text-purple-400 border-purple-500/30'
                          : u.role === 'manager'
                          ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                          : 'bg-blue-500/20 text-blue-400 border-blue-500/30'
                      }`}>
                        {initials}
                      </div>

                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-bold text-sm sm:text-base text-text-primary group-hover:text-purple-400 transition-colors truncate">
                            {u.name}
                          </h3>
                          {isCurrent && (
                            <span className="px-1.5 py-0.2 rounded-md bg-blue-500/20 text-blue-400 text-[0.6rem] font-bold">
                              You
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 mt-0.5">
                          {getRoleBadge(u.role)}
                          {u.isActive !== false ? (
                            <span className="text-emerald-500 font-semibold text-[0.68rem] flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Active
                            </span>
                          ) : (
                            <span className="text-rose-500 font-semibold text-[0.68rem] flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              Disabled
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action buttons (Edit / Delete) */}
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(u)}
                        className="p-1.5 rounded-lg text-text-muted hover:text-purple-400 hover:bg-purple-500/10 cursor-pointer transition-colors"
                        title="Edit User"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === u.id || isCurrent}
                        onClick={() => handleDeleteUser(u.id, u.name)}
                        className="p-1.5 rounded-lg text-text-muted hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors disabled:opacity-20"
                        title={isCurrent ? "You cannot delete your own account" : "Delete User"}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {/* Phone & Branch snippet */}
                  <div className="my-3 pt-3 border-t border-glass-border/40 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-text-secondary font-mono">
                      <Phone size={13} className="text-text-muted shrink-0" />
                      <span>+91 {u.phone}</span>
                    </div>

                    <div className="flex items-center gap-1 text-[0.7rem] text-text-muted">
                      <Building2 size={12} className="shrink-0" />
                      <span>{u.branch || 'Ranchi'}</span>
                    </div>
                  </div>

                  {/* Allowed Menus Chips */}
                  <div className="mb-3.5 flex flex-wrap gap-1">
                    {Array.isArray(u.allowedMenus) && u.allowedMenus.length === MENU_DEFINITIONS.length ? (
                      <span className="px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-400 text-[0.62rem] font-semibold border border-purple-500/20">
                        All Menus ({MENU_DEFINITIONS.length})
                      </span>
                    ) : (
                      (u.allowedMenus || []).map((mId) => {
                        const m = MENU_DEFINITIONS.find(def => def.id === mId);
                        return (
                          <span
                            key={mId}
                            className="px-1.5 py-0.5 rounded-md bg-white/5 text-text-secondary text-[0.62rem] font-medium border border-glass-border/60"
                          >
                            {m?.label || mId}
                          </span>
                        );
                      })
                    )}
                  </div>

                  {/* 3 Metric Stats Box (Challans, Pieces, Revenue) */}
                  <div className="grid grid-cols-3 gap-2 p-2.5 rounded-2xl bg-white/[0.03] border border-glass-border/60">
                    {/* Challans */}
                    <div className="flex flex-col items-center justify-center p-1.5 text-center">
                      <span className="text-[0.65rem] text-text-muted font-medium uppercase tracking-wider flex items-center gap-1">
                        <FileText size={11} className="text-purple-400" />
                        Challans
                      </span>
                      <span className="text-sm font-bold text-text-primary mt-0.5 font-mono">
                        {metrics.challansCount}
                      </span>
                    </div>

                    {/* Pieces */}
                    <div className="flex flex-col items-center justify-center p-1.5 text-center border-x border-glass-border/40">
                      <span className="text-[0.65rem] text-text-muted font-medium uppercase tracking-wider flex items-center gap-1">
                        <Package size={11} className="text-blue-500" />
                        Pieces
                      </span>
                      <span className="text-sm font-bold text-blue-500 mt-0.5 font-mono">
                        {metrics.totalPieces.toLocaleString('en-IN')} <span className="text-[0.62rem] font-normal">PC</span>
                      </span>
                    </div>

                    {/* Total Revenue */}
                    <div className="flex flex-col items-center justify-center p-1.5 text-center">
                      <span className="text-[0.65rem] text-text-muted font-medium uppercase tracking-wider flex items-center gap-1">
                        <IndianRupee size={11} className="text-emerald-500" />
                        Total Sale
                      </span>
                      <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 font-mono">
                        ₹{metrics.totalRevenue >= 1000 ? `${(metrics.totalRevenue / 1000).toFixed(1)}k` : metrics.totalRevenue}
                      </span>
                    </div>
                  </div>

                  {/* Click Callout Footer */}
                  <div className="mt-3.5 pt-3 border-t border-glass-border/40 flex items-center justify-between text-xs font-semibold text-purple-400 group-hover:text-purple-300">
                    <span className="flex items-center gap-1.5">
                      <TrendingUp size={14} />
                      View Sales & Challans History
                    </span>
                    <div className="w-6 h-6 rounded-full bg-purple-500/10 flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition-all">
                      <ChevronRight size={14} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* TABLE VIEW (ALTERNATIVE) */
        <div className="glass-panel rounded-3xl border border-glass-border overflow-hidden shadow-lg flex flex-col">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-glass-border bg-white/[0.02] text-[0.68rem] uppercase tracking-wider font-semibold text-text-muted">
                  <th className="py-3 px-4">User Name</th>
                  <th className="py-3 px-4">Mobile / Login ID</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4 text-center">Challans</th>
                  <th className="py-3 px-4 text-center">Dispatched (PC)</th>
                  <th className="py-3 px-4 text-right">Total Sale (₹)</th>
                  <th className="py-3 px-4">Allowed Menus</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-glass-border/40 text-xs">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-text-muted">
                      No users found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const metrics = getUserMetrics.get(u.id) || { challansCount: 0, totalPieces: 0, totalRevenue: 0 };
                    const isCurrent = currentUser?.id === u.id;
                    const initials = u.name.slice(0, 2).toUpperCase();

                    return (
                      <tr
                        key={u.id}
                        onClick={() => handleSelectUser(u)}
                        className="hover:bg-purple-500/[0.04] transition-colors cursor-pointer group"
                      >
                        {/* Name */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-purple-500/10 text-purple-400 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                              {initials}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-text-primary text-xs sm:text-sm group-hover:text-purple-400 transition-colors">
                                {u.name}
                              </span>
                              {isCurrent && (
                                <span className="px-1.5 py-0.2 rounded-md bg-blue-500/20 text-blue-400 text-[0.6rem] font-bold">
                                  You
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Mobile */}
                        <td className="py-3.5 px-4 font-mono font-medium">
                          <a
                            href={`tel:${u.phone}`}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1.5 text-blue-500 hover:underline"
                          >
                            <Phone size={12} className="shrink-0 text-text-muted" />
                            <span>+91 {u.phone}</span>
                          </a>
                        </td>

                        {/* Role */}
                        <td className="py-3.5 px-4">
                          {getRoleBadge(u.role)}
                        </td>

                        {/* Challans */}
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-block px-2.5 py-1 rounded-full bg-purple-500/10 text-purple-400 font-bold text-xs font-mono">
                            {metrics.challansCount}
                          </span>
                        </td>

                        {/* Dispatched */}
                        <td className="py-3.5 px-4 text-center font-bold text-blue-500 font-mono text-xs">
                          {metrics.totalPieces.toLocaleString('en-IN')} PC
                        </td>

                        {/* Total Sale */}
                        <td className="py-3.5 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400 font-mono text-xs sm:text-sm">
                          ₹{metrics.totalRevenue.toLocaleString('en-IN')}
                        </td>

                        {/* Allowed Menus */}
                        <td className="py-3.5 px-4">
                          {Array.isArray(u.allowedMenus) && u.allowedMenus.length === MENU_DEFINITIONS.length ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[0.68rem] font-semibold">
                              All Menus ({MENU_DEFINITIONS.length})
                            </span>
                          ) : (
                            <span className="text-text-muted text-[0.72rem]">
                              {u.allowedMenus?.length || 0} modules
                            </span>
                          )}
                        </td>

                        {/* Branch */}
                        <td className="py-3.5 px-4 text-text-secondary">
                          <div className="flex items-center gap-1">
                            <Building2 size={12} className="text-text-muted shrink-0" />
                            <span>{u.branch || 'Ranchi'}</span>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          {u.isActive !== false ? (
                            <span className="inline-flex items-center gap-1 text-emerald-500 font-semibold text-[0.72rem]">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-rose-500 font-semibold text-[0.72rem]">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              Disabled
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(u)}
                              className="p-1.5 rounded-lg text-text-muted hover:text-purple-400 hover:bg-purple-500/10 cursor-pointer transition-colors"
                              title="Edit User"
                            >
                              <Edit3 size={15} />
                            </button>

                            <button
                              type="button"
                              disabled={deletingId === u.id || isCurrent}
                              onClick={() => handleDeleteUser(u.id, u.name)}
                              className="p-1.5 rounded-lg text-text-muted hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors disabled:opacity-20"
                              title={isCurrent ? "You cannot delete your own account" : "Delete User"}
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
      )}

      {/* Main Page Modals */}
      {renderCreateEditModal()}
    </div>
  );
}
