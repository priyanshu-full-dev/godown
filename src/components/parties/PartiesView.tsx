'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { 
  Users, 
  Plus, 
  Search, 
  Phone, 
  Truck, 
  MapPin, 
  UserCheck, 
  Edit3, 
  Trash2, 
  FileText, 
  X, 
  AlertCircle,
  Building2,
  CheckCircle2,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { SalesPersonItem } from '../sales-persons/SalesPersonsView';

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
}

export default function PartiesView({ initialParties }: PartiesViewProps) {
  const { user } = useAuth();
  const [parties, setParties] = useState<PartyRecord[]>(initialParties);
  const [salesPersonsList, setSalesPersonsList] = useState<SalesPersonItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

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

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingParty(null);
    setFormPartyName('');
    setFormMobileNo('');
    setFormDispatchPerson(user?.name || '');
    setFormSalesPerson(salesPersonsList[0]?.name || '');
    setFormVehicleNo('');
    setFormFreight('');
    setFormDelivery('');
    setFormNotes('');
    setFormError(null);
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (party: PartyRecord) => {
    setEditingParty(party);
    setFormPartyName(party.partyName);
    setFormMobileNo(party.mobileNo || '');
    setFormDispatchPerson(party.dispatchPerson || '');
    setFormSalesPerson(party.salesPerson || '');
    setFormVehicleNo(party.vehicleNo || '');
    setFormFreight(party.freight || '');
    setFormDelivery(party.delivery || '');
    setFormNotes(party.notes || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  // Submit Party (Create or Update)
  const handleSubmitParty = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formPartyName.trim()) {
      setFormError('Party Name is required.');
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
        notes: formNotes.trim(),
        branch: 'Delhi'
      };

      if (editingParty) {
        // UPDATE
        const res = await fetch(`/api/parties/${editingParty.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to update party');
        }

        setParties(prev => prev.map(p => p.id === editingParty.id ? data.data : p));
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
        showToast(`New party "${payload.partyName}" created successfully`);
      }

      setIsModalOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error saving party';
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Party
  const handleDeleteParty = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete party "${name}"?`)) {
      return;
    }

    setDeletingId(id);
    try {
      const res = await fetch(`/api/parties/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setParties(prev => prev.filter(p => p.id !== id));
        showToast(`Party "${name}" deleted`);
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete party');
      }
    } catch (err) {
      console.error('Delete error:', err);
    } finally {
      setDeletingId(null);
    }
  };

  // Filtered Parties
  const filteredParties = useMemo(() => {
    if (!searchTerm.trim()) return parties;
    const lower = searchTerm.toLowerCase();
    return parties.filter(p => 
      p.partyName.toLowerCase().includes(lower) ||
      (p.mobileNo && p.mobileNo.includes(lower)) ||
      (p.dispatchPerson && p.dispatchPerson.toLowerCase().includes(lower)) ||
      (p.salesPerson && p.salesPerson.toLowerCase().includes(lower)) ||
      (p.vehicleNo && p.vehicleNo.toLowerCase().includes(lower)) ||
      (p.delivery && p.delivery.toLowerCase().includes(lower)) ||
      (p.freight && p.freight.toLowerCase().includes(lower))
    );
  }, [parties, searchTerm]);

  // Summary Metrics
  const totalCount = parties.length;
  const uniqueVehicles = new Set(parties.map(p => p.vehicleNo).filter(Boolean)).size;
  const uniqueDestinations = new Set(parties.map(p => p.delivery).filter(Boolean)).size;
  const uniqueSalesReps = new Set(parties.map(p => p.salesPerson).filter(Boolean)).size;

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
            <span>+ Add Party</span>
          </button>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
            <Building2 size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] text-text-muted font-medium truncate">Total Parties</span>
            <span className="text-lg sm:text-xl font-bold text-text-primary leading-tight">
              {totalCount}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <MapPin size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] text-text-muted font-medium truncate">Delivery Cities</span>
            <span className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 leading-tight">
              {uniqueDestinations}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <Truck size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] text-text-muted font-medium truncate">Vehicles Saved</span>
            <span className="text-lg sm:text-xl font-bold text-amber-500 leading-tight">
              {uniqueVehicles}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
            <UserCheck size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] text-text-muted font-medium truncate">Sales Personnel</span>
            <span className="text-lg sm:text-xl font-bold text-purple-500 leading-tight">
              {uniqueSalesReps}
            </span>
          </div>
        </div>
      </div>

      {/* Search and Table Card */}
      <div className="glass-panel rounded-3xl border border-glass-border overflow-hidden shadow-lg flex flex-col">
        {/* Search Bar */}
        <div className="p-3.5 sm:p-4 border-b border-glass-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" size={15} />
            <input
              type="text"
              placeholder="Search by Party Name, Mobile, Vehicle, Delivery town..."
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

          <div className="text-xs text-text-muted font-medium self-end sm:self-center">
            Showing <span className="font-semibold text-text-primary">{filteredParties.length}</span> of {totalCount} parties
          </div>
        </div>

        {/* Parties Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-glass-border bg-white/[0.02] text-[0.68rem] uppercase tracking-wider font-semibold text-text-muted">
                <th className="py-3 px-4">Party Name (Customer / Dealer)</th>
                <th className="py-3 px-4">Mobile No.</th>
                <th className="py-3 px-4">Staff (D.P. / S.P.)</th>
                <th className="py-3 px-4">Vehicle & Freight</th>
                <th className="py-3 px-4">Delivery</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border/40 text-xs">
              {filteredParties.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-text-muted">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-text-muted">
                        <Users size={24} />
                      </div>
                      <span className="font-semibold text-sm text-text-primary">No Parties Found</span>
                      <p className="text-xs max-w-sm">
                        {searchTerm
                          ? `No party matches "${searchTerm}". Try a different search.`
                          : 'No saved parties yet. Click "+ Add Party" to add your first customer or dealer.'}
                      </p>
                      {!searchTerm && (
                        <button
                          type="button"
                          onClick={handleOpenCreateModal}
                          className="btn-primary mt-2 py-1.5 px-3.5 rounded-xl text-xs font-semibold cursor-pointer"
                        >
                          + Add First Party
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredParties.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-white/[0.02] transition-colors group"
                  >
                    {/* Party Name */}
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-bold text-text-primary text-xs sm:text-sm">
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

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT PARTY MODAL */}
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

            {/* Form */}
            <form onSubmit={handleSubmitParty} className="flex flex-col gap-4">
              {/* Row 1: Party Name */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary flex items-center justify-between">
                  <span>Party Name (Customer / Dealer) *</span>
                  <span className="text-[0.68rem] text-text-muted font-normal">As printed on Challan header</span>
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

              {/* Row 2: Mobile No */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Mobile No.
                </label>
                <input
                  type="tel"
                  value={formMobileNo}
                  onChange={(e) => setFormMobileNo(e.target.value)}
                  placeholder="e.g. 9155158534"
                  className="glass-input text-xs font-mono py-2 rounded-xl"
                />
              </div>

              {/* Row 3: D.P. & S.P. */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-text-secondary">
                      D.P. (Dispatch Person)
                    </label>
                    <span className="text-[0.65rem] text-emerald-500 font-medium">
                      Auto: {user?.name || 'Logged-in user'}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={formDispatchPerson}
                    onChange={(e) => setFormDispatchPerson(e.target.value)}
                    placeholder="e.g. Shruti Chakraborty"
                    className="glass-input text-xs font-medium py-2 rounded-xl"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-text-secondary">
                      S.P. (Sales Person)
                    </label>
                    <Link
                      href="/sales-persons"
                      target="_blank"
                      className="text-[0.68rem] text-text-muted hover:text-blue-500 font-semibold transition-colors"
                    >
                      + Manage S.P.
                    </Link>
                  </div>
                  <select
                    value={formSalesPerson}
                    onChange={(e) => setFormSalesPerson(e.target.value)}
                    className="glass-input text-xs font-medium py-2 rounded-xl bg-bg-secondary cursor-pointer"
                  >
                    <option value="">-- Select Sales Person (S.P.) --</option>
                    {salesPersonsList.map((sp) => (
                      <option key={sp.id} value={sp.name}>
                        {sp.name} {sp.phone ? `(${sp.phone})` : ''}
                      </option>
                    ))}
                    {formSalesPerson && !salesPersonsList.some(s => s.name === formSalesPerson) && (
                      <option value={formSalesPerson}>{formSalesPerson}</option>
                    )}
                  </select>
                </div>
              </div>

              {/* Row 4: Vehicle No & Freight */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-text-secondary">
                    Vehicle No.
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
                    Freight Terms
                  </label>
                  <input
                    type="text"
                    value={formFreight}
                    onChange={(e) => setFormFreight(e.target.value)}
                    placeholder="e.g. Paid by Party / Paid by depo 420"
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
                      <ShieldCheck size={15} />
                      <span>{editingParty ? 'Save Changes' : 'Create Party'}</span>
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
