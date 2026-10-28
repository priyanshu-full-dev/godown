'use client';

import React, { useState } from 'react';
import { 
  PlusCircle, 
  Calendar, 
  Building, 
  ClipboardList,
  Printer,
  X,
  Check,
  Plus,
  Trash2,
  Inbox,
  Eye,
  FileText,
  CheckCircle2,
  Truck,
  AlertTriangle,
  PackageCheck,
  Pencil
} from 'lucide-react';
import { Product, PurchaseOrder, PurchaseOrderItem } from '../../lib/data';

interface SupplierOrdersViewProps {
  products: Product[];
  purchaseOrders: PurchaseOrder[];
  onCreatePurchaseOrder: (
    supplierName: string, 
    date: string, 
    items: { productId: string; quantity: number }[]
  ) => PurchaseOrder;
  onReceivePurchaseOrder: (poId: string) => void;
  onMarkOrderTaken?: (poId: string) => void;
  onMarkOutForDelivery?: (poId: string) => void;
  onReceivePurchaseOrderWithMissing?: (
    poId: string, 
    receivedItems: { productId: string; receivedQty: number; missingQty: number }[],
    note?: string
  ) => void;
  userRole?: 'superadmin' | 'branchadmin';
}

interface DraftItemLine {
  productId: string;
  quantity: number | '';
}

