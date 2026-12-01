'use client';

import React, { useState, useMemo, useRef } from 'react';
import { 
  ArrowDownToLine, 
  Plus, 
  Search, 
  Building2, 
  Truck, 
  FileText, 
  Calendar, 
  Boxes, 
  IndianRupee, 
  Printer, 
  Trash2, 
  X, 
  AlertCircle, 
  CheckCircle2, 
  ChevronDown,
  Palette,
  Maximize2,
  Upload,
  Sparkles
} from 'lucide-react';
import { Product } from '@/lib/data';
import { useAuth } from '@/context/AuthContext';
import { ExtractedLineItem } from '@/lib/pdfInvoiceParser';

export interface StockIntakeItemRecord {
  productId: string;
  productName: string;
  productCode: string;
  category: string;
  color?: string;
  size?: string;
  quantity: number;
  unit?: string;
  rate?: number;
  amount?: number;
}

export interface StockIntakeRecord {
  id: string;
  intakeNo: string;
  date: string;
  supplierName: string;
  supplierPhone?: string;
  vehicleNo?: string;
  billOrInvoiceNo?: string;
  receivedBy?: string;
  branch: string;
  items: StockIntakeItemRecord[];
  totalPieces: number;
  totalAmount: number;
  notes?: string;
  status: 'received' | 'cancelled';
  createdAt?: string;
}

interface StockIntakeViewProps {
  initialIntakes: StockIntakeRecord[];
  products: Product[];
  nextSuggestedNumber?: string;
  onSaveIntake: (intakeData: Omit<StockIntakeRecord, 'id'>) => Promise<{ success: boolean; error?: string; message?: string }>;
  onDeleteIntake: (id: string, rollback: boolean) => Promise<{ success: boolean; error?: string }>;
}

// Helper to format date
function formatDateStr(dateStr?: string): string {
  if (!dateStr) return '';
  if (/^\d{2}\.\d{2}\.\d{2}$/.test(dateStr)) return dateStr;
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear()).slice(-2);
    return `${day}.${month}.${year}`;
  } catch {
    return dateStr;
  }
}

// Extract Month-Year for filter
function parseMonthKey(dateStr?: string): { key: string; label: string } | null {
  if (!dateStr) return null;
  let year: number;
  let month: number;

  const dotMatch = dateStr.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/);
  if (dotMatch) {
    month = parseInt(dotMatch[2], 10);
    const yrRaw = parseInt(dotMatch[3], 10);
    year = yrRaw < 100 ? 2000 + yrRaw : yrRaw;
  } else {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    year = d.getFullYear();
    month = d.getMonth() + 1;
  }

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return {
    key: `${year}-${String(month).padStart(2, '0')}`,
    label: `${monthNames[month - 1]} ${year}`
  };
}

