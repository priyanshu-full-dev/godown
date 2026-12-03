'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  Eye,
  ChevronRight,
  ChevronDown,
  Check,
  Lock,
  Calendar,
  Palette,
  Ruler
} from 'lucide-react';
import { Product } from '@/lib/data';
import { PartyRecord } from '../parties/PartiesView';
import { SalesPersonItem } from '../sales-persons/SalesPersonsView';
import { useAuth } from '@/context/AuthContext';
import ChallanPrintPreview, { ChallanPrintData } from './ChallanPrintPreview';
import {
  parseColorAndCode,
  getColorStyle,
  getVariantRate
} from '../products/ProductsView';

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
  initialMode?: 'list' | 'create';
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

interface SolidSelectOption {
  value: string;
  label: string;
}

function SolidSelect({
  value,
  onChange,
  placeholder,
  options,
  className = '',
  triggerClassName = ''
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  options: SolidSelectOption[];
  className?: string;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const selectedOpt = options.find((opt) => opt.value === value);

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        style={{ backgroundColor: 'var(--bg-secondary)' }}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-glass-border-hover text-xs font-medium text-text-primary cursor-pointer hover:border-blue-500/60 focus:outline-none focus:border-blue-500 transition-colors text-left ${triggerClassName}`}
      >
        <span className={`truncate ${selectedOpt ? 'text-text-primary' : 'text-text-secondary'}`}>
          {selectedOpt ? selectedOpt.label : placeholder}
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 text-text-muted transition-transform ${open ? 'rotate-180 text-blue-500' : ''}`}
        />
      </button>

      {open && (
        <div
          style={{ backgroundColor: 'var(--bg-secondary)' }}
          className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl border border-glass-border-hover shadow-2xl max-h-60 overflow-y-auto py-1 animate-in fade-in duration-100"
        >
          <button
            type="button"
            onClick={() => {
              onChange('');
              setOpen(false);
            }}
            className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
              value === ''
                ? 'bg-blue-600/15 text-blue-500 font-semibold'
                : 'text-text-secondary hover:bg-bg-tertiary'
            }`}
          >
            <span className="truncate">{placeholder}</span>
            {value === '' && <Check size={13} className="shrink-0 text-blue-500" />}
          </button>

          {options.map((opt) => {
            const isActive = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-blue-600/15 text-blue-500 font-semibold'
                    : 'text-text-primary hover:bg-bg-tertiary'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isActive && <Check size={13} className="shrink-0 text-blue-500" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function formatLocalYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function normalizeChallanDateToYMD(dateStr?: string, createdAt?: string): string {
  const s = (dateStr || '').trim();
  const shortMatch = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2})$/);
  if (shortMatch) {
    const [, dd, mm, yy] = shortMatch;
    return `20${yy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }
  const dmyMatch = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (dmyMatch) {
    const [, dd, mm, yyyy] = dmyMatch;
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return s;
  }
  if (createdAt) {
    const d = new Date(createdAt);
    if (!Number.isNaN(d.getTime())) {
      return formatLocalYMD(d);
    }
  }
  return '';
}

export default function BillingView({
  initialChallans = [],
  products = [],
  parties = [],
  salesPersons = [],
  nextChallanNo = '101',
  preselectedPartyName = '',
  initialMode = 'list'
}: BillingViewProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [challans, setChallans] = useState<ChallanRecord[]>(initialChallans);
  const [partiesList, setPartiesList] = useState<PartyRecord[]>(parties);
  const [salesPersonsList, setSalesPersonsList] = useState<SalesPersonItem[]>(salesPersons);
  const [selectedPartyId, setSelectedPartyId] = useState<string>('');
  const [savePartyToDirectory, setSavePartyToDirectory] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<string>(''); // '' = All dates, otherwise YYYY-MM-DD
  const [salesPersonFilter, setSalesPersonFilter] = useState<string>('All');
  
  // Page / Create View State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(initialMode === 'create');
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

  // Step 1 Category Filter & Search States
  const [modalCatFilter, setModalCatFilter] = useState<string>('All');
  const [modalProductSearch, setModalProductSearch] = useState<string>('');
  const [showManualAdd, setShowManualAdd] = useState<boolean>(false);
  const [selectedCatalogProductId, setSelectedCatalogProductId] = useState<string | null>(null);
  const [rightShadeSearch, setRightShadeSearch] = useState<string>('');
  const [variantSelections, setVariantSelections] = useState<
    Record<string, { size: string; qty: number }>
  >({});
  const [justAddedVariantKey, setJustAddedVariantKey] = useState<string | null>(null);
  const [isCartPreviewOpen, setIsCartPreviewOpen] = useState<boolean>(false);
  const rightCatalogPanelRef = useRef<HTMLDivElement | null>(null);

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
  const [items, setItems] = useState<ItemRow[]>([]);

  // Sync defaults when creating on dedicated /billing/new route
  useEffect(() => {
    if (initialMode === 'create') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormChallanNo(nextChallanNo || '101');
      if (user?.name) {
        setFormDispatchPerson(prev => prev || user.name);
      }
    }
  }, [initialMode, nextChallanNo, user?.name]);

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

  // Check for staged products from Products view
  useEffect(() => {
    try {
      const rawStaged = typeof window !== 'undefined' ? localStorage.getItem('godown_staged_challan_items') : null;
      if (rawStaged) {
        if (initialMode !== 'create') {
          router.replace('/billing/new');
          return;
        }
        const parsed = JSON.parse(rawStaged);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const mappedItems: ItemRow[] = parsed.map(it => ({
            productId: it.productId || '',
            code: it.code || '',
            size: it.size || '8x4',
            grade: it.grade || '',
            batch: it.batch || '',
            rate: Number(it.rate) || 0,
            pc: Math.max(1, Number(it.pc) || 1),
            amount: (Number(it.rate) || 0) * (Math.max(1, Number(it.pc) || 1))
          }));

          // eslint-disable-next-line react-hooks/set-state-in-effect
          setItems(mappedItems);
          setModalStep(1); // Open directly to Step 1 so user can see their added products
          setIsCreateModalOpen(true);

          // Pre-fill Challan No & Date
          setFormChallanNo(nextChallanNo || '101');
          const d = new Date();
          const day = String(d.getDate()).padStart(2, '0');
          const month = String(d.getMonth() + 1).padStart(2, '0');
          const year = String(d.getFullYear()).slice(-2);
          setFormDate(`${day}.${month}.${year}`);
          if (user?.name) {
            setFormDispatchPerson(user.name);
          }

          // Clear staged items so it doesn't reopen unexpectedly
          localStorage.removeItem('godown_staged_challan_items');
        }
      }
    } catch (e) {
      console.error('Failed to load staged items in billing:', e);
    }
  }, [initialMode, router, nextChallanNo, challans.length, user?.name]);

  // Pre-fill if redirected with ?partyName=
  useEffect(() => {
    if (preselectedPartyName) {
      if (initialMode !== 'create') {
        router.replace(`/billing/new?partyName=${encodeURIComponent(preselectedPartyName)}`);
        return;
      }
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
        setFormSalesPerson(match.salesPerson || '');
        if (match.vehicleNo) setFormVehicleNo(match.vehicleNo);
        if (match.freight) setFormFreight(match.freight);
        if (match.delivery) setFormDelivery(match.delivery);
        if (match.notes) setFormNotes(match.notes);
      }
    }
  }, [initialMode, router, preselectedPartyName, partiesList]);

  // Handle party selection from dropdown
  const handleSelectParty = (partyId: string) => {
    setSelectedPartyId(partyId);
    if (!partyId) return;

    const party = partiesList.find(p => p.id === partyId);
    if (party) {
      setFormPartyName(party.partyName);
      if (party.mobileNo) setFormMobileNo(party.mobileNo);
      if (party.dispatchPerson) setFormDispatchPerson(party.dispatchPerson);
      setFormSalesPerson(party.salesPerson || '');
      if (party.vehicleNo) setFormVehicleNo(party.vehicleNo);
      if (party.freight) setFormFreight(party.freight);
      if (party.delivery) setFormDelivery(party.delivery);
      if (party.notes && !formNotes) setFormNotes(party.notes);
    }
  };

  const handleClearSelectedParty = () => {
    setSelectedPartyId('');
  };

  // Navigate to dedicated /billing/new route
  const handleOpenCreateModal = () => {
    if (initialMode !== 'create') {
      router.push('/billing/new');
      return;
    }
    setModalStep(1);
    setSelectedPartyId('');
    setFormChallanNo(nextChallanNo || '101');
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear()).slice(-2);
    setFormDate(`${day}.${month}.${year}`);
    setFormPartyName('');
    setFormDispatchPerson(user?.name || '');
    setFormSalesPerson('');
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
    setModalCatFilter('All');
    setModalProductSearch('');
    setShowManualAdd(false);
    setSelectedCatalogProductId(null);
    setRightShadeSearch('');
    setVariantSelections({});
    setJustAddedVariantKey(null);
    setIsCartPreviewOpen(false);
    setIsCreateModalOpen(true);
  };

  const handleExitCreatePage = () => {
    if (initialMode === 'create') {
      router.push('/billing');
    } else {
      setIsCreateModalOpen(false);
    }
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

  // Available Categories in Modal
  const availableModalCategories = useMemo(() => {
    const set = new Set<string>();
    products.forEach(p => {
      if (p.category) set.add(p.category);
    });
    return ['All', ...Array.from(set)];
  }, [products]);

  // Filtered Products for Modal Step 1 Catalog
  const filteredModalProducts = useMemo(() => {
    let list = products;
    if (modalCatFilter !== 'All') {
      list = list.filter(p => (p.category || '').toLowerCase() === modalCatFilter.toLowerCase());
    }
    if (modalProductSearch.trim()) {
      const q = modalProductSearch.toLowerCase().trim();
      const cleanQ = q.replace(/[^a-z0-9]/gi, '');
      list = list.filter(p => {
        const nameMatch = p.name.toLowerCase().includes(q);
        const codeMatch = p.code.toLowerCase().includes(q);
        const catMatch = (p.category || '').toLowerCase().includes(q);
        const sizeMatch = (p.sizes || []).some(s => s.toLowerCase().includes(q)) || (p.size || '').toLowerCase().includes(q);
        const colorMatch = (p.colors || []).some((col, idx) => {
          const colLower = col.toLowerCase();
          const cleanCol = colLower.replace(/[^a-z0-9]/gi, '');
          const fallbackCode = `sh-${String(idx + 1).padStart(2, '0')}`;
          return (
            colLower.includes(q) ||
            cleanCol.includes(cleanQ) ||
            fallbackCode.includes(q)
          );
        });
        return nameMatch || codeMatch || catMatch || sizeMatch || colorMatch;
      });
    }
    return list;
  }, [products, modalCatFilter, modalProductSearch]);

  const selectedCatalogProduct = useMemo(() => {
    if (filteredModalProducts.length === 0) return null;
    if (selectedCatalogProductId) {
      const found = filteredModalProducts.find(p => p.id === selectedCatalogProductId);
      if (found) return found;
    }
    return filteredModalProducts[0];
  }, [filteredModalProducts, selectedCatalogProductId]);

  const handleSelectCatalogCard = (p: Product) => {
    setSelectedCatalogProductId(p.id);
    setRightShadeSearch('');
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        rightCatalogPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  // Add a specific product / shade / size variant from the right-hand catalog inspector
  const handleAddCatalogVariant = (
    p: Product,
    chosenColor: string,
    chosenSize: string,
    chosenQty: number,
    variantKey: string
  ) => {
    const productColors = p.colors || [];
    const safeQty = Math.max(1, Number(chosenQty) || 1);
    const safeSize = (chosenSize || '8x4').trim();

    let itemCode = p.code || p.name;
    let itemGrade = p.category || 'classic';

    if (chosenColor) {
      const origIdx = productColors.indexOf(chosenColor);
      const fallbackCode = `SH-${String((origIdx >= 0 ? origIdx : 0) + 1).padStart(2, '0')}`;
      const colorInfo = parseColorAndCode(chosenColor);
      itemCode = colorInfo.code || fallbackCode;
      itemGrade = `${colorInfo.name || chosenColor} (${p.category || 'classic'})`;
    }

    const resolvedRate = getVariantRate(p, chosenColor || undefined, safeSize);

    setItems(prev => {
      const existingIdx = prev.findIndex(
        it =>
          it.productId === p.id &&
          it.code.toLowerCase() === itemCode.toLowerCase() &&
          it.size.toLowerCase() === safeSize.toLowerCase() &&
          it.grade.toLowerCase() === itemGrade.toLowerCase()
      );
      if (existingIdx >= 0) {
        const updated = [...prev];
        const nextPc = (updated[existingIdx].pc || 0) + safeQty;
        updated[existingIdx] = {
          ...updated[existingIdx],
          pc: nextPc,
          amount: (updated[existingIdx].rate || resolvedRate) * nextPc
        };
        return updated;
      }
      return [
        ...prev,
        {
          productId: p.id,
          code: itemCode,
          size: safeSize,
          grade: itemGrade,
          batch: '',
          rate: resolvedRate,
          pc: safeQty,
          amount: resolvedRate * safeQty
        }
      ];
    });

    setJustAddedVariantKey(variantKey);
    setTimeout(() => {
      setJustAddedVariantKey(curr => (curr === variantKey ? null : curr));
    }, 1200);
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

    if (salesPersonsList.length > 0 && !formSalesPerson.trim()) {
      setFormError('Please select a Sales Person (S.P.) for this challan.');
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

      const assignedNo = resData.data?.challanNo || payload.challanNo;
      const createdRecord: ChallanRecord = {
        id: resData.data.id,
        ...payload,
        challanNo: assignedNo,
        status: 'issued',
        branch: 'Ranchi',
        createdAt: new Date().toISOString()
      };

      setChallans(prev => [createdRecord, ...prev]);
      const parsedAssigned = parseInt(String(assignedNo), 10);
      if (!Number.isNaN(parsedAssigned)) {
        setFormChallanNo(String(Math.max(100, parsedAssigned) + 1));
      }
      if (initialMode !== 'create') {
        setIsCreateModalOpen(false);
      }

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
              branch: 'Ranchi'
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

  const todayStr = useMemo(() => formatLocalYMD(new Date()), []);
  const yesterdayStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return formatLocalYMD(d);
  }, []);

  // Challans matching active date filter & search text (used to compute S.P. tab counts)
  const challansMatchingDateAndSearch = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const qCleanNo = q.replace(/^#/, '');

    return challans.filter(c => {
      if (dateFilter) {
        const normalizedDate = normalizeChallanDateToYMD(c.date, c.createdAt);
        if (normalizedDate !== dateFilter) return false;
      }

      if (!q) return true;

      return (
        c.partyName.toLowerCase().includes(q) ||
        c.challanNo.toLowerCase().includes(qCleanNo) ||
        `#${c.challanNo}`.toLowerCase().includes(q) ||
        (c.salesPerson && c.salesPerson.toLowerCase().includes(q)) ||
        (c.dispatchPerson && c.dispatchPerson.toLowerCase().includes(q)) ||
        (c.delivery && c.delivery.toLowerCase().includes(q)) ||
        (c.vehicleNo && c.vehicleNo.toLowerCase().includes(q)) ||
        (c.mobileNo && c.mobileNo.includes(q)) ||
        (c.date && c.date.toLowerCase().includes(q)) ||
        (c.items && c.items.some(it =>
          (it.code && it.code.toLowerCase().includes(q)) ||
          (it.size && it.size.toLowerCase().includes(q))
        ))
      );
    });
  }, [challans, dateFilter, searchTerm]);

  // Quick S.P. filter tabs (matching Attendance's filter tabs row)
  const spFilterTabs = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    let unassignedCount = 0;

    for (const sp of salesPersonsList) {
      const key = sp.name.trim().toLowerCase();
      if (key && !counts.has(key)) {
        counts.set(key, { label: sp.name.trim(), count: 0 });
      }
    }

    for (const c of challansMatchingDateAndSearch) {
      const sp = (c.salesPerson || '').trim();
      if (!sp) {
        unassignedCount++;
      } else {
        const key = sp.toLowerCase();
        const existing = counts.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          counts.set(key, { label: sp, count: 1 });
        }
      }
    }

    const tabs: Array<{ id: string; label: string; count: number }> = [
      { id: 'All', label: 'All', count: challansMatchingDateAndSearch.length }
    ];

    for (const [, entry] of counts) {
      tabs.push({ id: entry.label, label: entry.label, count: entry.count });
    }

    if (unassignedCount > 0) {
      tabs.push({ id: '__unassigned__', label: 'Unassigned', count: unassignedCount });
    }

    return tabs;
  }, [challansMatchingDateAndSearch, salesPersonsList]);

  // Filtered Challans
  const filteredChallans = useMemo(() => {
    if (salesPersonFilter === 'All') return challansMatchingDateAndSearch;
    if (salesPersonFilter === '__unassigned__') {
      return challansMatchingDateAndSearch.filter(c => !(c.salesPerson || '').trim());
    }
    const target = salesPersonFilter.trim().toLowerCase();
    return challansMatchingDateAndSearch.filter(c => (c.salesPerson || '').trim().toLowerCase() === target);
  }, [challansMatchingDateAndSearch, salesPersonFilter]);

  const hasActiveFilters = Boolean(searchTerm.trim() || dateFilter || salesPersonFilter !== 'All');

  // Overall Stats
  const totalChallansCount = challans.length;
  const totalPiecesSum = challans.reduce((sum, c) => sum + (c.totalPieces || 0), 0);
  const totalValuationSum = challans.reduce((sum, c) => sum + (c.totalAmount || 0), 0);

  return (
    <div className={`flex flex-col gap-5 mx-auto pb-8 ${isCreateModalOpen ? 'max-w-[1600px]' : 'max-w-7xl pb-12'}`}>
      {!isCreateModalOpen ? (
        <>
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
          className="py-2 px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-lg shadow-blue-600/20 hover:shadow-xl bg-blue-600 hover:bg-blue-500 text-white transition-all"
        >
          <Plus size={16} />
          <span>Create New Challan</span>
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

      {/* Control Bar: Date Switcher + Calendar + Search in Row 1, Filter Tabs in Row 2 */}
      <div className="glass-panel p-2 sm:p-2.5 flex flex-col gap-1.5 sm:gap-2">
        {/* Row 1: Date Switcher + Calendar Picker + Search */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 w-full">
          <div className="flex items-center gap-1.5 w-full sm:w-auto shrink-0">
            {/* Quick Date Switcher: All, Yesterday, Today */}
            <div className="inline-flex rounded-lg bg-bg-tertiary border border-glass-border p-0.5 text-xs flex-1 sm:flex-initial">
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className={`flex-1 sm:flex-initial px-2.5 sm:px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  dateFilter === ''
                    ? 'bg-glass-bg text-text-primary border border-glass-border shadow-xs'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setDateFilter(yesterdayStr)}
                className={`flex-1 sm:flex-initial px-2.5 sm:px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  dateFilter === yesterdayStr
                    ? 'bg-glass-bg text-text-primary border border-glass-border shadow-xs'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                Yesterday
              </button>
              <button
                type="button"
                onClick={() => setDateFilter(todayStr)}
                className={`flex-1 sm:flex-initial px-2.5 sm:px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  dateFilter === todayStr
                    ? 'bg-glass-bg text-text-primary border border-glass-border shadow-xs'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                Today
              </button>
            </div>

            {/* Custom Date Picker Icon */}
            <label
              className={`glass-button p-1.5 rounded-lg text-xs flex items-center justify-center cursor-pointer relative shrink-0 ${
                dateFilter !== '' && dateFilter !== todayStr && dateFilter !== yesterdayStr
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400 font-semibold'
                  : 'text-text-muted hover:text-text-primary'
              }`}
              title="Pick a custom challan date"
            >
              <Calendar size={14} />
              {dateFilter !== '' && dateFilter !== todayStr && dateFilter !== yesterdayStr && (
                <span className="text-[0.68rem] font-mono ml-1 font-semibold">
                  {dateFilter.split('-').slice(1).reverse().join('/')}
                </span>
              )}
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
            </label>
          </div>

          {/* Wide Search Bar right beside Calendar icon */}
          <div className="relative w-full sm:flex-1 sm:min-w-[200px]">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Challan No., Party, S.P., Shade, Vehicle..."
              style={{ paddingLeft: '2rem', paddingRight: '1.75rem' }}
              className="w-full bg-bg-tertiary border border-glass-border rounded-lg py-1.5 text-xs text-text-primary placeholder:text-text-muted outline-none focus:border-blue-500 transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary p-0.5 cursor-pointer"
                title="Clear search"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Quick Filter Tabs (All + Sales Persons) & Match Counter */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-glass-border/40">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none min-w-0">
            {spFilterTabs.map((tab) => {
              const isActive = salesPersonFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSalesPersonFilter(tab.id)}
                  className={`px-3 py-1 rounded-md transition-colors font-medium flex items-center gap-1 text-[0.72rem] shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-glass-bg text-text-primary border border-glass-border shadow-xs'
                      : 'bg-transparent text-text-muted hover:text-text-primary'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="text-[0.65rem] font-mono opacity-70">
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setDateFilter('');
                  setSalesPersonFilter('All');
                }}
                className="text-[0.68rem] font-semibold text-blue-500 hover:text-blue-400 cursor-pointer px-1.5 py-0.5 rounded hover:bg-blue-500/10 transition-colors"
              >
                Reset
              </button>
            )}
            <span className="text-[0.7rem] font-semibold text-text-muted px-2 py-0.5 rounded-md bg-bg-tertiary border border-glass-border">
              Showing: <span className="text-text-primary font-mono">{filteredChallans.length}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Challans List Container */}
      <div className="glass-panel rounded-2xl border border-glass-border overflow-hidden shadow-md">
        {/* 1. MOBILE CARDS: Visible on < md screens */}
        <div className="md:hidden divide-y divide-glass-border/40">
          {filteredChallans.length === 0 ? (
            <div className="py-10 px-4 text-center text-text-muted">
              <div className="flex flex-col items-center gap-2 max-w-xs mx-auto">
                <FileText size={30} className="text-text-muted/50" />
                <span className="font-semibold text-text-primary text-sm">
                  {hasActiveFilters ? 'No Matching Challans' : 'No Challans Found'}
                </span>
                <p className="text-xs text-text-muted">
                  {hasActiveFilters
                    ? 'Try clearing the date, sales person, or search query filters.'
                    : 'No delivery challans recorded yet. Tap "+ Create New Challan" above.'}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      setDateFilter('');
                      setSalesPersonFilter('All');
                    }}
                    className="mt-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white cursor-pointer transition-colors"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>
          ) : (
            filteredChallans.map((c) => (
              <div
                key={c.id}
                onClick={() => setActivePreviewChallan(c)}
                className="p-3.5 flex flex-col gap-2 hover:bg-bg-secondary/40 active:bg-bg-secondary/60 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-blue-500 text-sm">
                        #{c.challanNo}
                      </span>
                      <span className="text-[0.68rem] font-mono text-text-muted">
                        {c.date}
                      </span>
                    </div>
                    <div className="font-semibold text-text-primary text-sm truncate mt-0.5">
                      {c.partyName}
                    </div>
                  </div>

                  <div className="flex flex-col items-end shrink-0 gap-1">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-mono font-bold text-[0.7rem]">
                      {c.totalPieces} PC
                    </span>
                    {c.totalAmount ? (
                      <span className="font-mono font-bold text-xs text-text-primary">
                        ₹{c.totalAmount.toLocaleString('en-IN')}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-glass-border/40">
                  <div className="flex items-center gap-2 flex-wrap text-[0.68rem] text-text-muted min-w-0">
                    {c.salesPerson && (
                      <span className="px-1.5 py-0.5 rounded bg-bg-tertiary border border-glass-border text-text-secondary font-medium truncate max-w-[110px]">
                        S.P.: {c.salesPerson}
                      </span>
                    )}
                    {c.delivery && (
                      <span className="truncate max-w-[120px] font-medium text-text-secondary">
                        {c.delivery}
                      </span>
                    )}
                    {c.vehicleNo && (
                      <span className="font-mono uppercase">{c.vehicleNo}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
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
                </div>
              </div>
            ))
          )}
        </div>

        {/* 2. DESKTOP TABLE: Visible on md+ screens */}
        <div className="hidden md:block overflow-x-auto">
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
                      <span className="font-semibold text-text-primary text-sm">
                        {hasActiveFilters ? 'No Matching Challans' : 'No Challans Found'}
                      </span>
                      <p className="text-xs text-text-muted">
                        {hasActiveFilters
                          ? 'Try clearing the date, sales person, or search query filters.'
                          : 'No delivery challans or bills have been recorded yet. Click "+ Create New Challan" to generate your first slip.'}
                      </p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchTerm('');
                            setDateFilter('');
                            setSalesPersonFilter('All');
                          }}
                          className="mt-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white cursor-pointer transition-colors"
                        >
                          Reset Filters
                        </button>
                      )}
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
        </>
      ) : (
        /* CREATE NEW CHALLAN FULL PAGE VIEW */
        <div className="w-full flex flex-col gap-3.5 animate-in fade-in duration-200">
          {/* STEP 1: TOP FULL-WIDTH CONTROLS + TWO COLUMNS BELOW */}
          {modalStep === 1 && (
            <div className={`flex flex-col gap-3 sm:gap-3.5 ${items.length > 0 ? 'pb-36 sm:pb-28 lg:pb-24' : ''}`}>
              {/* TOP SECTION: Back + Step Tabs & Catalog Controls */}
              <div className="flex items-center gap-1 sm:gap-1.5 p-1 sm:p-1.5 bg-bg-tertiary rounded-xl border border-glass-border">
                <button
                  type="button"
                  onClick={handleExitCreatePage}
                  className="px-2 sm:px-3 py-1.5 rounded-lg text-[0.7rem] sm:text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-bg-secondary flex items-center gap-1 sm:gap-1.5 cursor-pointer shrink-0 transition-colors"
                  title="Back to Delivery Challans"
                >
                  <ArrowLeft size={13} />
                  <span>Back</span>
                </button>
                <div className="w-px h-5 bg-glass-border/70 shrink-0" />
                <button
                  type="button"
                  onClick={() => {
                    setFormError('');
                    setModalStep(1);
                  }}
                  className="flex-1 min-w-0 flex items-center justify-center gap-1.5 py-1.5 px-2 sm:px-3 rounded-lg text-[0.7rem] sm:text-xs font-bold bg-blue-600 text-white shadow-xs cursor-pointer truncate"
                >
                  <span className="truncate">1. Select Products</span>
                  {items.length > 0 && (
                    <span className="hidden sm:inline-block px-1.5 py-0.2 rounded-full bg-white/20 text-white text-[0.62rem] font-mono shrink-0">
                      {items.length} • {formTotalPieces} PC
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
                  className="flex-1 min-w-0 flex items-center justify-center gap-1.5 py-1.5 px-2 sm:px-3 rounded-lg text-[0.7rem] sm:text-xs font-bold text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer truncate transition-colors"
                >
                  <span className="truncate">2. Challan Details</span>
                </button>
              </div>

              {formError && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs flex items-center gap-2">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* TOP CATALOG FILTER & SEARCH BAR */}
              <div className="p-3 sm:p-3.5 rounded-2xl bg-bg-tertiary border border-glass-border flex flex-col gap-2.5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
                        <Package size={15} />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-xs text-text-primary truncate">
                          Products
                        </h4>
                        <p className="text-[0.62rem] text-text-muted truncate">
                          Select product to view inside on right
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowManualAdd(!showManualAdd)}
                      className="md:hidden text-[0.68rem] font-semibold text-blue-500 hover:text-blue-400 whitespace-nowrap cursor-pointer transition-colors shrink-0"
                    >
                      <span>{showManualAdd ? '– Hide Manual' : '+ Manual Entry'}</span>
                    </button>
                  </div>

                  {/* Search Bar + Manual Entry Toggle */}
                  <div className="flex items-center gap-3 flex-1 md:max-w-xl">
                    <div className="relative flex-1">
                      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                      <input
                        type="text"
                        value={modalProductSearch}
                        onChange={(e) => setModalProductSearch(e.target.value)}
                        placeholder="Search product, shade code, size, SKU..."
                        style={{ paddingLeft: '2.15rem' }}
                        className="glass-input !pl-9 pr-7 py-1.5 text-xs w-full rounded-xl bg-bg-secondary"
                      />
                      {modalProductSearch && (
                        <button
                          type="button"
                          onClick={() => setModalProductSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary text-xs cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowManualAdd(!showManualAdd)}
                      className="hidden md:inline-flex text-xs font-semibold text-blue-500 hover:text-blue-400 whitespace-nowrap cursor-pointer transition-colors shrink-0"
                    >
                      <span>{showManualAdd ? '– Hide Manual Entry' : '+ Manual Entry'}</span>
                    </button>
                  </div>
                </div>

                {/* Category Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                  {availableModalCategories.map(cat => {
                    const count = cat === 'All'
                      ? products.length
                      : products.filter(p => (p.category || '').toLowerCase() === cat.toLowerCase()).length;
                    const isActive = modalCatFilter.toLowerCase() === cat.toLowerCase();

                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setModalCatFilter(cat)}
                        className={`px-2.5 py-1 rounded-lg text-[0.68rem] font-semibold whitespace-nowrap cursor-pointer transition-all flex items-center gap-1 ${
                          isActive
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-bg-secondary text-text-muted hover:text-text-primary hover:bg-white/5 border border-glass-border/60'
                        }`}
                      >
                        <span>{cat}</span>
                        <span className={`px-1.5 py-0.2 rounded-full text-[0.58rem] font-mono ${
                          isActive ? 'bg-white/20 text-white' : 'bg-bg-tertiary text-text-muted'
                        }`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Optional Manual Entry Form */}
                {showManualAdd && (
                  <div className="p-3 rounded-xl bg-bg-secondary border border-dashed border-glass-border flex flex-col gap-2.5 animate-in fade-in duration-150">
                    <div className="text-[0.65rem] font-bold text-text-secondary uppercase tracking-wider">
                      Manual Product Entry (Not in catalog)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={quickCode}
                        onChange={(e) => setQuickCode(e.target.value)}
                        placeholder="Code / Shade *"
                        className="col-span-2 sm:col-span-3 glass-input font-mono font-bold text-xs py-1.5 px-2.5 rounded-lg"
                      />
                      <input
                        type="text"
                        value={quickSize}
                        onChange={(e) => setQuickSize(e.target.value)}
                        placeholder="Size (8x4)"
                        className="col-span-1 sm:col-span-2 glass-input font-mono text-xs py-1.5 px-2.5 rounded-lg"
                      />
                      <input
                        type="text"
                        value={quickGrade}
                        onChange={(e) => setQuickGrade(e.target.value)}
                        placeholder="Grade"
                        className="col-span-1 sm:col-span-2 glass-input text-xs py-1.5 px-2.5 rounded-lg"
                      />
                      <input
                        type="number"
                        value={quickRate}
                        onChange={(e) => setQuickRate(e.target.value ? Number(e.target.value) : '')}
                        placeholder="₹ Rate"
                        className="col-span-1 sm:col-span-2 glass-input font-mono text-xs py-1.5 px-2 rounded-lg"
                      />
                      <input
                        type="number"
                        min={1}
                        value={quickPc}
                        onChange={(e) => setQuickPc(Math.max(1, Number(e.target.value) || 1))}
                        placeholder="PC"
                        className="col-span-1 sm:col-span-1 glass-input font-mono text-center font-bold text-xs py-1.5 px-1.5 rounded-lg text-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={handleAddQuickProduct}
                        className="col-span-2 sm:col-span-2 py-1.5 px-3 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer justify-center bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition-colors"
                      >
                        <Plus size={13} />
                        <span>Add Item</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* BOTTOM TWO PARTS BELOW TOP BAR: Left (Slim Product Bars + Cart) | Right (Full-Height Variants) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* LEFT PART: Slim Product Bars + Added Cart */}
                <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-3">
                  {/* Slim Product Name + Quantity Bars */}
                  <div className="p-3 rounded-2xl bg-bg-tertiary border border-glass-border flex flex-col gap-2">
                    {filteredModalProducts.length === 0 ? (
                      <div className="p-4 text-center text-text-muted text-xs border border-dashed border-glass-border rounded-xl">
                        No products matching &quot;{modalProductSearch}&quot; in {modalCatFilter}.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-col gap-1.5 max-h-[210px] lg:max-h-[calc(100dvh-17.5rem)] overflow-y-auto pr-1">
                        {filteredModalProducts.map((p) => {
                          const isSelected = selectedCatalogProduct?.id === p.id;
                          const isOut = (p.stock || 0) <= 0;

                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => handleSelectCatalogCard(p)}
                              className={`text-left px-3 py-2 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 w-full ${
                                isSelected
                                  ? 'border-blue-500 bg-blue-600/12 ring-1 ring-blue-500/40 shadow-xs'
                                  : 'bg-bg-secondary/75 border-glass-border/70 hover:border-blue-500/40 hover:bg-bg-secondary'
                              }`}
                            >
                              <span className="font-bold text-xs text-text-primary truncate min-w-0">
                                {p.name}
                              </span>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className={`px-2 py-0.5 rounded-full text-[0.62rem] font-bold font-mono border whitespace-nowrap ${
                                  isOut
                                    ? 'bg-rose-500/15 text-rose-400 border-rose-500/20'
                                    : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20'
                                }`}>
                                  {p.stock} {p.unit || 'PC'}
                                </span>
                                <ChevronRight
                                  size={13}
                                  className={`shrink-0 transition-transform ${
                                    isSelected ? 'text-blue-400 translate-x-0.5' : 'text-text-muted'
                                  }`}
                                />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT PART: Full-Height Inside Product Variants List */}
                <div
                  ref={rightCatalogPanelRef}
                  className="lg:col-span-8 xl:col-span-9 rounded-2xl bg-bg-secondary/90 border border-glass-border flex flex-col overflow-hidden min-h-[340px] lg:h-[calc(100dvh-16rem)] lg:sticky lg:top-4 scroll-mt-4"
                >
                  {!selectedCatalogProduct ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-text-muted text-xs">
                      Select any product from the left list to view its shades & sizes and add to challan.
                    </div>
                  ) : (() => {
                    const sp = selectedCatalogProduct;
                    const spSizes = (sp.sizes && sp.sizes.length > 0)
                      ? sp.sizes
                      : (sp.size ? sp.size.split(',').map(s => s.trim()).filter(Boolean) : []);
                          const spColors = sp.colors || [];
                          const unitLabel = sp.unit || 'PC';

                          const qShade = rightShadeSearch.toLowerCase().trim();
                          const qTop = modalProductSearch.toLowerCase().trim();
                          const filteredShades = spColors
                            .filter((col, idx) => {
                              if (!qShade) return true;
                              const info = parseColorAndCode(col);
                              const fallbackCode = `sh-${String(idx + 1).padStart(2, '0')}`;
                              return (
                                col.toLowerCase().includes(qShade) ||
                                info.name.toLowerCase().includes(qShade) ||
                                info.code.toLowerCase().includes(qShade) ||
                                fallbackCode.includes(qShade)
                              );
                            })
                            .sort((a, b) => {
                              if (!qTop) return 0;
                              const aMatch = a.toLowerCase().includes(qTop) ? 1 : 0;
                              const bMatch = b.toLowerCase().includes(qTop) ? 1 : 0;
                              return bMatch - aMatch;
                            });

                          return (
                            <>
                              {/* Right Panel Header */}
                              <div className="p-3 border-b border-glass-border bg-bg-secondary/95 flex flex-col gap-2 shrink-0">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                    <span className="font-bold text-xs sm:text-sm text-text-primary truncate">
                                      {sp.name}
                                    </span>
                                    <span className="text-[0.65rem] font-mono text-text-muted">
                                      {sp.code}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded text-[0.6rem] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                      {sp.category || 'General'}
                                    </span>
                                    {sp.thickness && (
                                      <span className="px-1.5 py-0.5 rounded text-[0.6rem] font-mono bg-bg-tertiary text-text-secondary border border-glass-border">
                                        {sp.thickness}
                                      </span>
                                    )}
                                  </div>
                                  <span className={`px-2 py-0.5 rounded-full text-[0.65rem] font-bold font-mono border shrink-0 ${
                                    (sp.stock || 0) <= 0
                                      ? 'bg-rose-500/15 text-rose-400 border-rose-500/20'
                                      : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20'
                                  }`}>
                                    {sp.stock} {unitLabel} in stock
                                  </span>
                                </div>

                                {spColors.length > 4 && (
                                  <div className="relative">
                                    <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                                    <input
                                      type="text"
                                      value={rightShadeSearch}
                                      onChange={(e) => setRightShadeSearch(e.target.value)}
                                      placeholder={`Filter ${spColors.length} shades inside ${sp.name} by name or code...`}
                                      style={{ paddingLeft: '1.9rem' }}
                                      className="glass-input !pl-8 pr-7 py-1.5 text-[0.72rem] w-full rounded-lg bg-bg-tertiary"
                                    />
                                    {rightShadeSearch && (
                                      <button
                                        type="button"
                                        onClick={() => setRightShadeSearch('')}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary cursor-pointer"
                                      >
                                        <X size={12} />
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Inner Variants List */}
                              <div className="p-2.5 sm:p-3 overflow-y-auto flex flex-col gap-2 flex-1">
                                {spColors.length > 0 ? (
                                  filteredShades.length === 0 ? (
                                    <div className="p-6 text-center text-text-muted text-xs border border-dashed border-glass-border rounded-xl">
                                      No shade matching &quot;{rightShadeSearch}&quot; inside {sp.name}.
                                    </div>
                                  ) : (
                                    filteredShades.map((colName) => {
                                      const origIdx = spColors.indexOf(colName);
                                      const cStyle = getColorStyle(colName);
                                      const colorInfo = parseColorAndCode(colName);
                                      const shadeCode = colorInfo.code || `SH-${String((origIdx >= 0 ? origIdx : 0) + 1).padStart(2, '0')}`;
                                      const variantKey = `${sp.id}::${colName}`;
                                      const vSel = variantSelections[variantKey];
                                      const effectiveSizes = spSizes.length > 0 ? spSizes : ['Standard'];
                                      const chosenSize = (vSel?.size && effectiveSizes.includes(vSel.size))
                                        ? vSel.size
                                        : effectiveSizes[0];
                                      const chosenQty = Math.max(1, vSel?.qty || 1);
                                      const variantStock = Number(sp.colorSizeStocks?.[colName]?.[chosenSize]) || 0;
                                      const variantRate = getVariantRate(sp, colName, chosenSize);
                                      const isAdded = justAddedVariantKey === variantKey;

                                      return (
                                        <div
                                          key={variantKey}
                                          className="p-2.5 rounded-xl bg-bg-tertiary/70 border border-glass-border/70 hover:border-blue-500/40 transition-all flex flex-col gap-2"
                                        >
                                          <div className="flex items-center justify-between gap-2 flex-wrap">
                                            <div className="flex items-center gap-2 min-w-0">
                                              <span
                                                style={{ backgroundColor: cStyle.backgroundColor }}
                                                className={`w-4 h-4 rounded-full shrink-0 shadow-2xs ${cStyle.className}`}
                                              />
                                              <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                                <span className="font-bold text-xs text-text-primary truncate">
                                                  {colorInfo.name || colName}
                                                </span>
                                                <span className="text-[0.62rem] font-mono font-bold px-1.5 py-0.2 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                                  {shadeCode}
                                                </span>
                                              </div>
                                            </div>

                                            <div className="flex items-center gap-2 shrink-0">
                                              <span className={`px-2 py-0.5 rounded-full text-[0.62rem] font-bold font-mono border ${
                                                variantStock > 0
                                                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20'
                                                  : 'bg-rose-500/15 text-rose-400 border-rose-500/20'
                                              }`}>
                                                {variantStock} {unitLabel}
                                              </span>
                                              {variantRate > 0 && (
                                                <span className="text-xs font-mono font-bold text-amber-500">
                                                  ₹{variantRate.toLocaleString('en-IN')}
                                                </span>
                                              )}
                                            </div>
                                          </div>

                                          <div className="flex items-center justify-between gap-2 flex-wrap">
                                            {/* Size Selector Chips */}
                                            <div className="flex items-center gap-1 flex-wrap">
                                              {effectiveSizes.map((sz) => {
                                                const szStock = Number(sp.colorSizeStocks?.[colName]?.[sz]) || 0;
                                                const isActiveSz = chosenSize === sz;
                                                return (
                                                  <button
                                                    key={sz}
                                                    type="button"
                                                    onClick={() => {
                                                      setVariantSelections(prev => ({
                                                        ...prev,
                                                        [variantKey]: { size: sz, qty: chosenQty }
                                                      }));
                                                    }}
                                                    className={`text-[0.62rem] px-2 py-0.5 rounded-md font-mono cursor-pointer transition-colors inline-flex items-center gap-1 border ${
                                                      isActiveSz
                                                        ? 'bg-blue-600 text-white border-blue-500 font-bold'
                                                        : 'bg-bg-secondary text-text-muted border-glass-border/60 hover:text-text-primary'
                                                    }`}
                                                  >
                                                    <span>{sz}</span>
                                                    <span className={`text-[0.56rem] ${isActiveSz ? 'text-white/80' : szStock > 0 ? 'text-emerald-400' : 'text-text-muted/60'}`}>
                                                      ({szStock})
                                                    </span>
                                                  </button>
                                                );
                                              })}
                                            </div>

                                            {/* Qty + Add */}
                                            <div className="flex items-center gap-1.5 ml-auto">
                                              <div className="flex items-center gap-0.5 bg-bg-secondary rounded-lg p-0.5 border border-glass-border">
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setVariantSelections(prev => ({
                                                      ...prev,
                                                      [variantKey]: { size: chosenSize, qty: Math.max(1, chosenQty - 1) }
                                                    }));
                                                  }}
                                                  className="w-6 h-6 rounded text-text-muted hover:text-text-primary flex items-center justify-center cursor-pointer"
                                                >
                                                  <Minus size={11} />
                                                </button>
                                                <input
                                                  type="number"
                                                  min={1}
                                                  value={chosenQty}
                                                  onChange={(e) => {
                                                    const parsed = Math.max(1, parseInt(e.target.value, 10) || 1);
                                                    setVariantSelections(prev => ({
                                                      ...prev,
                                                      [variantKey]: { size: chosenSize, qty: parsed }
                                                    }));
                                                  }}
                                                  className="w-10 bg-transparent text-center font-mono font-bold text-xs text-emerald-400 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                                />
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setVariantSelections(prev => ({
                                                      ...prev,
                                                      [variantKey]: { size: chosenSize, qty: chosenQty + 1 }
                                                    }));
                                                  }}
                                                  className="w-6 h-6 rounded text-text-muted hover:text-text-primary flex items-center justify-center cursor-pointer"
                                                >
                                                  <Plus size={11} />
                                                </button>
                                              </div>

                                              <button
                                                type="button"
                                                onClick={() => handleAddCatalogVariant(sp, colName, chosenSize, chosenQty, variantKey)}
                                                className={`py-1.5 px-3.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer shadow-sm transition-all text-white ${
                                                  isAdded ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-blue-600 hover:bg-blue-500 shadow-blue-600/20'
                                                }`}
                                              >
                                                {isAdded ? (
                                                  <>
                                                    <CheckCircle2 size={12} />
                                                    <span>Added ✓</span>
                                                  </>
                                                ) : (
                                                  <>
                                                    <Plus size={12} />
                                                    <span>Add</span>
                                                  </>
                                                )}
                                              </button>
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })
                                  )
                                ) : spSizes.length > 0 ? (
                                  /* Sizes-only Product (no colors) */
                                  spSizes.map((sz) => {
                                    const variantKey = `${sp.id}::size::${sz}`;
                                    const chosenQty = Math.max(1, variantSelections[variantKey]?.qty || 1);
                                    const szStock = Number(sp.sizeStocks?.[sz]) || 0;
                                    const szRate = getVariantRate(sp, undefined, sz);
                                    const isAdded = justAddedVariantKey === variantKey;

                                    return (
                                      <div
                                        key={variantKey}
                                        className="p-2.5 rounded-xl bg-bg-tertiary/70 border border-glass-border/70 hover:border-blue-500/40 transition-all flex items-center justify-between gap-2 flex-wrap"
                                      >
                                        <div className="flex items-center gap-2">
                                          <Ruler size={13} className="text-blue-400 shrink-0" />
                                          <span className="font-mono font-bold text-xs text-text-primary">
                                            {sz}
                                          </span>
                                          <span className={`px-2 py-0.5 rounded-full text-[0.62rem] font-bold font-mono border ${
                                            szStock > 0
                                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20'
                                              : 'bg-rose-500/15 text-rose-400 border-rose-500/20'
                                          }`}>
                                            {szStock} {unitLabel}
                                          </span>
                                          {szRate > 0 && (
                                            <span className="text-xs font-mono font-bold text-amber-500">
                                              ₹{szRate.toLocaleString('en-IN')}
                                            </span>
                                          )}
                                        </div>

                                        <div className="flex items-center gap-1.5 ml-auto">
                                          <div className="flex items-center gap-0.5 bg-bg-secondary rounded-lg p-0.5 border border-glass-border">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setVariantSelections(prev => ({
                                                  ...prev,
                                                  [variantKey]: { size: sz, qty: Math.max(1, chosenQty - 1) }
                                                }));
                                              }}
                                              className="w-6 h-6 rounded text-text-muted hover:text-text-primary flex items-center justify-center cursor-pointer"
                                            >
                                              <Minus size={11} />
                                            </button>
                                            <input
                                              type="number"
                                              min={1}
                                              value={chosenQty}
                                              onChange={(e) => {
                                                const parsed = Math.max(1, parseInt(e.target.value, 10) || 1);
                                                setVariantSelections(prev => ({
                                                  ...prev,
                                                  [variantKey]: { size: sz, qty: parsed }
                                                }));
                                              }}
                                              className="w-10 bg-transparent text-center font-mono font-bold text-xs text-emerald-400 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                            />
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setVariantSelections(prev => ({
                                                  ...prev,
                                                  [variantKey]: { size: sz, qty: chosenQty + 1 }
                                                }));
                                              }}
                                              className="w-6 h-6 rounded text-text-muted hover:text-text-primary flex items-center justify-center cursor-pointer"
                                            >
                                              <Plus size={11} />
                                            </button>
                                          </div>

                                          <button
                                            type="button"
                                            onClick={() => handleAddCatalogVariant(sp, '', sz, chosenQty, variantKey)}
                                            className={`py-1.5 px-3.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer shadow-sm transition-all text-white ${
                                              isAdded ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-blue-600 hover:bg-blue-500 shadow-blue-600/20'
                                            }`}
                                          >
                                            {isAdded ? (
                                              <>
                                                <CheckCircle2 size={12} />
                                                <span>Added ✓</span>
                                              </>
                                            ) : (
                                              <>
                                                <Plus size={12} />
                                                <span>Add</span>
                                              </>
                                            )}
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })
                                ) : (
                                  /* Standard Plain Product (no colors or sizes) */
                                  (() => {
                                    const variantKey = `${sp.id}::standard`;
                                    const chosenQty = Math.max(1, variantSelections[variantKey]?.qty || 1);
                                    const stdRate = Number(sp.unitPrice) || 0;
                                    const isAdded = justAddedVariantKey === variantKey;

                                    return (
                                      <div className="p-3 rounded-xl bg-bg-tertiary/70 border border-glass-border/70 flex items-center justify-between gap-2 flex-wrap">
                                        <div className="flex items-center gap-2">
                                          <Palette size={13} className="text-blue-400 shrink-0" />
                                          <span className="font-semibold text-xs text-text-primary">Standard Unit</span>
                                          <span className={`px-2 py-0.5 rounded-full text-[0.62rem] font-bold font-mono border ${
                                            (sp.stock || 0) > 0
                                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20'
                                              : 'bg-rose-500/15 text-rose-400 border-rose-500/20'
                                          }`}>
                                            {sp.stock} {unitLabel}
                                          </span>
                                          {stdRate > 0 && (
                                            <span className="text-xs font-mono font-bold text-amber-500">
                                              ₹{stdRate.toLocaleString('en-IN')}
                                            </span>
                                          )}
                                        </div>

                                        <div className="flex items-center gap-1.5 ml-auto">
                                          <div className="flex items-center gap-0.5 bg-bg-secondary rounded-lg p-0.5 border border-glass-border">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setVariantSelections(prev => ({
                                                  ...prev,
                                                  [variantKey]: { size: 'Standard', qty: Math.max(1, chosenQty - 1) }
                                                }));
                                              }}
                                              className="w-6 h-6 rounded text-text-muted hover:text-text-primary flex items-center justify-center cursor-pointer"
                                            >
                                              <Minus size={11} />
                                            </button>
                                            <input
                                              type="number"
                                              min={1}
                                              value={chosenQty}
                                              onChange={(e) => {
                                                const parsed = Math.max(1, parseInt(e.target.value, 10) || 1);
                                                setVariantSelections(prev => ({
                                                  ...prev,
                                                  [variantKey]: { size: 'Standard', qty: parsed }
                                                }));
                                              }}
                                              className="w-10 bg-transparent text-center font-mono font-bold text-xs text-emerald-400 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                            />
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setVariantSelections(prev => ({
                                                  ...prev,
                                                  [variantKey]: { size: 'Standard', qty: chosenQty + 1 }
                                                }));
                                              }}
                                              className="w-6 h-6 rounded text-text-muted hover:text-text-primary flex items-center justify-center cursor-pointer"
                                            >
                                              <Plus size={11} />
                                            </button>
                                          </div>

                                          <button
                                            type="button"
                                            onClick={() => handleAddCatalogVariant(sp, '', 'Standard', chosenQty, variantKey)}
                                            className={`py-1.5 px-3.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer shadow-sm transition-all text-white ${
                                              isAdded ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-blue-600 hover:bg-blue-500 shadow-blue-600/20'
                                            }`}
                                          >
                                            {isAdded ? (
                                              <>
                                                <CheckCircle2 size={12} />
                                                <span>Added ✓</span>
                                              </>
                                            ) : (
                                              <>
                                                <Plus size={12} />
                                                <span>Add</span>
                                              </>
                                            )}
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })()
                                )}
                              </div>
                            </>
                          );
                        })()}
                </div>
              </div>

              {/* STICKY BOTTOM BAR TO PREVIEW OR PROCEED TO NEXT STEP */}
              {items.length > 0 && (
                <div className="fixed bottom-2 sm:bottom-4 left-2 right-2 sm:left-4 sm:right-4 lg:left-[276px] lg:right-6 z-40 animate-in slide-in-from-bottom duration-200">
                  <div className="bg-slate-900/95 text-white border border-blue-500/40 rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 shadow-2xl backdrop-blur-md flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 sm:gap-3">
                    {/* Left: Count + Quick Chips */}
                    <div className="flex items-center gap-2.5 sm:gap-3 overflow-hidden">
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shrink-0">
                        <FileText size={18} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-xs sm:text-sm text-white truncate">
                            {items.length} {items.length === 1 ? 'Product' : 'Products'} for Challan
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono font-bold text-[0.68rem] sm:text-xs border border-emerald-500/30 shrink-0">
                            {formTotalPieces} PC
                          </span>
                          {formTotalAmount > 0 && (
                            <span className="text-[0.68rem] sm:text-xs font-mono font-bold text-amber-400 shrink-0">
                              ₹{formTotalAmount.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 overflow-x-auto py-0.5 scrollbar-none">
                          {items.slice(0, 4).map((it, idx) => (
                            <span
                              key={`${it.code}-${it.size}-${idx}`}
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white/10 text-[0.65rem] font-mono text-slate-200 border border-white/10 whitespace-nowrap"
                            >
                              <span className="font-bold">{it.code}</span>
                              <span className="text-slate-400 text-[0.6rem]">({it.size})</span>
                              <div className="flex items-center gap-0.5 bg-black/40 rounded px-1">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateItemQuantity(idx, -1)}
                                  className="hover:text-blue-400 text-slate-400 cursor-pointer"
                                  title="Decrease"
                                >
                                  <Minus size={9} />
                                </button>
                                <span className="text-emerald-400 font-bold px-0.5">{it.pc}</span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateItemQuantity(idx, 1)}
                                  className="hover:text-blue-400 text-slate-400 cursor-pointer"
                                  title="Increase"
                                >
                                  <Plus size={9} />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveItemRow(idx)}
                                className="hover:text-rose-400 text-slate-400 cursor-pointer ml-0.5"
                                title="Remove item"
                              >
                                <X size={10} />
                              </button>
                            </span>
                          ))}
                          {items.length > 4 && (
                            <button
                              type="button"
                              onClick={() => setIsCartPreviewOpen(true)}
                              className="text-[0.65rem] text-blue-400 hover:underline font-semibold whitespace-nowrap cursor-pointer"
                            >
                              +{items.length - 4} more
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Clear, Preview, Next Details */}
                    <div className="flex items-center justify-between sm:justify-end gap-2 w-full md:w-auto pt-2 md:pt-0 border-t md:border-t-0 border-white/10 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setItems([]);
                          setIsCartPreviewOpen(false);
                        }}
                        className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        Clear
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsCartPreviewOpen(true)}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Eye size={14} />
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setFormError('');
                          setIsCartPreviewOpen(false);
                          setModalStep(2);
                        }}
                        className="btn-primary py-2 sm:py-2.5 px-4 sm:px-5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg bg-blue-600 hover:bg-blue-500 text-white flex-1 md:flex-initial"
                      >
                        <span>Next Details</span>
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* PREVIEW ADDED PRODUCTS LIST MODAL */}
              {isCartPreviewOpen && items.length > 0 && (
                <div
                  className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150"
                  onClick={() => setIsCartPreviewOpen(false)}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-3xl bg-bg-secondary border border-glass-border rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden"
                  >
                    <div className="p-4 border-b border-glass-border flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center">
                          <Package size={17} />
                        </div>
                        <div>
                          <h3 className="font-bold text-sm text-text-primary">
                            Selected Products Preview
                          </h3>
                          <p className="text-[0.68rem] text-text-muted">
                            {items.length} {items.length === 1 ? 'product' : 'products'} • {formTotalPieces} Total PC{formTotalAmount > 0 ? ` • ₹${formTotalAmount.toLocaleString('en-IN')}` : ''}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setIsCartPreviewOpen(false)}
                        className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
                      >
                        <X size={17} />
                      </button>
                    </div>

                    <div className="p-3 sm:p-4 overflow-y-auto flex-1 flex flex-col gap-2">
                      {items.map((it, idx) => (
                        <div
                          key={`${it.code}-${it.size}-${idx}`}
                          className="p-3 rounded-xl bg-bg-tertiary/80 border border-glass-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[0.68rem] font-mono font-bold text-text-muted">#{idx + 1}</span>
                              <span className="font-mono font-bold text-xs sm:text-sm text-text-primary">{it.code}</span>
                              <span className="px-2 py-0.5 rounded bg-bg-secondary text-[0.65rem] font-mono text-text-secondary border border-glass-border">
                                {it.size}
                              </span>
                              {it.grade && (
                                <span className="px-2 py-0.5 rounded bg-blue-500/10 text-[0.65rem] text-blue-400 font-medium">
                                  {it.grade}
                                </span>
                              )}
                            </div>
                            <div className="text-[0.68rem] font-mono text-text-muted mt-1">
                              {it.rate > 0
                                ? `Rate: ₹${it.rate.toLocaleString('en-IN')}/pc • Subtotal: ₹${(it.rate * it.pc).toLocaleString('en-IN')}`
                                : 'No rate set'}
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                            <div className="flex items-center gap-1 bg-bg-secondary rounded-lg p-0.5 border border-glass-border">
                              <button
                                type="button"
                                onClick={() => handleUpdateItemQuantity(idx, -1)}
                                className="w-6 h-6 rounded text-text-muted hover:text-text-primary flex items-center justify-center cursor-pointer"
                                title="Decrease quantity"
                              >
                                <Minus size={11} />
                              </button>
                              <span className="font-mono font-bold text-xs text-emerald-400 min-w-[3rem] text-center">
                                {it.pc} PC
                              </span>
                              <button
                                type="button"
                                onClick={() => handleUpdateItemQuantity(idx, 1)}
                                className="w-6 h-6 rounded text-text-muted hover:text-text-primary flex items-center justify-center cursor-pointer"
                                title="Increase quantity"
                              >
                                <Plus size={11} />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveItemRow(idx)}
                              className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/15 border border-rose-500/20 cursor-pointer transition-colors"
                              title="Remove product"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="p-3 sm:p-4 border-t border-glass-border bg-bg-tertiary/60 flex items-center justify-between gap-3 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          setItems([]);
                          setIsCartPreviewOpen(false);
                        }}
                        className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      >
                        Clear All
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsCartPreviewOpen(false)}
                          className="py-2 px-4 rounded-xl text-xs font-semibold cursor-pointer bg-bg-secondary hover:bg-white/10 text-text-primary border border-glass-border transition-colors"
                        >
                          Close
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsCartPreviewOpen(false);
                            setFormError('');
                            setModalStep(2);
                          }}
                          className="py-2 px-5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md bg-blue-600 hover:bg-blue-500 text-white transition-colors"
                        >
                          <span>Next Details</span>
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            )}

            {/* STEP 2: FILL CHALLAN & PARTY DETAILS */}
            {modalStep === 2 && (
              <div className="max-w-4xl mx-auto w-full flex flex-col gap-3.5 sm:gap-4">
                <div className="flex items-center gap-1 sm:gap-1.5 p-1 sm:p-1.5 bg-bg-tertiary rounded-xl sm:rounded-2xl border border-glass-border">
                  <button
                    type="button"
                    onClick={handleExitCreatePage}
                    className="px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-[0.7rem] sm:text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-bg-secondary flex items-center gap-1 sm:gap-1.5 cursor-pointer shrink-0 transition-colors"
                  >
                    <ArrowLeft size={13} />
                    <span>Back</span>
                  </button>
                  <div className="w-px h-5 bg-glass-border/70 shrink-0" />
                  <button
                    type="button"
                    onClick={() => {
                      setFormError('');
                      setModalStep(1);
                    }}
                    className="flex-1 min-w-0 flex items-center justify-center gap-1.5 py-1.5 sm:py-2 px-2 sm:px-3 rounded-lg sm:rounded-xl text-[0.7rem] sm:text-xs font-bold text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer truncate"
                  >
                    <span className="truncate">1. Select Products <span className="hidden sm:inline">({items.length} • {formTotalPieces} PC)</span></span>
                  </button>
                  <button
                    type="button"
                    className="flex-1 min-w-0 flex items-center justify-center gap-1.5 py-1.5 sm:py-2 px-2 sm:px-3 rounded-lg sm:rounded-xl text-[0.7rem] sm:text-xs font-bold bg-blue-600 text-white shadow-sm cursor-pointer truncate"
                  >
                    <span className="truncate">2. Challan <span className="hidden sm:inline">&amp; Party </span>Details</span>
                  </button>
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs flex items-center gap-2">
                    <AlertCircle size={16} className="shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

              <form onSubmit={handleSubmitChallan} className="p-3.5 sm:p-6 rounded-2xl bg-bg-tertiary/90 border border-glass-border shadow-xl flex flex-col gap-4 sm:gap-5">
                {/* Products Summary Card with Quick Edit Button */}
                <div className="p-3 sm:p-4 rounded-2xl bg-emerald-500/[0.08] border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0">
                      <CheckCircle2 size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs sm:text-sm text-text-primary">
                          {items.length} Products Selected
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500 font-mono font-extrabold text-xs">
                          {formTotalPieces} Total PC
                        </span>
                      </div>
                      <p className="text-[0.68rem] text-text-muted mt-0.5 truncate">
                        {items.map(it => `${it.code} (${it.pc} PC)`).join(', ')}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setModalStep(1)}
                    className="w-full sm:w-auto py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 transition-colors"
                  >
                    <ArrowLeft size={13} />
                    <span>Edit Products</span>
                  </button>
                </div>

                {/* Row 1: Challan No, Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-text-secondary">Challan No. *</label>
                      <span className="inline-flex items-center gap-1 text-[0.65rem] font-semibold text-text-muted">
                        <Lock size={10} />
                        <span>Auto (Fixed)</span>
                      </span>
                    </div>
                    <input
                      type="text"
                      required
                      readOnly
                      tabIndex={-1}
                      value={formChallanNo}
                      className="glass-input text-xs font-mono font-bold py-2 rounded-xl text-red-500 cursor-not-allowed select-none opacity-90"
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

                {/* Row 2: Compact Saved Party + Party Name + Mobile in one row */}
                <div className="flex flex-col gap-1.5">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
                    <div className="md:col-span-4 flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[0.72rem] font-semibold text-blue-500 dark:text-blue-400 flex items-center gap-1 truncate">
                          <Users size={12} className="shrink-0" />
                          <span>Saved Party</span>
                        </label>
                        <Link
                          href="/parties"
                          target="_blank"
                          className="text-[0.64rem] text-text-muted hover:text-blue-500 flex items-center gap-0.5 font-semibold transition-colors shrink-0"
                        >
                          <span>Manage</span>
                          <ExternalLink size={10} />
                        </Link>
                      </div>
                      <div className="flex items-center gap-1">
                        <SolidSelect
                          value={selectedPartyId}
                          onChange={handleSelectParty}
                          placeholder={`Saved Parties (${partiesList.length})`}
                          options={partiesList.map((p) => ({
                            value: p.id,
                            label: `${p.partyName}${p.delivery ? ` (${p.delivery})` : ''}${p.vehicleNo ? ` • ${p.vehicleNo}` : ''}`
                          }))}
                        />
                        {selectedPartyId && (
                          <button
                            type="button"
                            onClick={handleClearSelectedParty}
                            className="p-2 rounded-xl text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer shrink-0"
                            title="Reset party selection"
                          >
                            <RotateCcw size={13} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="md:col-span-5 flex flex-col gap-1">
                      <label className="text-[0.72rem] font-semibold text-text-secondary">
                        Party Name (Customer / Dealer) *
                      </label>
                      <input
                        type="text"
                        required
                        value={formPartyName}
                        onChange={(e) => setFormPartyName(e.target.value)}
                        placeholder="e.g. Aluminium glass ghar (Hazaribagh)"
                        className="glass-input text-xs font-medium py-2 rounded-xl"
                      />
                    </div>

                    <div className="md:col-span-3 flex flex-col gap-1">
                      <label className="text-[0.72rem] font-semibold text-text-secondary">
                        Party Mobile No.
                      </label>
                      <input
                        type="tel"
                        value={formMobileNo}
                        onChange={(e) => setFormMobileNo(e.target.value)}
                        placeholder="e.g. 9155158534"
                        className="glass-input text-xs font-mono py-2 rounded-xl"
                      />
                    </div>
                  </div>

                  {selectedPartyId && (
                    <div className="text-[0.65rem] text-emerald-500 flex items-center gap-1 font-medium">
                      <CheckCircle2 size={11} />
                      <span>Details auto-populated from saved party.</span>
                    </div>
                  )}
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
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <label className="text-xs font-semibold text-text-secondary">
                          S.P. (Sales Person){salesPersonsList.length > 0 ? ' *' : ''}
                        </label>
                        {salesPersonsList.length > 0 && !formSalesPerson && (
                          <span className="text-[0.62rem] font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-500 border border-amber-500/25">
                            Select S.P.
                          </span>
                        )}
                      </div>
                      <Link
                        href="/sales-persons"
                        target="_blank"
                        className="text-[0.68rem] text-text-muted hover:text-blue-500 font-semibold transition-colors"
                      >
                        + Manage S.P.
                      </Link>
                    </div>
                    <SolidSelect
                      value={formSalesPerson}
                      onChange={(val) => {
                        setFormSalesPerson(val);
                        if (formError && val) setFormError('');
                      }}
                      placeholder="-- Select Sales Person (S.P.) --"
                      triggerClassName={salesPersonsList.length > 0 && !formSalesPerson ? '!border-amber-500/60' : ''}
                      options={[
                        ...salesPersonsList.map((sp) => ({
                          value: sp.name,
                          label: `${sp.name}${sp.phone ? ` (${sp.phone})` : ''}`
                        })),
                        ...(formSalesPerson && !salesPersonsList.some(s => s.name === formSalesPerson)
                          ? [{ value: formSalesPerson, label: formSalesPerson }]
                          : [])
                      ]}
                    />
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
                <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 pt-3 border-t border-glass-border">
                  <button
                    type="button"
                    onClick={() => setModalStep(1)}
                    className="w-full sm:w-auto py-2 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer bg-bg-secondary hover:bg-white/10 text-text-primary border border-glass-border transition-colors"
                  >
                    <ArrowLeft size={14} />
                    <span>Back to Products</span>
                  </button>

                  <div className="flex items-center gap-2.5 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={handleExitCreatePage}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 cursor-pointer transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 sm:flex-initial py-2.5 px-5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-blue-600/25 bg-blue-600 hover:bg-blue-500 text-white transition-all disabled:opacity-60 disabled:cursor-not-allowed"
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
              </div>
            )}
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
          onClose={() => {
            setActivePreviewChallan(null);
            if (initialMode === 'create') {
              router.push('/billing');
            }
          }}
        />
      )}
    </div>
  );
}