export default function SupplierOrdersView({ 
  products, 
  purchaseOrders, 
  onCreatePurchaseOrder,
  onReceivePurchaseOrder,
  onMarkOrderTaken,
  onMarkOutForDelivery,
  onReceivePurchaseOrderWithMissing,
  userRole
}: SupplierOrdersViewProps) {
  // Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);
  
  // Status Edit Popover State
  const [editingStatusPoId, setEditingStatusPoId] = useState<string | null>(null);

  // Missing / Shortage Modal State
  const [isMissingModalOpen, setIsMissingModalOpen] = useState(false);
  const [missingFormPO, setMissingFormPO] = useState<PurchaseOrder | null>(null);
  const [receivedCounts, setReceivedCounts] = useState<Record<string, number>>({});
  const [discrepancyNote, setDiscrepancyNote] = useState('');

  // Form State
  const [supplierName, setSupplierName] = useState('');
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [itemLines, setItemLines] = useState<DraftItemLine[]>([
    { productId: products.find(p => p.category === 'Hardware')?.id || products[0]?.id || '', quantity: '' }
  ]);
  const [successMessage, setSuccessMessage] = useState(false);

  // Search Filter State
  const [searchTerm, setSearchTerm] = useState('');

  // Filtered purchase orders list
  const filteredPOs = purchaseOrders.filter(po => 
    po.supplierName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    po.poNo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Open Missing Form
  const openMissingModal = (po: PurchaseOrder) => {
    const initialCounts: Record<string, number> = {};
    po.items.forEach(item => {
      initialCounts[item.productId] = item.quantity; // default to 100% received
    });
    setReceivedCounts(initialCounts);
    setDiscrepancyNote('');
    setMissingFormPO(po);
    setIsMissingModalOpen(true);
  };

  // Submit Missing Form
  const handleMissingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!missingFormPO) return;

    const breakdown = missingFormPO.items.map(item => {
      const rec = Math.max(0, receivedCounts[item.productId] ?? item.quantity);
      const miss = Math.max(0, item.quantity - rec);
      return {
        productId: item.productId,
        receivedQty: rec,
        missingQty: miss
      };
    });

    if (onReceivePurchaseOrderWithMissing) {
      onReceivePurchaseOrderWithMissing(missingFormPO.id, breakdown, discrepancyNote);
    } else {
      onReceivePurchaseOrder(missingFormPO.id);
    }

    setIsMissingModalOpen(false);
    setMissingFormPO(null);
    if (selectedPO?.id === missingFormPO.id) {
      setSelectedPO(null);
    }
  };

  // Line item manipulation
  const addMoreProduct = () => {
    setItemLines([...itemLines, { productId: products[0]?.id || '', quantity: '' }]);
  };

  const removeProductLine = (index: number) => {
    if (itemLines.length === 1) return;
    setItemLines(itemLines.filter((_, idx) => idx !== index));
  };

  const updateProductLine = (index: number, field: keyof DraftItemLine, value: any) => {
    setItemLines(itemLines.map((line, idx) => {
      if (idx === index) {
        return { ...line, [field]: value };
      }
      return line;
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierName.trim()) {
      alert('Please enter a Supplier company name.');
      return;
    }

    // Validate lines
    const validLines = itemLines.filter(line => line.productId && line.quantity && Number(line.quantity) > 0);
    if (validLines.length === 0) {
      alert('Please add at least one product with a valid quantity.');
      return;
    }

    // Record PO
    onCreatePurchaseOrder(
      supplierName,
      orderDate,
      validLines.map(line => ({
        productId: line.productId,
        quantity: Number(line.quantity)
      }))
    );

    // Reset Form
    setSupplierName('');
    setItemLines([{ productId: products.find(p => p.category === 'Hardware')?.id || products[0]?.id || '', quantity: '' }]);
    setSuccessMessage(true);
    setTimeout(() => {
      setSuccessMessage(false);
      setIsCreateModalOpen(false); // Close modal on success
    }, 1500);
  };

  const executePrint = () => {
    window.print();
  };

  const getStatusBadge = (status: PurchaseOrder['status']) => {
    if (status === 'Received') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[0.68rem] font-bold bg-accent-emerald/15 text-accent-emerald border border-accent-emerald/30 inline-flex items-center gap-1 whitespace-nowrap">
          <Check size={12} /> Received
        </span>
      );
    }
    if (status === 'Missing Items Reported') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[0.68rem] font-bold bg-accent-rose/15 text-accent-rose border border-accent-rose/30 inline-flex items-center gap-1 whitespace-nowrap">
          <AlertTriangle size={12} /> Missing
        </span>
      );
    }
    if (status === 'Out for Delivery') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[0.68rem] font-bold bg-accent-purple/15 text-accent-purple border border-accent-purple/30 inline-flex items-center gap-1 whitespace-nowrap">
          <Truck size={12} /> Out for Delivery
        </span>
      );
    }
    if (status === 'Order Taken') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[0.68rem] font-bold bg-accent-cyan/15 text-accent-cyan border border-accent-cyan/30 inline-flex items-center gap-1 whitespace-nowrap">
          <CheckCircle2 size={12} /> Order Taken
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[0.68rem] font-bold bg-accent-amber/15 text-accent-amber border border-accent-amber/30 inline-block whitespace-nowrap">
        Ordered (Pending)
      </span>
    );
  };

  const getBranchBillingDetails = (branch: string) => {
    switch (branch) {
      case 'Mumbai':
        return {
          name: 'Godown Materials - Mumbai Branch',
          address1: 'Plot 15, Andheri East Industrial Area',
          address2: 'Mumbai, Maharashtra - 400069',
          state: 'Maharashtra, Code: 27',
          gstin: '27BAMPS1688F1ZK'
        };
      case 'Bangalore':
        return {
          name: 'Godown Materials - Bangalore Branch',
          address1: 'Sy No. 44, ITPL Main Road, Mahadevapura',
          address2: 'Bangalore, Karnataka - 560048',
          state: 'Karnataka, Code: 29',
          gstin: '29BAMPS1688F1ZK'
        };
      default: // Delhi
        return {
          name: 'Godown Materials & Hardware Hub',
          address1: 'Ground Floor, Plot 42, Sector 62',
          address2: 'Gurgaon, Haryana - 122001',
          state: 'Haryana, Code: 06',
          gstin: '06BAMPS1688F1ZK'
        };
    }
  };

  const getItemsPreview = (items: PurchaseOrderItem[]) => {
    if (items.length === 0) return 'No items';
    if (items.length === 1) return items[0].productName;
    return `${items[0].productName} + ${items.length - 1} more`;
  };

  const getTotalQuantity = (items: PurchaseOrderItem[]) => {
    return items.reduce((sum, item) => sum + item.quantity, 0);
  };

  return (
    <div className="flex flex-col gap-6 animate-[fadeIn_0.4s_ease-out] w-full max-w-full min-w-0">
      {/* Top Controls Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center p-5 mb-4 glass-panel w-full">
        <div className="flex gap-4 flex-wrap items-center flex-1 w-full sm:w-auto">
          {/* Header title */}
          <div className="text-lg font-semibold text-text-primary flex items-center gap-2 mr-4 whitespace-nowrap">
            <ClipboardList size={20} className="text-gradient-cyan-purple shrink-0" />
            <span>Supplier Purchase Orders</span>
          </div>

          {/* Search box */}
          <div className="flex items-center bg-black/5 dark:bg-black/25 border border-glass-border rounded-xl px-3.5 py-2 gap-2 w-full sm:w-auto max-w-xs">
            <Building size={16} className="text-text-muted shrink-0" />
            <input 
              type="text" 
              placeholder="Search by supplier name or PO No..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="border-none bg-transparent text-xs w-full text-text-primary outline-none"
            />
          </div>
        </div>

        {/* Create PO Button */}
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="glass-button primary py-2.5 px-5 flex items-center gap-2 cursor-pointer shadow-lg active:scale-95 transition-all text-xs font-bold whitespace-nowrap shrink-0"
        >
          <PlusCircle size={18} />
          <span>New Supplier PO</span>
        </button>
      </div>

      {/* Orders Full Width Table */}
      <div className="glass-panel p-2.5 w-full max-w-full">
        <div className="overflow-x-auto w-full scrollbar-thin">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-glass-border bg-black/10 dark:bg-white/5 font-extrabold text-[0.68rem] uppercase tracking-wider text-text-muted">
                <th className="px-2.5 py-3 whitespace-nowrap">PO No</th>
                {userRole === 'superadmin' && (
                  <th className="px-2.5 py-3 whitespace-nowrap">Branch</th>
                )}
                <th className="px-2.5 py-3 whitespace-nowrap">Supplier Company</th>
                <th className="px-2.5 py-3 whitespace-nowrap">Order Date</th>
                <th className="px-2.5 py-3 whitespace-nowrap">Ordered Items</th>
                <th className="px-2.5 py-3 text-right whitespace-nowrap">Total Pieces</th>
                <th className="px-2.5 py-3 text-center whitespace-nowrap">Status</th>
                <th className="px-2.5 py-3 text-center whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPOs.length === 0 ? (
                <tr>
                  <td colSpan={userRole === 'superadmin' ? 8 : 7}>
                    <div className="p-16 text-center text-text-muted flex flex-col items-center gap-4">
                      <Inbox size={48} className="text-text-muted" />
                      <span>No purchase orders logged.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredPOs.map((po) => (
                  <tr 
                    key={po.id} 
                    className="hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer border-b border-glass-border/40 transition-colors" 
                    onClick={() => setSelectedPO(po)}
                  >
                    {/* PO NO */}
                    <td className="px-2.5 py-3 text-xs font-mono font-bold text-text-primary whitespace-nowrap align-middle">
                      {po.poNo}
                    </td>

                    {/* Branch */}
                    {userRole === 'superadmin' && (
                      <td className="px-2.5 py-3 text-xs align-middle whitespace-nowrap">
                        <span className="bg-black/5 dark:bg-white/5 border border-glass-border px-2 py-0.5 rounded text-[0.68rem] text-accent-cyan font-bold">
                          {po.branch}
                        </span>
                      </td>
                    )}

                    {/* Supplier Company */}
                    <td className="px-2.5 py-3 text-xs font-semibold text-text-primary align-middle">
                      <div className="flex items-center gap-1.5 max-w-[140px]">
                        <Building size={13} className="text-text-muted shrink-0" />
                        <span className="truncate" title={po.supplierName}>{po.supplierName}</span>
                      </div>
                    </td>

                    {/* Order Date */}
                    <td className="px-2.5 py-3 text-xs font-mono text-text-secondary align-middle whitespace-nowrap">
                      {po.date}
                    </td>

                    {/* Ordered Items */}
                    <td className="px-2.5 py-3 text-xs text-text-muted align-middle">
                      <div className="max-w-[140px] truncate font-sans" title={po.items.map(i => `${i.quantity}x ${i.productName}`).join(', ')}>
                        {getItemsPreview(po.items)}
                      </div>
                    </td>

                    {/* Total Pieces */}
                    <td className="px-2.5 py-3 text-xs text-right font-mono font-bold text-accent-cyan align-middle whitespace-nowrap">
                      {getTotalQuantity(po.items)} pcs
                    </td>

                    {/* Status Badge */}
                    <td className="px-2.5 py-3 text-center align-middle whitespace-nowrap">
                      {getStatusBadge(po.status)}
                    </td>

                    {/* Actions Column */}
                    <td className="px-2.5 py-3 text-center align-middle whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        
                        {/* 1. Quick Edit Status Pencil Icon Dropdown */}
                        {((po.status === 'Ordered' && onMarkOrderTaken) ||
                          (po.status === 'Order Taken' && onMarkOutForDelivery) ||
                          (userRole === 'branchadmin' && (po.status === 'Out for Delivery' || po.status === 'Order Taken'))) && (
                          <div className="relative">
                            <button
                              onClick={() => setEditingStatusPoId(editingStatusPoId === po.id ? null : po.id)}
                              className={`p-1.5 rounded-lg border transition-all cursor-pointer flex items-center justify-center active:scale-95 ${
                                editingStatusPoId === po.id
                                  ? 'bg-accent-cyan text-white border-accent-cyan shadow-sm'
                                  : 'border-glass-border hover:bg-black/10 dark:hover:bg-white/10 text-accent-cyan'
                              }`}
                              title="Edit / Update Order Status"
                            >
                              <Pencil size={14} />
                            </button>

                            {/* Status Dropdown Menu */}
                            {editingStatusPoId === po.id && (
                              <div className="absolute right-0 top-8 z-50 bg-bg-secondary text-text-primary border border-glass-border rounded-xl shadow-2xl p-1.5 min-w-[190px] flex flex-col gap-1 animate-[scaleUp_0.15s_ease-out]">
                                <div className="text-[0.65rem] font-extrabold text-text-muted px-2 py-1 uppercase tracking-wider border-b border-glass-border/40 text-left">
                                  Update Status: {po.poNo}
                                </div>

                                {/* Super Admin Options */}
                                {po.status === 'Ordered' && onMarkOrderTaken && (
                                  <button
                                    onClick={() => {
                                      onMarkOrderTaken(po.id);
                                      setEditingStatusPoId(null);
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-accent-cyan hover:bg-accent-cyan/15 flex items-center gap-2 text-left cursor-pointer transition-colors"
                                  >
                                    <CheckCircle2 size={14} />
                                    <span>Mark Order Taken</span>
                                  </button>
                                )}

                                {po.status === 'Order Taken' && onMarkOutForDelivery && (
                                  <button
                                    onClick={() => {
                                      onMarkOutForDelivery(po.id);
                                      setEditingStatusPoId(null);
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-accent-purple hover:bg-accent-purple/15 flex items-center gap-2 text-left cursor-pointer transition-colors"
                                  >
                                    <Truck size={14} />
                                    <span>Mark Out for Delivery</span>
                                  </button>
                                )}

                                {/* Branch Admin Options */}
                                {userRole === 'branchadmin' && (po.status === 'Out for Delivery' || po.status === 'Order Taken') && (
                                  <>
                                    <button
                                      onClick={() => {
                                        onReceivePurchaseOrder(po.id);
                                        setEditingStatusPoId(null);
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-emerald-600 dark:text-accent-emerald hover:bg-emerald-500/15 flex items-center gap-2 text-left cursor-pointer transition-colors"
                                    >
                                      <Check size={14} />
                                      <span>Receive Full Order</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        setEditingStatusPoId(null);
                                        openMissingModal(po);
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-accent-rose hover:bg-accent-rose/15 flex items-center gap-2 text-left cursor-pointer transition-colors"
                                    >
                                      <AlertTriangle size={14} />
                                      <span>Report Missing Goods</span>
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* 2. Inspect PO Details Sheet Icon Button */}
                        <button 
                          onClick={() => {
                            setEditingStatusPoId(null);
                            setSelectedPO(po);
                          }}
                          className="p-1.5 rounded-lg border border-glass-border hover:bg-black/10 dark:hover:bg-white/10 text-text-secondary hover:text-text-primary cursor-pointer transition-all active:scale-95 flex items-center justify-center"
                          aria-label="Inspect Purchase Order"
                          title="Inspect PO details sheet"
                        >
                          <Eye size={14} />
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

      {/* MODAL 1: Create Supplier Purchase Order Form Overlay */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[1000] flex items-center justify-center p-4">
          <div className="w-full max-w-[580px] bg-bg-secondary text-text-primary rounded-xl border border-glass-border shadow-2xl overflow-hidden animate-[scaleUp_0.25s_ease-out]">
            <div className="bg-bg-tertiary px-6 py-4 border-b border-glass-border flex justify-between items-center">
              <div className="flex items-center gap-2">
                <PlusCircle size={20} className="text-accent-cyan" />
                <span className="text-base font-bold text-text-primary">New Supplier Purchase Order</span>
              </div>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-text-muted hover:text-text-primary p-1">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
              {successMessage && (
                <div className="flex items-center gap-2 bg-accent-emerald/15 border border-accent-emerald/20 text-accent-emerald px-4 py-3 rounded-lg text-sm">
                  <Check size={16} />
                  <span>Purchase order generated and sent!</span>
                </div>
              )}

              {/* Supplier Company */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-text-secondary">Supplier Name</span>
                <div className="relative flex items-center">
                  <Building className="absolute left-3.5 text-text-muted pointer-events-none z-10" size={16} />
                  <input
                    type="text"
                    placeholder="e.g. SS Basket Manufacturers Ltd."
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    className="glass-input w-full animate-none"
                    style={{ paddingLeft: '2.75rem' }}
                    required
                  />
                </div>
              </div>

              {/* Date */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-text-secondary">Order Date</span>
                <input
                  type="date"
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                  className="glass-input w-full"
                  required
                />
              </div>

              {/* Items List */}
              <div className="flex flex-col gap-3 mt-2 border-t border-glass-border pt-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-text-secondary uppercase">Order Items List</span>
                  <button 
                    type="button" 
                    onClick={addMoreProduct}
                    className="text-xs text-accent-cyan flex items-center gap-1 hover:text-accent-cyan-hover cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="flex flex-col gap-3 max-h-[180px] overflow-y-auto pr-1">
                  {itemLines.map((line, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-black/3 dark:bg-black/15 p-3 rounded-lg border border-glass-border animate-[fadeIn_0.15s_ease-out]">
                      {/* Select Product */}
                      <div className="flex-1 min-w-0">
                        <select
                          value={line.productId}
                          onChange={(e) => updateProductLine(idx, 'productId', e.target.value)}
                          className="w-full bg-transparent text-sm text-text-primary border-b border-glass-border outline-none pb-1 cursor-pointer"
                        >
                          {products.map(p => (
                            <option key={p.id} value={p.id} className="bg-bg-secondary text-text-primary">
                              {p.name} {p.thickness !== 'N/A' ? `(${p.thickness})` : p.size !== 'Standard' ? `(${p.size})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Quantity */}
                      <div className="w-20">
                        <input
                          type="number"
                          min="1"
                          placeholder="Pieces"
                          value={line.quantity}
                          onChange={(e) => updateProductLine(idx, 'quantity', e.target.value ? Number(e.target.value) : '')}
                          className="w-full bg-transparent text-sm text-text-primary border-b border-glass-border outline-none pb-1 text-center"
                          required
                        />
                      </div>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={() => removeProductLine(idx)}
                        disabled={itemLines.length === 1}
                        className="text-accent-rose hover:text-accent-rose-hover disabled:opacity-30 p-1 cursor-pointer"
                        aria-label="Delete line"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Submit */}
              <div className="flex gap-3 justify-end mt-4 pt-4 border-t border-glass-border">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="glass-button text-xs py-2 px-4 cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="glass-button primary text-xs py-2 px-4 cursor-pointer">
                  Place Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Report Missing / Shortage Items Modal */}
      {isMissingModalOpen && missingFormPO && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[1100] flex items-center justify-center p-4">
          <div className="w-full max-w-[620px] bg-bg-secondary text-text-primary rounded-xl border border-glass-border shadow-2xl overflow-hidden animate-[scaleUp_0.25s_ease-out]">
            <div className="bg-bg-tertiary px-6 py-4 border-b border-glass-border flex justify-between items-center">
              <div className="flex items-center gap-2 text-accent-rose font-bold">
                <AlertTriangle size={20} />
                <span>Cargo Receipt: Report Missing / Shortage Goods</span>
              </div>
              <button onClick={() => setIsMissingModalOpen(false)} className="text-text-muted hover:text-text-primary p-1 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleMissingSubmit} className="p-6 flex flex-col gap-4 font-sans text-xs">
              <div className="bg-accent-rose/10 border border-accent-rose/30 p-3 rounded-lg text-text-primary flex flex-col gap-1">
                <span className="font-bold text-accent-rose uppercase text-[0.7rem]">Purchase Order #{missingFormPO.poNo}</span>
                <span className="text-text-secondary">
                  Specify actual received quantity vs missing pieces for branch intake. Missing pieces will be logged in damaged stock reports.
                </span>
              </div>

              {/* Item Breakdown Table */}
              <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto">
                <table className="w-full text-left border-collapse border border-glass-border font-mono text-[0.72rem]">
                  <thead>
                    <tr className="bg-black/10 dark:bg-white/10 text-text-primary border-b border-glass-border font-bold">
                      <th className="p-2 border-r border-glass-border">Item Description</th>
                      <th className="p-2 text-center border-r border-glass-border w-20">Ordered</th>
                      <th className="p-2 text-center border-r border-glass-border w-28">Received Qty</th>
                      <th className="p-2 text-center w-20">Missing</th>
                    </tr>
                  </thead>
                  <tbody>
                    {missingFormPO.items.map(item => {
                      const rec = receivedCounts[item.productId] ?? item.quantity;
                      const miss = Math.max(0, item.quantity - rec);
                      return (
                        <tr key={item.productId} className="border-b border-glass-border/40">
                          <td className="p-2 border-r border-glass-border font-bold text-text-primary">
                            {item.productName} ({item.size})
                          </td>
                          <td className="p-2 text-center border-r border-glass-border font-bold text-text-secondary">
                            {item.quantity}
                          </td>
                          <td className="p-2 text-center border-r border-glass-border">
                            <input
                              type="number"
                              min="0"
                              max={item.quantity}
                              value={rec}
                              onChange={(e) => setReceivedCounts({
                                ...receivedCounts,
                                [item.productId]: Math.max(0, Math.min(item.quantity, Number(e.target.value)))
                              })}
                              className="w-20 px-2 py-1 rounded bg-black/5 dark:bg-white/5 border border-glass-border text-center font-bold text-text-primary outline-none focus:border-accent-cyan"
                            />
                          </td>
                          <td className="p-2 text-center font-bold text-accent-rose">
                            {miss > 0 ? `-${miss} pcs` : '0'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Discrepancy Reason Notes */}
              <div className="flex flex-col gap-1.5">
                <span className="font-semibold text-text-secondary">Transport Discrepancy Reason / Cargo Note:</span>
                <textarea
                  rows={2}
                  placeholder="e.g. 5 buckets damaged in transport truck during delivery..."
                  value={discrepancyNote}
                  onChange={(e) => setDiscrepancyNote(e.target.value)}
                  className="glass-input w-full text-xs p-2 text-text-primary"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 justify-end pt-3 border-t border-glass-border">
                <button
                  type="button"
                  onClick={() => setIsMissingModalOpen(false)}
                  className="glass-button text-xs py-2 px-4 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="bg-accent-rose hover:bg-rose-700 text-white font-bold text-xs py-2 px-4 rounded-lg shadow-md transition-all cursor-pointer active:scale-95"
                >
                  Confirm Intake & Report Shortage
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Printable PO Inspector Sheet */}
      {selectedPO && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[1000] flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white animate-[fadeIn_0.25s_ease-out]">
          <div className="w-full max-w-[840px] bg-white text-slate-800 rounded-xl shadow-2xl overflow-hidden print:shadow-none print:rounded-none animate-[scaleUp_0.3s_cubic-bezier(0.34,1.56,0.64,1)]">
            
            {/* Header controls for modal display */}
            <div className="bg-[#0f172a] text-white p-4 flex justify-between items-center print:hidden">
              <div className="flex flex-col">
                <span className="text-sm font-extrabold tracking-wider text-accent-cyan uppercase">SUPPLIER PURCHASE ORDER PREVIEW</span>
                <span className="text-[0.65rem] text-slate-400">Order: {selectedPO.poNo} • Status: {selectedPO.status}</span>
              </div>
              <button onClick={() => setSelectedPO(null)} className="text-slate-400 hover:text-white p-1 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            {/* Printable Area Wrapper */}
            <div className="p-6 overflow-y-auto max-h-[70vh] flex justify-center bg-slate-100 print:p-0 print:bg-white print:max-h-none print:overflow-visible">
              <div id="print-po-root" className="w-full max-w-[800px] bg-white text-black p-6 font-mono text-[0.72rem] leading-[1.4] border border-slate-300 select-all print:p-0 print:border-none print:w-full">
                
                {/* PO Header */}
                {(() => {
                  const branchDetails = getBranchBillingDetails(selectedPO.branch);
                  return (
                    <>
                      <div className="text-center mb-6">
                        <h1 className="text-base font-bold uppercase tracking-widest border-b border-black pb-2">Purchase Order</h1>
                        <div className="flex justify-between mt-3 text-left">
                          <div>
                            <div><span className="font-bold">PO No.</span>: {selectedPO.poNo}</div>
                            <div><span className="font-bold">Order Date</span>: {selectedPO.date}</div>
                          </div>
                          <div className="text-right">
                            <div><span className="font-bold">E-Mail</span>: orders@godown.com</div>
                            <div><span className="font-bold">GSTIN</span>: {branchDetails.gstin}</div>
                          </div>
                        </div>
                      </div>

                      {/* Sender/Supplier layout table */}
                      <div className="grid grid-cols-2 border border-black mb-4">
                        <div className="p-3 border-r border-black flex flex-col gap-0.5">
                          <span className="text-[0.6rem] text-slate-500 font-bold uppercase tracking-wider">Order From (Billing Address):</span>
                          <span className="font-bold text-[0.78rem]">{branchDetails.name}</span>
                          <span>{branchDetails.address1}</span>
                          <span>{branchDetails.address2}</span>
                          <span>State Name: {branchDetails.state}</span>
                        </div>
                        <div className="p-3 flex flex-col gap-0.5">
                          <span className="text-[0.6rem] text-slate-500 font-bold uppercase tracking-wider">Order To (Supplier):</span>
                          <span className="font-bold text-[0.78rem]">{selectedPO.supplierName}</span>
                          <span>Industrial Estate, Phase 3</span>
                          <span>Supplier Distribution Hub</span>
                          <span>GSTIN/UIN: 20BDNPS5835A1ZQ (Mock)</span>
                        </div>
                      </div>
                    </>
                  );
                })()}

                {/* Printable items list table matching user's basket sheet */}
                <table className="w-full border-collapse border border-black text-center mb-4">
                  <thead>
                    <tr className="border-b border-black font-bold bg-slate-50/30">
                      <th className="p-2 border-r border-black w-[45%] text-left">BASKET SS / PRODUCT</th>
                      <th className="p-2 border-r border-black w-[25%]">SIZE</th>
                      <th className="p-2 border-r border-black w-[15%]">ORDERED</th>
                      <th className="p-2 w-[15%]">RECEIVED</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedPO.items.map((item, idx) => (
                      <tr key={idx} className="border-b border-black/40 font-mono text-[0.78rem]">
                        <td className="p-2.5 border-r border-black text-left font-bold">{item.productName.toUpperCase()}</td>
                        <td className="p-2.5 border-r border-black">{item.size}</td>
                        <td className="p-2.5 border-r border-black font-bold">{item.quantity}</td>
                        <td className="p-2.5 font-bold text-emerald-800">
                          {item.receivedQuantity !== undefined ? item.receivedQuantity : item.quantity}
                          {item.missingQuantity ? <span className="text-rose-600 block text-[0.65rem]">(-{item.missingQuantity} missing)</span> : ''}
                        </td>
                      </tr>
                    ))}
                    {/* Totals row */}
                    <tr className="font-bold border-t border-black bg-slate-50/10">
                      <td className="p-2 border-r border-black text-left">TOTAL PIECES</td>
                      <td className="p-2 border-r border-black"></td>
                      <td className="p-2 text-center text-[0.8rem] font-extrabold border-r border-black">{getTotalQuantity(selectedPO.items)}</td>
                      <td className="p-2 text-center text-[0.8rem] font-extrabold text-emerald-800">
                        {selectedPO.items.reduce((sum, i) => sum + (i.receivedQuantity !== undefined ? i.receivedQuantity : i.quantity), 0)}
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* Discrepancy Note Box if present */}
                {selectedPO.discrepancyNote && (
                  <div className="border border-red-500 bg-red-50 text-red-900 p-2.5 rounded mb-4 text-[0.68rem] font-sans">
                    <span className="font-bold uppercase tracking-wider block text-rose-700">⚠️ Cargo Transport Discrepancy / Missing Goods Note:</span>
                    <span>{selectedPO.discrepancyNote}</span>
                  </div>
                )}

                {/* Footer notes */}
                <div className="grid grid-cols-[1.5fr_1fr] border border-black text-[0.68rem] mt-4">
                  <div className="p-3 border-r border-black flex flex-col gap-1.5">
                    <span className="font-bold uppercase tracking-wider text-[0.6rem]">Instructions:</span>
                    <span>1. Please check sizes and specs carefully before cargo loading.</span>
                    <span>2. Send formal invoice along with cargo transport notes.</span>
                  </div>
                  <div className="p-3 flex flex-col justify-between items-center min-h-[80px]">
                    <span className="font-bold">For Godown Materials</span>
                    <div className="flex flex-col items-center">
                      <span className="w-28 border-b border-black/30 mb-1"></span>
                      <span className="text-[0.6rem] text-slate-500">Authorized Officer</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 text-center text-[0.6rem] text-slate-400">
                  This is a Computer Generated Purchase Order Sheet
                </div>
              </div>
            </div>

            {/* Bottom Actions footer */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 p-4 bg-slate-50 border-t border-slate-200 print:hidden">
              
              {/* Left Actions: Lifecycle Step Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                
                {/* 1. Order Taken Button */}
                {(selectedPO.status === 'Ordered' || selectedPO.status === 'Draft') && onMarkOrderTaken && (
                  <button
                    onClick={() => {
                      onMarkOrderTaken(selectedPO.id);
                      setSelectedPO({ ...selectedPO, status: 'Order Taken' });
                    }}
                    className="bg-accent-cyan hover:bg-accent-cyan-hover text-white py-2 px-4 rounded-lg font-bold text-xs sm:text-sm transition-all flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95"
                  >
                    <CheckCircle2 size={16} />
                    Order Taken
                  </button>
                )}

                {/* 2. Mark Out for Delivery Button */}
                {selectedPO.status === 'Order Taken' && onMarkOutForDelivery && (
                  <button
                    onClick={() => {
                      onMarkOutForDelivery(selectedPO.id);
                      setSelectedPO({ ...selectedPO, status: 'Out for Delivery' });
                    }}
                    className="bg-accent-purple hover:bg-purple-700 text-white py-2 px-4 rounded-lg font-bold text-xs sm:text-sm transition-all flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95"
                  >
                    <Truck size={16} />
                    Mark Out for Delivery
                  </button>
                )}

                {/* 3. Receive Full Order Button (Branch Admin action) */}
                {userRole === 'branchadmin' && (selectedPO.status === 'Out for Delivery' || selectedPO.status === 'Order Taken') && (
                  <button
                    onClick={() => {
                      onReceivePurchaseOrder(selectedPO.id);
                      setSelectedPO(null); // close po preview
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-4 rounded-lg font-bold text-xs sm:text-sm transition-all flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95"
                  >
                    <Check size={16} />
                    Receive Full Order
                  </button>
                )}

                {/* 4. Mark Missing / Shortage Button (Branch Admin action) */}
                {userRole === 'branchadmin' && (selectedPO.status === 'Out for Delivery' || selectedPO.status === 'Order Taken') && (
                  <button
                    onClick={() => openMissingModal(selectedPO)}
                    className="bg-accent-rose hover:bg-rose-700 text-white py-2 px-4 rounded-lg font-bold text-xs sm:text-sm transition-all flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95"
                  >
                    <AlertTriangle size={16} />
                    Report Missing / Shortage
                  </button>
                )}

                {/* Status Indicator Badges */}
                {selectedPO.status === 'Out for Delivery' && (
                  <span className="text-xs font-bold text-accent-purple bg-accent-purple/10 border border-accent-purple/30 py-2 px-3 rounded-lg inline-flex items-center gap-1.5">
                    <Truck size={15} /> Out for Delivery (In Transit)
                  </span>
                )}

                {selectedPO.status === 'Received' && (
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-300 py-2 px-3 rounded-lg inline-flex items-center gap-1.5">
                    <Check size={15} /> Cargo Received & Added to Inventory
                  </span>
                )}

                {selectedPO.status === 'Missing Items Reported' && (
                  <span className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-300 py-2 px-3 rounded-lg inline-flex items-center gap-1.5">
                    <AlertTriangle size={15} /> Cargo Received (Missing Goods Reported)
                  </span>
                )}

              </div>

              {/* Right print and close controls */}
              <div className="flex gap-2">
                <button 
                  onClick={executePrint}
                  className="border border-slate-300 text-slate-600 py-2 px-4 rounded-md font-semibold text-xs sm:text-sm transition-all hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer size={16} />
                  Print Order Sheet
                </button>
                <button 
                  onClick={() => setSelectedPO(null)}
                  className="bg-[#0f172a] text-white py-2 px-4 rounded-md font-semibold text-xs sm:text-sm transition-all hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
                >
                  <X size={16} />
                  Close
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
