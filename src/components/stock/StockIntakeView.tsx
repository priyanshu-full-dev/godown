'use client';

import React, { useState } from 'react';
import { 
  PlusCircle, 
  Calendar, 
  User, 
  ClipboardList,
  Printer,
  X,
  Check,
  Building,
  Plus,
  Trash2,
  Inbox,
  Eye,
  FileText
} from 'lucide-react';
import { Product, StockShipment, StockShipmentItem } from '../../lib/data';

interface StockIntakeViewProps {
  products: Product[];
  stockShipments: StockShipment[];
  onRecordStockShipment: (
    supplierName: string, 
    date: string, 
    items: { productId: string; quantity: number }[]
  ) => void;
  onCommitShipmentToInventory: (shipmentId: string) => void;
  userRole?: 'superadmin' | 'branchadmin';
}

interface DraftItemLine {
  productId: string;
  quantity: number | '';
}

export default function StockIntakeView({ 
  products, 
  stockShipments, 
  onRecordStockShipment,
  onCommitShipmentToInventory,
  userRole
}: StockIntakeViewProps) {
  // Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedShipment, setSelectedShipment] = useState<StockShipment | null>(null);

  // Form State
  const [supplierName, setSupplierName] = useState('');
  const [shipmentDate, setShipmentDate] = useState(new Date().toISOString().split('T')[0]);
  const [itemLines, setItemLines] = useState<DraftItemLine[]>([
    { productId: products[0]?.id || '', quantity: '' }
  ]);
  const [successMessage, setSuccessMessage] = useState(false);

  // Filter Date State
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);

  // Filtered shipments list (Always show pending cargo, filter completed ones by date)
  const filteredShipments = stockShipments.filter(ship => ship.status === 'Pending' || ship.date === filterDate);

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

    // Record shipment
    onRecordStockShipment(
      supplierName,
      shipmentDate,
      validLines.map(line => ({
        productId: line.productId,
        quantity: Number(line.quantity)
      }))
    );

    // Reset Form
    setSupplierName('');
    setItemLines([{ productId: products[0]?.id || '', quantity: '' }]);
    setSuccessMessage(true);
    setTimeout(() => {
      setSuccessMessage(false);
      setIsCreateModalOpen(false); // Close modal on success
    }, 1500);
  };

  const executePrint = (ship: StockShipment) => {
    alert(`Sending Shipment ${ship.shipmentNo} details to printer...`);
    window.print();
  };

  const getStatusBadge = (status: StockShipment['status']) => {
    return status === 'Added to Inventory'
      ? <span className="px-2.5 py-1 rounded text-xs font-semibold bg-accent-emerald/12 text-accent-emerald border border-accent-emerald/20">Received</span>
      : <span className="px-2.5 py-1 rounded text-xs font-semibold bg-accent-amber/12 text-accent-amber border border-accent-amber/20">Pending Cargo</span>;
  };

  const getItemsPreview = (items: StockShipmentItem[]) => {
    if (items.length === 0) return 'Empty cargo';
    if (items.length === 1) return items[0].productName;
    return `${items[0].productName} + ${items.length - 1} other items`;
  };

  const getTotalQuantity = (items: StockShipmentItem[]) => {
    return items.reduce((sum, item) => sum + item.quantity, 0);
  };

  return (
    <div className="flex flex-col gap-6 animate-[fadeIn_0.4s_ease-out]">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center p-5 mb-4 glass-panel">
        <div className="flex gap-4 flex-wrap items-center flex-1">
          {/* Header title */}
          <div className="text-lg font-semibold text-text-primary flex items-center gap-2 mr-4">
            <ClipboardList size={20} className="text-gradient-cyan-purple" />
            <span>Stock Inflow Registry</span>
          </div>

          {/* Date Filter selector */}
          <div className="flex items-center bg-black/5 dark:bg-black/25 border border-glass-border rounded-lg px-4 py-2 gap-2 text-xs">
            <Calendar size={14} className="text-accent-purple" />
            <input 
              type="date" 
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="border-none bg-transparent text-text-primary outline-none cursor-pointer"
            />
          </div>
        </div>

        {/* Top Button to Add shipment - Lock for Super Admin */}
        {userRole === 'branchadmin' && (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="glass-button primary py-2.5 px-5 flex items-center gap-2 animate-[fadeIn_0.2s_ease-out]"
          >
            <PlusCircle size={18} />
            <span>Record Inflow Shipment</span>
          </button>
        )}
      </div>

      {/* Shipments Full Width Table (matches inventory list) */}
      <div className="glass-panel p-2">
        <div className="overflow-x-auto w-full">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Shipment No</th>
                {userRole === 'superadmin' && (
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Branch</th>
                )}
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Supplier Company</th>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Arrival Date</th>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Cargo Items</th>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Total Quantity</th>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Status</th>
                <th style={{ textAlign: 'center' }} className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Inspect</th>
              </tr>
            </thead>
            <tbody>
              {filteredShipments.length === 0 ? (
                <tr>
                  <td colSpan={userRole === 'superadmin' ? 8 : 7}>
                    <div className="p-16 text-center text-text-muted flex flex-col items-center gap-4 animate-[fadeIn_0.2s_ease-out]">
                      <Inbox size={48} className="text-text-muted" />
                      <span>No stock intake cargo shipments logged on {filterDate}.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredShipments.map((ship) => (
                  <tr key={ship.id} className="hover:bg-white/1.5 cursor-pointer" onClick={() => setSelectedShipment(ship)}>
                    <td className="p-4 text-sm border-b border-white/3 text-text-primary font-semibold font-mono">{ship.shipmentNo}</td>
                    {userRole === 'superadmin' && (
                      <td className="p-4 text-sm border-b border-white/3 text-text-primary align-middle font-bold">
                        <span className="bg-white/5 border border-glass-border px-2.5 py-1 rounded text-xs text-accent-cyan">{ship.branch}</span>
                      </td>
                    )}
                    <td className="p-4 text-sm border-b border-white/3 text-text-primary font-semibold align-middle font-sans">
                      <div className="flex items-center gap-2">
                        <Building size={14} className="text-text-muted" />
                        <span>{ship.supplierName}</span>
                      </div>
                    </td>
                    <td className="p-4 text-sm border-b border-white/3 text-text-secondary align-middle">{ship.date}</td>
                    <td className="p-4 text-sm border-b border-white/3 text-text-muted align-middle">
                      <div className="max-w-[200px] truncate font-sans" title={ship.items.map(i => `${i.quantity}x ${i.productName}`).join(', ')}>
                        {getItemsPreview(ship.items)}
                      </div>
                    </td>
                    <td className="p-4 text-sm border-b border-white/3 text-accent-cyan font-bold align-middle">
                      {getTotalQuantity(ship.items)} units
                    </td>
                    <td className="p-4 text-sm border-b border-white/3 align-middle font-sans">
                      {getStatusBadge(ship.status)}
                    </td>
                    <td style={{ textAlign: 'center' }} className="p-4 text-sm border-b border-white/3 text-text-secondary align-middle">
                      <button 
                        onClick={(e) => { e.stopPropagation(); setSelectedShipment(ship); }}
                        className="glass-button p-2 rounded-full inline-flex cursor-pointer"
                        aria-label="Inspect Cargo Shipment"
                      >
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: Create Stock Inflow Shipment Form Overlay */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[1000] flex items-center justify-center p-4">
          <div className="w-full max-w-[580px] bg-bg-secondary text-text-primary rounded-xl border border-glass-border shadow-2xl overflow-hidden animate-[scaleUp_0.25s_ease-out]">
            <div className="bg-bg-tertiary px-6 py-4 border-b border-glass-border flex justify-between items-center">
              <div className="flex items-center gap-2">
                <PlusCircle size={20} className="text-accent-cyan" />
                <span className="text-base font-bold text-text-primary">Record Inflow Shipment Cargo</span>
              </div>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-text-muted hover:text-text-primary p-1">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
              {successMessage && (
                <div className="flex items-center gap-2 bg-accent-emerald/15 border border-accent-emerald/20 text-accent-emerald px-4 py-3 rounded-lg text-sm">
                  <Check size={16} />
                  <span>Shipment logged and recorded successfully!</span>
                </div>
              )}

              {/* Supplier Company */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-text-secondary">Supplier Company / Source</span>
                <div className="relative flex items-center">
                  <Building className="absolute left-3.5 text-text-muted pointer-events-none z-10" size={16} />
                  <input
                    type="text"
                    placeholder="e.g. Supreme Poly-Plast Industries"
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    className="glass-input w-full"
                    style={{ paddingLeft: '2.75rem' }}
                    required
                  />
                </div>
              </div>

              {/* Date */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-text-secondary">Date of Cargo Inflow</span>
                <input
                  type="date"
                  value={shipmentDate}
                  onChange={(e) => setShipmentDate(e.target.value)}
                  className="glass-input w-full"
                  required
                />
              </div>

              {/* Items List */}
              <div className="flex flex-col gap-3 mt-2 border-t border-glass-border pt-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-text-secondary uppercase">Cargo Items List</span>
                  <button 
                    type="button" 
                    onClick={addMoreProduct}
                    className="text-xs text-accent-cyan flex items-center gap-1 hover:text-accent-cyan-hover"
                  >
                    <Plus size={14} />
                    <span>Add More Product</span>
                  </button>
                </div>

                <div className="flex flex-col gap-3 max-h-[180px] overflow-y-auto pr-1">
                  {itemLines.map((line, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-black/3 dark:bg-black/15 p-3 rounded-lg border border-glass-border">
                      {/* Select Product */}
                      <div className="flex-1 min-w-0">
                        <select
                          value={line.productId}
                          onChange={(e) => updateProductLine(idx, 'productId', e.target.value)}
                          className="w-full bg-transparent text-sm text-text-primary border-b border-glass-border outline-none pb-1 cursor-pointer"
                        >
                          {products.map(p => (
                            <option key={p.id} value={p.id} className="bg-bg-secondary text-text-primary">
                              {p.name} {p.thickness !== 'N/A' ? `(${p.thickness})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Quantity */}
                      <div className="w-20">
                        <input
                          type="number"
                          min="1"
                          placeholder="Qty"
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
                        className="text-accent-rose hover:text-accent-rose-hover disabled:opacity-30 p-1"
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
                  className="glass-button text-xs py-2 px-4"
                >
                  Cancel
                </button>
                <button type="submit" className="glass-button primary text-xs py-2 px-4">
                  Log Shipment Cargo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Shipment Detail Inspector & Printable overlay */}
      {selectedShipment && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[1000] flex items-center justify-center p-4">
          <div className="w-full max-w-[580px] bg-white text-slate-800 rounded-xl shadow-2xl overflow-hidden animate-[scaleUp_0.25s_ease-out]">
            <div className="bg-[#0f172a] text-white p-6 flex justify-between items-center">
              <div className="flex flex-col">
                <span className="text-lg font-extrabold tracking-wider text-accent-cyan">GODOWN INFLOW REPORT</span>
                <span className="text-[0.7rem] text-slate-400">Warehouse Cargo Receipt Log Sheet</span>
              </div>
              <div className="text-lg font-bold text-white uppercase font-mono">{selectedShipment.shipmentNo}</div>
            </div>

            <div className="p-6 flex flex-col gap-5">
              {/* Receipt metadata grid */}
              <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm border-b border-slate-200 pb-4">
                <div className="flex flex-col">
                  <span className="font-semibold text-slate-500 text-[0.7rem] uppercase">Supplier Company</span>
                  <span className="font-semibold text-slate-800">{selectedShipment.supplierName}</span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="font-semibold text-slate-500 text-[0.7rem] uppercase">Arrival Date</span>
                  <span className="font-semibold text-slate-800">{selectedShipment.date}</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-slate-500 text-[0.7rem] uppercase">Inventory Status</span>
                  <span className={`font-semibold ${selectedShipment.status === 'Added to Inventory' ? 'text-green-600' : 'text-amber-600'}`}>
                    {selectedShipment.status}
                  </span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="font-semibold text-slate-500 text-[0.7rem] uppercase">Warehouse Branch</span>
                  <span className="font-bold text-accent-purple">{selectedShipment.branch || 'Delhi'}</span>
                </div>
              </div>

              {/* Items details table */}
              <table className="w-full border-collapse text-xs sm:text-sm">
                <thead>
                  <tr>
                    <th className="text-left p-2 bg-slate-100 font-semibold text-slate-600 border-b border-slate-300">Product Name</th>
                    <th className="text-left p-2 bg-slate-100 font-semibold text-slate-600 border-b border-slate-300">Item Code</th>
                    <th className="text-right p-2 bg-slate-100 font-semibold text-slate-600 border-b border-slate-300">Quantity (Units)</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedShipment.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="p-2.5 border-b border-slate-100 text-slate-800">{item.productName}</td>
                      <td className="p-2.5 border-b border-slate-100 text-slate-800 font-mono">{item.productCode}</td>
                      <td className="p-2.5 border-b border-slate-100 text-right text-slate-800 font-bold">+{item.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Summary table */}
              <div className="flex flex-col items-end gap-1.5 mt-4 border-t-2 border-slate-200 pt-3 text-xs sm:text-sm">
                <div className="flex justify-between w-[240px] text-base font-extrabold text-slate-900 border-t border-slate-300 pt-1.5 mt-1">
                  <span>Total Cargo Units</span>
                  <span>{getTotalQuantity(selectedShipment.items)} units</span>
                </div>
              </div>

              {selectedShipment.status === 'Pending' && (
                <div className="text-xs text-amber-800 bg-amber-50 p-3 rounded-lg border border-amber-200 flex items-center gap-2">
                  <span>Cargo is pending receipt verification. Click "Add inventory" to commit items to warehouse stock levels.</span>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center p-4 bg-slate-50 border-t border-slate-200">
              {/* Left action (Receive stock) */}
              <div>
                {selectedShipment.status === 'Pending' ? (
                  userRole === 'superadmin' ? (
                    <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 py-2 px-4 rounded-md inline-block font-sans">
                      Awaiting Branch Verification
                    </span>
                  ) : (
                    <button
                      onClick={() => {
                        onCommitShipmentToInventory(selectedShipment.id);
                        setSelectedShipment(null); // close details modal on receive
                      }}
                      className="bg-emerald-600 text-white py-2 px-4 rounded-md font-semibold text-xs sm:text-sm transition-all hover:bg-emerald-700 flex items-center gap-1.5 cursor-pointer font-sans"
                    >
                      <Plus size={16} />
                      Verify & Add to Stock
                    </button>
                  )
                ) : (
                  <span className="text-xs font-semibold text-green-600 bg-green-50 border border-green-200 py-2 px-4 rounded-md inline-block font-sans">
                    ✓ Cargo Received & Stocked
                  </span>
                )}
              </div>

              {/* Right actions */}
              <div className="flex gap-2">
                <button 
                  onClick={() => executePrint(selectedShipment)}
                  className="border border-slate-300 text-slate-600 py-2 px-4 rounded-md font-semibold text-xs sm:text-sm transition-all hover:bg-slate-100 flex items-center gap-1.5"
                >
                  <Printer size={16} />
                  Print Inflow List
                </button>
                <button 
                  onClick={() => setSelectedShipment(null)}
                  className="bg-[#0f172a] text-white py-2 px-4 rounded-md font-semibold text-xs sm:text-sm transition-all hover:bg-slate-800 flex items-center gap-1.5"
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
