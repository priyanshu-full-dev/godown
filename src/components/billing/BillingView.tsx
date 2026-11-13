'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { 
  FileText, 
  Plus, 
  Search, 
  Printer, 
  Trash2, 
  Truck, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Package, 
  Layers, 
  Users, 
  ExternalLink, 
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  Minus,
  Boxes
} from 'lucide-react';
import { Product } from '@/lib/data';
import { PartyRecord } from '../parties/PartiesView';
import { SalesPersonItem } from '../sales-persons/SalesPersonsView';
import { useAuth } from '@/context/AuthContext';
import ChallanPrintPreview, { ChallanPrintData } from './ChallanPrintPreview';

export interface ChallanRecord extends ChallanPrintData {
  id: string;
  status: 'issued' | 'delivered' | 'cancelled';
  branch: string;
  createdAt?: string;
}

interface BillingViewProps {
  initialChallans?: ChallanRecord[];
  products: Product[];
  parties?: PartyRecord[];
  salesPersons?: SalesPersonItem[];
  nextChallanNo?: string;
  preselectedPartyName?: string;
}

interface ItemRow {
  productId: string;
  code: string;
  size: string;
  batch: string;
  rate: number;
  grade: string;
  pc: number;
  amount: number;
}

export default function BillingView({
  initialChallans = [],
  products = [],
  parties = [],
  salesPersons = [],
  nextChallanNo = '1',
  preselectedPartyName = ''
}: BillingViewProps) {
  const { user } = useAuth();
  const [challans, setChallans] = useState<ChallanRecord[]>(initialChallans);
  const [partiesList, setPartiesList] = useState<PartyRecord[]>(parties);
  const [salesPersonsList, setSalesPersonsList] = useState<SalesPersonItem[]>(salesPersons);
  const [selectedPartyId, setSelectedPartyId] = useState<string>('');
  const [savePartyToDirectory, setSavePartyToDirectory] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState<1 | 2>(1); // 1 = Select Products, 2 = Challan Details
  const [activePreviewChallan, setActivePreviewChallan] = useState<ChallanRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Quick Product Entry (Step 1)
  const [quickProductId, setQuickProductId] = useState('');
  const [quickCode, setQuickCode] = useState('');
  const [quickSize, setQuickSize] = useState('8x4');
  const [quickGrade, setQuickGrade] = useState('classic');
  const [quickBatch, setQuickBatch] = useState('');
  const [quickRate, setQuickRate] = useState<number | ''>('');
  const [quickPc, setQuickPc] = useState<number>(1);

  // Form Fields
  const [formChallanNo, setFormChallanNo] = useState(nextChallanNo);
  const [formDate, setFormDate] = useState(() => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear()).slice(-2);
    return `${day}.${month}.${year}`;
  });
  const [formPartyName, setFormPartyName] = useState('');
  const [formDispatchPerson, setFormDispatchPerson] = useState('');
  const [formSalesPerson, setFormSalesPerson] = useState('');
  const [formMobileNo, setFormMobileNo] = useState('');
  const [formVehicleNo, setFormVehicleNo] = useState('');
  const [formFreight, setFormFreight] = useState('Paid by Party');
  const [formDelivery, setFormDelivery] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formDeductStock, setFormDeductStock] = useState(true);

  // Line Items
  const [items, setItems] = useState<ItemRow[]>([
    { productId: '', code: '', size: '8x4', batch: '', rate: 0, grade: '', pc: 1, amount: 0 }
  ]);

  // Sync parties prop when updated
  useEffect(() => {
    if (parties && parties.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPartiesList(parties);
    }
  }, [parties]);

  // Sync salesPersons prop when updated
  useEffect(() => {
    if (salesPersons && salesPersons.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSalesPersonsList(salesPersons);
    }
  }, [salesPersons]);

  // Pre-fill if redirected with ?partyName=
  useEffect(() => {
    if (preselectedPartyName) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsCreateModalOpen(true);
      setFormPartyName(preselectedPartyName);
      const match = partiesList.find(
        p => p.partyName.toLowerCase() === preselectedPartyName.toLowerCase()
      );
      if (match) {
        setSelectedPartyId(match.id);
        if (match.mobileNo) setFormMobileNo(match.mobileNo);
        if (match.dispatchPerson) setFormDispatchPerson(match.dispatchPerson);
        if (match.salesPerson) setFormSalesPerson(match.salesPerson);
        if (match.vehicleNo) setFormVehicleNo(match.vehicleNo);
        if (match.freight) setFormFreight(match.freight);
        if (match.delivery) setFormDelivery(match.delivery);
        if (match.notes) setFormNotes(match.notes);
      }
    }
  }, [preselectedPartyName, partiesList]);

  // Handle party selection from dropdown
  const handleSelectParty = (partyId: string) => {
    setSelectedPartyId(partyId);
    if (!partyId) return;

    const party = partiesList.find(p => p.id === partyId);
    if (party) {
      setFormPartyName(party.partyName);
      if (party.mobileNo) setFormMobileNo(party.mobileNo);
      if (party.dispatchPerson) setFormDispatchPerson(party.dispatchPerson);
      if (party.salesPerson) setFormSalesPerson(party.salesPerson);
      if (party.vehicleNo) setFormVehicleNo(party.vehicleNo);
      if (party.freight) setFormFreight(party.freight);
      if (party.delivery) setFormDelivery(party.delivery);
      if (party.notes && !formNotes) setFormNotes(party.notes);
    }
  };

  const handleClearSelectedParty = () => {
    setSelectedPartyId('');
  };

  // Quick Open Modal
  const handleOpenCreateModal = () => {
    setModalStep(1); // ALWAYS FIRST SELECT PRODUCTS!
    setSelectedPartyId('');
    setFormChallanNo(nextChallanNo || String(challans.length + 1));
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear()).slice(-2);
    setFormDate(`${day}.${month}.${year}`);
    setFormPartyName('');
    setFormDispatchPerson(user?.name || '');
    setFormSalesPerson(salesPersonsList[0]?.name || '');
    setFormMobileNo('');
    setFormVehicleNo('');
    setFormFreight('Paid by Party');
    setFormDelivery('');
    setFormNotes('');
    setItems([]);
    setQuickProductId('');
    setQuickCode('');
    setQuickSize('8x4');
    setQuickGrade('classic');
    setQuickBatch('');
    setQuickRate('');
    setQuickPc(1);
    setFormError('');
    setIsCreateModalOpen(true);
  };

  // Quick Add Product to Challan in Step 1
  const handleAddQuickProduct = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!quickCode.trim()) {
      setFormError('Please enter product / shade code (e.g. MAPL-101).');
      return;
    }
    setFormError('');

    const rateNum = typeof quickRate === 'number' ? quickRate : 0;
    const pcNum = Math.max(1, Number(quickPc) || 1);

    const newItem: ItemRow = {
      productId: quickProductId,
      code: quickCode.trim(),
      size: quickSize.trim() || '8x4',
      grade: quickGrade.trim(),
      batch: quickBatch.trim(),
      rate: rateNum,
      pc: pcNum,
      amount: rateNum * pcNum
    };

    setItems(prev => [...prev, newItem]);

    // Reset code & quantity for immediate next entry
    setQuickProductId('');
    setQuickCode('');
    setQuickPc(1);
  };

  // Quick Select from Warehouse Catalog in Step 1
  const handleQuickSelectCatalogProduct = (prodId: string) => {
    setQuickProductId(prodId);
    if (!prodId) return;

    const selected = products.find(p => p.id === prodId);
    if (selected) {
      setQuickCode(selected.code || selected.name);
      setQuickGrade(selected.category || selected.name);
      if (selected.sizes && selected.sizes.length > 0) {
        setQuickSize(selected.sizes[0]);
      } else if (selected.size) {
        setQuickSize(selected.size.split(',')[0].trim());
      }
      if (selected.unitPrice) {
        setQuickRate(selected.unitPrice);
      }
    }
  };

  // Update Item Quantity in List (+1 / -1)
  const handleUpdateItemQuantity = (index: number, delta: number) => {
    setItems(prev => {
      const updated = [...prev];
      const newPc = Math.max(1, (updated[index].pc || 1) + delta);
      updated[index] = {
        ...updated[index],
        pc: newPc,
        amount: (updated[index].rate || 0) * newPc
      };
      return updated;
    });
  };

  // Remove Item Row
  const handleRemoveItemRow = (index: number) => {
    setItems(prev => prev.filter((_, idx) => idx !== index));
  };

  // Aggregates for active form
  const formTotalPieces = items.reduce((sum, it) => sum + (Number(it.pc) || 0), 0);
  const formTotalAmount = items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);

  // Submit Challan
  const handleSubmitChallan = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formPartyName.trim()) {
      setFormError('Please enter Party Name.');
      return;
    }

    const validItems = items.filter(it => it.code.trim() && it.pc > 0);
    if (validItems.length === 0) {
      setFormError('Please add at least one item with Code and Quantity (PC > 0).');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        challanNo: formChallanNo.trim(),
        date: formDate.trim(),
        partyName: formPartyName.trim(),
        dispatchPerson: formDispatchPerson.trim(),
        salesPerson: formSalesPerson.trim(),
        mobileNo: formMobileNo.replace(/\D/g, '').slice(-10),
        vehicleNo: formVehicleNo.trim().toUpperCase(),
        freight: formFreight.trim(),
        delivery: formDelivery.trim(),
        type: 'challan' as const,
        items: validItems,
        totalPieces: formTotalPieces,
        subtotal: formTotalAmount,
        totalAmount: formTotalAmount,
        notes: formNotes.trim(),
        deductStock: formDeductStock
      };

      const res = await fetch('/api/challans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const resData = await res.json();
      if (!res.ok || !resData.success) {
        setFormError(resData.error || 'Failed to save challan');
        setIsSubmitting(false);
        return;
      }

      const createdRecord: ChallanRecord = {
        id: resData.data.id,
        ...payload,
        status: 'issued',
        branch: 'Delhi',
        createdAt: new Date().toISOString()
      };

      setChallans(prev => [createdRecord, ...prev]);
      setIsCreateModalOpen(false);

      // Auto-save party to directory if checked and not already present
      if (savePartyToDirectory && formPartyName.trim()) {
        const partyExists = partiesList.some(
          p => p.partyName.trim().toLowerCase() === formPartyName.trim().toLowerCase()
        );
        if (!partyExists) {
          fetch('/api/parties', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              partyName: formPartyName.trim(),
              mobileNo: formMobileNo.trim(),
              dispatchPerson: formDispatchPerson.trim(),
              salesPerson: formSalesPerson.trim(),
              vehicleNo: formVehicleNo.trim().toUpperCase(),
              freight: formFreight.trim(),
              delivery: formDelivery.trim(),
              notes: formNotes.trim(),
              branch: 'Delhi'
            })
          })
            .then(r => r.json())
            .then(data => {
              if (data.success && data.data) {
                setPartiesList(prev => [data.data, ...prev]);
              }
            })
            .catch(err => console.error('Party auto-save error:', err));
        }
      }

      // Auto open preview for instant printing!
      setActivePreviewChallan(createdRecord);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error saving challan';
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Challan
  const handleDeleteChallan = async (id: string) => {
    try {
      const res = await fetch(`/api/challans/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setChallans(prev => prev.filter(c => c.id !== id));
      }
    } catch (err) {
      console.error('Delete error:', err);
    } finally {
      setDeletingId(null);
    }
  };

  // Filtered Challans
  const filteredChallans = useMemo(() => {
    return challans.filter(c => {
      return (
        !searchTerm ||
        c.partyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.challanNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.delivery && c.delivery.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (c.vehicleNo && c.vehicleNo.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (c.mobileNo && c.mobileNo.includes(searchTerm))
      );
    });
  }, [challans, searchTerm]);

  // Overall Stats
  const totalChallansCount = challans.length;
  const totalPiecesSum = challans.reduce((sum, c) => sum + (c.totalPieces || 0), 0);
  const totalValuationSum = challans.reduce((sum, c) => sum + (c.totalAmount || 0), 0);

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto pb-12">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-rose-500 to-pink-600 text-white flex items-center justify-center shadow-md">
            <FileText size={24} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              Delivery Challans
            </h1>
            <p className="text-xs text-text-muted mt-0.5">
              Issue warehouse delivery challans with instant PDF printing
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateModal}
          className="btn-primary py-2 px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-lg hover:shadow-xl transition-all"
        >
          <Plus size={16} />
          <span>+ Create New Challan</span>
        </button>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Challans */}
        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
            <FileText size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] text-text-muted font-medium truncate">Total Challans</span>
            <span className="text-lg sm:text-xl font-bold text-text-primary leading-tight">
              {totalChallansCount}
            </span>
          </div>
        </div>

        {/* Total Dispatched Pieces */}
        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <Package size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] text-text-muted font-medium truncate">Pieces Dispatched</span>
            <span className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 leading-tight">
              {totalPiecesSum.toLocaleString('en-IN')} PC
            </span>
          </div>
        </div>

        {/* Total Valuation */}
        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
            <Layers size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] text-text-muted font-medium truncate">Total Invoiced</span>
            <span className="text-lg sm:text-xl font-bold text-purple-600 dark:text-purple-400 leading-tight">
              ₹{totalValuationSum.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Transports Active */}
        <div className="glass-panel p-3.5 sm:p-4 rounded-2xl border border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <Truck size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] text-text-muted font-medium truncate">Status</span>
            <span className="text-xs sm:text-sm font-semibold text-text-primary leading-tight">
              Ready for Print
            </span>
          </div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by Party Name, Challan No., Vehicle, Delivery town..."
            className="glass-input !pl-10 text-xs font-medium py-2 rounded-xl w-full"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary text-xs cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        <div className="text-xs font-semibold text-text-muted self-start sm:self-auto px-3 py-1.5 rounded-xl bg-bg-secondary border border-glass-border">
          Total Challans: <span className="text-text-primary">{filteredChallans.length}</span>
        </div>
      </div>

      {/* Challans List Table */}
      <div className="glass-panel rounded-2xl border border-glass-border overflow-hidden shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-glass-border bg-bg-secondary/60 text-text-muted uppercase text-[0.68rem] tracking-wider font-semibold">
                <th className="py-3 px-4">Challan No</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Party Name</th>
                <th className="py-3 px-4">Vehicle & Freight</th>
                <th className="py-3 px-4">Delivery</th>
                <th className="py-3 px-4 text-center">Total Pieces</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border/40 font-medium">
              {filteredChallans.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-text-muted">
                    <div className="flex flex-col items-center gap-2 max-w-sm mx-auto">
                      <FileText size={32} className="text-text-muted/50" />
                      <span className="font-semibold text-text-primary text-sm">No Challans Found</span>
                      <p className="text-xs text-text-muted">
                        No delivery challans or bills have been recorded yet. Click &quot;+ Create New Challan&quot; to generate your first slip.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredChallans.map((c) => (
                  <tr 
                    key={c.id} 
                    className="hover:bg-bg-secondary/40 transition-colors cursor-pointer group"
                    onClick={() => setActivePreviewChallan(c)}
                  >
                    {/* Challan No */}
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-blue-500 text-sm">
                        #{c.challanNo}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="py-3.5 px-4 font-mono text-text-muted whitespace-nowrap">
                      {c.date}
                    </td>

                    {/* Party Name */}
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-text-primary text-xs group-hover:text-blue-500 transition-colors">
                          {c.partyName}
                        </span>
                        {c.mobileNo && (
                          <span className="text-[0.65rem] text-text-muted font-mono">
                            +91 {c.mobileNo}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Vehicle & Freight */}
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col">
                        <span className="font-mono font-semibold text-text-secondary text-xs uppercase">
                          {c.vehicleNo || '—'}
                        </span>
                        <span className="text-[0.65rem] text-text-muted truncate max-w-[140px]">
                          {c.freight || 'Paid by Party'}
                        </span>
                      </div>
                    </td>

                    {/* Delivery Destination */}
                    <td className="py-3.5 px-4 font-semibold text-text-primary">
                      {c.delivery || '—'}
                    </td>

                    {/* Pieces Count */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-mono font-bold text-xs">
                        {c.totalPieces} PC
                      </span>
                    </td>

                    {/* Total Amount */}
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-text-primary">
                      {c.totalAmount ? `₹${c.totalAmount.toLocaleString('en-IN')}` : '—'}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActivePreviewChallan(c)}
                          className="p-1.5 rounded-lg text-text-muted hover:text-blue-500 hover:bg-blue-500/10 cursor-pointer transition-colors"
                          title="Print / Preview Challan PDF"
                        >
                          <Printer size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingId(c.id)}
                          className="p-1.5 rounded-lg text-text-muted hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors"
                          title="Delete Challan"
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

      {/* CREATE NEW CHALLAN MODAL */}
      {isCreateModalOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200"
          onClick={() => setIsCreateModalOpen(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl bg-bg-secondary border border-glass-border rounded-3xl p-5 sm:p-7 shadow-2xl flex flex-col gap-5 max-h-[92vh] overflow-y-auto"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-glass-border">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center">
                  <FileText size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-base sm:text-lg text-text-primary">
                    Create New Challan
                  </h3>
                  <p className="text-[0.68rem] text-text-muted">
                    {modalStep === 1 
                      ? 'Step 1 of 2: Select and add products to dispatch' 
                      : 'Step 2 of 2: Fill party & challan delivery details'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-xl text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Step Navigation Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1.5 bg-bg-tertiary rounded-2xl border border-glass-border">
              <button
                type="button"
                onClick={() => {
                  setFormError('');
                  setModalStep(1);
                }}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  modalStep === 1
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-text-muted hover:text-text-primary hover:bg-white/5'
                }`}
              >
                <div className={`w-5 h-5 rounded-full text-[0.65rem] flex items-center justify-center font-black ${
                  modalStep === 1 ? 'bg-white text-blue-600' : 'bg-glass-border text-text-muted'
                }`}>
                  1
                </div>
                <span>1. Select Products</span>
                {items.length > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-[0.65rem] font-mono font-bold ${
                    modalStep === 1 ? 'bg-white/20 text-white' : 'bg-emerald-500/20 text-emerald-500'
                  }`}>
                    {items.length} items • {formTotalPieces} PC
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (items.length === 0) {
                    setFormError('Please add at least one product before proceeding to Challan details.');
                    return;
                  }
                  setFormError('');
                  setModalStep(2);
                }}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  modalStep === 2
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-text-muted hover:text-text-primary hover:bg-white/5'
                }`}
              >
                <div className={`w-5 h-5 rounded-full text-[0.65rem] flex items-center justify-center font-black ${
                  modalStep === 2 ? 'bg-white text-blue-600' : 'bg-glass-border text-text-muted'
                }`}>
                  2
                </div>
                <span>2. Challan & Party Details</span>
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* STEP 1: SELECT PRODUCTS FIRST */}
            {modalStep === 1 && (
              <div className="flex flex-col gap-5">
                {/* Quick Add Product Card */}
                <div className="p-4 sm:p-5 rounded-2xl bg-bg-tertiary border border-glass-border flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-blue-500/15 text-blue-500 flex items-center justify-center">
                        <Package size={16} />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs sm:text-sm text-text-primary">
                          Add Product / Item to Challan
                        </h4>
                        <p className="text-[0.68rem] text-text-muted">
                          Pick from inventory or type shade code, size, grade & quantity
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Pick from Warehouse Catalog */}
                  {products.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[0.68rem] font-bold text-text-secondary flex items-center gap-1.5">
                        <Boxes size={13} className="text-blue-500" />
                        <span>Pick from Warehouse Inventory (Auto-fills Code, Size, Grade & Rate)</span>
                      </label>
                      <select
                        value={quickProductId}
                        onChange={(e) => handleQuickSelectCatalogProduct(e.target.value)}
                        className="glass-input text-xs py-2 px-3 rounded-xl bg-bg-secondary cursor-pointer font-medium"
                      >
                        <option value="">-- Select from Warehouse Catalog ({products.length} Products) or enter below --</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.code} - {p.name} {p.stock != null ? `(Stock: ${p.stock} PC)` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Input Fields Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    {/* Code / Shade */}
                    <div className="sm:col-span-3 flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-text-secondary">Code / Shade *</label>
                      <input
                        type="text"
                        value={quickCode}
                        onChange={(e) => setQuickCode(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddQuickProduct();
                          }
                        }}
                        placeholder="e.g. MAPL-101"
                        className="glass-input font-mono font-bold text-xs py-2 rounded-xl"
                      />
                    </div>

                    {/* Size with Quick Chips */}
                    <div className="sm:col-span-3 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-text-secondary">Size *</label>
                        <div className="flex items-center gap-1">
                          {['8x4', '10x4', '12x4'].map(s => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setQuickSize(s)}
                              className={`text-[0.62rem] px-1.5 py-0.5 rounded-md font-mono cursor-pointer transition-colors ${
                                quickSize === s 
                                  ? 'bg-blue-600 text-white font-bold' 
                                  : 'bg-bg-secondary text-text-muted hover:text-text-primary'
                              }`}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        type="text"
                        value={quickSize}
                        onChange={(e) => setQuickSize(e.target.value)}
                        placeholder="8x4"
                        className="glass-input font-mono text-xs py-2 rounded-xl"
                      />
                    </div>

                    {/* Grade with Quick Chips */}
                    <div className="sm:col-span-3 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-text-secondary">Grade</label>
                        <div className="flex items-center gap-1">
                          {['classic', 'lava', 'wood stay'].map(g => (
                            <button
                              key={g}
                              type="button"
                              onClick={() => setQuickGrade(g)}
                              className={`text-[0.62rem] px-1.5 py-0.5 rounded-md cursor-pointer transition-colors ${
                                quickGrade === g 
                                  ? 'bg-blue-600 text-white font-bold' 
                                  : 'bg-bg-secondary text-text-muted hover:text-text-primary'
                              }`}
                            >
                              {g}
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        type="text"
                        value={quickGrade}
                        onChange={(e) => setQuickGrade(e.target.value)}
                        placeholder="e.g. classic"
                        className="glass-input text-xs py-2 rounded-xl"
                      />
                    </div>

                    {/* PC (Quantity) Stepper */}
                    <div className="sm:col-span-3 flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-text-secondary">PC (Quantity) *</label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setQuickPc(prev => Math.max(1, prev - 1))}
                          className="w-9 h-9 rounded-xl bg-bg-secondary hover:bg-white/10 text-text-primary flex items-center justify-center cursor-pointer transition-colors shrink-0"
                          title="Decrease by 1"
                        >
                          <Minus size={14} />
                        </button>
                        <input
                          type="number"
                          min={1}
                          value={quickPc}
                          onChange={(e) => setQuickPc(Math.max(1, Number(e.target.value) || 1))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddQuickProduct();
                            }
                          }}
                          className="glass-input font-mono font-extrabold text-center text-sm py-1.5 rounded-xl text-emerald-500 w-full"
                        />
                        <button
                          type="button"
                          onClick={() => setQuickPc(prev => prev + 1)}
                          className="w-9 h-9 rounded-xl bg-bg-secondary hover:bg-white/10 text-text-primary flex items-center justify-center cursor-pointer transition-colors shrink-0"
                          title="Increase by 1"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Secondary Details: Batch, Rate & Add Button */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-1">
                    <div className="sm:col-span-3 flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-text-secondary">Batch (Optional)</label>
                      <input
                        type="text"
                        value={quickBatch}
                        onChange={(e) => setQuickBatch(e.target.value)}
                        placeholder="e.g. T-1142"
                        className="glass-input font-mono text-xs py-2 rounded-xl"
                      />
                    </div>

                    <div className="sm:col-span-3 flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-text-secondary">Rate (₹) (Optional)</label>
                      <input
                        type="number"
                        min={0}
                        value={quickRate}
                        onChange={(e) => setQuickRate(e.target.value ? Number(e.target.value) : '')}
                        placeholder="₹ per PC"
                        className="glass-input font-mono text-xs py-2 rounded-xl"
                      />
                    </div>

                    <div className="sm:col-span-6 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={handleAddQuickProduct}
                        className="w-full sm:w-auto btn-primary py-2.5 px-6 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md"
                      >
                        <Plus size={16} />
                        <span>+ Add Item to Challan</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Added Products Table */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-text-muted flex items-center gap-2">
                      <Package size={15} className="text-emerald-500" />
                      <span>Added Products List ({items.length} Items • {formTotalPieces} Total PC)</span>
                    </h4>
                  </div>

                  {items.length === 0 ? (
                    <div className="p-8 rounded-2xl border border-dashed border-glass-border flex flex-col items-center justify-center text-center gap-2 bg-bg-tertiary/40">
                      <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                        <Boxes size={24} />
                      </div>
                      <p className="font-semibold text-sm text-text-primary">No products added to this challan yet</p>
                      <p className="text-xs text-text-muted max-w-sm">
                        Select a product from inventory above or enter shade code, size and quantity, then click &quot;+ Add Item to Challan&quot;.
                      </p>
                    </div>
                  ) : (
                    <div className="border border-glass-border rounded-2xl overflow-hidden shadow-xs">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-bg-tertiary text-text-muted text-[0.68rem] uppercase font-semibold border-b border-glass-border">
                            <th className="py-2.5 px-3 text-left w-[8%]">#</th>
                            <th className="py-2.5 px-3 text-left w-[24%]">Product / Code</th>
                            <th className="py-2.5 px-3 text-left w-[14%]">Size</th>
                            <th className="py-2.5 px-3 text-left w-[16%]">Grade</th>
                            <th className="py-2.5 px-3 text-left w-[12%]">Batch</th>
                            <th className="py-2.5 px-3 text-right w-[12%]">Rate (₹)</th>
                            <th className="py-2.5 px-3 text-center w-[18%]">Quantity (PC)</th>
                            <th className="py-2.5 px-2 text-center w-[6%]"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-glass-border/40">
                          {items.map((it, idx) => (
                            <tr key={idx} className="hover:bg-bg-tertiary/30">
                              <td className="py-2 px-3 font-mono text-text-muted font-bold">
                                {idx + 1}
                              </td>
                              <td className="py-2 px-3">
                                <span className="font-mono font-bold text-text-primary">
                                  {it.code}
                                </span>
                              </td>
                              <td className="py-2 px-3 font-mono font-medium text-text-secondary">
                                {it.size}
                              </td>
                              <td className="py-2 px-3 text-text-secondary">
                                {it.grade || '—'}
                              </td>
                              <td className="py-2 px-3 font-mono text-text-muted">
                                {it.batch || '—'}
                              </td>
                              <td className="py-2 px-3 text-right font-mono text-text-secondary">
                                {it.rate ? `₹${it.rate.toLocaleString('en-IN')}` : '—'}
                              </td>
                              <td className="py-2 px-3">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateItemQuantity(idx, -1)}
                                    className="w-6 h-6 rounded-lg bg-bg-secondary hover:bg-white/10 text-text-muted hover:text-text-primary flex items-center justify-center cursor-pointer transition-colors"
                                    title="Decrease quantity"
                                  >
                                    <Minus size={12} />
                                  </button>
                                  <span className="font-mono font-extrabold text-sm text-emerald-500 w-10 text-center">
                                    {it.pc} PC
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateItemQuantity(idx, 1)}
                                    className="w-6 h-6 rounded-lg bg-bg-secondary hover:bg-white/10 text-text-muted hover:text-text-primary flex items-center justify-center cursor-pointer transition-colors"
                                    title="Increase quantity"
                                  >
                                    <Plus size={12} />
                                  </button>
                                </div>
                              </td>
                              <td className="py-2 px-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveItemRow(idx)}
                                  className="text-text-muted hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-500/10 cursor-pointer transition-colors"
                                  title="Remove item"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="bg-bg-tertiary/90 font-bold border-t border-glass-border">
                            <td colSpan={5} className="py-3 px-3 text-text-primary">
                              Total Products: {items.length}
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-text-primary">
                              {formTotalAmount > 0 ? `₹${formTotalAmount.toLocaleString('en-IN')}` : '—'}
                            </td>
                            <td className="py-3 px-3 text-center font-mono font-extrabold text-sm text-emerald-500">
                              {formTotalPieces} PC
                            </td>
                            <td></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </div>

                {/* Step 1 Footer */}
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-glass-border">
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (items.length === 0) {
                        setFormError('Please add at least one product before proceeding to Challan details.');
                        return;
                      }
                      setFormError('');
                      setModalStep(2);
                    }}
                    disabled={items.length === 0}
                    className="btn-primary py-2.5 px-6 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span>Next: Fill Challan & Party Details</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: FILL CHALLAN & PARTY DETAILS */}
            {modalStep === 2 && (
              <form onSubmit={handleSubmitChallan} className="flex flex-col gap-5">
                {/* Products Summary Card with Quick Edit Button */}
                <div className="p-3 sm:p-4 rounded-2xl bg-emerald-500/[0.08] border border-emerald-500/25 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0">
                      <CheckCircle2 size={18} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm text-text-primary">
                          {items.length} Products Selected
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500 font-mono font-extrabold text-xs">
                          {formTotalPieces} Total PC
                        </span>
                      </div>
                      <p className="text-[0.68rem] text-text-muted mt-0.5">
                        {items.map(it => `${it.code} (${it.pc} PC)`).join(', ')}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setModalStep(1)}
                    className="btn-secondary py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <ArrowLeft size={13} />
                    <span>Edit Products</span>
                  </button>
                </div>

                {/* Row 1: Challan No, Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-text-secondary">Challan No. *</label>
                    <input
                      type="text"
                      required
                      value={formChallanNo}
                      onChange={(e) => setFormChallanNo(e.target.value)}
                      placeholder="e.g. 46"
                      className="glass-input text-xs font-mono font-bold py-2 rounded-xl text-red-500"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-text-secondary">Date *</label>
                    <input
                      type="text"
                      required
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      placeholder="DD.MM.YY"
                      className="glass-input text-xs font-mono py-2 rounded-xl"
                    />
                  </div>
                </div>

                {/* Saved Party Selector */}
                <div className="p-3 sm:p-3.5 rounded-2xl bg-blue-500/[0.06] border border-blue-500/20 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-blue-500 dark:text-blue-400 flex items-center gap-1.5">
                      <Users size={14} />
                      <span>Select Saved Party (Auto-Fill Form)</span>
                    </label>
                    <Link
                      href="/parties"
                      target="_blank"
                      className="text-[0.68rem] text-text-muted hover:text-blue-500 flex items-center gap-1 font-semibold transition-colors"
                    >
                      <span>Manage Parties</span>
                      <ExternalLink size={11} />
                    </Link>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={selectedPartyId}
                      onChange={(e) => handleSelectParty(e.target.value)}
                      className="glass-input text-xs py-2 rounded-xl bg-bg-secondary flex-1 font-medium cursor-pointer"
                    >
                      <option value="">-- Choose from Saved Parties ({partiesList.length} Available) or type below --</option>
                      {partiesList.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.partyName} {p.delivery ? `(${p.delivery})` : ''} {p.vehicleNo ? `• ${p.vehicleNo}` : ''}
                        </option>
                      ))}
                    </select>

                    {selectedPartyId && (
                      <button
                        type="button"
                        onClick={handleClearSelectedParty}
                        className="p-2 rounded-xl text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer text-xs flex items-center gap-1 shrink-0"
                        title="Clear party selection"
                      >
                        <RotateCcw size={13} />
                        <span className="hidden sm:inline">Reset</span>
                      </button>
                    )}
                  </div>

                  {selectedPartyId && (
                    <div className="text-[0.68rem] text-emerald-500 flex items-center gap-1 font-medium">
                      <CheckCircle2 size={12} />
                      <span>Details auto-populated from saved party! You can still edit any field below.</span>
                    </div>
                  )}
                </div>

                {/* Row 2: Party Name, Mobile */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-text-secondary">Party Name (Customer / Dealer) *</label>
                    <input
                      type="text"
                      required
                      value={formPartyName}
                      onChange={(e) => setFormPartyName(e.target.value)}
                      placeholder="e.g. Aluminium glass ghar (Hazaribagh)"
                      className="glass-input text-xs font-medium py-2 rounded-xl"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-text-secondary">Party Mobile No.</label>
                    <input
                      type="tel"
                      value={formMobileNo}
                      onChange={(e) => setFormMobileNo(e.target.value)}
                      placeholder="e.g. 9155158534"
                      className="glass-input text-xs font-mono py-2 rounded-xl"
                    />
                  </div>
                </div>

                {/* Row 3: D.P. (Dispatch Person), S.P. (Sales Person) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-text-secondary">D.P. (Dispatch Person)</label>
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
                      <label className="text-xs font-semibold text-text-secondary">S.P. (Sales Person)</label>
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

                {/* Row 4: Vehicle No., Freight, Delivery */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-text-secondary">Vehicle No.</label>
                    <input
                      type="text"
                      value={formVehicleNo}
                      onChange={(e) => setFormVehicleNo(e.target.value)}
                      placeholder="e.g. JH01FR0211"
                      className="glass-input text-xs font-mono uppercase py-2 rounded-xl"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-text-secondary">Freight</label>
                    <input
                      type="text"
                      value={formFreight}
                      onChange={(e) => setFormFreight(e.target.value)}
                      placeholder="e.g. Paid by Party / Paid by depo 420"
                      className="glass-input text-xs py-2 rounded-xl"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-text-secondary">Delivery Destination</label>
                    <input
                      type="text"
                      value={formDelivery}
                      onChange={(e) => setFormDelivery(e.target.value)}
                      placeholder="e.g. Hazaribagh / RNC / Vikash Chowk"
                      className="glass-input text-xs font-semibold py-2 rounded-xl"
                    />
                  </div>
                </div>

                {/* Stock Deduct & Save Party Options */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-bg-tertiary border border-glass-border">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="deductStock"
                      checked={formDeductStock}
                      onChange={(e) => setFormDeductStock(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                    />
                    <label htmlFor="deductStock" className="text-xs text-text-primary cursor-pointer select-none">
                      Automatically deduct pieces from warehouse stock inventory
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="savePartyDir"
                      checked={savePartyToDirectory}
                      onChange={(e) => setSavePartyToDirectory(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                    />
                    <label htmlFor="savePartyDir" className="text-xs text-text-secondary cursor-pointer select-none">
                      Save to Parties directory
                    </label>
                  </div>
                </div>

                {/* Submit Buttons */}
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-glass-border">
                  <button
                    type="button"
                    onClick={() => setModalStep(1)}
                    className="btn-secondary py-2 px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft size={14} />
                    <span>Back to Products</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsCreateModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="btn-primary py-2 px-5 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer shadow-lg"
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                          <span>Saving Challan...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={15} />
                          <span>Save & Preview PDF</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingId && (
        <div 
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setDeletingId(null)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-bg-secondary border border-glass-border rounded-2xl p-5 shadow-2xl flex flex-col gap-4 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
              <Trash2 size={22} />
            </div>
            <div>
              <h3 className="font-bold text-sm text-text-primary">Delete Challan Record?</h3>
              <p className="text-xs text-text-muted mt-1">
                Are you sure you want to delete this challan? This action cannot be undone.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingId(null)}
                className="py-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteChallan(deletingId)}
                className="py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer shadow-sm"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT PREVIEW MODAL */}
      {activePreviewChallan && (
        <ChallanPrintPreview
          challan={activePreviewChallan}
          allChallans={challans}
          onClose={() => setActivePreviewChallan(null)}
        />
      )}
    </div>
  );
}
