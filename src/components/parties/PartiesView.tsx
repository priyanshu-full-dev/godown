'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { 
  Users, 
  Plus, 
  Search, 
  Phone, 
  MapPin, 
  Edit3, 
  Trash2, 
  FileText, 
  X, 
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
  Calendar,
  Package,
  IndianRupee,
  Printer,
  ArrowLeft,
  FileDown,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { SalesPersonItem } from '../sales-persons/SalesPersonsView';
import { ChallanRecord } from '../billing/BillingView';
import ChallanPrintPreview from '../billing/ChallanPrintPreview';

export interface PartyRecord {
  id: string;
  partyName: string;
  mobileNo?: string;
  dispatchPerson?: string; // D.P.
  salesPerson?: string; // S.P.
  vehicleNo?: string;
  freight?: string;
  delivery?: string;
  address?: string;
  notes?: string;
  branch?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface PartiesViewProps {
  initialParties: PartyRecord[];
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

export default function PartiesView({ 
  initialParties, 
  initialChallans = [] 
}: PartiesViewProps) {
  const { user } = useAuth();
  const [parties, setParties] = useState<PartyRecord[]>(initialParties);
  const [challans] = useState<ChallanRecord[]>(initialChallans);
  const [salesPersonsList, setSalesPersonsList] = useState<SalesPersonItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  // Selected Party for Sales History View
  const [selectedParty, setSelectedParty] = useState<PartyRecord | null>(null);
  const [partySalesSearchTerm, setPartySalesSearchTerm] = useState('');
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

  // Fetch sales persons for S.P. selection
  useEffect(() => {
    let isCancelled = false;
    async function loadSP() {
      try {
        const res = await fetch('/api/sales-persons');
        if (res.ok) {
          const data = await res.json();
          if (!isCancelled && data.success && Array.isArray(data.data)) {
            setSalesPersonsList(data.data);
          }
        }
      } catch (err) {
        console.error('Failed to load sales persons in Parties:', err);
      }
    }
    loadSP();
    return () => {
      isCancelled = true;
    };
  }, []);

  // Modal State for Add / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingParty, setEditingParty] = useState<PartyRecord | null>(null);

  // Form Fields
  const [formPartyName, setFormPartyName] = useState('');
  const [formMobileNo, setFormMobileNo] = useState('');
  const [formDispatchPerson, setFormDispatchPerson] = useState('');
  const [formSalesPerson, setFormSalesPerson] = useState('');
  const [formVehicleNo, setFormVehicleNo] = useState('');
  const [formFreight, setFormFreight] = useState('');
  const [formDelivery, setFormDelivery] = useState('');
  const [formNotes, setFormNotes] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Trigger Toast
  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3500);
  };

