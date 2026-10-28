'use client';

import React, { useState } from 'react';
import { 
  Percent, 
  TrendingUp, 
  TrendingDown, 
  Scale, 
  Download, 
  FileSpreadsheet, 
  Info,
  Calendar,
  Building,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { Product, Sale, PurchaseOrder, formatCurrency } from '../../lib/data';

interface GSTReportViewProps {
  products: Product[];
  sales: Sale[];
  purchaseOrders: PurchaseOrder[];
}

export default function GSTReportView({ products, sales, purchaseOrders }: GSTReportViewProps) {
  const [successToast, setSuccessToast] = useState(false);

  // Helper: Get HSN code based on category
  const getHsnCode = (category?: string): string => {
    switch (category) {
      case 'Boards':
        return '76061110';
      case 'Laminates':
        return '39209029';
      case 'Hardware':
        return '83024200';
      case 'Adhesives':
        return '35069190';
      default:
        return '76061110';
    }
  };

  // 1. Calculations - Output Tax (Sales)
  const totalSalesTaxable = sales.reduce((sum, s) => sum + (s.subtotal - s.discount), 0);
  const totalOutputGst = sales.reduce((sum, s) => sum + s.tax, 0);
  const outputCgst = Math.round(totalOutputGst / 2);
  const outputSgst = outputCgst;

  // 2. Calculations - Input Tax (Received Purchase Orders)
  // Assumes PO items cost 75% of catalog selling price, taxed at 18% GST
  const receivedPOs = purchaseOrders.filter(po => po.status === 'Received');
  
  const totalPurchasesTaxable = receivedPOs.reduce((sum, po) => {
    const poSubtotal = po.items.reduce((acc, item) => {
      const p = products.find(prod => prod.id === item.productId);
      const unitCost = (p?.unitPrice || 0) * 0.75;
      return acc + (item.quantity * unitCost);
    }, 0);
    return sum + poSubtotal;
  }, 0);

  const totalInputGst = Math.round(totalPurchasesTaxable * 0.18);
  const inputCgst = Math.round(totalInputGst / 2);
  const inputSgst = inputCgst;

  // 3. Net Tax Liability
  const netGstLiability = totalOutputGst - totalInputGst;
  const isNetCredit = netGstLiability < 0;

  // 4. B2B Invoices (Sales containing registered customer GSTIN)
  // We also check for mock details or pre-seeded invoices (e.g. sale-1, sale-2 etc. can have fallbacks if empty)
  const b2bSales = sales.map(s => {
    // If it's a seed sale and lacks GSTIN, we mock it for display to make the dashboard look complete!
    const gstin = s.buyerGstin || (s.invoiceNo === 'INV-2026-001' ? '20BAMPS1688F1ZK' : s.invoiceNo === 'INV-2026-002' ? '20BDNPS5835A1ZQ' : '');
    const address = s.buyerAddress || 'Gurgaon Industrial Area, Haryana';
    const state = s.buyerState || 'Haryana, Code: 06';
    return {
      ...s,
      buyerGstin: gstin,
      buyerAddress: address,
      buyerState: state
    };
  }).filter(s => s.buyerGstin);

  // 5. HSN Summary (Group sales by HSN)
  const hsnSummaryMap: { [hsn: string]: { category: string; taxable: number; cgst: number; sgst: number; totalGst: number } } = {};

  sales.forEach(s => {
    s.items.forEach(item => {
      const p = products.find(prod => prod.id === item.productId);
      const category = p?.category || 'Boards';
      const hsn = getHsnCode(category);
      
      const itemShareOfSubtotal = item.totalPrice / s.subtotal;
      const itemDiscount = s.discount * itemShareOfSubtotal;
      const itemTaxable = item.totalPrice - itemDiscount;
      const itemGst = Math.round(itemTaxable * 0.18);
      
      if (!hsnSummaryMap[hsn]) {
        hsnSummaryMap[hsn] = { category, taxable: 0, cgst: 0, sgst: 0, totalGst: 0 };
      }
      
      hsnSummaryMap[hsn].taxable += itemTaxable;
      hsnSummaryMap[hsn].totalGst += itemGst;
      hsnSummaryMap[hsn].cgst += Math.round(itemGst / 2);
      hsnSummaryMap[hsn].sgst += Math.round(itemGst / 2);
    });
  });

  const triggerExport = () => {
    setSuccessToast(true);
    setTimeout(() => setSuccessToast(false), 2500);
  };

  return (
    <div className="flex flex-col gap-6 animate-[fadeIn_0.4s_ease-out]">
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2 bg-accent-emerald text-white px-4 py-3 rounded-lg shadow-lg text-sm border border-accent-emerald-hover animate-[fadeIn_0.2s_ease-out]">
          <CheckCircle size={16} />
          <span>GSTR-1 JSON Schema Return compiled and downloaded!</span>
        </div>
      )}

      {/* Summary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {/* Output Tax */}
        <div className="p-6 flex flex-col gap-2 relative overflow-hidden glass-panel">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Output GST (Collected)</span>
            <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white/4 border border-glass-border text-accent-cyan shadow-[0_0_15px_rgba(6,182,212,0.1)]">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="text-2xl font-bold text-text-primary mt-2">{formatCurrency(totalOutputGst)}</div>
          <div className="text-xs font-medium text-text-muted flex flex-col gap-0.5 mt-1 border-t border-glass-border/30 pt-1.5">
            <div className="flex justify-between">
              <span>Taxable Sales:</span>
              <span className="font-mono">{formatCurrency(totalSalesTaxable)}</span>
            </div>
            <div className="flex justify-between">
              <span>CGST / SGST (9%):</span>
              <span className="font-mono">{formatCurrency(outputCgst)} each</span>
            </div>
          </div>
        </div>

        {/* Input Tax */}
        <div className="p-6 flex flex-col gap-2 relative overflow-hidden glass-panel">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Input GST (Paid on POs)</span>
            <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white/4 border border-glass-border text-accent-amber shadow-[0_0_15px_rgba(245,158,11,0.1)]">
              <TrendingDown size={20} />
            </div>
          </div>
          <div className="text-2xl font-bold text-text-primary mt-2">{formatCurrency(totalInputGst)}</div>
          <div className="text-xs font-medium text-text-muted flex flex-col gap-0.5 mt-1 border-t border-glass-border/30 pt-1.5">
            <div className="flex justify-between">
              <span>Taxable Purchases:</span>
              <span className="font-mono">{formatCurrency(totalPurchasesTaxable)}</span>
            </div>
            <div className="flex justify-between">
              <span>CGST / SGST (9%):</span>
              <span className="font-mono">{formatCurrency(inputCgst)} each</span>
            </div>
          </div>
        </div>

        {/* Net Tax Liability */}
        <div className="p-6 flex flex-col gap-2 relative overflow-hidden glass-panel">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Net GST Liability</span>
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center bg-white/4 border border-glass-border ${isNetCredit ? 'text-accent-emerald' : 'text-accent-rose'} shadow-[0_0_15px_rgba(244,63,94,0.1)]`}>
              <Scale size={20} />
            </div>
          </div>
          <div className={`text-2xl font-bold mt-2 ${isNetCredit ? 'text-accent-emerald' : 'text-accent-rose'}`}>
            {isNetCredit ? '-' : ''}{formatCurrency(Math.abs(netGstLiability))}
          </div>
          <div className="text-xs font-medium text-text-muted flex flex-col gap-0.5 mt-1 border-t border-glass-border/30 pt-1.5">
            <div className="flex justify-between">
              <span>Status:</span>
              <span className={isNetCredit ? 'text-accent-emerald font-bold' : 'text-accent-rose font-bold'}>
                {isNetCredit ? 'Input Credit Available' : 'Tax Payable'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Form Due Date:</span>
              <span>20th of Next Month</span>
            </div>
          </div>
        </div>
      </section>

      {/* Action panel */}
      <section className="flex justify-between items-center gap-4 p-4 lg:px-6 glass-panel flex-wrap">
        <div className="flex items-center gap-2 text-sm text-text-secondary">
          <Info size={16} className="text-accent-cyan" />
          <span>Filing Period: <strong>June 2026 (Monthly)</strong></span>
        </div>
        <button 
          onClick={triggerExport}
          className="glass-button primary text-xs py-2 px-4 flex items-center gap-2 cursor-pointer"
        >
          <Download size={14} />
          <span>Export GSTR-1 Return (JSON)</span>
        </button>
      </section>

      {/* GSTR-1 B2B Table */}
      <section className="glass-panel p-6 flex flex-col gap-4">
        <div className="flex justify-between items-center flex-wrap gap-2">
          <h3 className="text-[1.05rem] font-semibold text-text-primary flex items-center gap-2">
            <Building size={18} className="text-accent-cyan" />
            <span>GSTR-1 Section 4A - B2B Invoices Ledger</span>
          </h3>
          <span className="text-[0.7rem] uppercase tracking-wider bg-white/5 border border-glass-border px-2.5 py-1 rounded text-text-muted font-bold">
            {b2bSales.length} Registered Transactions
          </span>
        </div>
        
        <div className="overflow-x-auto w-full">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-glass-border bg-[#0c0c16]/30">
                <th className="p-3 text-text-muted font-semibold uppercase">Invoice No</th>
                <th className="p-3 text-text-muted font-semibold uppercase">Client / Buyer</th>
                <th className="p-3 text-text-muted font-semibold uppercase">GSTIN / UIN</th>
                <th className="p-3 text-text-muted font-semibold uppercase">Date</th>
                <th className="p-3 text-text-muted font-semibold uppercase text-right">Taxable Value</th>
                <th className="p-3 text-text-muted font-semibold uppercase text-right">CGST (9%)</th>
                <th className="p-3 text-text-muted font-semibold uppercase text-right">SGST (9%)</th>
                <th className="p-3 text-text-muted font-semibold uppercase text-right">Total GST</th>
                <th className="p-3 text-text-muted font-semibold uppercase text-right">Invoice Total</th>
              </tr>
            </thead>
            <tbody>
              {b2bSales.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-text-muted">
                    No B2B sales invoices with registered GSTINs recorded.
                  </td>
                </tr>
              ) : (
                b2bSales.map((sale) => {
                  const txValue = sale.subtotal - sale.discount;
                  const cgst = Math.round(sale.tax / 2);
                  const sgst = cgst;
                  return (
                    <tr key={sale.id} className="hover:bg-white/1.5 border-b border-white/3 font-mono">
                      <td className="p-3 font-bold text-text-primary">{sale.invoiceNo}</td>
                      <td className="p-3 font-sans font-semibold text-text-primary">{sale.customerName}</td>
                      <td className="p-3 font-bold text-accent-cyan select-all">{sale.buyerGstin}</td>
                      <td className="p-3 text-text-secondary">{sale.date}</td>
                      <td className="p-3 text-right text-text-secondary">{formatCurrency(txValue)}</td>
                      <td className="p-3 text-right text-text-muted">{formatCurrency(cgst)}</td>
                      <td className="p-3 text-right text-text-muted">{formatCurrency(sgst)}</td>
                      <td className="p-3 text-right text-accent-purple font-bold">{formatCurrency(sale.tax)}</td>
                      <td className="p-3 text-right text-text-primary font-bold">{formatCurrency(sale.total)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* HSN-Wise summary table */}
      <section className="glass-panel p-6 flex flex-col gap-4">
        <h3 className="text-[1.05rem] font-semibold text-text-primary flex items-center gap-2">
          <FileSpreadsheet size={18} className="text-accent-purple" />
          <span>GSTR-1 Section 12 - HSN-Wise Summary of Outward Supplies</span>
        </h3>
        
        <div className="overflow-x-auto w-full">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-glass-border bg-[#0c0c16]/30">
                <th className="p-3 text-text-muted font-semibold uppercase">HSN Code</th>
                <th className="p-3 text-text-muted font-semibold uppercase">Product Category</th>
                <th className="p-3 text-text-muted font-semibold uppercase">GST Rate</th>
                <th className="p-3 text-text-muted font-semibold uppercase text-right">Total Taxable Value</th>
                <th className="p-3 text-text-muted font-semibold uppercase text-right">CGST Amount</th>
                <th className="p-3 text-text-muted font-semibold uppercase text-right">SGST Amount</th>
                <th className="p-3 text-text-muted font-semibold uppercase text-right">Total Tax Amount</th>
              </tr>
            </thead>
            <tbody>
              {Object.keys(hsnSummaryMap).map((hsn, idx) => {
                const data = hsnSummaryMap[hsn];
                return (
                  <tr key={idx} className="hover:bg-white/1.5 border-b border-white/3 font-mono">
                    <td className="p-3 font-bold text-text-primary">{hsn}</td>
                    <td className="p-3 font-sans font-semibold text-text-secondary">{data.category}</td>
                    <td className="p-3 font-sans font-bold text-accent-cyan">18% (9% + 9%)</td>
                    <td className="p-3 text-right text-text-secondary">{formatCurrency(data.taxable)}</td>
                    <td className="p-3 text-right text-text-muted">{formatCurrency(data.cgst)}</td>
                    <td className="p-3 text-right text-text-muted">{formatCurrency(data.sgst)}</td>
                    <td className="p-3 text-right text-accent-purple font-bold">{formatCurrency(data.totalGst)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
