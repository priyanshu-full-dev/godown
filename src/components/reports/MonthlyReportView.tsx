'use client';

import React, { useState } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  DollarSign, 
  ShoppingCart, 
  AlertTriangle,
  Printer,
  Calendar,
  Building,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  PackageCheck,
  Layers,
  Percent,
  TrendingDown,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  Building2,
  Receipt
} from 'lucide-react';
import { Product, Sale, PurchaseOrder, DamagedItem, formatCurrency } from '../../lib/data';

interface MonthlyReportViewProps {
  products: Product[];
  sales: Sale[];
  purchaseOrders: PurchaseOrder[];
  damagedItems: DamagedItem[];
  userRole?: 'superadmin' | 'branchadmin';
  selectedBranch?: 'All' | 'Delhi' | 'Mumbai' | 'Bangalore';
}

const MONTHS_LIST = [
  { value: '2026-01', label: 'January 2026' },
  { value: '2026-02', label: 'February 2026' },
  { value: '2026-03', label: 'March 2026' },
  { value: '2026-04', label: 'April 2026' },
  { value: '2026-05', label: 'May 2026' },
  { value: '2026-06', label: 'June 2026' },
  { value: '2026-07', label: 'July 2026' },
  { value: '2026-08', label: 'August 2026' },
  { value: '2026-09', label: 'September 2026' },
  { value: '2026-10', label: 'October 2026' },
  { value: '2026-11', label: 'November 2026' },
  { value: '2026-12', label: 'December 2026' },
];