  const handleOpenCreateModal = () => {
    setEditingParty(null);
    setFormPartyName('');
    setFormMobileNo('');
    setFormDispatchPerson(user?.name || '');
    setFormSalesPerson('');
    setFormVehicleNo('');
    setFormFreight('');
    setFormDelivery('');
    setFormNotes('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (p: PartyRecord) => {
    setEditingParty(p);
    setFormPartyName(p.partyName || '');
    setFormMobileNo(p.mobileNo || '');
    setFormDispatchPerson(p.dispatchPerson || '');
    setFormSalesPerson(p.salesPerson || '');
    setFormVehicleNo(p.vehicleNo || '');
    setFormFreight(p.freight || '');
    setFormDelivery(p.delivery || '');
    setFormNotes(p.notes || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formPartyName.trim()) {
      setFormError('Please enter Party / Customer Name.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        partyName: formPartyName.trim(),
        mobileNo: formMobileNo.trim(),
        dispatchPerson: formDispatchPerson.trim(),
        salesPerson: formSalesPerson.trim(),
        vehicleNo: formVehicleNo.trim().toUpperCase(),
        freight: formFreight.trim(),
        delivery: formDelivery.trim(),
        notes: formNotes.trim()
      };

      if (editingParty) {
        // UPDATE
        const res = await fetch(`/api/parties/${editingParty.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to update party');
        }

        setParties(prev => prev.map(p => p.id === editingParty.id ? data.data : p));
        if (selectedParty?.id === editingParty.id) {
          setSelectedParty(data.data);
        }
        showToast(`Party "${payload.partyName}" updated successfully`);
      } else {
        // CREATE
        const res = await fetch('/api/parties', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to create party');
        }

        setParties(prev => [data.data, ...prev]);
        showToast(`Party "${payload.partyName}" added successfully`);
      }

      setIsModalOpen(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'An error occurred while saving.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteParty = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;

    setDeletingId(id);
    try {
      const res = await fetch(`/api/parties/${id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setParties(prev => prev.filter(p => p.id !== id));
        if (selectedParty?.id === id) {
          setSelectedParty(null);
        }
        showToast(`Party "${name}" deleted`);
      } else {
        alert(data.error || 'Failed to delete party');
      }
    } catch {
      alert('Network error while deleting.');
    } finally {
      setDeletingId(null);
    }
  };

  // Filtered parties list for search
  const filteredParties = useMemo(() => {
    if (!searchTerm.trim()) return parties;
    const lower = searchTerm.toLowerCase();
    return parties.filter(p => 
      p.partyName?.toLowerCase().includes(lower) ||
      (p.mobileNo && p.mobileNo.includes(lower)) ||
      (p.vehicleNo && p.vehicleNo.toLowerCase().includes(lower)) ||
      (p.delivery && p.delivery.toLowerCase().includes(lower)) ||
      (p.salesPerson && p.salesPerson.toLowerCase().includes(lower)) ||
      (p.dispatchPerson && p.dispatchPerson.toLowerCase().includes(lower))
    );
  }, [parties, searchTerm]);

  // Compute sales and challans metrics per party
  const getPartyMetrics = useMemo(() => {
    const map = new Map<string, { challansCount: number; totalPieces: number; totalRevenue: number; lastDate?: string }>();

    parties.forEach(p => {
      const pNameClean = (p.partyName || '').trim().toLowerCase();
      const pChallans = challans.filter(c => 
        (c.partyName || '').trim().toLowerCase() === pNameClean
      );

      let totalPieces = 0;
      let totalRevenue = 0;
      let lastDate = '';

      pChallans.forEach(c => {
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

      map.set(p.id, {
        challansCount: pChallans.length,
        totalPieces,
        totalRevenue,
        lastDate
      });
    });

    return map;
  }, [parties, challans]);

  // Available unique months for selected party
  const availableMonths = useMemo(() => {
    if (!selectedParty) return [];
    const pNameClean = (selectedParty.partyName || '').trim().toLowerCase();
    const pChallans = challans.filter(c => 
      (c.partyName || '').trim().toLowerCase() === pNameClean
    );

    const map = new Map<string, string>();
    pChallans.forEach(c => {
      const parsed = parseChallanMonthKey(c.date);
      if (parsed) {
        map.set(parsed.key, parsed.label);
      }
    });

    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [selectedParty, challans]);

  // Challans for selected party (filtered by month & search term)
  const selectedPartyChallans = useMemo(() => {
    if (!selectedParty) return [];
    const pNameClean = (selectedParty.partyName || '').trim().toLowerCase();
    let list = challans.filter(c => 
      (c.partyName || '').trim().toLowerCase() === pNameClean
    );

    // Filter by selected month
    if (selectedMonth !== 'all') {
      list = list.filter(c => {
        const parsed = parseChallanMonthKey(c.date);
        return parsed && parsed.key === selectedMonth;
      });
    }

    // Filter by search term
    if (partySalesSearchTerm.trim()) {
      const lower = partySalesSearchTerm.toLowerCase();
      list = list.filter(c => 
        c.challanNo?.toLowerCase().includes(lower) ||
        c.salesPerson?.toLowerCase().includes(lower) ||
        c.items?.some(it => 
          it.code?.toLowerCase().includes(lower) || 
          it.grade?.toLowerCase().includes(lower) ||
          it.size?.toLowerCase().includes(lower)
        )
      );
    }

    return list;
  }, [selectedParty, challans, selectedMonth, partySalesSearchTerm]);

  // Stats for currently selected party (calculated dynamically from month filter)
  const selectedPartyStats = useMemo(() => {
    let pieces = 0;
    let revenue = 0;
    selectedPartyChallans.forEach(c => {
      const pc = Number(c.totalPieces) || 
        (c.items ? c.items.reduce((s, it) => s + (Number(it.pc) || 0), 0) : 0);
      pieces += pc;

      const rev = Number(c.totalAmount) || 
        (c.items ? c.items.reduce((s, it) => s + ((Number(it.rate) || 0) * (Number(it.pc) || 0)), 0) : 0);
      revenue += rev;
    });

    return {
      challansCount: selectedPartyChallans.length,
      totalPieces: pieces,
      totalRevenue: revenue
    };
  }, [selectedPartyChallans]);

  // Summary Metrics on Main Page
  const totalCount = parties.length;
  const uniqueVehicles = new Set(parties.map(p => p.vehicleNo).filter(Boolean)).size;
  const uniqueDestinations = new Set(parties.map(p => p.delivery).filter(Boolean)).size;
  const uniqueSalesReps = new Set(parties.map(p => p.salesPerson).filter(Boolean)).size;

  // Reusable Create / Edit Modal
  const renderCreateEditModal = () => {
    if (!isModalOpen) return null;
    return (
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
              <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center">
                <Users size={20} />
              </div>
              <div>
                <h3 className="font-bold text-base sm:text-lg text-text-primary">
                  {editingParty ? 'Edit Party Details' : 'Add New Party'}
                </h3>
                <p className="text-[0.68rem] text-text-muted">
                  Exact details used when generating warehouse challans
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
            {/* Row 1: Party Name */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-text-secondary">
                Party / Customer / Firm Name *
              </label>
              <input
                type="text"
                required
                value={formPartyName}
                onChange={(e) => setFormPartyName(e.target.value)}
                placeholder="e.g. Aluminium glass ghar (Hazaribagh)"
                className="glass-input text-xs font-semibold py-2.5 rounded-xl"
                autoFocus
              />
            </div>

            {/* Row 2: Mobile Number */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-text-secondary">
                Mobile Number (Optional)
              </label>
              <input
                type="tel"
                value={formMobileNo}
                onChange={(e) => setFormMobileNo(e.target.value)}
                placeholder="e.g. 9155158534"
                className="glass-input text-xs font-mono py-2 rounded-xl"
              />
            </div>

            {/* Row 3: Staff Assignment (D.P. & S.P.) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Default Dispatch Person (D.P.)
                </label>
                <input
                  type="text"
                  value={formDispatchPerson}
                  onChange={(e) => setFormDispatchPerson(e.target.value)}
                  placeholder="e.g. Shruti Chakraborty"
                  className="glass-input text-xs font-medium py-2 rounded-xl"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Default Sales Person (S.P.)
                </label>
                <select
                  value={formSalesPerson}
                  onChange={(e) => setFormSalesPerson(e.target.value)}
                  className="glass-input text-xs font-medium py-2 rounded-xl bg-bg-secondary cursor-pointer"
                >
                  <option value="">-- None (Ask at Challan time) --</option>
                  {salesPersonsList.map(sp => (
                    <option key={sp.id} value={sp.name}>
                      {sp.name} ({sp.branch || 'Ranchi'})
                    </option>
                  ))}
                  {formSalesPerson && !salesPersonsList.some(s => s.name === formSalesPerson) && (
                    <option value={formSalesPerson}>{formSalesPerson}</option>
                  )}
                </select>
              </div>
            </div>

            {/* Row 4: Vehicle & Freight */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Default Vehicle No.
                </label>
                <input
                  type="text"
                  value={formVehicleNo}
                  onChange={(e) => setFormVehicleNo(e.target.value)}
                  placeholder="e.g. JH01FR0211"
                  className="glass-input text-xs font-mono uppercase py-2 rounded-xl"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Default Freight Terms
                </label>
                <input
                  type="text"
                  value={formFreight}
                  onChange={(e) => setFormFreight(e.target.value)}
                  placeholder="e.g. Paid by depo 420 / Paid by Party"
                  className="glass-input text-xs py-2 rounded-xl"
                />
              </div>
            </div>

            {/* Row 5: Delivery Destination */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-text-secondary">
                Delivery Destination / Town
              </label>
              <input
                type="text"
                value={formDelivery}
                onChange={(e) => setFormDelivery(e.target.value)}
                placeholder="e.g. Hazaribagh / RNC / Vikash Chowk"
                className="glass-input text-xs font-medium py-2 rounded-xl"
              />
            </div>

            {/* Row 6: Notes */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-text-secondary">
                Notes / Address (Optional)
              </label>
              <textarea
                rows={2}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                placeholder="e.g. Regular dealer for 3mm ACP sheets, preferred route..."
                className="glass-input text-xs py-2 rounded-xl resize-none"
              />
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-glass-border">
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
                    <ShieldCheck size={15} />
                    <span>{editingParty ? 'Save Changes' : 'Create Party'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // Reusable Printable Monthly Party Sales Report Modal
  const renderPdfReportModal = () => {
    if (!showPdfReport || !selectedParty) return null;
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
            <FileDown size={18} className="text-blue-500" />
            <div>
              <span className="font-bold text-sm text-text-primary block">
                Party Sales & Dispatches Statement
              </span>
              <span className="text-[0.68rem] text-text-muted">
                {selectedParty.partyName} • Period: {periodLabel}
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
                Party Statement
              </span>
              <p className="text-[0.7rem] text-slate-600">
                Date: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </p>
              <p className="text-[0.7rem] font-bold text-slate-800">
                Period: {periodLabel}
              </p>
            </div>
          </div>

          {/* Party Metadata & Summary Card */}
          <div className="grid grid-cols-2 gap-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 mb-4">
            <div>
              <span className="text-[0.65rem] font-bold text-slate-500 uppercase tracking-wider block">
                Party / Customer Details
              </span>
              <span className="text-sm font-black text-slate-900 block mt-0.5">
                {selectedParty.partyName}
              </span>
              <span className="text-[0.72rem] text-slate-600 font-medium">
                Destination: {selectedParty.delivery || '—'} {selectedParty.mobileNo ? `• Ph: ${selectedParty.mobileNo}` : ''}
              </span>
            </div>

            <div className="flex items-center justify-end gap-6 text-right">
              <div>
                <span className="text-[0.65rem] font-bold text-slate-500 uppercase tracking-wider block">
                  Total Challans
                </span>
                <span className="text-base font-black text-slate-900">
                  {selectedPartyStats.challansCount}
                </span>
              </div>
              <div className="border-l border-slate-300 pl-4">
                <span className="text-[0.65rem] font-bold text-slate-500 uppercase tracking-wider block">
                  Dispatched (PC)
                </span>
                <span className="text-base font-black text-blue-700">
                  {selectedPartyStats.totalPieces.toLocaleString('en-IN')} PC
                </span>
              </div>
              <div className="border-l border-slate-300 pl-4">
                <span className="text-[0.65rem] font-bold text-slate-500 uppercase tracking-wider block">
                  Total Revenue
                </span>
                <span className="text-base font-black text-emerald-800">
                  ₹{selectedPartyStats.totalRevenue.toLocaleString('en-IN')}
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
                  <th className="py-2 px-2.5">Sales Rep (S.P.)</th>
                  <th className="py-2 px-2.5">Products / Variations</th>
                  <th className="py-2 px-2.5 text-center">PC</th>
                  <th className="py-2 px-2.5 text-right">Amount (₹)</th>
                  <th className="py-2 px-2.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {selectedPartyChallans.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-slate-500 italic">
                      No challans recorded for this party in selected period.
                    </td>
                  </tr>
                ) : (
                  selectedPartyChallans.map((ch, idx) => {
                    const pc = Number(ch.totalPieces) || 
                      (ch.items ? ch.items.reduce((s, it) => s + (Number(it.pc) || 0), 0) : 0);
                    const amount = Number(ch.totalAmount) || 
                      (ch.items ? ch.items.reduce((s, it) => s + ((Number(it.rate) || 0) * (Number(it.pc) || 0)), 0) : 0);

                    return (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-2 px-2.5 font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-2 px-2.5 font-bold font-mono text-slate-900">{ch.challanNo}</td>
                        <td className="py-2 px-2.5 text-slate-700 whitespace-nowrap">{ch.date}</td>
                        <td className="py-2 px-2.5 font-semibold text-slate-900">{ch.salesPerson || '—'}</td>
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
                    Total Summary ({selectedPartyChallans.length} Challans)
                  </td>
                  <td className="py-2.5 px-2.5 text-center font-mono text-blue-800 text-xs">
                    {selectedPartyStats.totalPieces.toLocaleString('en-IN')} PC
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono text-emerald-900 text-xs">
                    ₹{selectedPartyStats.totalRevenue.toLocaleString('en-IN')}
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
              <p className="font-semibold text-slate-800 mb-6">Customer / Receiver Signature</p>
              <div className="border-t border-dashed border-slate-400 pt-1 w-44 ml-auto">
                Authorized Signature
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // -------------------------------------------------------------
  // VIEW 1: WHEN A PARTY IS SELECTED (INLINE INSIDE PAGE LAYOUT)
  // Keeps the Left Sidebar completely visible, with compact height and month-wise PDF export!
  // -------------------------------------------------------------
  if (selectedParty) {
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
                setSelectedParty(null);
                setPartySalesSearchTerm('');
                setSelectedMonth('all');
              }}
              className="py-1.5 px-2.5 rounded-xl text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer transition-colors flex items-center gap-1.5 text-xs font-semibold shrink-0"
              title="Back to all Parties"
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">Back to Parties</span>
            </button>
            
            <div className="h-4 w-[1px] bg-glass-border hidden sm:block" />

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center font-bold text-xs shrink-0">
                {selectedParty.partyName.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-sm sm:text-base text-text-primary truncate">
                    {selectedParty.partyName}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-500 text-[0.62rem] font-bold shrink-0">
                    Customer / Dealer
                  </span>
                </div>
                <span className="text-[0.68rem] text-text-muted truncate">
                  {selectedParty.delivery ? `Dest: ${selectedParty.delivery}` : 'No destination'} 
                  {selectedParty.mobileNo ? ` • Ph: ${selectedParty.mobileNo}` : ''}
                  {selectedParty.salesPerson ? ` • S.P.: ${selectedParty.salesPerson}` : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Action Tools: Month Selector, PDF Export, New Challan, Edit Party */}
          <div className="flex items-center gap-2 flex-wrap ml-auto">
            {/* Month Filter Dropdown */}
            <div className="flex items-center gap-1.5 bg-bg-tertiary border border-glass-border rounded-xl px-2.5 py-1.5 text-xs">
              <Calendar size={13} className="text-blue-500 shrink-0" />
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

            {/* Create Challan Shortcut */}
            <Link
              href={`/billing?partyName=${encodeURIComponent(selectedParty.partyName)}`}
              className="py-1.5 px-3 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-500 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Create Challan for this Party"
            >
              <FileText size={13} />
              <span className="hidden sm:inline">New Challan</span>
            </Link>

            {/* Edit Party Button */}
            <button
              type="button"
              onClick={() => handleOpenEditModal(selectedParty)}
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
                {selectedPartyStats.challansCount}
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
                {selectedPartyStats.totalPieces.toLocaleString('en-IN')} <span className="text-xs font-normal">PC</span>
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
                ₹{selectedPartyStats.totalRevenue.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        {/* Compact Table Container */}
        <div className="glass-panel rounded-2xl border border-glass-border overflow-hidden shadow-sm flex flex-col">
          {/* Table Controls / Search Bar */}
          <div className="p-3 border-b border-glass-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-white/[0.02]">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-blue-500" />
              <h3 className="font-bold text-xs sm:text-sm text-text-primary">
                Sales & Dispatches History
              </h3>
              <span className="text-[0.68rem] text-text-muted font-medium">
                ({selectedPartyChallans.length} {selectedPartyChallans.length === 1 ? 'challan' : 'challans'})
              </span>
            </div>

            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" size={13} />
              <input
                type="text"
                placeholder="Search by Challan #, S.P., shade or product..."
                value={partySalesSearchTerm}
                onChange={(e) => setPartySalesSearchTerm(e.target.value)}
                style={{ paddingLeft: '2.25rem' }}
                className="glass-input !pl-9 pr-7 py-1.5 rounded-xl text-xs font-medium w-full"
              />
              {partySalesSearchTerm && (
                <button
                  type="button"
                  onClick={() => setPartySalesSearchTerm('')}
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
                  <th className="py-2.5 px-3 w-[20%]">Sales Representative (S.P.)</th>
                  <th className="py-2.5 px-3 w-[28%]">Products & Variations</th>
                  <th className="py-2.5 px-3 text-center w-[9%]">Dispatched</th>
                  <th className="py-2.5 px-3 text-right w-[10%]">Amount (₹)</th>
                  <th className="py-2.5 px-3 text-center w-[7%]">Status</th>
                  <th className="py-2.5 px-3 text-right w-[6%]">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-glass-border/40 text-xs">
                {selectedPartyChallans.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-text-muted">
                      <div className="flex flex-col items-center justify-center gap-1.5">
                        <FileText size={26} className="text-text-muted opacity-40" />
                        <span className="font-semibold text-xs text-text-primary">
                          {partySalesSearchTerm ? 'No matching challans found' : 'No Sales or Challans Recorded For Selected Period'}
                        </span>
                        <p className="text-[0.7rem] text-text-muted max-w-sm">
                          {partySalesSearchTerm
                            ? `No delivery challan matches "${partySalesSearchTerm}".`
                            : `Try selecting "All Months" from the dropdown above or create new challans for ${selectedParty.partyName}.`}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  selectedPartyChallans.map((ch, idx) => {
                    const pc = Number(ch.totalPieces) || 
                      (ch.items ? ch.items.reduce((s, it) => s + (Number(it.pc) || 0), 0) : 0);
                    const amount = Number(ch.totalAmount) || 
                      (ch.items ? ch.items.reduce((s, it) => s + ((Number(it.rate) || 0) * (Number(it.pc) || 0)), 0) : 0);
                    const rowKey = ch.id || ch.challanNo || String(idx);
                    const isExpanded = expandedChallanKeys.has(rowKey);

                    return (
                      <React.Fragment key={rowKey}>
                        <tr
                          className={`hover:bg-blue-500/[0.03] transition-colors group cursor-pointer ${
                            isExpanded ? 'bg-blue-500/[0.04]' : ''
                          }`}
                          onClick={() => toggleRowExpand(rowKey)}
                        >
                          {/* Index */}
                          <td className="py-2.5 px-3 font-mono text-text-muted font-bold text-[0.7rem]">
                            {idx + 1}
                          </td>

                          {/* Challan No */}
                          <td className="py-2.5 px-3 font-mono font-bold text-text-primary text-xs">
                            {ch.challanNo}
                          </td>

                          {/* Date */}
                          <td className="py-2.5 px-3 text-text-secondary whitespace-nowrap font-medium text-[0.72rem]">
                            <div className="flex items-center gap-1">
                              <Calendar size={12} className="text-text-muted shrink-0" />
                              <span>{ch.date}</span>
                            </div>
                          </td>

                          {/* Sales Person */}
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-text-primary text-xs">
                              {ch.salesPerson || <span className="text-text-muted italic">Unassigned</span>}
                            </span>
                          </td>

                          {/* Products / Items - Clean Single-Line with Expand Trigger */}
                          <td className="py-2.5 px-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            {ch.items && ch.items.length > 0 ? (
                              <button
                                type="button"
                                onClick={() => toggleRowExpand(rowKey)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer border transition-all ${
                                  isExpanded
                                    ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                                    : 'bg-white/5 hover:bg-white/10 text-text-primary border-glass-border hover:border-blue-500/40'
                                }`}
                                title="Click to view all products & variations below"
                              >
                                <Package size={13} className={isExpanded ? 'text-white' : 'text-blue-500'} />
                                <span>{ch.items.length} {ch.items.length === 1 ? 'Product' : 'Products'}</span>
                                <span className="text-[0.68rem] opacity-75 font-mono">({pc} PC)</span>
                                {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                              </button>
                            ) : (
                              <span className="text-text-muted italic text-[0.65rem]">—</span>
                            )}
                          </td>

                          {/* Pieces */}
                          <td className="py-2.5 px-3 text-center font-bold text-blue-500 font-mono text-xs whitespace-nowrap">
                            {pc} PC
                          </td>

                          {/* Amount */}
                          <td className="py-2.5 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400 font-mono text-xs whitespace-nowrap">
                            {amount > 0 ? `₹${amount.toLocaleString('en-IN')}` : '—'}
                          </td>

                          {/* Status */}
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-md text-[0.62rem] font-bold bg-emerald-500/15 text-emerald-500 uppercase tracking-wider">
                              {ch.status || 'Issued'}
                            </span>
                          </td>

                          {/* Actions / Print */}
                          <td className="py-2.5 px-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => setActivePreviewChallan(ch)}
                              className="py-1 px-2 rounded-lg bg-white/5 hover:bg-blue-500 hover:text-white border border-glass-border text-[0.68rem] font-semibold text-text-primary inline-flex items-center gap-1 cursor-pointer transition-all shadow-xs"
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
                                    <Package size={13} className="text-blue-500" />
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
              {selectedPartyChallans.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-glass-border bg-white/[0.03] font-bold text-xs">
                    <td colSpan={5} className="py-2.5 px-3 text-text-primary">
                      Total Summary ({selectedPartyChallans.length} Challans)
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold font-mono text-blue-500 text-xs sm:text-sm">
                      {selectedPartyStats.totalPieces.toLocaleString('en-IN')} PC
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold font-mono text-emerald-600 dark:text-emerald-400 text-xs sm:text-sm">
                      ₹{selectedPartyStats.totalRevenue.toLocaleString('en-IN')}
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        {/* Modals inside Selected Party View */}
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
  // VIEW 2: MAIN PARTIES PAGE (TABLE VIEW)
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

      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
            <Users size={24} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              Parties
            </h1>
            <p className="text-xs text-text-muted mt-0.5">
              Manage warehouse customers, dealers, transport & delivery details
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <Link
            href="/billing"
            className="flex-1 sm:flex-initial py-2 px-3.5 rounded-xl text-xs sm:text-sm font-semibold border border-glass-border hover:bg-white/5 text-text-secondary flex items-center justify-center gap-1.5 transition-colors"
          >
            <FileText size={15} />
            <span>Go to Challans</span>
          </Link>
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="btn-primary py-2 px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-lg hover:shadow-xl transition-all flex-1 sm:flex-initial"
          >
            <Plus size={16} />
            <span>Add Party</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
          <div className="flex flex-col">
            <span className="text-[0.68rem] text-text-muted font-medium uppercase tracking-wider">
              Total Parties
            </span>
            <span className="text-lg sm:text-2xl font-bold text-text-primary mt-0.5">
              {totalCount}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <MapPin size={20} />
          </div>
          <div className="flex flex-col">
            <span className="text-[0.68rem] text-text-muted font-medium uppercase tracking-wider">
              Delivery Cities
            </span>
            <span className="text-lg sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {uniqueDestinations}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <span className="font-bold text-xs uppercase">JH</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[0.68rem] text-text-muted font-medium uppercase tracking-wider">
              Vehicles Saved
            </span>
            <span className="text-lg sm:text-2xl font-bold text-amber-500 mt-0.5">
              {uniqueVehicles}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3.5 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
            <span className="font-bold text-xs">SP</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[0.68rem] text-text-muted font-medium uppercase tracking-wider">
              Sales Personnel
            </span>
            <span className="text-lg sm:text-2xl font-bold text-purple-400 mt-0.5">
              {uniqueSalesReps}
            </span>
          </div>
        </div>
      </div>

      {/* Search Bar & Parties Table Container */}
      <div className="glass-panel rounded-3xl border border-glass-border overflow-hidden shadow-lg flex flex-col">
        {/* Search Input Bar */}
        <div className="p-3.5 sm:p-4 border-b border-glass-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white/[0.02]">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" size={15} />
            <input
              type="text"
              placeholder="Search by Party Name, Mobile, Vehicle, Delivery town..."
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

          <div className="text-xs text-text-muted font-medium self-end sm:self-center">
            Showing <span className="font-semibold text-text-primary">{filteredParties.length}</span> of {totalCount} parties
          </div>
        </div>

        {/* Parties Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[850px]">
            <thead>
              <tr className="border-b border-glass-border bg-white/[0.02] text-[0.68rem] uppercase tracking-wider font-semibold text-text-muted">
                <th className="py-3 px-4">Party Name (Customer / Dealer)</th>
                <th className="py-3 px-4">Mobile No.</th>
                <th className="py-3 px-4">Staff (D.P. / S.P.)</th>
                <th className="py-3 px-4">Vehicle & Freight</th>
                <th className="py-3 px-4">Delivery</th>
                <th className="py-3 px-4 text-center">Challans</th>
                <th className="py-3 px-4 text-right">Total Sale (₹)</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border/40 text-xs">
              {filteredParties.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-text-muted">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-text-muted">
                        <Users size={24} />
                      </div>
                      <span className="font-semibold text-sm text-text-primary">No Parties Found</span>
                      <p className="text-xs max-w-sm">
                        {searchTerm
                          ? `No party matches "${searchTerm}". Try a different search.`
                          : 'No saved parties yet. Click "Add Party" to add your first customer or dealer.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredParties.map((p) => {
                  const metrics = getPartyMetrics.get(p.id) || { challansCount: 0, totalPieces: 0, totalRevenue: 0 };
                  return (
                    <tr
                      key={p.id}
                      onClick={() => {
                        setSelectedParty(p);
                        setSelectedMonth('all');
                      }}
                      className="hover:bg-blue-500/[0.04] transition-colors cursor-pointer group"
                    >
                      {/* Party Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-bold text-text-primary text-xs sm:text-sm group-hover:text-blue-500 transition-colors">
                            {p.partyName}
                          </span>
                          {p.notes && (
                            <span className="text-[0.68rem] text-text-muted truncate max-w-xs">
                              {p.notes}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Mobile No. */}
                      <td className="py-3.5 px-4 font-mono">
                        {p.mobileNo ? (
                          <a
                            href={`tel:${p.mobileNo}`}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1.5 text-blue-500 hover:underline font-semibold"
                          >
                            <Phone size={13} className="shrink-0" />
                            <span>{p.mobileNo}</span>
                          </a>
                        ) : (
                          <span className="text-text-muted italic">—</span>
                        )}
                      </td>

                      {/* D.P. & S.P. */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-0.5 text-[0.72rem]">
                          <div className="flex items-center gap-1.5">
                            <span className="text-text-muted font-medium w-7">D.P.:</span>
                            <span className="text-text-primary font-medium">{p.dispatchPerson || '—'}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-text-muted font-medium w-7">S.P.:</span>
                            <span className="text-text-secondary font-medium">{p.salesPerson || '—'}</span>
                          </div>
                        </div>
                      </td>

                      {/* Vehicle & Freight */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-mono font-bold text-text-primary text-[0.75rem] uppercase">
                            {p.vehicleNo || '—'}
                          </span>
                          {p.freight && (
                            <span className="text-[0.68rem] text-amber-500 font-medium">
                              {p.freight}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Delivery Destination */}
                      <td className="py-3.5 px-4">
                        {p.delivery ? (
                          <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                            <MapPin size={13} className="shrink-0" />
                            <span>{p.delivery}</span>
                          </div>
                        ) : (
                          <span className="text-text-muted italic">—</span>
                        )}
                      </td>

                      {/* Challans */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-block px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-500 font-bold text-xs">
                          {metrics.challansCount}
                        </span>
                      </td>

                      {/* Total Sale */}
                      <td className="py-3.5 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400 font-mono text-xs sm:text-sm">
                        ₹{metrics.totalRevenue.toLocaleString('en-IN')}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Quick Challan Link */}
                          <Link
                            href={`/billing?partyName=${encodeURIComponent(p.partyName)}`}
                            className="py-1 px-2.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-500 font-semibold text-[0.68rem] flex items-center gap-1 transition-colors"
                            title="Create Challan for this Party"
                          >
                            <FileText size={12} />
                            <span>Challan</span>
                          </Link>

                          {/* Edit Party */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(p)}
                            className="p-1.5 rounded-lg text-text-muted hover:text-blue-500 hover:bg-blue-500/10 cursor-pointer transition-colors"
                            title="Edit Party Details"
                          >
                            <Edit3 size={15} />
                          </button>

                          {/* Delete Party */}
                          <button
                            type="button"
                            disabled={deletingId === p.id}
                            onClick={() => handleDeleteParty(p.id, p.partyName)}
                            className="p-1.5 rounded-lg text-text-muted hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors disabled:opacity-50"
                            title="Delete Party"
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

      {/* Main Page Modals */}
      {renderCreateEditModal()}
    </div>
  );
}
