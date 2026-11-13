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
  Briefcase
} from 'lucide-react';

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
}

export default function SalesPersonsView({ initialSalesPersons }: SalesPersonsViewProps) {
  const [salesPersons, setSalesPersons] = useState<SalesPersonItem[]>(initialSalesPersons);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal State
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

  const totalCount = salesPersons.length;
  const activeCount = salesPersons.filter(s => s.isActive !== false).length;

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
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-md">
            <UserCheck2 size={24} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              Sales Persons (S.P.)
            </h1>
            <p className="text-xs text-text-muted mt-0.5">
              Manage warehouse sales representatives selectable on Delivery Challans
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateModal}
          className="btn-primary py-2 px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-lg hover:shadow-xl transition-all"
        >
          <Plus size={16} />
          <span>+ Add Sales Person</span>
        </button>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <Briefcase size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] text-text-muted font-medium truncate">Total Representatives</span>
            <span className="text-lg sm:text-xl font-bold text-text-primary leading-tight">
              {totalCount}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] text-text-muted font-medium truncate">Active on Challans</span>
            <span className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 leading-tight">
              {activeCount}
            </span>
          </div>
        </div>

        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
            <Building2 size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] text-text-muted font-medium truncate">Primary Branch</span>
            <span className="text-lg sm:text-xl font-bold text-blue-500 leading-tight">
              Delhi Hub
            </span>
          </div>
        </div>
      </div>

      {/* Table Panel */}
      <div className="glass-panel rounded-3xl border border-glass-border overflow-hidden shadow-lg flex flex-col">
        {/* Search */}
        <div className="p-3.5 sm:p-4 border-b border-glass-border flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={15} />
            <input
              type="text"
              placeholder="Search by Sales Person name or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="glass-input pl-9 pr-8 py-2 rounded-xl text-xs font-medium w-full"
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

          <div className="text-xs text-text-muted font-medium">
            Showing <span className="font-semibold text-text-primary">{filtered.length}</span> of {totalCount} Sales Persons
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[650px]">
            <thead>
              <tr className="border-b border-glass-border bg-white/[0.02] text-[0.68rem] uppercase tracking-wider font-semibold text-text-muted">
                <th className="py-3 px-4">Sales Representative (S.P.)</th>
                <th className="py-3 px-4">Mobile / Contact</th>
                <th className="py-3 px-4">Branch</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border/40 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-text-muted">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-text-muted">
                        <UserIcon size={24} />
                      </div>
                      <span className="font-semibold text-sm text-text-primary">No Sales Persons Found</span>
                      <p className="text-xs max-w-sm">
                        {searchTerm
                          ? `No sales representative matches "${searchTerm}".`
                          : 'Click "+ Add Sales Person" to create your first sales representative.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((sp) => (
                  <tr
                    key={sp.id}
                    className="hover:bg-white/[0.02] transition-colors group"
                  >
                    {/* Name */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                          {sp.name.slice(0, 2)}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-bold text-text-primary text-xs sm:text-sm">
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
                        <a
                          href={`tel:${sp.phone}`}
                          className="flex items-center gap-1.5 text-blue-500 hover:underline"
                        >
                          <Phone size={13} className="shrink-0" />
                          <span>{sp.phone}</span>
                        </a>
                      ) : (
                        <span className="text-text-muted italic">—</span>
                      )}
                    </td>

                    {/* Branch */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-text-secondary">
                        <Building2 size={13} className="shrink-0 text-text-muted" />
                        <span className="font-medium">{sp.branch || 'Delhi'}</span>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      {sp.isActive !== false ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-[0.72rem]">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          <span>Active</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-500 font-semibold text-[0.72rem]">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          <span>Inactive</span>
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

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