export default function MonthlyReportView({
  products,
  sales,
  purchaseOrders,
  damagedItems,
  userRole = 'superadmin',
  selectedBranch = 'All'
}: MonthlyReportViewProps) {
  // Default to June 2026 which has seeded transaction data
  const [selectedMonth, setSelectedMonth] = useState('2026-06');
  const [viewMode, setViewMode] = useState<'excel' | 'dashboard'>('excel');
  const [activeSheetTab, setActiveSheetTab] = useState<'all' | 'summary' | 'sales' | 'categories' | 'procurement' | 'damage'>('all');

  // Filter records by selected month
  const monthlySales = sales.filter(s => s.date.startsWith(selectedMonth));
  const monthlyPOs = purchaseOrders.filter(po => po.date.startsWith(selectedMonth) && po.status === 'Received');
  const monthlyDamages = damagedItems.filter(d => d.date.startsWith(selectedMonth));

  // Financial Calculations
  const grossRevenue = monthlySales.reduce((sum, s) => sum + s.total, 0);
  const totalTaxable = monthlySales.reduce((sum, s) => sum + s.subtotal, 0);
  const totalTax = monthlySales.reduce((sum, s) => sum + s.tax, 0);

  const purchaseExpenses = monthlyPOs.reduce((sum, po) => {
    return sum + po.items.reduce((poSum, item) => poSum + (item.quantity * 1000), 0); // Mock cost per unit
  }, 0);

  const damageLossValue = monthlyDamages.reduce((sum, d) => {
    const prod = products.find(p => p.code === d.productCode);
    const unitPrice = prod ? prod.unitPrice : 850;
    return sum + (d.quantity * unitPrice);
  }, 0);

  // Profit calculation
  const estimatedCost = totalTaxable * 0.70; // assume 70% COGS
  const grossProfit = grossRevenue - estimatedCost;
  const netProfit = Math.max(0, grossProfit - purchaseExpenses - damageLossValue);
  const profitMarginPercent = grossRevenue > 0 ? ((netProfit / grossRevenue) * 100).toFixed(1) : '0.0';

  // Category sales breakdown
  const categorySales = monthlySales.reduce((acc, s) => {
    s.items.forEach(item => {
      const prod = products.find(p => p.id === item.productId || p.name === item.name);
      const cat = prod ? prod.category : 'Hardware';
      if (!acc[cat]) {
        acc[cat] = { revenue: 0, units: 0 };
      }
      acc[cat].revenue += item.totalPrice;
      acc[cat].units += item.quantity;
    });
    return acc;
  }, {} as Record<string, { revenue: number; units: number }>);

  const maxCategorySales = Math.max(...Object.values(categorySales).map(c => c.revenue), 1);

  // Weekly Revenue breakdown (Days 1-7, 8-14, 15-21, 22-31)
  const weeklyRevenue = [0, 0, 0, 0];
  monthlySales.forEach(s => {
    const day = parseInt(s.date.split('-')[2] || '1');
    if (day <= 7) weeklyRevenue[0] += s.total;
    else if (day <= 14) weeklyRevenue[1] += s.total;
    else if (day <= 21) weeklyRevenue[2] += s.total;
    else weeklyRevenue[3] += s.total;
  });
  const maxWeeklyRevenue = Math.max(...weeklyRevenue, 10000);

  const getMonthNameLabel = () => {
    const matched = MONTHS_LIST.find(m => m.value === selectedMonth);
    return matched ? matched.label : 'Selected Month';
  };

  const handlePrint = () => {
    window.print();
  };

  // Export to CSV Function for Excel compatibility
  const handleExportCSV = () => {
    const monthLabel = getMonthNameLabel().replace(' ', '_');
    let csvContent = "data:text/csv;charset=utf-8,";

    // Header & Company Metadata
    csvContent += "GODOWN MATERIALS & HARDWARE HUB (P) LTD\n";
    csvContent += `MONTHLY FINANCIAL & BUSINESS AUDIT REPORT - ${getMonthNameLabel().toUpperCase()}\n`;
    csvContent += `Branch: ${selectedBranch === 'All' ? 'All Consolidated Branches' : selectedBranch + ' Branch'}\n`;
    csvContent += `Generated Date: ${new Date().toLocaleDateString('en-IN')}\n\n`;

    // Financial Executive Summary
    csvContent += "EXECUTIVE FINANCIAL SUMMARY\n";
    csvContent += "Metric,Amount (INR)\n";
    csvContent += `Gross Sales Revenue,${grossRevenue}\n`;
    csvContent += `Taxable Sales Value,${totalTaxable}\n`;
    csvContent += `Total GST Collected (CGST+SGST),${totalTax}\n`;
    csvContent += `Estimated COGS (Cost of Goods),${estimatedCost}\n`;
    csvContent += `Inward PO Procurement Cost,${purchaseExpenses}\n`;
    csvContent += `Damaged Stock Write-off Loss,${damageLossValue}\n`;
    csvContent += `Net Estimated Operating Profit,${netProfit}\n`;
    csvContent += `Operating Profit Margin %,${profitMarginPercent}%\n\n`;

    // Detailed Sales Ledger Table
    csvContent += "DETAILED SALES LEDGER\n";
    csvContent += "Invoice No,Customer Name,Date,Payment Method,Branch,Taxable Value,GST (18%),Total Invoice (INR)\n";
    monthlySales.forEach(s => {
      csvContent += `"${s.invoiceNo}","${s.customerName}","${s.date}","${s.paymentMethod}","${s.branch}",${s.subtotal},${s.tax},${s.total}\n`;
    });
    csvContent += "\n";

    // Inward PO Procurement Ledger
    csvContent += "PROCUREMENT LEDGER (RECEIVED PURCHASE ORDERS)\n";
    csvContent += "PO Number,Supplier Name,Date Received,Branch,Line Items,Total Units,PO Expense (INR)\n";
    monthlyPOs.forEach(po => {
      const totalUnits = po.items.reduce((sum, item) => sum + item.quantity, 0);
      const estCost = totalUnits * 1000;
      csvContent += `"${po.poNo}","${po.supplierName}","${po.date}","${po.branch}",${po.items.length},${totalUnits},${estCost}\n`;
    });
    csvContent += "\n";

    // Damaged Stock Write-Off
    csvContent += "DAMAGED STOCK WRITE-OFF LEDGER\n";
    csvContent += "Log ID,Product Code,Product Name,Date,Branch,Damaged Qty,Loss Value (INR),Reason\n";
    monthlyDamages.forEach(d => {
      const prod = products.find(p => p.code === d.productCode);
      const unitPrice = prod ? prod.unitPrice : 850;
      csvContent += `"${d.id}","${d.productCode}","${d.productName}","${d.date}","${d.branch}",${d.quantity},${d.quantity * unitPrice},"${d.reason}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Godown_Monthly_Report_${monthLabel}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const showSummary = activeSheetTab === 'all' || activeSheetTab === 'summary';
  const showSales = activeSheetTab === 'all' || activeSheetTab === 'sales';
  const showCategories = activeSheetTab === 'all' || activeSheetTab === 'categories';
  const showProcurement = activeSheetTab === 'all' || activeSheetTab === 'procurement';
  const showDamage = activeSheetTab === 'all' || activeSheetTab === 'damage';

  return (
    <div className="flex flex-col gap-4 animate-[fadeIn_0.4s_ease-out] w-full">
      {/* Print CSS styles */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 8mm;
          }
          
          aside, header, nav, .no-print, button, select {
            display: none !important;
          }
          
          body, html, main, #print-report-container {
            background: white !important;
            color: black !important;
            box-shadow: none !important;
            border: none !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            display: block !important;
          }

          *, h1, h2, h3, h4, span, p, td, th, div {
            color: #000000 !important;
            text-shadow: none !important;
          }

          .excel-sheet-master {
            border: none !important;
            background: white !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
          }

          .excel-section-block {
            margin-bottom: 12px !important;
            padding: 0 !important;
            page-break-inside: auto !important;
            break-inside: auto !important;
            display: block !important;
          }

          .excel-grid-table {
            border: 1px solid #333333 !important;
            border-collapse: collapse !important;
            width: 100% !important;
            page-break-inside: auto !important;
            break-inside: auto !important;
          }

          .excel-grid-table thead {
            display: table-header-group !important;
          }

          .excel-grid-table tr {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }

          .excel-grid-table th {
            background-color: #f0f0f0 !important;
            color: #000000 !important;
            border: 1px solid #444444 !important;
            padding: 4px 6px !important;
            font-size: 10px !important;
            font-weight: bold !important;
            text-transform: uppercase !important;
          }

          .excel-grid-table td {
            border: 1px solid #cccccc !important;
            padding: 4px 6px !important;
            font-size: 10px !important;
          }

          .excel-grid-table tr:nth-child(even) {
            background-color: #fcfcfc !important;
          }

          .excel-header-banner {
            border: 1px solid #000000 !important;
            padding: 10px !important;
            margin-bottom: 10px !important;
            background: #ffffff !important;
          }

          .print-avoid-break {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      `}</style>

      {/* Top Controls Bar (Uses design system glass-panel) */}
      <div className="flex flex-col gap-3 p-4 glass-panel no-print">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          
          {/* Title & Brand Badge */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-cyan/15 border border-accent-cyan/30 text-accent-cyan flex items-center justify-center">
              <FileSpreadsheet size={20} />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-text-primary tracking-wide">Monthly Business & Audit Sheet</span>
                <span className="px-2 py-0.5 rounded text-[0.68rem] font-bold bg-accent-cyan/15 text-accent-cyan border border-accent-cyan/30 uppercase tracking-wider">
                  Full Page View
                </span>
              </div>
              <span className="text-xs text-text-muted">
                Consolidated continuous ledger & gapless printable report sheet
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3 flex-wrap w-full md:w-auto justify-end">
            
            {/* Month Dropdown */}
            <div className="flex items-center bg-black/10 dark:bg-black/30 border border-glass-border rounded-xl px-3.5 py-2 gap-2 text-xs transition-all">
              <Calendar size={15} className="text-accent-cyan" />
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent text-text-primary outline-none cursor-pointer border-none font-bold text-xs"
              >
                {MONTHS_LIST.map(m => (
                  <option key={m.value} value={m.value} className="bg-bg-secondary text-text-primary">
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-black/10 dark:bg-black/30 border border-glass-border rounded-xl p-1 gap-1">
              <button
                onClick={() => setViewMode('excel')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'excel'
                    ? 'bg-accent-cyan/20 text-accent-cyan border border-accent-cyan/40 shadow-sm'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                <FileSpreadsheet size={14} />
                <span>Full Excel Sheet</span>
              </button>
              <button
                onClick={() => setViewMode('dashboard')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'dashboard'
                    ? 'bg-accent-cyan/20 text-accent-cyan border border-accent-cyan/40 shadow-sm'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                <BarChart3 size={14} />
                <span>Executive Widgets</span>
              </button>
            </div>

            {/* Export CSV Button */}
            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10 text-accent-cyan border border-glass-border flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
              title="Download Excel CSV file"
            >
              <Download size={15} />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            {/* Print Button */}
            <button
              onClick={handlePrint}
              className="glass-button primary py-2 px-4 text-xs font-bold flex items-center gap-2 cursor-pointer shadow-lg active:scale-95"
            >
              <Printer size={16} />
              <span>Print Full Sheet</span>
            </button>

          </div>
        </div>

        {/* Tab Filters */}
        {viewMode === 'excel' && (
          <div className="flex items-center gap-2 pt-2 border-t border-glass-border/40 overflow-x-auto scrollbar-none">
            <span className="text-[0.65rem] uppercase font-extrabold text-text-muted mr-1 flex items-center gap-1">
              <Layers size={12} />
              Filter:
            </span>
            {[
              { id: 'all', label: 'All Sections (Continuous Full Report)', icon: FileSpreadsheet },
              { id: 'summary', label: '1. Financial P&L', icon: DollarSign },
              { id: 'sales', label: `2. Sales Ledger (${monthlySales.length})`, icon: Receipt },
              { id: 'categories', label: '3. Category Volume', icon: PackageCheck },
              { id: 'procurement', label: `4. POs (${monthlyPOs.length})`, icon: ShoppingCart },
              { id: 'damage', label: `5. Damaged Loss (${monthlyDamages.length})`, icon: AlertTriangle },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveSheetTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                  activeSheetTab === tab.id
                    ? 'bg-accent-cyan/20 text-accent-cyan border border-accent-cyan/40 shadow-sm font-bold'
                    : 'bg-black/5 dark:bg-black/30 text-text-secondary hover:text-text-primary border border-glass-border/40'
                }`}
              >
                <tab.icon size={13} />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Continuous Document Flow (Pure theme-aware Glass Panel) */}
      <div id="print-report-container" className="flex flex-col w-full excel-sheet-master">
        
        {/* Continuous Sheet Container Card */}
        <div className="glass-panel p-6 flex flex-col gap-5 border border-glass-border">
          
          {/* Company Logo & Details Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-glass-border/60 pb-4">
            
            {/* Company Logo & Brand Information */}
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent-cyan/10 border border-accent-cyan/30 text-accent-cyan flex items-center justify-center shrink-0">
                <Building2 size={24} />
              </div>

              <div className="flex flex-col gap-0.5">
                <h1 className="text-[1.1rem] font-extrabold tracking-wide text-text-primary uppercase flex items-center gap-2">
                  <span>GODOWN MATERIALS & HARDWARE HUB</span>
                  <span className="text-[0.6rem] font-mono px-1.5 py-0.5 rounded bg-accent-cyan/15 text-accent-cyan border border-accent-cyan/30 font-extrabold">
                    PVT LTD
                  </span>
                </h1>
                <p className="text-xs text-text-secondary font-medium">
                  Interior Design & Wholesale Raw Material Distribution Center
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[0.68rem] text-text-muted font-mono">
                  <span>📍 Katras Road, Matkuria, Dhanbad, Jharkhand - 826001</span>
                  <span>📄 GSTIN: 20BDNPS5835A1ZQ</span>
                  <span>📞 +91 98351 23456</span>
                </div>
              </div>
            </div>

            {/* Sheet Metadata Box */}
            <div className="flex flex-col md:items-end gap-1 bg-black/5 dark:bg-white/5 border border-glass-border px-3.5 py-2 rounded-xl min-w-[210px]">
              <div className="flex items-center gap-1.5">
                <FileSpreadsheet size={15} className="text-accent-cyan" />
                <span className="text-[0.7rem] font-extrabold tracking-wider uppercase text-accent-cyan">
                  Monthly Performance Audit
                </span>
              </div>
              <div className="text-sm font-extrabold text-text-primary font-mono">
                {getMonthNameLabel()}
              </div>
              <div className="flex items-center gap-2 text-[0.68rem] text-text-muted font-mono">
                <span>Branch:</span>
                <span className="font-bold text-accent-cyan uppercase">
                  {selectedBranch === 'All' ? 'All Consolidated Branches' : `${selectedBranch} Branch`}
                </span>
              </div>
            </div>

          </div>

          {/* Quick Financial Key Summary Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-1 font-mono text-xs border-b border-glass-border/60">
            
            {/* Revenue */}
            <div className="flex flex-col bg-black/5 dark:bg-white/5 p-3 rounded-xl border border-glass-border">
              <span className="text-[0.65rem] text-text-muted uppercase font-bold">Gross Sales Revenue</span>
              <span className="text-base font-extrabold text-accent-emerald mt-0.5">{formatCurrency(grossRevenue)}</span>
            </div>

            {/* GST */}
            <div className="flex flex-col bg-black/5 dark:bg-white/5 p-3 rounded-xl border border-glass-border">
              <span className="text-[0.65rem] text-text-muted uppercase font-bold">Total GST Collected</span>
              <span className="text-base font-extrabold text-accent-cyan mt-0.5">{formatCurrency(totalTax)}</span>
            </div>

            {/* Procurement */}
            <div className="flex flex-col bg-black/5 dark:bg-white/5 p-3 rounded-xl border border-glass-border">
              <span className="text-[0.65rem] text-text-muted uppercase font-bold">Inward Procurement</span>
              <span className="text-base font-extrabold text-accent-purple mt-0.5">{formatCurrency(purchaseExpenses)}</span>
            </div>

            {/* Profit */}
            <div className="flex flex-col bg-accent-emerald/10 p-3 rounded-xl border border-accent-emerald/30">
              <span className="text-[0.65rem] text-accent-emerald uppercase font-extrabold">Estimated Profit</span>
              <span className="text-base font-extrabold text-accent-emerald mt-0.5">{formatCurrency(netProfit)} ({profitMarginPercent}%)</span>
            </div>

          </div>

          {/* EXCEL SPREADSHEET MODE - CONTINUOUS UNIFIED DATA TABLES */}
          {viewMode === 'excel' && (
            <div className="flex flex-col gap-5 pt-1">

              {/* SECTION 1: Financial P&L Audit Statement */}
              {(showSummary || typeof window !== 'undefined') && (
                <div className={`flex flex-col gap-2 excel-section-block ${!showSummary ? 'print:flex hidden' : ''}`}>
                  <div className="flex justify-between items-center bg-black/5 dark:bg-white/5 border border-glass-border px-3.5 py-2 rounded-lg text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-accent-emerald"></div>
                      <span className="font-extrabold text-text-primary uppercase tracking-wider">
                        1. FINANCIAL PROFIT & LOSS AUDIT STATEMENT - {getMonthNameLabel()}
                      </span>
                    </div>
                    <span className="text-[0.7rem] text-accent-emerald font-bold">=SUM(REVENUE - COGS - EXPENSES)</span>
                  </div>

                  <div className="overflow-x-auto w-full">
                    <table className="excel-grid-table w-full text-left text-xs font-mono border border-glass-border">
                      <thead>
                        <tr className="bg-black/10 dark:bg-white/10 text-text-primary border-b border-glass-border font-extrabold">
                          <th className="p-2.5 text-center w-12 border-r border-glass-border">COL</th>
                          <th className="p-2.5 border-r border-glass-border">FINANCIAL LINE ITEM DESCRIPTION</th>
                          <th className="p-2.5 border-r border-glass-border">CATEGORY TYPE</th>
                          <th className="p-2.5 text-right border-r border-glass-border">AMOUNT (INR ₹)</th>
                          <th className="p-2.5 text-right">% REVENUE</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-b border-glass-border/40 hover:bg-black/5 dark:hover:bg-white/5">
                          <td className="p-2 text-center font-bold text-text-muted border-r border-glass-border/40">A1</td>
                          <td className="p-2 font-bold text-text-primary border-r border-glass-border/40">Gross Billing Sales Revenue</td>
                          <td className="p-2 text-accent-emerald font-bold border-r border-glass-border/40">Income</td>
                          <td className="p-2 text-right font-bold text-accent-emerald border-r border-glass-border/40">{formatCurrency(grossRevenue)}</td>
                          <td className="p-2 text-right text-text-secondary">100.0%</td>
                        </tr>
                        <tr className="border-b border-glass-border/40 hover:bg-black/5 dark:hover:bg-white/5">
                          <td className="p-2 text-center font-bold text-text-muted border-r border-glass-border/40">A2</td>
                          <td className="p-2 text-text-primary border-r border-glass-border/40">Less: GST Tax Collected (18% Statutory CGST+SGST)</td>
                          <td className="p-2 text-accent-cyan border-r border-glass-border/40 font-bold">Tax Liability</td>
                          <td className="p-2 text-right font-semibold text-accent-cyan border-r border-glass-border/40">({formatCurrency(totalTax)})</td>
                          <td className="p-2 text-right text-text-secondary">{((totalTax / Math.max(1, grossRevenue)) * 100).toFixed(1)}%</td>
                        </tr>
                        <tr className="border-b border-glass-border bg-black/5 dark:bg-white/5 font-bold">
                          <td className="p-2 text-center font-bold text-text-muted border-r border-glass-border">A3</td>
                          <td className="p-2 font-bold text-text-primary border-r border-glass-border">Net Taxable Revenue (Sales Subtotal)</td>
                          <td className="p-2 text-accent-emerald font-bold border-r border-glass-border">Net Income</td>
                          <td className="p-2 text-right font-bold text-text-primary border-r border-glass-border">{formatCurrency(totalTaxable)}</td>
                          <td className="p-2 text-right text-text-secondary">{((totalTaxable / Math.max(1, grossRevenue)) * 100).toFixed(1)}%</td>
                        </tr>
                        <tr className="border-b border-glass-border/40 hover:bg-black/5 dark:hover:bg-white/5">
                          <td className="p-2 text-center font-bold text-text-muted border-r border-glass-border/40">A4</td>
                          <td className="p-2 text-text-primary border-r border-glass-border/40">Less: Cost of Goods Sold (Estimated COGS @ 70%)</td>
                          <td className="p-2 text-accent-rose border-r border-glass-border/40 font-bold">Cost of Goods</td>
                          <td className="p-2 text-right font-semibold text-accent-rose border-r border-glass-border/40">({formatCurrency(estimatedCost)})</td>
                          <td className="p-2 text-right text-text-secondary">70.0%</td>
                        </tr>
                        <tr className="border-b border-glass-border/40 hover:bg-black/5 dark:hover:bg-white/5">
                          <td className="p-2 text-center font-bold text-text-muted border-r border-glass-border/40">A5</td>
                          <td className="p-2 text-text-primary border-r border-glass-border/40">Less: Inward Procurement (Received PO Vendor Orders)</td>
                          <td className="p-2 text-accent-purple border-r border-glass-border/40 font-bold">Procurement</td>
                          <td className="p-2 text-right font-semibold text-accent-purple border-r border-glass-border/40">({formatCurrency(purchaseExpenses)})</td>
                          <td className="p-2 text-right text-text-secondary">{((purchaseExpenses / Math.max(1, grossRevenue)) * 100).toFixed(1)}%</td>
                        </tr>
                        <tr className="border-b border-glass-border/40 hover:bg-black/5 dark:hover:bg-white/5">
                          <td className="p-2 text-center font-bold text-text-muted border-r border-glass-border/40">A6</td>
                          <td className="p-2 text-text-primary border-r border-glass-border/40">Less: Damaged Stock Write-off Loss</td>
                          <td className="p-2 text-accent-amber border-r border-glass-border/40 font-bold">Loss Write-off</td>
                          <td className="p-2 text-right font-semibold text-accent-amber border-r border-glass-border/40">({formatCurrency(damageLossValue)})</td>
                          <td className="p-2 text-right text-text-secondary">{((damageLossValue / Math.max(1, grossRevenue)) * 100).toFixed(1)}%</td>
                        </tr>
                        <tr className="bg-accent-emerald/15 border-t-2 border-b-2 border-accent-emerald font-bold">
                          <td className="p-2.5 text-center text-accent-emerald border-r border-glass-border">TOTAL</td>
                          <td className="p-2.5 text-accent-emerald text-xs border-r border-glass-border uppercase">NET ESTIMATED OPERATING PROFIT</td>
                          <td className="p-2.5 text-accent-emerald border-r border-glass-border">NET BOTTOM LINE</td>
                          <td className="p-2.5 text-right text-accent-emerald text-sm font-bold border-r border-glass-border">
                            {formatCurrency(netProfit)}
                          </td>
                          <td className="p-2.5 text-right text-accent-emerald text-xs">{profitMarginPercent}%</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SECTION 2: Detailed Sales Ledger */}
              {(showSales || typeof window !== 'undefined') && (
                <div className={`flex flex-col gap-2 excel-section-block ${!showSales ? 'print:flex hidden' : ''}`}>
                  <div className="flex justify-between items-center bg-black/5 dark:bg-white/5 border border-glass-border px-3.5 py-2 rounded-lg text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-accent-cyan"></div>
                      <span className="font-extrabold text-text-primary uppercase tracking-wider">
                        2. DETAILED SALES INVOICE LEDGER ({monthlySales.length} TRANSACTIONS)
                      </span>
                    </div>
                    <span className="text-[0.7rem] text-accent-cyan font-bold">EXCEL DATA GRID [A-H]</span>
                  </div>

                  <div className="overflow-x-auto w-full">
                    <table className="excel-grid-table w-full text-left text-xs font-mono border border-glass-border">
                      <thead>
                        <tr className="bg-black/10 dark:bg-white/10 text-text-primary border-b border-glass-border font-extrabold">
                          <th className="p-2.5 text-center w-8 border-r border-glass-border">#</th>
                          <th className="p-2.5 border-r border-glass-border">INVOICE NO [A]</th>
                          <th className="p-2.5 border-r border-glass-border">CUSTOMER NAME [B]</th>
                          <th className="p-2.5 border-r border-glass-border">DATE [C]</th>
                          <th className="p-2.5 border-r border-glass-border">PAYMENT [D]</th>
                          <th className="p-2.5 border-r border-glass-border">BRANCH [E]</th>
                          <th className="p-2.5 text-right border-r border-glass-border">TAXABLE (₹) [F]</th>
                          <th className="p-2.5 text-right border-r border-glass-border">GST (18%) [G]</th>
                          <th className="p-2.5 text-right">TOTAL INVOICE [H]</th>
                        </tr>
                      </thead>
                      <tbody>
                        {monthlySales.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="p-6 text-center text-text-muted">
                              No sales invoice records found for this period.
                            </td>
                          </tr>
                        ) : (
                          monthlySales.map((sale, idx) => (
                            <tr key={sale.id} className="border-b border-glass-border/40 hover:bg-black/5 dark:hover:bg-white/5">
                              <td className="p-2 text-center text-text-muted border-r border-glass-border/40">{idx + 1}</td>
                              <td className="p-2 font-bold text-accent-cyan border-r border-glass-border/40">{sale.invoiceNo}</td>
                              <td className="p-2 font-semibold text-text-primary border-r border-glass-border/40">{sale.customerName}</td>
                              <td className="p-2 text-text-secondary border-r border-glass-border/40">{sale.date}</td>
                              <td className="p-2 border-r border-glass-border/40">
                                <span className="px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/5 border border-glass-border text-[0.65rem] text-text-primary font-semibold">
                                  {sale.paymentMethod}
                                </span>
                              </td>
                              <td className="p-2 border-r border-glass-border/40">
                                <span className="px-1.5 py-0.5 rounded bg-accent-emerald/15 text-accent-emerald border border-accent-emerald/30 text-[0.65rem] font-bold">
                                  {sale.branch}
                                </span>
                              </td>
                              <td className="p-2 text-right text-text-secondary border-r border-glass-border/40">{formatCurrency(sale.subtotal)}</td>
                              <td className="p-2 text-right text-text-muted border-r border-glass-border/40">{formatCurrency(sale.tax)}</td>
                              <td className="p-2 text-right font-bold text-accent-emerald">{formatCurrency(sale.total)}</td>
                            </tr>
                          ))
                        )}
                        {monthlySales.length > 0 && (
                          <tr className="bg-accent-emerald/15 border-t-2 border-b-2 border-accent-emerald font-bold">
                            <td colSpan={6} className="p-2.5 text-right text-accent-emerald border-r border-glass-border uppercase text-[0.7rem]">
                              TOTAL SALES LEDGER (=SUM(H2:H{monthlySales.length + 1}))
                            </td>
                            <td className="p-2.5 text-right text-accent-emerald border-r border-glass-border">{formatCurrency(totalTaxable)}</td>
                            <td className="p-2.5 text-right text-accent-emerald border-r border-glass-border">{formatCurrency(totalTax)}</td>
                            <td className="p-2.5 text-right text-accent-emerald text-xs">{formatCurrency(grossRevenue)}</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SECTION 3: Product Category Breakdown */}
              {(showCategories || typeof window !== 'undefined') && (
                <div className={`flex flex-col gap-2 excel-section-block ${!showCategories ? 'print:flex hidden' : ''}`}>
                  <div className="flex justify-between items-center bg-black/5 dark:bg-white/5 border border-glass-border px-3.5 py-2 rounded-lg text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-accent-purple"></div>
                      <span className="font-extrabold text-text-primary uppercase tracking-wider">
                        3. PRODUCT CATEGORY REVENUE & VOLUME BREAKDOWN
                      </span>
                    </div>
                  </div>

                  <div className="overflow-x-auto w-full">
                    <table className="excel-grid-table w-full text-left text-xs font-mono border border-glass-border">
                      <thead>
                        <tr className="bg-black/10 dark:bg-white/10 text-text-primary border-b border-glass-border font-extrabold">
                          <th className="p-2.5 border-r border-glass-border">CATEGORY [A]</th>
                          <th className="p-2.5 text-right border-r border-glass-border">UNITS SOLD [B]</th>
                          <th className="p-2.5 text-right border-r border-glass-border">TOTAL REVENUE (₹) [C]</th>
                          <th className="p-2.5 text-right border-r border-glass-border">AVG UNIT PRICE (₹) [D]</th>
                          <th className="p-2.5 text-right border-r border-glass-border">COGS % [E]</th>
                          <th className="p-2.5 text-right">SHARE % [F]</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(['Boards', 'Laminates', 'Hardware', 'Adhesives'] as const).map(cat => {
                          const data = categorySales[cat] || { revenue: 0, units: 0 };
                          const avgPrice = data.units > 0 ? Math.round(data.revenue / data.units) : 0;
                          const share = grossRevenue > 0 ? ((data.revenue / grossRevenue) * 100).toFixed(1) : '0.0';

                          return (
                            <tr key={cat} className="border-b border-glass-border/40 hover:bg-black/5 dark:hover:bg-white/5">
                              <td className="p-2 font-bold text-text-primary border-r border-glass-border/40 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-accent-cyan"></span>
                                <span>{cat}</span>
                              </td>
                              <td className="p-2 text-right font-bold text-text-secondary border-r border-glass-border/40">{data.units} pcs</td>
                              <td className="p-2 text-right font-bold text-accent-cyan border-r border-glass-border/40">{formatCurrency(data.revenue)}</td>
                              <td className="p-2 text-right text-text-muted border-r border-glass-border/40">{formatCurrency(avgPrice)}</td>
                              <td className="p-2 text-right text-text-muted border-r border-glass-border/40">70.0%</td>
                              <td className="p-2 text-right font-bold text-accent-emerald">{share}%</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SECTION 4: Inward Procurement PO Ledger */}
              {(showProcurement || typeof window !== 'undefined') && (
                <div className={`flex flex-col gap-2 excel-section-block ${!showProcurement ? 'print:flex hidden' : ''}`}>
                  <div className="flex justify-between items-center bg-black/5 dark:bg-white/5 border border-glass-border px-3.5 py-2 rounded-lg text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-accent-purple"></div>
                      <span className="font-extrabold text-text-primary uppercase tracking-wider">
                        4. INWARD PROCUREMENT & SUPPLIER PO LEDGER ({monthlyPOs.length} ORDERS)
                      </span>
                    </div>
                  </div>

                  <div className="overflow-x-auto w-full">
                    <table className="excel-grid-table w-full text-left text-xs font-mono border border-glass-border">
                      <thead>
                        <tr className="bg-black/10 dark:bg-white/10 text-text-primary border-b border-glass-border font-extrabold">
                          <th className="p-2.5 text-center w-8 border-r border-glass-border">#</th>
                          <th className="p-2.5 border-r border-glass-border">PO NUMBER [A]</th>
                          <th className="p-2.5 border-r border-glass-border">SUPPLIER COMPANY [B]</th>
                          <th className="p-2.5 border-r border-glass-border">DATE RECEIVED [C]</th>
                          <th className="p-2.5 border-r border-glass-border">BRANCH [D]</th>
                          <th className="p-2.5 text-right border-r border-glass-border">LINE ITEMS [E]</th>
                          <th className="p-2.5 text-right border-r border-glass-border">TOTAL PIECES [F]</th>
                          <th className="p-2.5 text-right">ESTIMATED COST (₹) [G]</th>
                        </tr>
                      </thead>
                      <tbody>
                        {monthlyPOs.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="p-6 text-center text-text-muted">
                              No received purchase orders logged during this period.
                            </td>
                          </tr>
                        ) : (
                          monthlyPOs.map((po, idx) => {
                            const totalPcs = po.items.reduce((sum, item) => sum + item.quantity, 0);
                            const estPoCost = totalPcs * 1000;
                            return (
                              <tr key={po.id} className="border-b border-glass-border/40 hover:bg-black/5 dark:hover:bg-white/5">
                                <td className="p-2 text-center text-text-muted border-r border-glass-border/40">{idx + 1}</td>
                                <td className="p-2 font-bold text-accent-purple border-r border-glass-border/40">{po.poNo}</td>
                                <td className="p-2 font-semibold text-text-primary border-r border-glass-border/40">{po.supplierName}</td>
                                <td className="p-2 text-text-secondary border-r border-glass-border/40">{po.date}</td>
                                <td className="p-2 border-r border-glass-border/40">
                                  <span className="px-1.5 py-0.5 rounded bg-accent-emerald/15 text-accent-emerald border border-accent-emerald/30 text-[0.65rem] font-bold">
                                    {po.branch}
                                  </span>
                                </td>
                                <td className="p-2 text-right text-text-secondary border-r border-glass-border/40">{po.items.length} lines</td>
                                <td className="p-2 text-right font-bold text-text-primary border-r border-glass-border/40">{totalPcs} units</td>
                                <td className="p-2 text-right font-bold text-accent-purple">{formatCurrency(estPoCost)}</td>
                              </tr>
                            );
                          })
                        )}
                        {monthlyPOs.length > 0 && (
                          <tr className="bg-black/10 dark:bg-white/10 border-t-2 border-b-2 border-glass-border font-bold">
                            <td colSpan={7} className="p-2.5 text-right text-text-primary border-r border-glass-border uppercase text-[0.7rem]">
                              PROCUREMENT TOTAL EXPENSE
                            </td>
                            <td className="p-2.5 text-right text-accent-purple text-xs">{formatCurrency(purchaseExpenses)}</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SECTION 5: Damaged Stock Audit Ledger */}
              {(showDamage || typeof window !== 'undefined') && (
                <div className={`flex flex-col gap-2 excel-section-block ${!showDamage ? 'print:flex hidden' : ''}`}>
                  <div className="flex justify-between items-center bg-black/5 dark:bg-white/5 border border-glass-border px-3.5 py-2 rounded-lg text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-accent-rose"></div>
                      <span className="font-extrabold text-text-primary uppercase tracking-wider">
                        5. DAMAGED STOCK & SCRAPPED GOODS AUDIT LEDGER ({monthlyDamages.length} RECORDS)
                      </span>
                    </div>
                  </div>

                  <div className="overflow-x-auto w-full">
                    <table className="excel-grid-table w-full text-left text-xs font-mono border border-glass-border">
                      <thead>
                        <tr className="bg-black/10 dark:bg-white/10 text-text-primary border-b border-glass-border font-extrabold">
                          <th className="p-2.5 text-center w-8 border-r border-glass-border">#</th>
                          <th className="p-2.5 border-r border-glass-border">CODE [A]</th>
                          <th className="p-2.5 border-r border-glass-border">PRODUCT DESCRIPTION [B]</th>
                          <th className="p-2.5 border-r border-glass-border">DATE [C]</th>
                          <th className="p-2.5 border-r border-glass-border">BRANCH [D]</th>
                          <th className="p-2.5 text-right border-r border-glass-border">QTY [E]</th>
                          <th className="p-2.5 text-right border-r border-glass-border">UNIT COST (₹) [F]</th>
                          <th className="p-2.5 text-right border-r border-glass-border">LOSS (₹) [G]</th>
                          <th className="p-2.5">REASON / NOTES [H]</th>
                        </tr>
                      </thead>
                      <tbody>
                        {monthlyDamages.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="p-6 text-center text-text-muted">
                              No damaged items logged during this period.
                            </td>
                          </tr>
                        ) : (
                          monthlyDamages.map((d, idx) => {
                            const prod = products.find(p => p.code === d.productCode);
                            const unitPrice = prod ? prod.unitPrice : 850;
                            const totalLoss = d.quantity * unitPrice;
                            return (
                              <tr key={d.id} className="border-b border-glass-border/40 hover:bg-black/5 dark:hover:bg-white/5">
                                <td className="p-2 text-center text-text-muted border-r border-glass-border/40">{idx + 1}</td>
                                <td className="p-2 font-bold text-accent-rose border-r border-glass-border/40">{d.productCode}</td>
                                <td className="p-2 font-semibold text-text-primary border-r border-glass-border/40">{d.productName}</td>
                                <td className="p-2 text-text-secondary border-r border-glass-border/40">{d.date}</td>
                                <td className="p-2 border-r border-glass-border/40">
                                  <span className="px-1.5 py-0.5 rounded bg-accent-emerald/15 text-accent-emerald border border-accent-emerald/30 text-[0.65rem] font-bold">
                                    {d.branch}
                                  </span>
                                </td>
                                <td className="p-2 text-right font-bold text-accent-rose border-r border-glass-border/40">{d.quantity} units</td>
                                <td className="p-2 text-right text-text-muted border-r border-glass-border/40">{formatCurrency(unitPrice)}</td>
                                <td className="p-2 text-right font-bold text-accent-rose border-r border-glass-border/40">{formatCurrency(totalLoss)}</td>
                                <td className="p-2 text-text-muted text-[0.68rem]">{d.reason}</td>
                              </tr>
                            );
                          })
                        )}
                        {monthlyDamages.length > 0 && (
                          <tr className="bg-black/10 dark:bg-white/10 border-t-2 border-b-2 border-glass-border font-bold">
                            <td colSpan={7} className="p-2.5 text-right text-text-primary border-r border-glass-border uppercase text-[0.7rem]">
                              TOTAL SCRAPPED LOSS
                            </td>
                            <td className="p-2.5 text-right text-accent-rose text-xs border-r border-glass-border">{formatCurrency(damageLossValue)}</td>
                            <td></td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

            </div>
          )}

          {/* EXECUTIVE DASHBOARD VIEW MODE (Visual Cards) */}
          {viewMode === 'dashboard' && (
            <div className="flex flex-col gap-6 pt-2">
              
              {/* Financial Overview Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                
                {/* Revenue */}
                <div className="p-4 flex flex-col gap-1 glass-panel">
                  <div className="flex justify-between items-center text-text-muted">
                    <span className="text-xs font-bold uppercase tracking-wider">Gross Revenue</span>
                    <DollarSign size={16} className="text-accent-emerald" />
                  </div>
                  <span className="text-xl font-bold font-mono text-accent-emerald">{formatCurrency(grossRevenue)}</span>
                  <span className="text-[0.65rem] text-text-secondary">Invoiced sales billing</span>
                </div>

                {/* Supplier Expenses */}
                <div className="p-4 flex flex-col gap-1 glass-panel">
                  <div className="flex justify-between items-center text-text-muted">
                    <span className="text-xs font-bold uppercase tracking-wider">Inward Procurement</span>
                    <ShoppingCart size={16} className="text-accent-purple" />
                  </div>
                  <span className="text-xl font-bold font-mono text-accent-purple">{formatCurrency(purchaseExpenses)}</span>
                  <span className="text-[0.65rem] text-text-secondary">Vendor PO orders</span>
                </div>

                {/* Damages loss */}
                <div className="p-4 flex flex-col gap-1 glass-panel">
                  <div className="flex justify-between items-center text-text-muted">
                    <span className="text-xs font-bold uppercase tracking-wider">Damage Write-Off</span>
                    <AlertTriangle size={16} className="text-accent-rose" />
                  </div>
                  <span className="text-xl font-bold font-mono text-accent-rose">{formatCurrency(damageLossValue)}</span>
                  <span className="text-[0.65rem] text-text-secondary">Scrapped stock value</span>
                </div>

                {/* Net Margin profit */}
                <div className="p-4 flex flex-col gap-1 glass-panel bg-accent-emerald/10 border border-accent-emerald/30">
                  <div className="flex justify-between items-center text-accent-emerald">
                    <span className="text-xs font-bold uppercase tracking-wider">Net Margin Profit</span>
                    <TrendingUp size={16} />
                  </div>
                  <span className="text-xl font-bold font-mono text-accent-emerald">{formatCurrency(netProfit)}</span>
                  <span className="text-[0.65rem] text-accent-emerald font-bold">{profitMarginPercent}% Operating Margin</span>
                </div>

              </div>

              {/* Visual Analytics Graphs */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Weekly Sales Chart */}
                <div className="p-5 flex flex-col gap-4 glass-panel">
                  <h3 className="text-xs font-bold text-text-primary uppercase tracking-wide border-b border-glass-border pb-2 flex items-center justify-between">
                    <span>Weekly Revenue Distribution</span>
                    <span className="text-[0.68rem] text-accent-cyan font-mono">{getMonthNameLabel()}</span>
                  </h3>

                  <div className="flex flex-col gap-3">
                    {weeklyRevenue.map((val, idx) => {
                      const percent = Math.min(100, Math.round((val / maxWeeklyRevenue) * 100));
                      return (
                        <div key={idx} className="flex flex-col gap-1">
                          <div className="flex justify-between text-xs font-medium">
                            <span className="text-text-secondary font-mono">Week {idx + 1} (Days {idx * 7 + 1} - {(idx + 1) * 7})</span>
                            <span className="text-text-primary font-bold font-mono">{formatCurrency(val)}</span>
                          </div>
                          <div className="h-2.5 bg-black/10 dark:bg-white/5 rounded-full overflow-hidden border border-glass-border">
                            <div 
                              className="h-full bg-accent-emerald rounded-full transition-all duration-1000"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Product Category sales */}
                <div className="p-5 flex flex-col gap-4 glass-panel">
                  <h3 className="text-xs font-bold text-text-primary uppercase tracking-wide border-b border-glass-border pb-2 flex items-center justify-between">
                    <span>Sales Revenue by Product Category</span>
                    <span className="text-[0.68rem] text-accent-purple font-mono">4 Product Lines</span>
                  </h3>

                  <div className="flex flex-col gap-3">
                    {(['Boards', 'Laminates', 'Hardware', 'Adhesives'] as const).map(cat => {
                      const data = categorySales[cat] || { revenue: 0, units: 0 };
                      const percent = Math.min(100, Math.round((data.revenue / maxCategorySales) * 100));

                      return (
                        <div key={cat} className="flex flex-col gap-1">
                          <div className="flex justify-between text-xs font-medium">
                            <span className="text-text-secondary font-bold">{cat} ({data.units} pcs)</span>
                            <span className="text-text-primary font-bold font-mono">{formatCurrency(data.revenue)}</span>
                          </div>
                          <div className="h-2.5 bg-black/10 dark:bg-white/5 rounded-full overflow-hidden border border-glass-border">
                            <div 
                              className="h-full bg-accent-purple rounded-full transition-all duration-1000"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* Authorization Footer (Excel Sign-off block) */}
          <div className="pt-3 border-t border-glass-border/60 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 font-mono text-[0.7rem] print-avoid-break">
            <div className="flex flex-col gap-0.5">
              <span className="font-bold text-text-primary uppercase">Prepared & Verified By:</span>
              <span className="text-slate-600 dark:text-text-muted">Godown Accounts Department</span>
              <span className="text-[0.6rem] text-text-muted">Digital Signature Verified • System Generated Excel Sheet</span>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-0.5">
              <span className="font-bold text-text-primary uppercase">Approved By (Super Admin):</span>
              <div className="w-40 border-b border-glass-border my-1"></div>
              <span className="text-text-secondary font-bold">Godown Management Board</span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
