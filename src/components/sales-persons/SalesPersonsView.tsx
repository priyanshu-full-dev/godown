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
  TrendingUp, 
  FileText, 
  Printer, 
  ChevronRight, 
  Calendar, 
  Package, 
  IndianRupee, 
  ArrowLeft,
  FileDown,
  Briefcase,
  LayoutGrid,
  List,
  User as UserIcon,
  ChevronDown,
  ChevronUp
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

export default function SalesPersonsView({ 
  initialSalesPersons,
  initialChallans = []
}: SalesPersonsViewProps) {
  const [salesPersons, setSalesPersons] = useState<SalesPersonItem[]>(initialSalesPersons);
  const [challans] = useState<ChallanRecord[]>(initialChallans);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  // Selected Sales Person for Sales History View
  const [selectedSalesPerson, setSelectedSalesPerson] = useState<SalesPersonItem | null>(null);
  const [salesSearchTerm, setSalesSearchTerm] = useState('');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [showPdfReport, setShowPdfReport] = useState(false);
  const [activePreviewChallan, setActivePreviewChallan] = useState<ChallanRecord | null>(null);
  const [expandedChallanKeys, setExpandedChallanKeys] = useState<Set<string>>(new Set());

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
  const [editingItem, setEditingItem] = useState<SalesPersonItem | null>(null);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formBranch, setFormBranch] = useState('Ranchi');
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
    setFormBranch('Ranchi');
    setFormIsActive(true);
    setFormNotes('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (sp: SalesPersonItem) => {
    setEditingItem(sp);
    setFormName(sp.name);
    setFormPhone(sp.phone || '');
    setFormBranch(sp.branch || 'Ranchi');
    setFormIsActive(sp.isActive !== false);
    setFormNotes(sp.notes || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formName.trim()) {
      setFormError('Please enter sales representative name.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: formName.trim(),
        phone: formPhone.trim(),
        branch: formBranch.trim() || 'Ranchi',
        isActive: formIsActive,
        notes: formNotes.trim()
      };

      if (editingItem) {
        // UPDATE
        const res = await fetch(`/api/sales-persons/${editingItem.id}`, {
          method: 'PATCH',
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
          throw new Error(data.error || 'Failed to add sales person');
        }

        setSalesPersons(prev => [data.data, ...prev]);
        showToast(`Sales Person "${payload.name}" added successfully`);
      }

      setIsModalOpen(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'An error occurred while saving.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;

    setDeletingId(id);
    try {
      const res = await fetch(`/api/sales-persons/${id}`, {
        method: 'DELETE'
      });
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
    } catch {
      alert('Network error while deleting.');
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

  // Filtered sales persons on main page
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

  // Available unique months for selected sales person
  const availableMonths = useMemo(() => {
    if (!selectedSalesPerson) return [];
    const spNameClean = (selectedSalesPerson.name || '').trim().toLowerCase();
    const spChallans = challans.filter(c => 
      (c.salesPerson || '').trim().toLowerCase() === spNameClean
    );

    const map = new Map<string, string>();
    spChallans.forEach(c => {
      const parsed = parseChallanMonthKey(c.date);
      if (parsed) {
        map.set(parsed.key, parsed.label);
      }
    });

    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [selectedSalesPerson, challans]);

  // Challans for selected sales person (filtered by month & search term)
  const selectedPersonChallans = useMemo(() => {
    if (!selectedSalesPerson) return [];
    const spNameClean = (selectedSalesPerson.name || '').trim().toLowerCase();
    let list = challans.filter(c => 
      (c.salesPerson || '').trim().toLowerCase() === spNameClean
    );

    // Filter by selected month
    if (selectedMonth !== 'all') {
      list = list.filter(c => {
        const parsed = parseChallanMonthKey(c.date);
        return parsed && parsed.key === selectedMonth;
      });
    }

    // Filter by search term
    if (salesSearchTerm.trim()) {
      const lower = salesSearchTerm.toLowerCase();
      list = list.filter(c => 
        c.challanNo?.toLowerCase().includes(lower) ||
        c.partyName?.toLowerCase().includes(lower) ||
        c.items?.some(it => 
          it.code?.toLowerCase().includes(lower) || 
          it.grade?.toLowerCase().includes(lower) ||
          it.size?.toLowerCase().includes(lower)
        )
      );
    }

    return list;
  }, [selectedSalesPerson, challans, selectedMonth, salesSearchTerm]);

  // Metrics for selected sales person calculated on current month selection
  const selectedPersonStats = useMemo(() => {
    let pieces = 0;
    let revenue = 0;
    selectedPersonChallans.forEach(c => {
      const pc = Number(c.totalPieces) || 
        (c.items ? c.items.reduce((sum, it) => sum + (Number(it.pc) || 0), 0) : 0);
      pieces += pc;

      const rev = Number(c.totalAmount) || 
        (c.items ? c.items.reduce((sum, it) => sum + ((Number(it.rate) || 0) * (Number(it.pc) || 0)), 0) : 0);
      revenue += rev;
    });

    return {
      challansCount: selectedPersonChallans.length,
      totalPieces: pieces,
      totalRevenue: revenue
    };
  }, [selectedPersonChallans]);

  // Reusable Create/Edit Modal Component
  const renderCreateEditModal = () => {
    if (!isModalOpen) return null;
    return (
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
                  {editingItem ? 'Edit Sales Representative' : 'Add New Sales Person'}
                </h3>
                <p className="text-[0.68rem] text-text-muted">
                  Used as the Sales Person (S.P.) on Delivery Challans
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
                  placeholder="Ranchi"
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
                    <span>{editingItem ? 'Save Changes' : 'Add Sales Person'}</span>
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
    if (!showPdfReport || !selectedSalesPerson) return null;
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
            <FileDown size={18} className="text-amber-500" />
            <div>
              <span className="font-bold text-sm text-text-primary block">
                Monthly Sales & Dispatches Statement
              </span>
              <span className="text-[0.68rem] text-text-muted">
                {selectedSalesPerson.name} • Period: {periodLabel}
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
                Sales Statement
              </span>
              <p className="text-[0.7rem] text-slate-600">
                Date: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </p>
              <p className="text-[0.7rem] font-bold text-slate-800">
                Period: {periodLabel}
              </p>
            </div>
          </div>

          {/* Representative Metadata & Summary Card */}
          <div className="grid grid-cols-2 gap-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 mb-4">
            <div>
              <span className="text-[0.65rem] font-bold text-slate-500 uppercase tracking-wider block">
                Sales Representative (S.P.)
              </span>
              <span className="text-sm font-black text-slate-900 block mt-0.5">
                {selectedSalesPerson.name}
              </span>
              <span className="text-[0.72rem] text-slate-600 font-medium">
                Branch: {selectedSalesPerson.branch || 'Ranchi'} {selectedSalesPerson.phone ? `• Ph: ${selectedSalesPerson.phone}` : ''}
              </span>
            </div>

            <div className="flex items-center justify-end gap-6 text-right">
              <div>
                <span className="text-[0.65rem] font-bold text-slate-500 uppercase tracking-wider block">
                  Total Challans
                </span>
                <span className="text-base font-black text-slate-900">
                  {selectedPersonStats.challansCount}
                </span>
              </div>
              <div className="border-l border-slate-300 pl-4">
                <span className="text-[0.65rem] font-bold text-slate-500 uppercase tracking-wider block">
                  Dispatched (PC)
                </span>
                <span className="text-base font-black text-blue-700">
                  {selectedPersonStats.totalPieces.toLocaleString('en-IN')} PC
                </span>
              </div>
              <div className="border-l border-slate-300 pl-4">
                <span className="text-[0.65rem] font-bold text-slate-500 uppercase tracking-wider block">
                  Total Revenue
                </span>
                <span className="text-base font-black text-emerald-800">
                  ₹{selectedPersonStats.totalRevenue.toLocaleString('en-IN')}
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
                {selectedPersonChallans.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-slate-500 italic">
                      No challans recorded for this period.
                    </td>
                  </tr>
                ) : (
                  selectedPersonChallans.map((ch, idx) => {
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
                    Total Summary ({selectedPersonChallans.length} Challans)
                  </td>
                  <td className="py-2.5 px-2.5 text-center font-mono text-blue-800 text-xs">
                    {selectedPersonStats.totalPieces.toLocaleString('en-IN')} PC
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono text-emerald-900 text-xs">
                    ₹{selectedPersonStats.totalRevenue.toLocaleString('en-IN')}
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
              <p className="font-semibold text-slate-800 mb-6">Sales Executive: {selectedSalesPerson.name}</p>
              <div className="border-t border-dashed border-slate-400 pt-1 w-44 ml-auto">
                Sales Person Signature
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // -------------------------------------------------------------
  // VIEW 1: WHEN A SALES PERSON IS SELECTED (INLINE INSIDE PAGE LAYOUT)
  // Keeps the Left Sidebar completely visible, with compact height and month-wise PDF export!
  // -------------------------------------------------------------
  if (selectedSalesPerson) {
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
          {/* Back button & Profile Header */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setSelectedSalesPerson(null);
                setSalesSearchTerm('');
                setSelectedMonth('all');
              }}
              className="py-1.5 px-2.5 rounded-xl text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer transition-colors flex items-center gap-1.5 text-xs font-semibold shrink-0"
              title="Back to all Sales Persons"
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">Back to Sales Persons</span>
            </button>
            
            <div className="h-4 w-[1px] bg-glass-border hidden sm:block" />

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center font-bold text-xs shrink-0">
                {selectedSalesPerson.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-sm sm:text-base text-text-primary truncate">
                    {selectedSalesPerson.name}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 text-[0.62rem] font-bold shrink-0">
                    Sales Rep (S.P.)
                  </span>
                </div>
                <span className="text-[0.68rem] text-text-muted truncate">
                  Branch: {selectedSalesPerson.branch || 'Ranchi'} {selectedSalesPerson.phone ? `• ${selectedSalesPerson.phone}` : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Action Tools: Month Selector, PDF Export, Edit Profile */}
          <div className="flex items-center gap-2 flex-wrap ml-auto">
            {/* Month Filter Dropdown */}
            <div className="flex items-center gap-1.5 bg-bg-tertiary border border-glass-border rounded-xl px-2.5 py-1.5 text-xs">
              <Calendar size={13} className="text-amber-500 shrink-0" />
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

            {/* Edit Profile Button */}
            <button
              type="button"
              onClick={() => handleOpenEditModal(selectedSalesPerson)}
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
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
              <FileText size={18} />
            </div>
            <div className="flex flex-col">
              <span className="text-[0.68rem] text-text-muted font-medium uppercase tracking-wider">
                Total Challans Issued
              </span>
              <span className="text-xl font-bold font-mono text-text-primary">
                {selectedPersonStats.challansCount}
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
                {selectedPersonStats.totalPieces.toLocaleString('en-IN')} <span className="text-xs font-normal">PC</span>
              </span>
            </div>
          </div>

          <div className="glass-panel p-3 rounded-2xl border border-glass-border flex items-center gap-3 shadow-xs">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <IndianRupee size={18} />
            </div>
            <div className="flex flex-col">
              <span className="text-[0.68rem] text-text-muted font-medium uppercase tracking-wider">
                Total Sales Revenue
              </span>
              <span className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                ₹{selectedPersonStats.totalRevenue.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        {/* Compact Table Container */}
        <div className="glass-panel rounded-2xl border border-glass-border overflow-hidden shadow-sm flex flex-col">
          {/* Table Controls / Search Bar */}
          <div className="p-3 border-b border-glass-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-white/[0.02]">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-amber-500" />
              <h3 className="font-bold text-xs sm:text-sm text-text-primary">
                Sales & Dispatches History
              </h3>
              <span className="text-[0.68rem] text-text-muted font-medium">
                ({selectedPersonChallans.length} {selectedPersonChallans.length === 1 ? 'challan' : 'challans'})
              </span>
            </div>

            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" size={13} />
              <input
                type="text"
                placeholder="Search by Challan #, Party, shade or product..."
                value={salesSearchTerm}
                onChange={(e) => setSalesSearchTerm(e.target.value)}
                style={{ paddingLeft: '2.25rem' }}
                className="glass-input !pl-9 pr-7 py-1.5 rounded-xl text-xs font-medium w-full"
              />
              {salesSearchTerm && (
                <button
                  type="button"
                  onClick={() => setSalesSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {/* FULL DATA TABLE (COMPACT HEIGHT) */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[850px]">
              <thead>
                <tr className="border-b border-glass-border bg-white/[0.02] text-[0.65rem] uppercase tracking-wider font-semibold text-text-muted">
                  <th className="py-2.5 px-3 w-[4%]">#</th>
                  <th className="py-2.5 px-3 w-[12%]">Challan No.</th>
                  <th className="py-2.5 px-3 w-[11%]">Date</th>
                  <th className="py-2.5 px-3 w-[24%]">Party / Customer</th>
                  <th className="py-2.5 px-3 w-[27%]">Products & Variations</th>
                  <th className="py-2.5 px-3 text-center w-[9%]">Dispatched</th>
                  <th className="py-2.5 px-3 text-right w-[10%]">Amount (₹)</th>
                  <th className="py-2.5 px-3 text-center w-[7%]">Status</th>
                  <th className="py-2.5 px-3 text-right w-[6%]">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-glass-border/40 text-xs">
                {selectedPersonChallans.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-text-muted">
                      <div className="flex flex-col items-center justify-center gap-1.5">
                        <FileText size={26} className="text-text-muted opacity-40" />
                        <span className="font-semibold text-xs text-text-primary">
                          {salesSearchTerm ? 'No matching challans found' : 'No Sales or Challans Recorded For Selected Period'}
                        </span>
                        <p className="text-[0.7rem] text-text-muted max-w-sm">
                          {salesSearchTerm
                            ? `No delivery challan matches "${salesSearchTerm}".`
                            : `Try selecting "All Months" from the dropdown above or create new challans with ${selectedSalesPerson.name} as S.P.`}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  selectedPersonChallans.map((ch, idx) => {
                    const pc = Number(ch.totalPieces) || 
                      (ch.items ? ch.items.reduce((s, it) => s + (Number(it.pc) || 0), 0) : 0);
                    const amount = Number(ch.totalAmount) || 
                      (ch.items ? ch.items.reduce((s, it) => s + ((Number(it.rate) || 0) * (Number(it.pc) || 0)), 0) : 0);
                    const rowKey = ch.id || ch.challanNo || String(idx);
                    const isExpanded = expandedChallanKeys.has(rowKey);

                    return (
                      <React.Fragment key={rowKey}>
                        <tr
                          className={`hover:bg-amber-500/[0.03] transition-colors group cursor-pointer ${
                            isExpanded ? 'bg-amber-500/[0.04]' : ''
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
                                    ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                                    : 'bg-white/5 hover:bg-white/10 text-text-primary border-glass-border hover:border-amber-500/40'
                                }`}
                                title="Click to view all products & variations below"
                              >
                                <Package size={13} className={isExpanded ? 'text-white' : 'text-amber-500'} />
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
                              className="py-1 px-2 rounded-lg bg-white/5 hover:bg-amber-500 hover:text-white border border-glass-border text-[0.68rem] font-semibold text-text-primary inline-flex items-center gap-1 cursor-pointer transition-all shadow-xs"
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
                                    <Package size={13} className="text-amber-500" />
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
              {selectedPersonChallans.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-glass-border bg-white/[0.03] font-bold text-xs">
                    <td colSpan={5} className="py-2.5 px-3 text-text-primary">
                      Total Summary ({selectedPersonChallans.length} Challans)
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold font-mono text-blue-500 text-xs sm:text-sm">
                      {selectedPersonStats.totalPieces.toLocaleString('en-IN')} PC
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold font-mono text-emerald-600 dark:text-emerald-400 text-xs sm:text-sm">
                      ₹{selectedPersonStats.totalRevenue.toLocaleString('en-IN')}
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        {/* Modals inside Selected View */}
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
  // VIEW 2: MAIN SALES PERSONS PAGE (CARDS GRID VIEW)
  // -------------------------------------------------------------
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
          <span>Add Sales Person</span>
        </button>
      </div>

      {/* Top Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <Briefcase size={20} />
          </div>
          <div className="flex flex-col">
            <span className="text-[0.68rem] text-text-muted font-medium uppercase tracking-wider">
              Total Representatives
            </span>
            <span className="text-lg sm:text-2xl font-bold text-text-primary mt-0.5">
              {totalCount}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </div>
          <div className="flex flex-col">
            <span className="text-[0.68rem] text-text-muted font-medium uppercase tracking-wider">
              Active on Challans
            </span>
            <span className="text-lg sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {activeCount}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
            <Package size={20} />
          </div>
          <div className="flex flex-col">
            <span className="text-[0.68rem] text-text-muted font-medium uppercase tracking-wider">
              Total Dispatched
            </span>
            <span className="text-base sm:text-xl font-bold text-blue-500 leading-tight">
              {totalDispatchedPiecesAll.toLocaleString('en-IN')} <span className="text-xs font-normal">PC</span>
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
            <IndianRupee size={20} />
          </div>
          <div className="flex flex-col">
            <span className="text-[0.68rem] text-text-muted font-medium uppercase tracking-wider">
              Total Sales Revenue
            </span>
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

        {/* View Mode Toggle & Count */}
        <div className="flex items-center justify-between sm:justify-end gap-3 px-1">
          <span className="text-xs text-text-muted font-medium">
            Showing <span className="font-semibold text-text-primary">{filtered.length}</span> representatives
          </span>

          <div className="flex items-center bg-bg-secondary p-1 rounded-xl border border-glass-border">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-amber-500 text-white shadow-xs'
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
                  ? 'bg-amber-500 text-white shadow-xs'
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
        filtered.length === 0 ? (
          <div className="glass-panel rounded-3xl p-12 text-center flex flex-col items-center justify-center gap-2 border border-glass-border">
            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-text-muted">
              <UserIcon size={24} />
            </div>
            <span className="font-semibold text-sm text-text-primary">No Sales Persons Found</span>
            <p className="text-xs text-text-muted max-w-sm">
              {searchTerm
                ? `No sales representative matches "${searchTerm}".`
                : 'Click "Add Sales Person" to create your first sales representative.'}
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
                  onClick={() => {
                    setSelectedSalesPerson(sp);
                    setSelectedMonth('all');
                  }}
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
                          <span>{sp.branch || 'Ranchi Hub'}</span>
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
        /* TABLE VIEW */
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
                        onClick={() => {
                          setSelectedSalesPerson(sp);
                          setSelectedMonth('all');
                        }}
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
                              <span>{sp.phone}</span>
                            </span>
                          ) : (
                            <span className="text-text-muted italic">—</span>
                          )}
                        </td>

                        {/* Branch */}
                        <td className="py-3.5 px-4 text-text-secondary">
                          <div className="flex items-center gap-1.5">
                            <Building2 size={12} className="text-text-muted shrink-0" />
                            <span>{sp.branch || 'Ranchi'}</span>
                          </div>
                        </td>

                        {/* Challans */}
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-block px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-500 font-bold text-xs">
                            {metrics.challansCount}
                          </span>
                        </td>

                        {/* Pieces */}
                        <td className="py-3.5 px-4 text-center font-bold text-blue-500 font-mono text-xs sm:text-sm">
                          {metrics.totalPieces.toLocaleString('en-IN')} <span className="text-[0.65rem] font-normal">PC</span>
                        </td>

                        {/* Total Sale */}
                        <td className="py-3.5 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400 font-mono text-xs sm:text-sm">
                          ₹{metrics.totalRevenue.toLocaleString('en-IN')}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 text-center">
                          {sp.isActive !== false ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 text-[0.68rem] font-semibold">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-500 text-[0.68rem] font-semibold">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              Inactive
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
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

      {/* Main Page Modals */}
      {renderCreateEditModal()}
    </div>
  );
}