export default function StockIntakeView({
  initialIntakes,
  products,
  nextSuggestedNumber = 'IN-01',
  onSaveIntake,
  onDeleteIntake
}: StockIntakeViewProps) {
  const { user } = useAuth();
  const intakes = initialIntakes;
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [expandedIntakeId, setExpandedIntakeId] = useState<string | null>(null);

  // Modal State for New Stock Intake
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Form Fields
  const [formIntakeNo, setFormIntakeNo] = useState(nextSuggestedNumber);
  const [formDate, setFormDate] = useState(() => {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = String(now.getFullYear()).slice(-2);
    return `${day}.${month}.${year}`;
  });
  const [formSupplierName, setFormSupplierName] = useState('');
  const [formSupplierPhone, setFormSupplierPhone] = useState('');
  const [formVehicleNo, setFormVehicleNo] = useState('');
  const [formBillNo, setFormBillNo] = useState('');
  const [formReceivedBy, setFormReceivedBy] = useState(user?.name || 'Warehouse Admin');
  const [formNotes, setFormNotes] = useState('');

  // Staged Items in Modal
  const [stagedItems, setStagedItems] = useState<StockIntakeItemRecord[]>([]);

  // Item Selector State inside Modal
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id || '');
  const [selectedColor, setSelectedColor] = useState<string>(() => products[0]?.colors?.[0] || '');
  const [selectedSize, setSelectedSize] = useState<string>(() => products[0]?.sizes?.[0] || products[0]?.size || '8x4');
  const [itemQuantity, setItemQuantity] = useState<number>(10);
  const [itemRate, setItemRate] = useState<number>(() => products[0]?.unitPrice || 0);

  // Print Slip Modal State
  const [slipIntake, setSlipIntake] = useState<StockIntakeRecord | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // PDF Invoice / Inward Challan Parser State
  const [isParsingPdf, setIsParsingPdf] = useState(false);
  const [pdfParseError, setPdfParseError] = useState<string | null>(null);
  const [extractedResult, setExtractedResult] = useState<{
    metadata: {
      supplierName: string;
      supplierPhone: string;
      billNo: string;
      date: string;
      vehicleNo: string;
    };
    extractedItems: Array<{
      id: string;
      matchedProductId: string;
      matchedProductName: string;
      matchedProductCode: string;
      rawDescription: string;
      quantity: number;
      rate: number;
      amount: number;
      unit: string;
      color?: string;
      size?: string;
      confidence: number;
      selected: boolean;
    }>;
    fileName?: string;
  } | null>(null);
  const [showTextPaste, setShowTextPaste] = useState(false);
  const [pastedInvoiceText, setPastedInvoiceText] = useState('');
  const pdfInputRef = useRef<HTMLInputElement>(null);

  // Derived selected product
  const activeProduct = useMemo(() => {
    return products.find(p => p.id === selectedProductId) || products[0] || null;
  }, [products, selectedProductId]);

  const resolveVariantRate = (prod: Product, col?: string, sz?: string): number => {
    if (col && sz && prod.colorSizePrices?.[col]?.[sz] && prod.colorSizePrices[col][sz] > 0) {
      return prod.colorSizePrices[col][sz];
    }
    if (sz && prod.sizePrices?.[sz] && prod.sizePrices[sz] > 0) {
      return prod.sizePrices[sz];
    }
    return prod.unitPrice || 0;
  };

  // When active product is selected by user, sync colors, sizes, rate directly
  const handleProductChange = (prodId: string) => {
    setSelectedProductId(prodId);
    const prod = products.find(p => p.id === prodId);
    if (prod) {
      const colors = prod.colors || [];
      const defaultColor = colors[0] || '';
      setSelectedColor(defaultColor);

      const sizes = (prod.sizes && prod.sizes.length > 0)
        ? prod.sizes
        : (prod.size ? prod.size.split(',').map(s => s.trim()).filter(Boolean) : []);
      const defaultSize = sizes[0] || '8x4';
      setSelectedSize(defaultSize);

      setItemRate(resolveVariantRate(prod, defaultColor, defaultSize));
    }
  };

  // Distinct suppliers list for autocomplete
  const existingSuppliers = useMemo(() => {
    const set = new Set<string>();
    intakes.forEach(it => {
      if (it.supplierName) set.add(it.supplierName.trim());
    });
    return Array.from(set);
  }, [intakes]);

  // Unique Month options
  const monthOptions = useMemo(() => {
    const map = new Map<string, string>();
    intakes.forEach(it => {
      const parsed = parseMonthKey(it.date);
      if (parsed) {
        map.set(parsed.key, parsed.label);
      }
    });
    return Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, label]) => ({ key, label }));
  }, [intakes]);

  // Filtered Intakes
  const filteredIntakes = useMemo(() => {
    return intakes.filter(it => {
      // Month Filter
      if (selectedMonth !== 'all') {
        const parsed = parseMonthKey(it.date);
        if (!parsed || parsed.key !== selectedMonth) return false;
      }

      // Search Term
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase().trim();

      const matchesNo = it.intakeNo?.toLowerCase().includes(term);
      const matchesSupplier = it.supplierName?.toLowerCase().includes(term);
      const matchesVehicle = it.vehicleNo?.toLowerCase().includes(term);
      const matchesBill = it.billOrInvoiceNo?.toLowerCase().includes(term);
      const matchesItems = it.items?.some(item => 
        item.productName.toLowerCase().includes(term) ||
        item.productCode.toLowerCase().includes(term) ||
        (item.color && item.color.toLowerCase().includes(term)) ||
        (item.size && item.size.toLowerCase().includes(term))
      );

      return matchesNo || matchesSupplier || matchesVehicle || matchesBill || matchesItems;
    });
  }, [intakes, selectedMonth, searchTerm]);

  // Top KPI Metrics
  const stats = useMemo(() => {
    let totalPieces = 0;
    let totalValuation = 0;
    const suppliersSet = new Set<string>();

    filteredIntakes.forEach(it => {
      totalPieces += it.totalPieces || 0;
      totalValuation += it.totalAmount || 0;
      if (it.supplierName) suppliersSet.add(it.supplierName.trim().toLowerCase());
    });

    return {
      totalPieces,
      totalValuation,
      shipmentsCount: filteredIntakes.length,
      suppliersCount: suppliersSet.size
    };
  }, [filteredIntakes]);

  // Open Modal
  const handleOpenNewIntake = () => {
    setFormIntakeNo(nextSuggestedNumber || `IN-${String(intakes.length + 1).padStart(2, '0')}`);
    setFormSupplierName('');
    setFormSupplierPhone('');
    setFormVehicleNo('');
    setFormBillNo('');
    setFormReceivedBy(user?.name || 'Warehouse Staff');
    setFormNotes('');
    setStagedItems([]);
    setFormError(null);
    setFormSuccess(null);
    setExtractedResult(null);
    setPdfParseError(null);
    setShowTextPaste(false);
    setPastedInvoiceText('');
    setIsModalOpen(true);
  };

  // PDF Upload & Parse Handlers
  const handlePdfFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsingPdf(true);
    setPdfParseError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/stock-intake/parse-pdf', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to read PDF file.');
      }

      setExtractedResult({
        metadata: data.metadata,
        extractedItems: ((data.extractedItems || []) as ExtractedLineItem[]).map((it) => ({ ...it, selected: true })),
        fileName: file.name
      });

      // Auto-fill supplier details if current fields are empty
      if (data.metadata) {
        if (data.metadata.supplierName && (!formSupplierName || formSupplierName.trim() === '')) {
          setFormSupplierName(data.metadata.supplierName);
        }
        if (data.metadata.supplierPhone && (!formSupplierPhone || formSupplierPhone.trim() === '')) {
          setFormSupplierPhone(data.metadata.supplierPhone);
        }
        if (data.metadata.billNo && (!formBillNo || formBillNo.trim() === '')) {
          setFormBillNo(data.metadata.billNo);
        }
        if (data.metadata.date) {
          setFormDate(data.metadata.date);
        }
        if (data.metadata.vehicleNo && (!formVehicleNo || formVehicleNo.trim() === '')) {
          setFormVehicleNo(data.metadata.vehicleNo);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error processing PDF.';
      setPdfParseError(msg);
    } finally {
      setIsParsingPdf(false);
      if (pdfInputRef.current) {
        pdfInputRef.current.value = '';
      }
    }
  };

  const handlePasteParse = async () => {
    if (!pastedInvoiceText.trim()) return;

    setIsParsingPdf(true);
    setPdfParseError(null);

    try {
      const formData = new FormData();
      formData.append('rawText', pastedInvoiceText);

      const res = await fetch('/api/stock-intake/parse-pdf', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to parse invoice text.');
      }

      setExtractedResult({
        metadata: data.metadata,
        extractedItems: ((data.extractedItems || []) as ExtractedLineItem[]).map((it) => ({ ...it, selected: true })),
        fileName: 'Pasted Invoice Text'
      });

      if (data.metadata) {
        if (data.metadata.supplierName && (!formSupplierName || formSupplierName.trim() === '')) {
          setFormSupplierName(data.metadata.supplierName);
        }
        if (data.metadata.supplierPhone && (!formSupplierPhone || formSupplierPhone.trim() === '')) {
          setFormSupplierPhone(data.metadata.supplierPhone);
        }
        if (data.metadata.billNo && (!formBillNo || formBillNo.trim() === '')) {
          setFormBillNo(data.metadata.billNo);
        }
        if (data.metadata.date) {
          setFormDate(data.metadata.date);
        }
        if (data.metadata.vehicleNo && (!formVehicleNo || formVehicleNo.trim() === '')) {
          setFormVehicleNo(data.metadata.vehicleNo);
        }
      }
      setShowTextPaste(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error parsing text.';
      setPdfParseError(msg);
    } finally {
      setIsParsingPdf(false);
    }
  };

  const handleToggleSelectExtractedItem = (id: string) => {
    if (!extractedResult) return;
    setExtractedResult({
      ...extractedResult,
      extractedItems: extractedResult.extractedItems.map(it => 
        it.id === id ? { ...it, selected: !it.selected } : it
      )
    });
  };

  const handleSelectAllExtracted = (select: boolean) => {
    if (!extractedResult) return;
    setExtractedResult({
      ...extractedResult,
      extractedItems: extractedResult.extractedItems.map(it => ({ ...it, selected: select }))
    });
  };

  const handleUpdateExtractedItem = (
    id: string,
    updates: Partial<{ matchedProductId: string; quantity: number; rate: number; color: string; size: string }>
  ) => {
    if (!extractedResult) return;
    setExtractedResult({
      ...extractedResult,
      extractedItems: extractedResult.extractedItems.map(it => {
        if (it.id !== id) return it;
        const updated = { ...it, ...updates };
        if (updates.matchedProductId) {
          const prod = products.find(p => p.id === updates.matchedProductId);
          if (prod) {
            updated.matchedProductName = prod.name;
            updated.matchedProductCode = prod.code;
            updated.unit = prod.unit || 'Units';
            if (!updated.rate && prod.unitPrice) updated.rate = prod.unitPrice;
          }
        }
        updated.amount = updated.quantity * updated.rate;
        return updated;
      })
    });
  };

  const handleApplyMetadataToForm = () => {
    if (!extractedResult?.metadata) return;
    const m = extractedResult.metadata;
    if (m.supplierName) setFormSupplierName(m.supplierName);
    if (m.supplierPhone) setFormSupplierPhone(m.supplierPhone);
    if (m.billNo) setFormBillNo(m.billNo);
    if (m.date) setFormDate(m.date);
    if (m.vehicleNo) setFormVehicleNo(m.vehicleNo);
  };

  const handleImportExtractedItems = () => {
    if (!extractedResult) return;
    const itemsToAdd = extractedResult.extractedItems.filter(it => it.selected);
    if (itemsToAdd.length === 0) return;

    // Apply metadata
    handleApplyMetadataToForm();

    const newStaged: StockIntakeItemRecord[] = itemsToAdd.map(it => {
      const isCustom = it.matchedProductId === 'custom-prod' || !products.some(p => p.id === it.matchedProductId);
      const matchedProd = !isCustom ? products.find(p => p.id === it.matchedProductId) : null;
      return {
        productId: matchedProd ? matchedProd.id : (products[0]?.id || 'custom-prod'),
        productName: matchedProd ? matchedProd.name : (it.matchedProductName || it.rawDescription),
        productCode: matchedProd ? matchedProd.code : (it.matchedProductCode || 'INWARD'),
        category: matchedProd ? (matchedProd.category || 'General') : 'General',
        color: it.color || (matchedProd?.colors?.[0] || ''),
        size: it.size || (matchedProd?.sizes?.[0] || '8x4'),
        quantity: Number(it.quantity) || 1,
        unit: matchedProd?.unit || it.unit || 'Units',
        rate: Number(it.rate) || 0,
        amount: (Number(it.quantity) || 1) * (Number(it.rate) || 0)
      };
    });

    setStagedItems(prev => [...newStaged, ...prev]);
    setExtractedResult(null);
  };

  // Add Item to Staged List
  const handleAddStagedItem = () => {
    if (!activeProduct) return;
    if (itemQuantity <= 0) {
      setFormError('Quantity must be greater than 0');
      return;
    }

    const newItem: StockIntakeItemRecord = {
      productId: activeProduct.id,
      productName: activeProduct.name,
      productCode: activeProduct.code,
      category: activeProduct.category || 'General',
      color: selectedColor || '',
      size: selectedSize || '',
      quantity: Number(itemQuantity),
      unit: activeProduct.unit || 'Units',
      rate: Number(itemRate) || 0,
      amount: Number(itemQuantity) * (Number(itemRate) || 0)
    };

    setStagedItems(prev => [newItem, ...prev]);
    setFormError(null);
  };

  const handleRemoveStagedItem = (index: number) => {
    setStagedItems(prev => prev.filter((_, i) => i !== index));
  };

  // Submit Stock Intake to API
  const handleSubmitIntake = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSupplierName.trim()) {
      setFormError('Supplier / Vendor name is required');
      return;
    }
    if (stagedItems.length === 0) {
      setFormError('Please add at least one product item to the shipment list');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    const totalPieces = stagedItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = stagedItems.reduce((sum, item) => sum + (item.amount || 0), 0);

    const newRecord: Omit<StockIntakeRecord, 'id'> = {
      intakeNo: formIntakeNo.trim(),
      date: formDate.trim(),
      supplierName: formSupplierName.trim(),
      supplierPhone: formSupplierPhone.trim(),
      vehicleNo: formVehicleNo.trim(),
      billOrInvoiceNo: formBillNo.trim(),
      receivedBy: formReceivedBy.trim(),
      branch: user?.branch || 'Ranchi',
      items: stagedItems,
      totalPieces,
      totalAmount,
      notes: formNotes.trim(),
      status: 'received'
    };

    const res = await onSaveIntake(newRecord);
    setIsSubmitting(false);

    if (res.success) {
      setFormSuccess(res.message || 'Stock Intake recorded and inventory updated successfully!');
      setTimeout(() => {
        setIsModalOpen(false);
        setFormSuccess(null);
      }, 1200);
    } else {
      setFormError(res.error || 'Failed to record stock intake');
    }
  };

  // Print Goods Inward Slip
  const handlePrintSlip = () => {
    if (!printRef.current) return;
    const printContents = printRef.current.innerHTML;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Goods Inward Slip - ${slipIntake?.intakeNo || 'Stock Intake'}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #111; }
            .header { border-bottom: 2px solid #222; padding-bottom: 12px; margin-bottom: 16px; }
            .title { font-size: 20px; font-weight: bold; text-transform: uppercase; }
            .badge { display: inline-block; background: #e0f2fe; color: #0369a1; padding: 3px 8px; border-radius: 4px; font-weight: bold; font-size: 11px; }
            .meta-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; font-size: 13px; margin-bottom: 16px; }
            table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
            th { background: #f1f5f9; text-align: left; padding: 8px; border-bottom: 1px solid #cbd5e1; font-weight: 600; }
            td { padding: 8px; border-bottom: 1px solid #e2e8f0; }
            .total-row { font-weight: bold; background: #f8fafc; }
            .footer { margin-top: 32px; display: flex; justify-content: space-between; font-size: 12px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print {
              body { padding: 0; }
              @page { margin: 15mm; }
            }
          </style>
        </head>
        <body>
          ${printContents}
          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-300">
      {/* ============================================================== */}
      {/* TOP HEADER: Title, Description, and + Record Intake Button     */}
      {/* ============================================================== */}
      <div className="glass-panel p-3.5 sm:p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-glass-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold shadow-xs shrink-0">
            <ArrowDownToLine size={24} />
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-xl font-bold text-text-primary tracking-tight">
                Stock Intake (Inward Goods)
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[0.62rem] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                + Stock In
              </span>
            </div>
            <p className="text-xs text-text-muted mt-0.5">
              Record incoming supplier shipments to increase warehouse inventory stock.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <button
            type="button"
            onClick={handleOpenNewIntake}
            className="glass-button primary text-xs py-2 px-3.5 flex items-center gap-1.5 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-md transition-all hover:scale-[1.02]"
          >
            <Plus size={16} />
            <span>Record Stock Intake</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 4 KPI SUMMARY CARDS                                             */}
      {/* ============================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
        {/* Total Stock Received */}
        <div className="glass-panel p-3 sm:p-4 rounded-xl flex items-center gap-3 border border-glass-border">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Boxes size={18} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wider truncate">
              Total Stock Inward
            </span>
            <span className="text-base sm:text-lg font-bold text-text-primary leading-tight">
              +{stats.totalPieces.toLocaleString('en-IN')} PC
            </span>
          </div>
        </div>

        {/* Total Inward Shipments */}
        <div className="glass-panel p-3 sm:p-4 rounded-xl flex items-center gap-3 border border-glass-border">
          <div className="w-9 h-9 rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Truck size={18} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-text-muted uppercase tracking-wider truncate">
              Intake Batches
            </span>
            <span className="text-base sm:text-lg font-bold text-text-primary leading-tight">
              {stats.shipmentsCount} {stats.shipmentsCount === 1 ? 'Shipment' : 'Shipments'}
            </span>
          </div>
        </div>

        {/* Total Valuation Added */}
        <div className="glass-panel p-3 sm:p-4 rounded-xl flex items-center gap-3 border border-glass-border">
          <div className="w-9 h-9 rounded-lg bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <IndianRupee size={18} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-purple-600 dark:text-purple-400 uppercase tracking-wider truncate">
              Total Inward Value
            </span>
            <span className="text-base sm:text-lg font-bold text-purple-600 dark:text-purple-400 leading-tight">
              ₹{stats.totalValuation.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Active Suppliers */}
        <div className="glass-panel p-3 sm:p-4 rounded-xl flex items-center gap-3 border border-glass-border">
          <div className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Building2 size={18} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-amber-600 dark:text-amber-400 uppercase tracking-wider truncate">
              Active Suppliers
            </span>
            <span className="text-base sm:text-lg font-bold text-text-primary leading-tight">
              {stats.suppliersCount}
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* CONTROLS: Search, Month Filter & Count Indicator                */}
      {/* ============================================================== */}
      <div className="glass-panel p-2.5 sm:p-3 rounded-xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 border border-glass-border">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
          <input
            type="text"
            placeholder="Search by Intake #, Supplier, Vehicle, Product Name or SKU..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="glass-input !pl-9 pr-8 py-1.5 text-xs w-full rounded-lg"
          />
          {searchTerm && (
            <button 
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
            >
              <X size={12} />
            </button>
          )}
        </div>

        {/* Month Filter Dropdown */}
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-bg-tertiary border border-glass-border text-xs">
            <Calendar size={13} className="text-text-muted" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-text-primary text-xs font-medium outline-hidden cursor-pointer"
            >
              <option value="all">All Months ({intakes.length})</option>
              {monthOptions.map(opt => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <span className="text-xs text-text-muted">
            Showing {filteredIntakes.length} records
          </span>
        </div>
      </div>

      {/* ============================================================== */}
      {/* STOCK INTAKE TABLE                                              */}
      {/* ============================================================== */}
      <div className="glass-panel overflow-hidden rounded-xl border border-glass-border">
        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-bg-tertiary/60 border-b border-glass-border text-text-muted uppercase text-[0.65rem] font-semibold tracking-wider">
                <th className="py-2.5 px-3 w-12 text-center">#</th>
                <th className="py-2.5 px-3 min-w-[100px]">Intake No</th>
                <th className="py-2.5 px-3 min-w-[90px]">Date</th>
                <th className="py-2.5 px-3 min-w-[180px]">Supplier / Vendor</th>
                <th className="py-2.5 px-3 min-w-[240px]">Products & Variations Added</th>
                <th className="py-2.5 px-3 min-w-[110px] text-emerald-600 dark:text-emerald-400">Total Inward</th>
                <th className="py-2.5 px-3 min-w-[100px]">Total Amount</th>
                <th className="py-2.5 px-3 min-w-[90px]">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border/40">
              {filteredIntakes.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-text-muted">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                        <ArrowDownToLine size={20} />
                      </div>
                      <span className="font-semibold text-xs text-text-primary">No stock intake records found</span>
                      <span className="text-[0.7rem] text-text-muted max-w-xs">
                        Click &quot;Record Stock Intake&quot; above to log incoming shipments and increase godown stock.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredIntakes.map((it, idx) => {
                  const isExpanded = expandedIntakeId === it.id;
                  const itemsList = it.items || [];

                  return (
                    <React.Fragment key={it.id}>
                      <tr 
                        onClick={() => setExpandedIntakeId(isExpanded ? null : it.id)}
                        className={`cursor-pointer transition-colors border-b border-glass-border/40 select-none ${
                          isExpanded 
                            ? 'bg-emerald-500/10 dark:bg-emerald-500/15' 
                            : 'hover:bg-bg-tertiary/60'
                        }`}
                      >
                        {/* Index */}
                        <td className="py-3 px-3 text-center text-text-muted font-mono text-[0.68rem]">
                          {idx + 1}
                        </td>

                        {/* Intake No */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-xs">
                              {it.intakeNo}
                            </span>
                            {it.vehicleNo && (
                              <span className="text-[0.6rem] px-1 py-0.2 rounded bg-bg-secondary text-text-muted font-mono">
                                {it.vehicleNo}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Date */}
                        <td className="py-3 px-3 text-text-secondary font-mono text-xs">
                          {formatDateStr(it.date)}
                        </td>

                        {/* Supplier / Vendor */}
                        <td className="py-3 px-3">
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-text-primary text-xs truncate">
                              {it.supplierName}
                            </span>
                            <div className="flex items-center gap-1.5 text-[0.62rem] text-text-muted">
                              {it.billOrInvoiceNo && (
                                <span>Bill: {it.billOrInvoiceNo}</span>
                              )}
                              {it.receivedBy && (
                                <span>• By: {it.receivedBy}</span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Products Added Preview Chips (Click to expand) */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5 flex-wrap max-w-[340px]">
                            {itemsList.slice(0, 3).map((item, iIdx) => (
                              <span
                                key={iIdx}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 text-[0.65rem] font-medium"
                              >
                                <span className="font-semibold">{item.productCode || item.productName}</span>
                                {item.size && <span className="text-[0.58rem] opacity-75">({item.size})</span>}
                                <span className="font-bold font-mono">+{item.quantity} PC</span>
                              </span>
                            ))}
                            {itemsList.length > 3 && (
                              <span className="text-[0.62rem] text-text-muted font-medium bg-bg-secondary px-1.5 py-0.5 rounded">
                                +{itemsList.length - 3} more
                              </span>
                            )}
                            <ChevronDown 
                              size={13} 
                              className={`text-text-muted transition-transform ml-auto shrink-0 ${isExpanded ? 'rotate-180 text-emerald-500' : ''}`} 
                            />
                          </div>
                        </td>

                        {/* Total Pieces */}
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                            +{it.totalPieces.toLocaleString('en-IN')} PC
                          </span>
                        </td>

                        {/* Total Amount */}
                        <td className="py-3 px-3 font-mono font-semibold text-text-primary text-xs">
                          ₹{it.totalAmount.toLocaleString('en-IN')}
                        </td>

                        {/* Status */}
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[0.62rem] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                            <CheckCircle2 size={10} />
                            <span>In Stock</span>
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setSlipIntake(it)}
                              className="p-1.5 rounded-lg text-text-muted hover:text-emerald-500 hover:bg-emerald-500/10 cursor-pointer transition-colors"
                              title="Print Goods Inward Slip"
                            >
                              <Printer size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingId(it.id)}
                              className="p-1.5 rounded-lg text-text-muted hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors"
                              title="Delete Record"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Breakdown Row */}
                      {isExpanded && (
                        <tr 
                          onClick={(e) => e.stopPropagation()}
                          className="bg-gradient-to-b from-emerald-500/5 via-bg-secondary/90 to-bg-secondary border-b border-glass-border"
                        >
                          <td colSpan={9} className="p-3 sm:p-4">
                            <div className="flex flex-col gap-2.5">
                              <div className="flex items-center justify-between">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                                  <Boxes size={14} className="text-emerald-500" />
                                  Shipment Inward Breakdown ({itemsList.length} items)
                                </h4>
                                {it.notes && (
                                  <span className="text-[0.68rem] text-text-muted italic">
                                    Note: {it.notes}
                                  </span>
                                )}
                              </div>

                              <div className="overflow-x-auto rounded-lg border border-glass-border bg-bg-primary/50">
                                <table className="w-full text-left text-xs">
                                  <thead>
                                    <tr className="bg-bg-tertiary/70 border-b border-glass-border text-text-muted text-[0.62rem] uppercase font-semibold">
                                      <th className="py-2 px-3">Product Name & Code</th>
                                      <th className="py-2 px-3">Category</th>
                                      <th className="py-2 px-3">Color / Shade</th>
                                      <th className="py-2 px-3">Size</th>
                                      <th className="py-2 px-3 text-emerald-600 dark:text-emerald-400">Added Quantity</th>
                                      <th className="py-2 px-3">Unit Rate</th>
                                      <th className="py-2 px-3 text-right">Total Amount</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-glass-border/40 font-mono text-xs">
                                    {itemsList.map((item, itIdx) => (
                                      <tr key={itIdx} className="hover:bg-bg-tertiary/30">
                                        <td className="py-2 px-3 font-sans">
                                          <div className="flex flex-col">
                                            <span className="font-semibold text-text-primary text-xs">{item.productName}</span>
                                            <span className="text-[0.62rem] font-mono text-text-muted">{item.productCode}</span>
                                          </div>
                                        </td>
                                        <td className="py-2 px-3 font-sans text-text-muted text-[0.68rem]">
                                          {item.category}
                                        </td>
                                        <td className="py-2 px-3 font-sans">
                                          {item.color ? (
                                            <span className="text-xs text-text-secondary">{item.color}</span>
                                          ) : (
                                            <span className="text-text-muted text-[0.65rem]">Standard</span>
                                          )}
                                        </td>
                                        <td className="py-2 px-3 text-xs text-text-secondary">
                                          {item.size || 'Standard'}
                                        </td>
                                        <td className="py-2 px-3 font-bold text-emerald-600 dark:text-emerald-400">
                                          +{item.quantity} {item.unit || 'PC'}
                                        </td>
                                        <td className="py-2 px-3 text-text-secondary">
                                          ₹{item.rate?.toLocaleString('en-IN') || 0}
                                        </td>
                                        <td className="py-2 px-3 text-right font-bold text-text-primary">
                                          ₹{item.amount?.toLocaleString('en-IN') || 0}
                                        </td>
                                      </tr>
                                    ))}
                                    <tr className="bg-bg-tertiary/80 font-bold border-t border-glass-border">
                                      <td colSpan={4} className="py-2.5 px-3 font-sans text-text-primary">
                                        Total Shipment Inward ({itemsList.length} items)
                                      </td>
                                      <td className="py-2.5 px-3 text-emerald-600 dark:text-emerald-400">
                                        +{it.totalPieces.toLocaleString('en-IN')} PC
                                      </td>
                                      <td></td>
                                      <td className="py-2.5 px-3 text-right text-text-primary">
                                        ₹{it.totalAmount.toLocaleString('en-IN')}
                                      </td>
                                    </tr>
                                  </tbody>
                                </table>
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
          </table>
        </div>

        {/* Mobile View: Cards */}
        <div className="block md:hidden divide-y divide-glass-border/40">
          {filteredIntakes.length === 0 ? (
            <div className="py-8 px-4 text-center text-text-muted text-xs">
              No stock intake records found.
            </div>
          ) : (
            filteredIntakes.map((it) => {
              const isExpanded = expandedIntakeId === it.id;
              const itemsList = it.items || [];

              return (
                <div key={it.id} className="p-3 sm:p-4 flex flex-col gap-2.5 bg-glass-bg">
                  <div 
                    onClick={() => setExpandedIntakeId(isExpanded ? null : it.id)}
                    className="flex items-start justify-between gap-2 cursor-pointer"
                  >
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-xs">
                          {it.intakeNo}
                        </span>
                        <span className="text-[0.62rem] text-text-muted font-mono">
                          • {formatDateStr(it.date)}
                        </span>
                      </div>
                      <span className="font-semibold text-text-primary text-xs mt-0.5 truncate">
                        {it.supplierName}
                      </span>
                      {it.vehicleNo && (
                        <span className="text-[0.62rem] text-text-muted font-mono">
                          Vehicle: {it.vehicleNo}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                        +{it.totalPieces} PC
                      </span>
                      <span className="text-xs font-mono font-bold text-text-primary">
                        ₹{it.totalAmount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* Products chips */}
                  <div className="flex items-center gap-1 flex-wrap">
                    {itemsList.map((item, iIdx) => (
                      <span 
                        key={iIdx}
                        className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[0.6rem] font-mono border border-emerald-500/20"
                      >
                        {item.productCode} +{item.quantity}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-glass-border/40 text-xs">
                    <span className="inline-flex items-center gap-1 text-[0.65rem] font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 size={11} />
                      Added to Stock
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSlipIntake(it)}
                        className="p-1 rounded text-text-muted hover:text-emerald-500"
                        title="Print Slip"
                      >
                        <Printer size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingId(it.id)}
                        className="p-1 rounded text-text-muted hover:text-rose-500"
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* MODAL: RECORD NEW STOCK INTAKE (+ INCREASE STOCK)              */}
      {/* ============================================================== */}
      {isModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/70 backdrop-blur-xs p-2.5 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
          onClick={() => setIsModalOpen(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-6xl xl:max-w-7xl max-h-[94vh] flex flex-col rounded-2xl border border-glass-border shadow-2xl relative overflow-hidden bg-bg-secondary my-auto"
          >
            {/* Modal Header */}
            <div className="p-3.5 sm:p-4 border-b border-glass-border flex items-center justify-between bg-bg-tertiary/70 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <ArrowDownToLine size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-text-primary">
                    Record Stock Intake (+ Increase Stock)
                  </h3>
                  <p className="text-[0.68rem] text-text-muted">
                    Shipment items will be immediately added to inventory stock counts.
                  </p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-tertiary cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmitIntake} className="flex-1 overflow-y-auto p-3.5 sm:p-5 flex flex-col gap-4">
              {formError && (
                <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 size={15} className="shrink-0" />
                  <span>{formSuccess}</span>
                </div>
              )}

              {/* PDF Invoice / Inward Challan Auto-Reader Card */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-600/10 via-indigo-600/10 to-emerald-600/10 border border-blue-500/20 flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shrink-0">
                      <FileText size={20} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-bold text-text-primary">
                          Upload PDF Invoice / Inward Challan
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30 flex items-center gap-1 font-semibold">
                          <Sparkles size={11} /> Smart PDF Reader
                        </span>
                      </div>
                      <p className="text-[11px] text-text-muted mt-0.5">
                        Upload a supplier bill or delivery challan PDF to automatically extract supplier details and inward product lines.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowTextPaste(!showTextPaste)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-bg-tertiary border border-glass-border transition-colors cursor-pointer"
                    >
                      {showTextPaste ? 'Hide Text Input' : 'Paste Text / OCR'}
                    </button>
                    
                    <label className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-md transition-all hover:scale-[1.01]">
                      {isParsingPdf ? (
                        <>
                          <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                          <span>Reading PDF...</span>
                        </>
                      ) : (
                        <>
                          <Upload size={14} />
                          <span>Upload & Read PDF</span>
                        </>
                      )}
                      <input
                        type="file"
                        ref={pdfInputRef}
                        accept=".pdf,application/pdf"
                        disabled={isParsingPdf}
                        onChange={handlePdfFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {/* PDF Error Display */}
                {pdfParseError && (
                  <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-400 text-xs flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertCircle size={14} className="shrink-0" />
                      <span>{pdfParseError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPdfParseError(null)}
                      className="text-[11px] underline opacity-80 hover:opacity-100 cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {/* Optional Fallback Text Paste / OCR Input */}
                {showTextPaste && (
                  <div className="p-3 rounded-xl bg-bg-primary/60 border border-glass-border space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-text-secondary">
                        Paste Invoice Text (or Scanned OCR text)
                      </label>
                      <span className="text-[10px] text-text-muted">Line format: Product Name, Qty, Rate, Amount</span>
                    </div>
                    <textarea
                      rows={3}
                      value={pastedInvoiceText}
                      onChange={(e) => setPastedInvoiceText(e.target.value)}
                      placeholder="Paste text copied from supplier invoice / PDF / challan..."
                      className="glass-input w-full text-xs p-2.5 rounded-lg font-mono"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowTextPaste(false)}
                        className="px-3 py-1.5 rounded-lg text-xs text-text-muted hover:text-text-primary cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handlePasteParse}
                        disabled={isParsingPdf || !pastedInvoiceText.trim()}
                        className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles size={13} />
                        <span>Extract Products from Text</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Extracted PDF Products Review Panel */}
                {extractedResult && (
                  <div className="p-3.5 rounded-xl bg-bg-secondary border border-blue-500/30 flex flex-col gap-3 shadow-lg animate-in fade-in">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-glass-border">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 size={14} />
                          Extracted from: <strong className="text-text-primary">{extractedResult.fileName}</strong>
                        </span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                          {extractedResult.extractedItems.length} products found
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleApplyMetadataToForm}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-bg-tertiary hover:bg-white/10 text-text-primary border border-glass-border transition-colors cursor-pointer"
                          title="Apply supplier name, bill number, date, vehicle number to form"
                        >
                          Auto-fill Form Fields
                        </button>
                        <button
                          type="button"
                          onClick={() => setExtractedResult(null)}
                          className="p-1 rounded-lg text-text-muted hover:text-text-primary cursor-pointer"
                          title="Close extraction review"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Detected Metadata Pills */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="p-2 rounded-lg bg-bg-primary/50 border border-glass-border">
                        <span className="text-[10px] text-text-muted block">Supplier:</span>
                        <span className="font-semibold text-text-primary truncate block">
                          {extractedResult.metadata.supplierName || 'Not detected'}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-bg-primary/50 border border-glass-border">
                        <span className="text-[10px] text-text-muted block">Bill / Invoice #:</span>
                        <span className="font-mono font-semibold text-text-primary truncate block">
                          {extractedResult.metadata.billNo || 'Not detected'}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-bg-primary/50 border border-glass-border">
                        <span className="text-[10px] text-text-muted block">Invoice Date:</span>
                        <span className="font-mono font-semibold text-text-primary truncate block">
                          {extractedResult.metadata.date || 'Today'}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-bg-primary/50 border border-glass-border">
                        <span className="text-[10px] text-text-muted block">Vehicle #:</span>
                        <span className="font-mono font-semibold text-text-primary truncate block">
                          {extractedResult.metadata.vehicleNo || 'Not detected'}
                        </span>
                      </div>
                    </div>

                    {/* Extracted Products Table */}
                    {extractedResult.extractedItems.length === 0 ? (
                      <div className="p-4 rounded-lg bg-bg-primary/40 text-center text-xs text-text-muted">
                        No product lines could be automatically matched in this PDF. You can adjust the file or manually add products below.
                      </div>
                    ) : (
                      <div className="rounded-xl border border-glass-border overflow-hidden bg-bg-primary/40">
                        <div className="max-h-[260px] overflow-y-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="sticky top-0 bg-bg-tertiary border-b border-glass-border z-10">
                              <tr className="text-[0.65rem] text-text-muted uppercase font-semibold">
                                <th className="py-2 px-2.5 w-8 text-center">
                                  <input
                                    type="checkbox"
                                    checked={extractedResult.extractedItems.length > 0 && extractedResult.extractedItems.every(i => i.selected)}
                                    onChange={(e) => handleSelectAllExtracted(e.target.checked)}
                                    className="accent-emerald-500 cursor-pointer"
                                  />
                                </th>
                                <th className="py-2 px-3">Map to Catalog Product</th>
                                <th className="py-2 px-3">Variation (Color / Size)</th>
                                <th className="py-2 px-2.5 w-20 text-emerald-500 font-bold">+Qty</th>
                                <th className="py-2 px-2.5 w-24">Rate (₹)</th>
                                <th className="py-2 px-3 text-right">Amount (₹)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-glass-border/40 font-mono text-xs">
                              {extractedResult.extractedItems.map((item) => (
                                <tr key={item.id} className={item.selected ? 'bg-emerald-500/[0.04]' : 'opacity-50'}>
                                  <td className="py-2 px-2.5 text-center">
                                    <input
                                      type="checkbox"
                                      checked={item.selected}
                                      onChange={() => handleToggleSelectExtractedItem(item.id)}
                                      className="accent-emerald-500 cursor-pointer"
                                    />
                                  </td>
                                  <td className="py-2 px-3 font-sans">
                                    <select
                                      value={item.matchedProductId}
                                      onChange={(e) => handleUpdateExtractedItem(item.id, { matchedProductId: e.target.value })}
                                      className="glass-input text-xs py-1 px-2 rounded-lg w-full max-w-[280px] cursor-pointer"
                                    >
                                      <option value="custom-prod">
                                        ✨ Use Extracted: {item.matchedProductName}
                                      </option>
                                      {products.map(p => (
                                        <option key={p.id} value={p.id}>
                                          Catalog: {p.name} [{p.code}]
                                        </option>
                                      ))}
                                    </select>
                                    <span className="text-[10px] text-text-muted block truncate max-w-[280px] mt-0.5">
                                      {item.rawDescription}
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 font-sans">
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        placeholder="Color / Shade"
                                        value={item.color || ''}
                                        onChange={(e) => handleUpdateExtractedItem(item.id, { color: e.target.value })}
                                        className="glass-input text-[11px] py-1 px-2 rounded-lg w-28 text-text-primary font-medium"
                                        title="Color / Shade"
                                      />
                                      <input
                                        type="text"
                                        placeholder="Size (e.g. 8x4)"
                                        value={item.size || ''}
                                        onChange={(e) => handleUpdateExtractedItem(item.id, { size: e.target.value })}
                                        className="glass-input text-[11px] py-1 px-2 rounded-lg w-28 font-mono font-semibold text-emerald-400 border-emerald-500/30"
                                        title="Board / Pack Size (e.g. 8x4, 10x4, 12x4)"
                                      />
                                    </div>
                                  </td>
                                  <td className="py-2 px-2.5">
                                    <input
                                      type="number"
                                      min="1"
                                      value={item.quantity}
                                      onChange={(e) => handleUpdateExtractedItem(item.id, { quantity: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                                      className="glass-input text-xs py-1 px-2 rounded font-mono font-bold w-16 text-emerald-500"
                                    />
                                  </td>
                                  <td className="py-2 px-2.5">
                                    <input
                                      type="number"
                                      min="0"
                                      value={item.rate}
                                      onChange={(e) => handleUpdateExtractedItem(item.id, { rate: parseFloat(e.target.value) || 0 })}
                                      className="glass-input text-xs py-1 px-2 rounded font-mono w-20"
                                    />
                                  </td>
                                  <td className="py-2 px-3 text-right font-bold text-text-primary">
                                    ₹{item.amount.toLocaleString('en-IN')}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Extracted Bottom Action Bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-text-muted">
                          Selected:{' '}
                          <strong className="text-text-primary">
                            {extractedResult.extractedItems.filter(i => i.selected).length} products
                          </strong>
                        </span>
                        <span className="text-emerald-500 font-bold font-mono">
                          +{extractedResult.extractedItems.filter(i => i.selected).reduce((s, i) => s + i.quantity, 0)} Units
                        </span>
                        <span className="text-text-primary font-bold font-mono">
                          ₹{extractedResult.extractedItems.filter(i => i.selected).reduce((s, i) => s + i.amount, 0).toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setExtractedResult(null)}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-bg-tertiary border border-glass-border transition-colors cursor-pointer"
                        >
                          Dismiss
                        </button>
                        <button
                          type="button"
                          onClick={handleImportExtractedItems}
                          disabled={extractedResult.extractedItems.filter(i => i.selected).length === 0}
                          className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white cursor-pointer shadow-md transition-all flex items-center gap-1.5"
                        >
                          <Plus size={14} />
                          <span>
                            Import into Inward List ({extractedResult.extractedItems.filter(i => i.selected).length})
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 2-Column Split: Left = Input Forms; Right = Added Items Queue */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
                
                {/* LEFT COLUMN: Supplier Details + Product Inputs + Notes (col-span-6) */}
                <div className="lg:col-span-6 flex flex-col gap-3.5">
                  {/* Step 1: Supplier & Shipment Metadata */}
                  <div className="p-3.5 rounded-xl bg-bg-primary/50 border border-glass-border flex flex-col gap-2.5">
                    <span className="text-[0.68rem] font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                      <Building2 size={12} className="text-emerald-500" />
                      Supplier & Shipment Details
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {/* Supplier Name */}
                      <div className="flex flex-col gap-1">
                        <label className="text-[0.7rem] font-semibold text-text-secondary">
                          Supplier / Mill / Factory Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          list="supplier-suggestions"
                          placeholder="e.g. Supreme Poly-Plast Industries"
                          value={formSupplierName}
                          onChange={(e) => setFormSupplierName(e.target.value)}
                          className="glass-input text-xs py-1.5 px-3 rounded-lg"
                          required
                        />
                        <datalist id="supplier-suggestions">
                          {existingSuppliers.map(s => (
                            <option key={s} value={s} />
                          ))}
                        </datalist>
                      </div>

                      {/* Supplier Phone */}
                      <div className="flex flex-col gap-1">
                        <label className="text-[0.7rem] font-semibold text-text-secondary">
                          Supplier Contact / Phone
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. +91 9876543210"
                          value={formSupplierPhone}
                          onChange={(e) => setFormSupplierPhone(e.target.value)}
                          className="glass-input text-xs py-1.5 px-3 rounded-lg"
                        />
                      </div>

                      {/* Intake No & Date */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex flex-col gap-1">
                          <label className="text-[0.7rem] font-semibold text-text-secondary">
                            Intake Ref #
                          </label>
                          <input
                            type="text"
                            value={formIntakeNo}
                            onChange={(e) => setFormIntakeNo(e.target.value)}
                            className="glass-input text-xs py-1.5 px-2.5 rounded-lg font-mono"
                            required
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[0.7rem] font-semibold text-text-secondary">
                            Date (DD.MM.YY)
                          </label>
                          <input
                            type="text"
                            value={formDate}
                            onChange={(e) => setFormDate(e.target.value)}
                            className="glass-input text-xs py-1.5 px-2.5 rounded-lg font-mono"
                            required
                          />
                        </div>
                      </div>

                      {/* Vehicle & Bill No */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex flex-col gap-1">
                          <label className="text-[0.7rem] font-semibold text-text-secondary">
                            Vehicle No
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. JH01FY4067"
                            value={formVehicleNo}
                            onChange={(e) => setFormVehicleNo(e.target.value)}
                            className="glass-input text-xs py-1.5 px-2.5 rounded-lg font-mono"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[0.7rem] font-semibold text-text-secondary">
                            Supplier Bill / DC #
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. INV-8821"
                            value={formBillNo}
                            onChange={(e) => setFormBillNo(e.target.value)}
                            className="glass-input text-xs py-1.5 px-2.5 rounded-lg font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Step 2: Add Product Item (+ Increase Stock) */}
                  <div className="p-3.5 rounded-xl bg-gradient-to-b from-emerald-500/5 to-bg-primary/50 border border-emerald-500/20 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[0.68rem] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                        <Plus size={13} />
                        Add Product To Inward List
                      </span>
                      {activeProduct && (
                        <span className="text-[0.65rem] font-medium text-text-muted">
                          Current Stock: <strong className="text-text-primary">{activeProduct.stock} {activeProduct.unit || 'Units'}</strong>
                        </span>
                      )}
                    </div>

                    {/* Product Dropdown */}
                    <div className="flex flex-col gap-1">
                      <label className="text-[0.7rem] font-semibold text-text-secondary">
                        Select Product from Catalog
                      </label>
                      <select
                        value={selectedProductId}
                        onChange={(e) => handleProductChange(e.target.value)}
                        className="glass-input text-xs py-1.5 px-3 rounded-lg cursor-pointer font-medium"
                      >
                        {products.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name} [{p.code}] • Stock: {p.stock} {p.unit || 'Units'}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Color & Size Pickers */}
                    {activeProduct && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {/* Color Variation */}
                        {activeProduct.colors && activeProduct.colors.length > 0 && (
                          <div className="flex flex-col gap-1">
                            <label className="text-[0.68rem] font-semibold text-text-secondary flex items-center gap-1">
                              <Palette size={11} />
                              <span>Color / Shade:</span>
                            </label>
                            <select
                              value={selectedColor}
                              onChange={(e) => {
                                const c = e.target.value;
                                setSelectedColor(c);
                                setItemRate(resolveVariantRate(activeProduct, c, selectedSize));
                              }}
                              className="glass-input text-xs py-1 px-2.5 rounded-lg cursor-pointer"
                            >
                              {activeProduct.colors.map(col => (
                                <option key={col} value={col}>
                                  {col}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {/* Size Variation */}
                        {activeProduct.sizes && activeProduct.sizes.length > 0 && (
                          <div className="flex flex-col gap-1">
                            <label className="text-[0.68rem] font-semibold text-text-secondary flex items-center gap-1">
                              <Maximize2 size={11} />
                              <span>Board / Pack Size:</span>
                            </label>
                            <select
                              value={selectedSize}
                              onChange={(e) => {
                                const s = e.target.value;
                                setSelectedSize(s);
                                setItemRate(resolveVariantRate(activeProduct, selectedColor, s));
                              }}
                              className="glass-input text-xs py-1 px-2.5 rounded-lg cursor-pointer font-mono"
                            >
                              {activeProduct.sizes.map(sz => (
                                <option key={sz} value={sz}>
                                  {sz}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Quantity & Unit Cost */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                      <div className="flex flex-col gap-1">
                        <label className="text-[0.7rem] font-semibold text-text-secondary">
                          Quantity (+ Pieces) <span className="text-emerald-500 font-bold">*</span>
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={itemQuantity}
                          onChange={(e) => setItemQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                          className="glass-input text-xs py-1.5 px-3 rounded-lg font-mono font-bold w-full"
                        />
                        {/* Quick increment buttons */}
                        <div className="flex items-center gap-1 mt-0.5">
                          {[10, 25, 50, 100].map(amt => (
                            <button
                              key={amt}
                              type="button"
                              onClick={() => setItemQuantity(amt)}
                              className="px-1.5 py-0.5 rounded text-[0.6rem] bg-bg-tertiary hover:bg-emerald-500/20 text-text-muted hover:text-emerald-600 dark:hover:text-emerald-400 font-mono cursor-pointer"
                            >
                              +{amt}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-[0.7rem] font-semibold text-text-secondary">
                          Purchase Rate (₹ per unit)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={itemRate}
                          onChange={(e) => setItemRate(parseFloat(e.target.value) || 0)}
                          className="glass-input text-xs py-1.5 px-3 rounded-lg font-mono"
                        />
                        <span className="text-[0.62rem] text-text-muted">
                          Total: ₹{(itemQuantity * itemRate).toLocaleString('en-IN')}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddStagedItem}
                        className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md transition-all h-[36px]"
                      >
                        <Plus size={15} />
                        <span>+ Add to Inward List</span>
                      </button>
                    </div>

                    {/* Stock Increase Live Preview */}
                    {activeProduct && (
                      <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between text-xs">
                        <span className="text-[0.68rem] text-emerald-700 dark:text-emerald-300">
                          Stock Preview for <strong>{activeProduct.name}</strong>:
                        </span>
                        <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          {activeProduct.stock} {activeProduct.unit || 'Units'} ➔ <span className="underline decoration-2">{activeProduct.stock + itemQuantity} {activeProduct.unit || 'Units'}</span> (+{itemQuantity})
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Notes */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[0.7rem] font-semibold text-text-secondary">
                      Shipment Notes (optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Received in good condition, transport LR #8841"
                      value={formNotes}
                      onChange={(e) => setFormNotes(e.target.value)}
                      className="glass-input text-xs py-1.5 px-3 rounded-lg"
                    />
                  </div>
                </div>

                {/* RIGHT COLUMN: Added Products Queue (Shipment Item Queue) + Summary & Confirm (col-span-6) */}
                <div className="lg:col-span-6 flex flex-col gap-3.5">
                  <div className="p-3.5 sm:p-4 rounded-xl bg-bg-primary/50 border border-glass-border flex flex-col gap-3">
                    <div className="flex items-center justify-between pb-2 border-b border-glass-border/40">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-1.5">
                          <Boxes size={14} className="text-emerald-500" />
                          Added Product Queue
                        </span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20 font-semibold">
                          {stagedItems.length} {stagedItems.length === 1 ? 'item' : 'items'}
                        </span>
                      </div>
                      {stagedItems.length > 0 && (
                        <span className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400">
                          +{stagedItems.reduce((s, it) => s + it.quantity, 0)} Units Total
                        </span>
                      )}
                    </div>

                    {/* Staged Items List / Table */}
                    {stagedItems.length === 0 ? (
                      <div className="p-8 rounded-xl border border-dashed border-glass-border text-center text-text-muted flex flex-col items-center justify-center gap-2 bg-bg-tertiary/20 min-h-[220px]">
                        <ArrowDownToLine size={32} className="opacity-30 text-emerald-500" />
                        <p className="font-semibold text-xs text-text-secondary">No products added to inward list yet</p>
                        <p className="text-[11px] text-text-muted max-w-xs">
                          Select a product from the catalog on the left, enter quantity and rate, then click &quot;+ Add to Inward List&quot;.
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-glass-border overflow-hidden bg-bg-primary/40">
                        <div className="max-h-[300px] overflow-y-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="sticky top-0 bg-bg-tertiary border-b border-glass-border z-10">
                              <tr className="text-[0.65rem] text-text-muted uppercase font-semibold">
                                <th className="py-2.5 px-3">Product</th>
                                <th className="py-2.5 px-3">Variation</th>
                                <th className="py-2.5 px-3 text-emerald-500 font-bold">+Qty</th>
                                <th className="py-2.5 px-3">Rate</th>
                                <th className="py-2.5 px-3">Amount</th>
                                <th className="py-2.5 px-2 text-right"></th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-glass-border/40 font-mono text-xs">
                              {stagedItems.map((item, idx) => (
                                <tr key={idx} className="hover:bg-white/[0.02] transition-colors">
                                  <td className="py-2.5 px-3 font-sans">
                                    <span className="font-semibold text-text-primary text-xs block leading-tight">{item.productName}</span>
                                    <span className="text-[0.62rem] text-text-muted font-mono">{item.productCode}</span>
                                  </td>
                                  <td className="py-2.5 px-3 font-sans text-text-secondary text-[0.68rem]">
                                    {item.size || 'Standard'} {item.color ? `• ${item.color}` : ''}
                                  </td>
                                  <td className="py-2.5 px-3 font-bold text-emerald-600 dark:text-emerald-400">
                                    +{item.quantity} {item.unit}
                                  </td>
                                  <td className="py-2.5 px-3 text-text-secondary">
                                    ₹{item.rate?.toLocaleString('en-IN')}
                                  </td>
                                  <td className="py-2.5 px-3 font-bold text-text-primary">
                                    ₹{item.amount?.toLocaleString('en-IN')}
                                  </td>
                                  <td className="py-2.5 px-2 text-right">
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveStagedItem(idx)}
                                      className="p-1 rounded-lg text-text-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                      title="Remove item"
                                    >
                                      <X size={14} />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Summary Card */}
                    <div className="p-3.5 rounded-xl bg-bg-tertiary/60 border border-glass-border flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-[11px] text-text-muted font-medium">Total Inward Quantity:</span>
                        <span className="text-base font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                          +{stagedItems.reduce((s, it) => s + it.quantity, 0)} Units
                        </span>
                      </div>
                      <div className="h-8 w-px bg-glass-border" />
                      <div className="flex flex-col text-right">
                        <span className="text-[11px] text-text-muted font-medium">Total Inward Value:</span>
                        <span className="text-base font-bold text-text-primary font-mono">
                          ₹{stagedItems.reduce((s, it) => s + (it.amount || 0), 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-glass-border/40">
                      <button
                        type="button"
                        onClick={() => setIsModalOpen(false)}
                        className="px-4 py-2.5 rounded-xl text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-bg-tertiary border border-glass-border transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting || stagedItems.length === 0}
                        className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white cursor-pointer shadow-lg shadow-emerald-900/30 transition-all flex items-center gap-2"
                      >
                        {isSubmitting ? (
                          <>
                            <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                            <span>Updating Godown Stock...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={16} />
                            <span>Confirm & Increase Stock ({stagedItems.length})</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: PRINT GOODS INWARD SLIP                                  */}
      {/* ============================================================== */}
      {slipIntake && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in"
          onClick={() => setSlipIntake(null)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-lg rounded-2xl border border-glass-border shadow-2xl p-4 sm:p-6 flex flex-col gap-4 bg-bg-secondary"
          >
            <div className="flex items-center justify-between border-b border-glass-border pb-3">
              <div className="flex items-center gap-2">
                <FileText size={18} className="text-emerald-500" />
                <h3 className="font-bold text-sm text-text-primary">
                  Goods Inward Note (GIN) - {slipIntake.intakeNo}
                </h3>
              </div>
              <button 
                onClick={() => setSlipIntake(null)}
                className="p-1 rounded text-text-muted hover:text-text-primary"
              >
                <X size={16} />
              </button>
            </div>

            {/* Printable Slip Content */}
            <div ref={printRef} className="p-4 rounded-xl bg-white text-slate-900 border border-slate-200">
              <div className="header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>GODOWN WAREHOUSE</h2>
                    <span style={{ fontSize: '12px', color: '#64748b' }}>Goods Inward Slip (Stock Intake)</span>
                  </div>
                  <span className="badge">
                    {slipIntake.intakeNo}
                  </span>
                </div>
              </div>

              <div className="meta-grid">
                <div><strong>Date:</strong> {formatDateStr(slipIntake.date)}</div>
                <div><strong>Supplier:</strong> {slipIntake.supplierName}</div>
                <div><strong>Vehicle No:</strong> {slipIntake.vehicleNo || 'Direct Handover'}</div>
                <div><strong>Bill/DC Ref:</strong> {slipIntake.billOrInvoiceNo || 'N/A'}</div>
                <div><strong>Received By:</strong> {slipIntake.receivedBy || 'Staff'}</div>
                <div><strong>Status:</strong> Added to Godown Stock</div>
              </div>

              <table>
                <thead>
                  <tr>
                    <th>Item / Description</th>
                    <th>Color / Size</th>
                    <th style={{ textAlign: 'right' }}>Quantity</th>
                    <th style={{ textAlign: 'right' }}>Rate (₹)</th>
                    <th style={{ textAlign: 'right' }}>Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {(slipIntake.items || []).map((item, idx) => (
                    <tr key={idx}>
                      <td>{item.productName} ({item.productCode})</td>
                      <td>{item.size || 'Standard'} {item.color ? `/ ${item.color}` : ''}</td>
                      <td style={{ textAlign: 'right', fontWeight: 'bold' }}>+{item.quantity} {item.unit || 'PC'}</td>
                      <td style={{ textAlign: 'right' }}>₹{item.rate?.toLocaleString('en-IN') || 0}</td>
                      <td style={{ textAlign: 'right' }}>₹{item.amount?.toLocaleString('en-IN') || 0}</td>
                    </tr>
                  ))}
                  <tr className="total-row">
                    <td colSpan={2}>Total Inward Stock</td>
                    <td style={{ textAlign: 'right', color: '#059669' }}>+{slipIntake.totalPieces} PC</td>
                    <td></td>
                    <td style={{ textAlign: 'right' }}>₹{slipIntake.totalAmount.toLocaleString('en-IN')}</td>
                  </tr>
                </tbody>
              </table>

              <div className="footer">
                <span>Warehouse Storekeeper: ________________</span>
                <span>Authorized Signatory: ________________</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-glass-border">
              <button
                type="button"
                onClick={() => setSlipIntake(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-text-muted hover:text-text-primary"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handlePrintSlip}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Printer size={14} />
                <span>Print Slip</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* DELETE CONFIRMATION MODAL                                       */}
      {/* ============================================================== */}
      {deletingId && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in"
          onClick={() => setDeletingId(null)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-sm rounded-2xl border border-glass-border shadow-2xl p-4 sm:p-5 flex flex-col gap-3 bg-bg-secondary"
          >
            <div className="flex items-center gap-2.5 text-rose-500">
              <AlertCircle size={20} />
              <h3 className="font-bold text-sm text-text-primary">Delete Stock Intake Entry?</h3>
            </div>
            <p className="text-xs text-text-muted leading-relaxed">
              Are you sure you want to delete this intake entry? You can choose whether to roll back (deduct) the stock that was added.
            </p>

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  const id = deletingId;
                  setDeletingId(null);
                  await onDeleteIntake(id, true);
                }}
                className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-xs cursor-pointer"
              >
                Delete & Rollback Added Stock
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = deletingId;
                  setDeletingId(null);
                  await onDeleteIntake(id, false);
                }}
                className="w-full py-2 px-3 rounded-xl text-xs font-semibold bg-bg-tertiary hover:bg-bg-secondary text-text-secondary border border-glass-border cursor-pointer"
              >
                Delete Record Only (Keep Stock Intact)
              </button>
              <button
                type="button"
                onClick={() => setDeletingId(null)}
                className="w-full py-1.5 text-xs text-text-muted hover:text-text-primary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
