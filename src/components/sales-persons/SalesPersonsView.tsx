'use client';

import React, { useState, useMemo } from 'react';
import { 
  UserCheck2, 
  Plus, 
  Search, 
  Phone, 
  Building2, 
  Edit3, 
  Trash2, 
  X, 
  AlertCircle, 
  CheckCircle2, 
  User as UserIcon,
  Briefcase,
  TrendingUp,
  FileText,
  Printer,
  ChevronRight,
  LayoutGrid,
  List,
  Calendar,
  Package,
  IndianRupee
} from 'lucide-react';
import { ChallanRecord } from '../billing/BillingView';
import ChallanPrintPreview from '../billing/ChallanPrintPreview';

export interface SalesPersonItem {
  id: string;
  name: string;
  phone?: string;
  branch: string;
  isActive: boolean;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface SalesPersonsViewProps {
  initialSalesPersons: SalesPersonItem[];
  initialChallans?: ChallanRecord[];
}

export default function SalesPersonsView({ 
  initialSalesPersons,
  initialChallans = []
}: SalesPersonsViewProps) {
  const [salesPersons, setSalesPersons] = useState<SalesPersonItem[]>(initialSalesPersons);
  const [challans] = useState<ChallanRecord[]>(initialChallans);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  // Selected Sales Person for Sales History Drawer / Modal
  const [selectedSalesPerson, setSelectedSalesPerson] = useState<SalesPersonItem | null>(null);
  const [salesSearchTerm, setSalesSearchTerm] = useState('');
  const [activePreviewChallan, setActivePreviewChallan] = useState<ChallanRecord | null>(null);

  // Modal State for Add / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SalesPersonItem | null>(null);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formBranch, setFormBranch] = useState('Delhi');
  const [formIsActive, setFormIsActive] = useState(true);
  const [formNotes, setFormNotes] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  const handleOpenCreateModal = () => {
    setEditingItem(null);
    setFormName('');
    setFormPhone('');
    setFormBranch('Delhi');
    setFormIsActive(true);
    setFormNotes('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (sp: SalesPersonItem) => {
    setEditingItem(sp);
    setFormName(sp.name);
    setFormPhone(sp.phone || '');
    setFormBranch(sp.branch || 'Delhi');
    setFormIsActive(sp.isActive !== false);
    setFormNotes(sp.notes || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formName.trim()) {
      setFormError('Sales person name is required.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        name: formName.trim(),
        phone: formPhone.trim(),
        branch: formBranch.trim() || 'Delhi',
        isActive: formIsActive,
        notes: formNotes.trim()
      };

      if (editingItem) {
        // UPDATE
        const res = await fetch(`/api/sales-persons/${editingItem.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to update sales person');
        }

        setSalesPersons(prev => prev.map(s => s.id === editingItem.id ? data.data : s));
        if (selectedSalesPerson?.id === editingItem.id) {
          setSelectedSalesPerson(data.data);
        }
        showToast(`Sales Person "${payload.name}" updated successfully`);
      } else {
        // CREATE
        const res = await fetch('/api/sales-persons', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to create sales person');
        }

        setSalesPersons(prev => [data.data, ...prev]);
        showToast(`New Sales Person "${payload.name}" added successfully`);
      }

      setIsModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error saving sales person';
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove sales person "${name}"?`)) {
      return;
    }

    setDeletingId(id);
    try {
      const res = await fetch(`/api/sales-persons/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.success) {
        setSalesPersons(prev => prev.filter(s => s.id !== id));
        if (selectedSalesPerson?.id === id) {
          setSelectedSalesPerson(null);
        }
        showToast(`Sales Person "${name}" deleted`);
      } else {
        alert(data.error || 'Failed to delete sales person');
      }
    } catch (err) {
      console.error('Delete error:', err);
    } finally {
      setDeletingId(null);
    }
  };

  // Helper: compute sales & challans metrics per sales person
  const getSalesPersonMetrics = useMemo(() => {
    const metricsMap = new Map<string, { challansCount: number; totalPieces: number; totalRevenue: number; lastDate?: string }>();

    salesPersons.forEach(sp => {
      const spNameClean = (sp.name || '').trim().toLowerCase();
      const spChallans = challans.filter(c => 
        (c.salesPerson || '').trim().toLowerCase() === spNameClean
      );

      let totalPieces = 0;
      let totalRevenue = 0;
      let lastDate = '';

      spChallans.forEach(c => {
        const pc = Number(c.totalPieces) || 
          (c.items ? c.items.reduce((sum, it) => sum + (Number(it.pc) || 0), 0) : 0);
        totalPieces += pc;

        const rev = Number(c.totalAmount) || 
          (c.items ? c.items.reduce((sum, it) => sum + ((Number(it.rate) || 0) * (Number(it.pc) || 0)), 0) : 0);
        totalRevenue += rev;

        if (c.date && (!lastDate || new Date(c.date) > new Date(lastDate))) {
          lastDate = c.date;
        }
      });

      metricsMap.set(sp.id, {
        challansCount: spChallans.length,
        totalPieces,
        totalRevenue,
        lastDate
      });
    });

    return metricsMap;
  }, [salesPersons, challans]);

  // Overall statistics
  const totalCount = salesPersons.length;
  const activeCount = salesPersons.filter(s => s.isActive !== false).length;
  const totalDispatchedPiecesAll = useMemo(() => {
    let total = 0;
    getSalesPersonMetrics.forEach(m => { total += m.totalPieces; });
    return total;
  }, [getSalesPersonMetrics]);

  const totalRevenueAll = useMemo(() => {
    let total = 0;
    getSalesPersonMetrics.forEach(m => { total += m.totalRevenue; });
    return total;
  }, [getSalesPersonMetrics]);

  // Filtered sales persons
  const filtered = useMemo(() => {
    if (!searchTerm.trim()) return salesPersons;
    const lower = searchTerm.toLowerCase();
    return salesPersons.filter(s => 
      s.name.toLowerCase().includes(lower) ||
      (s.phone && s.phone.includes(lower)) ||
      s.branch.toLowerCase().includes(lower) ||
      (s.notes && s.notes.toLowerCase().includes(lower))
    );
  }, [salesPersons, searchTerm]);

  // Challans for selected sales person
  const selectedPersonChallans = useMemo(() => {
    if (!selectedSalesPerson) return [];
    const spNameClean = (selectedSalesPerson.name || '').trim().toLowerCase();
    const list = challans.filter(c => 
      (c.salesPerson || '').trim().toLowerCase() === spNameClean
    );

    if (!salesSearchTerm.trim()) return list;
    const lower = salesSearchTerm.toLowerCase();
    return list.filter(c => 
      c.challanNo?.toLowerCase().includes(lower) ||
      c.partyName?.toLowerCase().includes(lower) ||
      c.items?.some(it => 
        it.code?.toLowerCase().includes(lower) || 
        it.grade?.toLowerCase().includes(lower) ||
        it.size?.toLowerCase().includes(lower)
      )
    );
  }, [selectedSalesPerson, challans, salesSearchTerm]);

  // Metrics for currently selected person
  const selectedPersonStats = useMemo(() => {
    if (!selectedSalesPerson) return { challansCount: 0, totalPieces: 0, totalRevenue: 0 };
    return getSalesPersonMetrics.get(selectedSalesPerson.id) || { challansCount: 0, totalPieces: 0, totalRevenue: 0 };
  }, [selectedSalesPerson, getSalesPersonMetrics]);

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto pb-16">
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
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-md">
            <UserCheck2 size={24} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              Sales Persons (S.P.)
            </h1>
            <p className="text-xs text-text-muted mt-0.5">
              Click any sales person card below to view their sales records, dispatched challans & analytics
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateModal}
          className="btn-primary py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-lg hover:shadow-xl transition-all w-full sm:w-auto"
        >
          <Plus size={16} />
          <span>+ Add Sales Person</span>
        </button>
      </div>

      {/* Top 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {/* Representatives */}
        <div className="glass-panel p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-glass-border flex items-center gap-2.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <Briefcase size={18} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.65rem] sm:text-[0.68rem] text-text-muted font-medium truncate">Total Representatives</span>
            <span className="text-base sm:text-xl font-bold text-text-primary leading-tight">
              {totalCount}
            </span>
          </div>
        </div>

        {/* Active Reps */}
        <div className="glass-panel p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-glass-border flex items-center gap-2.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.65rem] sm:text-[0.68rem] text-text-muted font-medium truncate">Active on Challans</span>
            <span className="text-base sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 leading-tight">
              {activeCount}
            </span>
          </div>
        </div>

        {/* Total Pieces Dispatched */}
        <div className="glass-panel p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-glass-border flex items-center gap-2.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
            <Package size={18} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.65rem] sm:text-[0.68rem] text-text-muted font-medium truncate">Total Dispatched</span>
            <span className="text-base sm:text-xl font-bold text-blue-500 leading-tight">
              {totalDispatchedPiecesAll.toLocaleString('en-IN')} <span className="text-[0.65rem] sm:text-xs font-normal">PC</span>
            </span>
          </div>
        </div>

        {/* Total Revenue */}
        <div className="glass-panel p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-glass-border flex items-center gap-2.5 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
            <IndianRupee size={18} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.65rem] sm:text-[0.68rem] text-text-muted font-medium truncate">Total Sales Revenue</span>
            <span className="text-base sm:text-xl font-bold text-indigo-500 leading-tight">
              ₹{totalRevenueAll.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* Control Bar: Search + View Switcher */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white/[0.02] p-2 rounded-2xl border border-glass-border">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" size={15} />
          <input
            type="text"
            placeholder="Search Sales Person by name, phone or branch..."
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

        {/* View Mode Toggle & Count */}
        <div className="flex items-center justify-between sm:justify-end gap-3 px-1">
          <span className="text-xs text-text-muted font-medium">
            Showing <span className="font-semibold text-text-primary">{filtered.length}</span> representatives
          </span>

          <div className="flex items-center bg-white/5 p-1 rounded-xl border border-glass-border">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-amber-500 text-white shadow-md font-semibold'
                  : 'text-text-muted hover:text-text-primary'
              }`}
              title="Card View"
            >
              <LayoutGrid size={15} />
              <span className="hidden md:inline">Cards</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-amber-500 text-white shadow-md font-semibold'
                  : 'text-text-muted hover:text-text-primary'
              }`}
              title="Table View"
            >
              <List size={15} />
              <span className="hidden md:inline">Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* MAIN VIEW: CARDS (DEFAULT) */}
      {viewMode === 'cards' ? (
        filtered.length === 0 ? (
          <div className="glass-panel p-12 rounded-3xl border border-glass-border text-center flex flex-col items-center justify-center gap-2">
            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-text-muted">
              <UserIcon size={24} />
            </div>
            <span className="font-semibold text-sm text-text-primary">No Sales Persons Found</span>
            <p className="text-xs text-text-muted max-w-sm">
              {searchTerm
                ? `No sales representative matches "${searchTerm}".`
                : 'Click "+ Add Sales Person" to create your first sales representative.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((sp) => {
              const metrics = getSalesPersonMetrics.get(sp.id) || { challansCount: 0, totalPieces: 0, totalRevenue: 0 };
              const initials = sp.name
                .split(' ')
                .map(w => w[0])
                .slice(0, 2)
                .join('')
                .toUpperCase() || 'SP';

              return (
                <div
                  key={sp.id}
                  onClick={() => setSelectedSalesPerson(sp)}
                  className="group relative glass-panel rounded-3xl p-5 border border-glass-border hover:border-amber-500/50 hover:shadow-xl hover:shadow-amber-500/5 transition-all duration-200 cursor-pointer flex flex-col justify-between overflow-hidden bg-gradient-to-b from-white/[0.03] to-transparent"
                >
                  {/* Accent Top Border Bar */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 opacity-60 group-hover:opacity-100 transition-opacity" />

                  {/* Header Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/30 text-amber-500 border border-amber-500/30 flex items-center justify-center font-bold text-base shadow-sm shrink-0 group-hover:scale-105 transition-transform">
                        {initials}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-sm sm:text-base text-text-primary group-hover:text-amber-500 transition-colors truncate">
                            {sp.name}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1.5 text-[0.72rem] text-text-muted mt-0.5">
                          <Building2 size={12} className="shrink-0" />
                          <span>{sp.branch || 'Delhi Hub'}</span>
                          <span>•</span>
                          {sp.isActive !== false ? (
                            <span className="text-emerald-500 font-semibold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Active
                            </span>
                          ) : (
                            <span className="text-rose-500 font-semibold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              Inactive
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action buttons (Edit / Delete) */}
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(sp)}
                        className="p-1.5 rounded-lg text-text-muted hover:text-blue-500 hover:bg-blue-500/10 cursor-pointer transition-colors"
                        title="Edit Sales Person"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === sp.id}
                        onClick={() => handleDelete(sp.id, sp.name)}
                        className="p-1.5 rounded-lg text-text-muted hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors disabled:opacity-30"
                        title="Delete Sales Person"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {/* Phone / Notes snippet */}
                  <div className="my-3.5 pt-3 border-t border-glass-border/40 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-text-secondary font-mono">
                      <Phone size={13} className="text-text-muted shrink-0" />
                      {sp.phone ? (
                        <span>{sp.phone}</span>
                      ) : (
                        <span className="text-text-muted italic text-[0.72rem]">No phone added</span>
                      )}
                    </div>
                    {metrics.lastDate && (
                      <span className="text-[0.68rem] text-text-muted flex items-center gap-1">
                        <Calendar size={11} />
                        {metrics.lastDate}
                      </span>
                    )}
                  </div>

                  {/* 3 Metric Stats Box */}
                  <div className="grid grid-cols-3 gap-2 p-2.5 rounded-2xl bg-white/[0.03] border border-glass-border/60">
                    {/* Challans */}
                    <div className="flex flex-col items-center justify-center p-1.5 text-center">
                      <span className="text-[0.65rem] text-text-muted font-medium uppercase tracking-wider flex items-center gap-1">
                        <FileText size={11} className="text-amber-500" />
                        Challans
                      </span>
                      <span className="text-sm font-bold text-text-primary mt-0.5">
                        {metrics.challansCount}
                      </span>
                    </div>

                    {/* Pieces */}
                    <div className="flex flex-col items-center justify-center p-1.5 text-center border-x border-glass-border/40">
                      <span className="text-[0.65rem] text-text-muted font-medium uppercase tracking-wider flex items-center gap-1">
                        <Package size={11} className="text-blue-500" />
                        Pieces
                      </span>
                      <span className="text-sm font-bold text-blue-500 mt-0.5">
                        {metrics.totalPieces.toLocaleString('en-IN')} <span className="text-[0.65rem] font-normal">PC</span>
                      </span>
                    </div>

                    {/* Total Revenue */}
                    <div className="flex flex-col items-center justify-center p-1.5 text-center">
                      <span className="text-[0.65rem] text-text-muted font-medium uppercase tracking-wider flex items-center gap-1">
                        <IndianRupee size={11} className="text-emerald-500" />
                        Total Sale
                      </span>
                      <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                        ₹{metrics.totalRevenue >= 1000 ? `${(metrics.totalRevenue / 1000).toFixed(1)}k` : metrics.totalRevenue}
                      </span>
                    </div>
                  </div>

                  {/* Click Callout Footer */}
                  <div className="mt-4 pt-3 border-t border-glass-border/40 flex items-center justify-between text-xs font-semibold text-amber-500 group-hover:text-amber-400">
                    <span className="flex items-center gap-1.5">
                      <TrendingUp size={14} />
                      View Sales & Challans History
                    </span>
                    <div className="w-6 h-6 rounded-full bg-amber-500/10 flex items-center justify-center group-hover:bg-amber-500 group-hover:text-white transition-all">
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
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-glass-border bg-white/[0.02] text-[0.68rem] uppercase tracking-wider font-semibold text-text-muted">
                  <th className="py-3 px-4">Sales Representative (S.P.)</th>
                  <th className="py-3 px-4">Mobile / Contact</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4 text-center">Challans</th>
                  <th className="py-3 px-4 text-center">Dispatched (PC)</th>
                  <th className="py-3 px-4 text-right">Total Sale (₹)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-glass-border/40 text-xs">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-text-muted">
                      No sales representatives found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((sp) => {
                    const metrics = getSalesPersonMetrics.get(sp.id) || { challansCount: 0, totalPieces: 0, totalRevenue: 0 };
                    return (
                      <tr
                        key={sp.id}
                        onClick={() => setSelectedSalesPerson(sp)}
                        className="hover:bg-amber-500/[0.04] transition-colors cursor-pointer group"
                      >
                        {/* Name */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                              {sp.name.slice(0, 2)}
                            </div>
                            <div className="flex flex-col">
                              <span className="font-bold text-text-primary text-xs sm:text-sm group-hover:text-amber-500 transition-colors">
                                {sp.name}
                              </span>
                              {sp.notes && (
                                <span className="text-[0.68rem] text-text-muted truncate max-w-xs">
                                  {sp.notes}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Phone */}
                        <td className="py-3.5 px-4 font-mono font-medium">
                          {sp.phone ? (
                            <span className="flex items-center gap-1.5 text-text-secondary">
                              <Phone size={12} className="shrink-0 text-text-muted" />
                              {sp.phone}
                            </span>
                          ) : (
                            <span className="text-text-muted italic">—</span>
                          )}
                        </td>

                        {/* Branch */}
                        <td className="py-3.5 px-4">
                          <span className="font-medium text-text-secondary">{sp.branch || 'Delhi'}</span>
                        </td>

                        {/* Challans Count */}
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-block px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-500 font-bold text-xs">
                            {metrics.challansCount}
                          </span>
                        </td>

                        {/* Dispatched PC */}
                        <td className="py-3.5 px-4 text-center font-semibold text-blue-500">
                          {metrics.totalPieces.toLocaleString('en-IN')} PC
                        </td>

                        {/* Revenue */}
                        <td className="py-3.5 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          ₹{metrics.totalRevenue.toLocaleString('en-IN')}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 text-center">
                          {sp.isActive !== false ? (
                            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-[0.72rem]">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-rose-500 font-semibold text-[0.72rem]">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              Inactive
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(sp)}
                              className="p-1.5 rounded-lg text-text-muted hover:text-blue-500 hover:bg-blue-500/10 cursor-pointer transition-colors"
                              title="Edit Sales Person"
                            >
                              <Edit3 size={15} />
                            </button>

                            <button
                              type="button"
                              disabled={deletingId === sp.id}
                              onClick={() => handleDelete(sp.id, sp.name)}
                              className="p-1.5 rounded-lg text-text-muted hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors disabled:opacity-30"
                              title="Delete Sales Person"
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

      {/* SALES HISTORY DRAWER / MODAL FOR SELECTED SALES PERSON */}
      {selectedSalesPerson && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200"
          onClick={() => {
            setSelectedSalesPerson(null);
            setSalesSearchTerm('');
          }}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl bg-bg-secondary border border-glass-border rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-2xl flex flex-col gap-4 sm:gap-5 max-h-[92vh] overflow-y-auto"
          >
            {/* Modal Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 sm:pb-4 border-b border-glass-border gap-3 sm:gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center font-bold text-base sm:text-lg shrink-0">
                  {selectedSalesPerson.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-bold text-base sm:text-xl text-text-primary">
                      {selectedSalesPerson.name}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 text-[0.65rem] sm:text-[0.68rem] font-bold">
                      Sales Rep (S.P.)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-text-muted mt-0.5 flex-wrap">
                    <span>Branch: {selectedSalesPerson.branch || 'Delhi'}</span>
                    {selectedSalesPerson.phone && (
                      <>
                        <span>•</span>
                        <span className="font-mono text-text-secondary">{selectedSalesPerson.phone}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-glass-border/40">
                <button
                  type="button"
                  onClick={() => {
                    handleOpenEditModal(selectedSalesPerson);
                  }}
                  className="py-1.5 px-3 rounded-xl border border-glass-border text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer flex items-center gap-1.5"
                >
                  <Edit3 size={13} />
                  <span>Edit Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSalesPerson(null);
                    setSalesSearchTerm('');
                  }}
                  className="p-1.5 sm:p-2 rounded-xl text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Rep KPI Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
              <div className="glass-panel p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-glass-border flex flex-col">
                <span className="text-[0.65rem] sm:text-[0.68rem] text-text-muted font-medium flex items-center gap-1">
                  <FileText size={12} className="text-amber-500" />
                  Total Challans Issued
                </span>
                <span className="text-lg sm:text-2xl font-bold text-text-primary mt-1">
                  {selectedPersonStats.challansCount}
                </span>
              </div>

              <div className="glass-panel p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-glass-border flex flex-col">
                <span className="text-[0.65rem] sm:text-[0.68rem] text-text-muted font-medium flex items-center gap-1">
                  <Package size={12} className="text-blue-500" />
                  Total Dispatched
                </span>
                <span className="text-lg sm:text-2xl font-bold text-blue-500 mt-1">
                  {selectedPersonStats.totalPieces.toLocaleString('en-IN')} <span className="text-xs font-normal">PC</span>
                </span>
              </div>

              <div className="glass-panel p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-glass-border flex flex-col">
                <span className="text-[0.65rem] sm:text-[0.68rem] text-text-muted font-medium flex items-center gap-1">
                  <IndianRupee size={12} className="text-emerald-500" />
                  Total Sales Value
                </span>
                <span className="text-lg sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                  ₹{selectedPersonStats.totalRevenue.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Challans List Section */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="font-bold text-sm sm:text-base text-text-primary flex items-center gap-2">
                  <TrendingUp size={16} className="text-amber-500" />
                  <span>Sales & Dispatches History</span>
                  <span className="text-xs font-normal text-text-muted">
                    ({selectedPersonChallans.length} challans)
                  </span>
                </h3>

                {/* Filter Search inside modal */}
                <div className="relative min-w-[240px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" size={13} />
                  <input
                    type="text"
                    placeholder="Filter by Challan #, Party, item..."
                    value={salesSearchTerm}
                    onChange={(e) => setSalesSearchTerm(e.target.value)}
                    className="glass-input !pl-9 pr-7 py-1.5 rounded-xl text-xs w-full"
                  />
                  {salesSearchTerm && (
                    <button
                      type="button"
                      onClick={() => setSalesSearchTerm('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              </div>

              {/* Challans Cards / Table in Drawer */}
              {selectedPersonChallans.length === 0 ? (
                <div className="p-8 rounded-2xl border border-dashed border-glass-border flex flex-col items-center justify-center text-center gap-2">
                  <FileText size={28} className="text-text-muted opacity-40" />
                  <span className="text-sm font-semibold text-text-primary">
                    {salesSearchTerm ? 'No matching challans found' : 'No Sales or Challans Yet'}
                  </span>
                  <p className="text-xs text-text-muted max-w-sm">
                    {salesSearchTerm
                      ? `No challan matched "${salesSearchTerm}".`
                      : `When "${selectedSalesPerson.name}" is chosen as the Sales Person on Delivery Challans, all dispatches and sales will show up here.`}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {selectedPersonChallans.map((ch) => {
                    const pc = Number(ch.totalPieces) || 
                      (ch.items ? ch.items.reduce((s, it) => s + (Number(it.pc) || 0), 0) : 0);
                    const amount = Number(ch.totalAmount) || 
                      (ch.items ? ch.items.reduce((s, it) => s + ((Number(it.rate) || 0) * (Number(it.pc) || 0)), 0) : 0);

                    return (
                      <div
                        key={ch.id || ch.challanNo}
                        className="p-3.5 rounded-2xl bg-white/[0.02] hover:bg-white/[0.05] border border-glass-border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        {/* Challan Info */}
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                            <FileText size={18} />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono font-bold text-xs sm:text-sm text-text-primary">
                                {ch.challanNo}
                              </span>
                              <span className="text-xs text-text-muted font-medium flex items-center gap-1">
                                <Calendar size={11} />
                                {ch.date}
                              </span>
                              {ch.status && (
                                <span className="px-2 py-0.5 rounded-md text-[0.65rem] font-bold bg-emerald-500/15 text-emerald-500 uppercase">
                                  {ch.status}
                                </span>
                              )}
                            </div>

                            <span className="text-xs font-semibold text-text-secondary mt-1 truncate">
                              Party: {ch.partyName || 'Direct Cash / Walk-in'}
                            </span>

                            {/* Line items pills */}
                            {ch.items && ch.items.length > 0 && (
                              <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                                {ch.items.slice(0, 3).map((it, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-0.5 rounded-md bg-white/5 border border-glass-border text-[0.68rem] text-text-muted font-mono"
                                  >
                                    {it.code} ({it.size}) × {it.pc} PC
                                  </span>
                                ))}
                                {ch.items.length > 3 && (
                                  <span className="text-[0.68rem] text-text-muted font-medium">
                                    +{ch.items.length - 3} more
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Amount & Print Action */}
                        <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-glass-border/40">
                          <div className="flex flex-col sm:items-end">
                            <span className="text-sm font-bold text-text-primary">
                              {pc} <span className="text-xs font-normal text-text-muted">PC</span>
                            </span>
                            {amount > 0 && (
                              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                ₹{amount.toLocaleString('en-IN')}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setActivePreviewChallan(ch)}
                            className="py-1.5 px-3 rounded-xl bg-white/5 hover:bg-amber-500 hover:text-white border border-glass-border text-xs font-semibold text-text-primary flex items-center gap-1.5 cursor-pointer transition-all shadow-sm"
                            title="View / Print Challan"
                          >
                            <Printer size={13} />
                            <span>Print</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end pt-3 border-t border-glass-border">
              <button
                type="button"
                onClick={() => {
                  setSelectedSalesPerson(null);
                  setSalesSearchTerm('');
                }}
                className="py-2 px-5 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-text-primary cursor-pointer transition-all"
              >
                Close Sales History
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT PREVIEW MODAL */}
      {activePreviewChallan && (
        <ChallanPrintPreview
          challan={activePreviewChallan}
          onClose={() => setActivePreviewChallan(null)}
        />
      )}

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200"
          onClick={() => setIsModalOpen(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-bg-secondary border border-glass-border rounded-3xl p-5 sm:p-7 shadow-2xl flex flex-col gap-5 max-h-[92vh] overflow-y-auto"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-glass-border">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                  <UserCheck2 size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-base sm:text-lg text-text-primary">
                    {editingItem ? 'Edit Sales Person' : 'Add New Sales Person'}
                  </h3>
                  <p className="text-[0.68rem] text-text-muted">
                    This representative will be selectable as S.P. on Challans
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

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {/* Name */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Sales Person Name (S.P.) *
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Tehseen Sir / Pushpranjan Sir"
                  className="glass-input text-xs font-semibold py-2.5 rounded-xl"
                  autoFocus
                />
              </div>

              {/* Phone */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Mobile Number (Optional)
                </label>
                <input
                  type="tel"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="glass-input text-xs font-mono py-2 rounded-xl"
                />
              </div>

              {/* Branch & Status */}
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-text-secondary">Branch</label>
                  <input
                    type="text"
                    value={formBranch}
                    onChange={(e) => setFormBranch(e.target.value)}
                    placeholder="Delhi"
                    className="glass-input text-xs py-2 rounded-xl"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-text-secondary">Status</label>
                  <select
                    value={formIsActive ? 'active' : 'inactive'}
                    onChange={(e) => setFormIsActive(e.target.value === 'active')}
                    className="glass-input text-xs py-2 rounded-xl bg-bg-secondary cursor-pointer"
                  >
                    <option value="active">Active (Selectable)</option>
                    <option value="inactive">Inactive (Hidden)</option>
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="e.g. Senior sales executive for North region"
                  className="glass-input text-xs py-2 rounded-xl resize-none"
                />
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-glass-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="py-2 px-4 rounded-xl text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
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
                      <span>{editingItem ? 'Save Changes' : 'Add Sales Person'}</span>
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
