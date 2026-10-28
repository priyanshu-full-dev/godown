'use client';

import React, { useState } from 'react';
import { 
  Search, 
  Eye, 
  DollarSign, 
  ShieldCheck, 
  Receipt,
  Printer,
  X,
  CreditCard,
  ArrowUpDown,
  Calendar,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Filter,
  Check,
  Building2,
  Sparkles,
  FileText
} from 'lucide-react';
import { Sale, Product, formatCurrency } from '../../lib/data';
import GSTInvoice from '../billing/GSTInvoice';

interface SalesViewProps {
  sales: Sale[];
  products: Product[];
}

export default function SalesView({ sales, products }: SalesViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [showA4ReportModal, setShowA4ReportModal] = useState(false);
  const [sortAscending, setSortAscending] = useState(false); // default: newest first
  const [preset, setPreset] = useState<'all' | 'today' | 'week' | 'month' | 'lastMonth' | 'custom'>('all');

  // Quick Preset Handlers
  const handleApplyPreset = (type: 'all' | 'today' | 'week' | 'month' | 'lastMonth' | 'custom') => {
    setPreset(type);
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    if (type === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (type === 'today') {
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (type === 'week') {
      const pastWeek = new Date();
      pastWeek.setDate(today.getDate() - 7);
      setStartDate(pastWeek.toISOString().split('T')[0]);
      setEndDate(todayStr);
    } else if (type === 'month') {
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      setStartDate(`${year}-${month}-01`);
      setEndDate(todayStr);
    } else if (type === 'lastMonth') {
      const lastMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const year = lastMonthDate.getFullYear();
      const month = String(lastMonthDate.getMonth() + 1).padStart(2, '0');
      const lastDay = new Date(year, lastMonthDate.getMonth() + 1, 0).getDate();
      setStartDate(`${year}-${month}-01`);
      setEndDate(`${year}-${month}-${String(lastDay).padStart(2, '0')}`);
    }
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setPaymentFilter('All');
    setStartDate('');
    setEndDate('');
    setPreset('all');
  };

  // Filter Sales by search, payment method, and date range [startDate, endDate]
  const filteredSales = sales.filter(s => {
    const matchesSearch = 
      s.customerName.toLowerCase().includes(searchTerm.toLowerCase()) || 
      s.invoiceNo.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesPayment = paymentFilter === 'All' || s.paymentMethod === paymentFilter;

    let matchesDate = true;
    if (startDate) {
      matchesDate = matchesDate && s.date >= startDate;
    }
    if (endDate) {
      matchesDate = matchesDate && s.date <= endDate;
    }

    return matchesSearch && matchesPayment && matchesDate;
  });

  // Sort Sales (default descending by date / invoice number)
  const sortedSales = [...filteredSales].sort((a, b) => {
    return sortAscending 
      ? a.invoiceNo.localeCompare(b.invoiceNo) 
      : b.invoiceNo.localeCompare(a.invoiceNo);
  });

  // Dynamic Metrics based on filtered sales
  const totalRevenue = filteredSales.reduce((sum, s) => sum + s.subtotal, 0);
  const totalTax = filteredSales.reduce((sum, s) => sum + s.tax, 0);
  const totalGrand = filteredSales.reduce((sum, s) => sum + s.total, 0);
  const totalInvoices = filteredSales.length;

  const getItemsSummaryText = (items: Sale['items']) => {
    if (items.length === 0) return 'No items';
    if (items.length === 1) return items[0].name;
    return `${items[0].name} + ${items.length - 1} other items`;
  };

  const handlePrint = () => {
    window.print();
  };

  // Download Sales Report CSV file for raw data analysis
  const handleDownloadSalesReportCSV = () => {
    const dateRangeLabel = startDate && endDate 
      ? `${startDate}_to_${endDate}`
      : startDate 
      ? `from_${startDate}` 
      : endDate 
      ? `until_${endDate}` 
      : `All_Time`;

    let csvContent = "data:text/csv;charset=utf-8,";

    // Header Metadata
    csvContent += "GODOWN MATERIALS & HARDWARE HUB (P) LTD\n";
    csvContent += `SALES HISTORY REPORT (${dateRangeLabel.replace(/_/g, ' ')})\n`;
    csvContent += `Generated Date: ${new Date().toLocaleDateString('en-IN')}\n`;
    csvContent += `Total Invoices: ${totalInvoices}, Total Net Sales: INR ${totalRevenue}, Total GST (18%): INR ${totalTax}, Total Billing: INR ${totalGrand}\n\n`;

    // CSV Columns
    csvContent += "Invoice No,Customer Name,Billing Date,Branch,Payment Method,Purchased Items,Subtotal Taxable (INR),GST Tax 18% (INR),Total Invoice Amount (INR)\n";

    // Rows
    filteredSales.forEach(s => {
      const itemsListStr = s.items.map(i => `${i.quantity}x ${i.name}`).join('; ');
      csvContent += `"${s.invoiceNo}","${s.customerName}","${s.date}","${s.branch}","${s.paymentMethod}","${itemsListStr}",${s.subtotal},${s.tax},${s.total}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Godown_Sales_Report_${dateRangeLabel}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Download Standalone Formatted A4 HTML Document (Matching exact 1:1 preview)
  const handleDownloadA4ReportHTML = () => {
    const dateRangeLabel = startDate && endDate 
      ? `${startDate}_to_${endDate}`
      : startDate 
      ? `from_${startDate}` 
      : endDate 
      ? `until_${endDate}` 
      : `All_Time`;

    const displayRange = getDateDisplayRangeLabel();

    const tableRowsHtml = sortedSales.length === 0
      ? `<tr><td colSpan="9" style="padding:24px; text-align:center; color:#64748b;">No sales records found.</td></tr>`
      : sortedSales.map((sale, idx) => `
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding:8px; text-align:center; color:#64748b; border-right:1px solid #e2e8f0;">${idx + 1}</td>
          <td style="padding:8px; font-weight:bold; color:#0f172a; border-right:1px solid #e2e8f0;">${sale.invoiceNo}</td>
          <td style="padding:8px; font-weight:500; color:#1e293b; border-right:1px solid #e2e8f0;">${sale.customerName}</td>
          <td style="padding:8px; color:#475569; border-right:1px solid #e2e8f0;">${sale.date}</td>
          <td style="padding:8px; font-weight:bold; color:#0f172a; border-right:1px solid #e2e8f0;">${sale.branch}</td>
          <td style="padding:8px; color:#475569; border-right:1px solid #e2e8f0;">${sale.paymentMethod}</td>
          <td style="padding:8px; text-align:right; color:#334155; border-right:1px solid #e2e8f0;">${formatCurrency(sale.subtotal)}</td>
          <td style="padding:8px; text-align:right; color:#64748b; border-right:1px solid #e2e8f0;">${formatCurrency(sale.tax)}</td>
          <td style="padding:8px; text-align:right; font-weight:bold; color:#0f172a;">${formatCurrency(sale.total)}</td>
        </tr>
      `).join('');

    const htmlDocument = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Godown Sales Report - ${dateRangeLabel}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    body { font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f8fafc; margin: 0; padding: 20px; color: #0f172a; }
    .a4-sheet { max-width: 800px; margin: 0 auto; background: #ffffff; padding: 32px; border: 1px solid #cbd5e1; box-shadow: 0 10px 25px rgba(0,0,0,0.1); border-radius: 8px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 20px; }
    .logo-title { display: flex; align-items: center; gap: 12px; }
    .logo-box { width: 48px; height: 48px; background: #0f172a; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: #34d399; font-weight: bold; font-size: 20px; }
    .company-name { font-size: 16px; font-weight: 800; text-transform: uppercase; color: #0f172a; margin: 0; }
    .subtitle { font-size: 11px; color: #475569; margin: 2px 0 4px 0; }
    .address { font-size: 10px; color: #64748b; font-family: monospace; }
    .meta-box { text-align: right; font-family: monospace; font-size: 11px; }
    .meta-title { font-weight: 800; color: #0f172a; font-size: 12px; }
    .params-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; background: #f1f5f9; padding: 12px; border-radius: 8px; border: 1px solid #cbd5e1; margin-bottom: 20px; font-family: monospace; font-size: 11px; }
    .param-label { text-transform: uppercase; color: #64748b; font-size: 9px; font-weight: bold; }
    .param-val { font-weight: bold; color: #0f172a; }
    .table-title { font-size: 11px; font-weight: bold; text-transform: uppercase; margin-bottom: 8px; display: flex; justify-content: space-between; }
    table { width: 100%; border-collapse: collapse; font-family: monospace; font-size: 11px; border: 1px solid #94a3b8; }
    th { background: #e2e8f0; color: #0f172a; padding: 8px; font-weight: bold; text-transform: uppercase; font-size: 10px; border-right: 1px solid #cbd5e1; text-align: left; }
    td { padding: 8px; border-bottom: 1px solid #e2e8f0; }
    .total-row { background: #f1f5f9; font-weight: bold; border-top: 2px solid #0f172a; border-bottom: 2px solid #0f172a; }
    .footer { margin-top: 30px; border-top: 1px solid #cbd5e1; pt: 16px; display: flex; justify-content: space-between; align-items: flex-end; font-family: monospace; font-size: 10px; }
    @media print {
      body { background: white; padding: 0; }
      .a4-sheet { border: none; box-shadow: none; max-width: 100%; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="a4-sheet">
    <div class="header">
      <div class="logo-title">
        <div class="logo-box">G</div>
        <div>
          <h1 class="company-name">GODOWN MATERIALS & HARDWARE HUB (P) LTD</h1>
          <div class="subtitle">Interior Design & Wholesale Raw Material Distribution</div>
          <div class="address">Katras Road, Beside Matkuria Home, Matkuria, Dhanbad, Jharkhand - 826001</div>
        </div>
      </div>
      <div class="meta-box">
        <div class="meta-title">A4 SALES AUDIT STATEMENT</div>
        <div>GSTIN: 20BDNPS5835A1ZQ</div>
        <div>Tel: +91 98351 23456</div>
        <div>Date: ${new Date().toLocaleDateString('en-IN')}</div>
      </div>
    </div>

    <div class="params-grid">
      <div>
        <div class="param-label">Report Period</div>
        <div class="param-val">${displayRange}</div>
      </div>
      <div>
        <div class="param-label">Total Invoices</div>
        <div class="param-val">${totalInvoices} Invoices Billed</div>
      </div>
      <div>
        <div class="param-label">GST Collected (18%)</div>
        <div class="param-val">${formatCurrency(totalTax)}</div>
      </div>
      <div>
        <div class="param-label">Grand Revenue</div>
        <div class="param-val" style="color:#047857">${formatCurrency(totalGrand)}</div>
      </div>
    </div>

    <div class="table-title">
      <span>Itemized Sales Transactions Ledger</span>
      <span>Currency: INR (₹)</span>
    </div>

    <table>
      <thead>
        <tr>
          <th style="text-align:center; width:30px;">#</th>
          <th>INVOICE NO</th>
          <th>CUSTOMER NAME</th>
          <th>DATE</th>
          <th>BRANCH</th>
          <th>PAYMENT</th>
          <th style="text-align:right;">SUBTOTAL (₹)</th>
          <th style="text-align:right;">GST (18%)</th>
          <th style="text-align:right;">TOTAL AMOUNT (₹)</th>
        </tr>
      </thead>
      <tbody>
        ${tableRowsHtml}
        ${sortedSales.length > 0 ? `
          <tr class="total-row">
            <td colSpan="6" style="text-align:right; font-weight:bold; padding:10px;">GRAND TOTAL AUDIT SUM</td>
            <td style="text-align:right; padding:10px;">${formatCurrency(totalRevenue)}</td>
            <td style="text-align:right; padding:10px;">${formatCurrency(totalTax)}</td>
            <td style="text-align:right; padding:10px; color:#047857; text-decoration:underline;">${formatCurrency(totalGrand)}</td>
          </tr>
        ` : ''}
      </tbody>
    </table>

    <div class="footer">
      <div>
        <div style="font-weight:bold; text-transform:uppercase;">Prepared & Checked By:</div>
        <div style="color:#64748b;">Godown Billing & Accounts Desk</div>
        <div style="color:#94a3b8; font-size:9px;">System Verified Electronic Audit Statement</div>
      </div>
      <div style="text-align:right;">
        <div style="font-weight:bold; text-transform:uppercase;">Authorised Signatory:</div>
        <div style="width:140px; border-bottom:1px solid #0f172a; margin:8px 0 4px auto;"></div>
        <div style="font-weight:bold; color:#334155;">Godown Management</div>
      </div>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlDocument], { type: 'text/html;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Godown_A4_Sales_Report_${dateRangeLabel}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getDateDisplayRangeLabel = () => {
    if (startDate && endDate) return `${startDate} to ${endDate}`;
    if (startDate) return `From ${startDate}`;
    if (endDate) return `Until ${endDate}`;
    return 'All Time';
  };

  return (
    <div className="flex flex-col gap-6 animate-[fadeIn_0.4s_ease-out] w-full">
      {/* Top Banner Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-6 p-6 mb-2 glass-panel no-print">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-white/5 border border-glass-border text-accent-cyan shadow-[0_0_15px_rgba(6,182,212,0.15)]">
            <DollarSign size={24} />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Filtered Sales (Pre-Tax)</span>
            <span className="text-xl font-bold font-mono text-text-primary">{formatCurrency(totalRevenue)}</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-white/5 border border-glass-border text-accent-purple shadow-[0_0_15px_rgba(168,85,247,0.15)]">
            <ShieldCheck size={24} />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">GST Collected (18%)</span>
            <span className="text-xl font-bold font-mono text-text-primary">{formatCurrency(totalTax)}</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-white/5 border border-glass-border text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.15)]">
            <Receipt size={24} />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Invoices Filtered</span>
            <span className="text-xl font-bold font-mono text-text-primary">{totalInvoices} Invoices</span>
          </div>
        </div>
      </section>

      {/* Date Filter & Report Download Control Bar */}
      <section className="p-5 glass-panel flex flex-col gap-4 border-l-4 border-l-emerald-500 bg-emerald-500/2 no-print">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          
          {/* Header & Date Range Selection */}
          <div className="flex flex-col gap-2 w-full lg:w-auto">
            <div className="flex items-center gap-2">
              <Calendar size={18} className="text-emerald-400" />
              <span className="text-sm font-bold text-text-primary uppercase tracking-wide">
                Filter Sales History By Date
              </span>
            </div>
            
            {/* Date Pickers */}
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center bg-black/40 border border-glass-border rounded-lg px-3 py-1.5 gap-2">
                <span className="text-text-muted font-mono">From:</span>
                <input 
                  type="date" 
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setPreset('custom');
                  }}
                  className="bg-transparent border-none text-text-primary font-mono text-xs outline-none cursor-pointer"
                  style={{ colorScheme: 'dark' }}
                />
              </div>

              <div className="flex items-center bg-black/40 border border-glass-border rounded-lg px-3 py-1.5 gap-2">
                <span className="text-text-muted font-mono">To:</span>
                <input 
                  type="date" 
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setPreset('custom');
                  }}
                  className="bg-transparent border-none text-text-primary font-mono text-xs outline-none cursor-pointer"
                  style={{ colorScheme: 'dark' }}
                />
              </div>

              {(startDate || endDate || searchTerm || paymentFilter !== 'All') && (
                <button
                  onClick={handleResetFilters}
                  className="px-2.5 py-1.5 rounded-lg text-[0.72rem] font-semibold bg-white/5 hover:bg-white/10 text-text-secondary border border-glass-border flex items-center gap-1 cursor-pointer transition-all"
                  title="Clear all filters"
                >
                  <RotateCcw size={12} />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Date Presets & Download Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-start lg:justify-end">
            
            {/* Presets buttons */}
            <div className="flex items-center bg-black/30 border border-glass-border p-1 rounded-xl gap-1 text-xs">
              {[
                { id: 'all', label: 'All Time' },
                { id: 'today', label: 'Today' },
                { id: 'week', label: 'This Week' },
                { id: 'month', label: 'This Month' },
                { id: 'lastMonth', label: 'Last Month' },
              ].map(p => (
                <button
                  key={p.id}
                  onClick={() => handleApplyPreset(p.id as any)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                    preset === p.id 
                      ? 'bg-emerald-500 text-slate-950 font-bold shadow-md' 
                      : 'text-text-muted hover:text-text-primary'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* A4 Size Print / PDF Report Button */}
            <button
              onClick={() => setShowA4ReportModal(true)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 flex items-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
            >
              <FileText size={16} />
              <span>A4 Sales Report (Print / PDF)</span>
            </button>

            {/* Download Formatted HTML/PDF Report */}
            <button
              onClick={handleDownloadA4ReportHTML}
              className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
              title="Download exact 1:1 styled A4 document"
            >
              <Download size={15} />
              <span className="hidden sm:inline">Download A4 Report</span>
            </button>

          </div>
        </div>

        {/* Date Filter Status Badge */}
        {(startDate || endDate) && (
          <div className="flex items-center gap-2 pt-2 border-t border-glass-border/40 text-xs font-mono text-emerald-400">
            <Check size={14} />
            <span>
              Active Filter: Sales recorded from{' '}
              <strong className="text-white">{startDate || 'Beginning'}</strong> to{' '}
              <strong className="text-white">{endDate || 'Present'}</strong> ({totalInvoices} invoices found, Grand Total: {formatCurrency(totalGrand)})
            </span>
          </div>
        )}
      </section>

      {/* Filter & Search Panel */}
      <section className="flex justify-between items-center gap-4 p-4 lg:px-6 glass-panel flex-wrap no-print">
        <div className="flex gap-4 flex-wrap flex-1">
          <div className="flex items-center bg-black/25 border border-glass-border rounded-lg px-3 py-2 gap-2 min-w-[240px]">
            <Search size={16} className="text-text-muted" />
            <input 
              type="text" 
              placeholder="Search by client name or invoice no..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="border-none bg-transparent text-sm w-full text-text-primary outline-none"
            />
          </div>

          <div className="flex items-center bg-black/25 border border-glass-border rounded-lg px-3 py-2 gap-2">
            <CreditCard size={14} className="text-text-muted" />
            <select 
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="border-none bg-transparent text-sm w-full text-text-primary outline-none cursor-pointer"
            >
              <option value="All" className="bg-bg-secondary text-text-primary">All Payment Methods</option>
              <option value="UPI" className="bg-bg-secondary text-text-primary">UPI</option>
              <option value="Cash" className="bg-bg-secondary text-text-primary">Cash</option>
              <option value="Card" className="bg-bg-secondary text-text-primary">Card</option>
              <option value="NetBanking" className="bg-bg-secondary text-text-primary">NetBanking</option>
            </select>
          </div>
        </div>

        <button 
          onClick={() => setSortAscending(!sortAscending)}
          className="glass-button text-xs py-2 px-4"
        >
          <ArrowUpDown size={14} />
          <span>Sort: {sortAscending ? 'Oldest First' : 'Newest First'}</span>
        </button>
      </section>

      {/* Sales Ledger Table (On-Screen View) */}
      <section className="glass-panel p-2 no-print">
        <div className="overflow-x-auto w-full">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Invoice No</th>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Client Name</th>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Billing Date</th>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Purchased Items</th>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Grand Total (Inc. GST)</th>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Payment Mode</th>
                <th style={{ textAlign: 'center' }} className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Details</th>
              </tr>
            </thead>
            <tbody>
              {sortedSales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-text-muted text-sm">
                    No sales invoices found matching date range and search filters.
                  </td>
                </tr>
              ) : (
                sortedSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-white/1.5">
                    <td className="p-4 text-sm border-b border-white/3 text-text-primary font-semibold font-mono">{sale.invoiceNo}</td>
                    <td className="p-4 text-sm border-b border-white/3 text-text-primary font-medium">{sale.customerName}</td>
                    <td className="p-4 text-sm border-b border-white/3 text-text-secondary">{sale.date}</td>
                    <td className="p-4 text-sm border-b border-white/3 text-text-secondary">
                      <div className="text-xs text-text-muted max-w-[250px] overflow-hidden text-ellipsis whitespace-nowrap" title={sale.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}>
                        {getItemsSummaryText(sale.items)}
                      </div>
                    </td>
                    <td className="p-4 text-sm border-b border-white/3 text-text-secondary">
                      <span className="font-bold text-accent-cyan">{formatCurrency(sale.total)}</span>
                    </td>
                    <td className="p-4 text-sm border-b border-white/3 text-text-secondary">
                      <span className="bg-white/5 border border-glass-border px-2 py-0.5 rounded text-xs font-semibold">{sale.paymentMethod}</span>
                    </td>
                    <td style={{ textAlign: 'center' }} className="p-4 text-sm border-b border-white/3 text-text-secondary align-middle">
                      <button 
                        onClick={() => setSelectedSale(sale)}
                        className="glass-button p-2 rounded-full inline-flex"
                        aria-label="View Invoice details"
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
      </section>

      {/* MODAL 1: Individual GST Invoice Preview Modal */}
      {selectedSale && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[1000] flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white animate-[fadeIn_0.25s_ease-out]">
          <div className="w-full max-w-[840px] bg-white text-slate-800 rounded-xl shadow-2xl overflow-hidden print:shadow-none print:rounded-none animate-[scaleUp_0.3s_cubic-bezier(0.34,1.56,0.64,1)]">
            <div className="bg-[#0f172a] text-white p-4 flex justify-between items-center print:hidden">
              <div className="flex flex-col">
                <span className="text-sm font-extrabold tracking-wider text-accent-cyan">GST TAX INVOICE PREVIEW</span>
                <span className="text-[0.65rem] text-slate-400">Invoice: {selectedSale.invoiceNo}</span>
              </div>
              <button 
                onClick={() => setSelectedSale(null)}
                className="text-slate-400 hover:text-white p-1"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[70vh] flex justify-center bg-slate-100 print:p-0 print:bg-white print:max-h-none print:overflow-visible">
              <GSTInvoice sale={selectedSale} products={products} />
            </div>

            <div className="flex justify-end gap-3 p-4 bg-slate-50 border-t border-slate-200 print:hidden">
              <button 
                onClick={handlePrint}
                className="border border-slate-300 text-slate-600 py-2 px-4 rounded-md font-semibold text-xs sm:text-sm transition-all hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer"
              >
                <Printer size={16} />
                Print Invoice
              </button>
              <button 
                onClick={() => setSelectedSale(null)}
                className="bg-[#0f172a] text-white py-2 px-4 rounded-md font-semibold text-xs sm:text-sm transition-all hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
              >
                <X size={16} />
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: A4 SIZE SALES REPORT MODAL SHEET (PERFECT A4 DIMENSIONS & PDF PRINTING) */}
      {showA4ReportModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[1000] flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white animate-[fadeIn_0.25s_ease-out]">
          
          {/* Dynamic Print CSS for A4 Sales Report with exact color retention */}
          <style>{`
            @media print {
              @page {
                size: A4 portrait;
                margin: 10mm;
              }
              * {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
                color-adjust: exact !important;
              }
              aside, header, nav, .no-print, button, select {
                display: none !important;
              }
              body, html, main {
                background: white !important;
                color: black !important;
                margin: 0 !important;
                padding: 0 !important;
                overflow: visible !important;
              }
              #a4-sales-report-sheet {
                border: none !important;
                box-shadow: none !important;
                width: 100% !important;
                max-width: 100% !important;
                padding: 0 !important;
                margin: 0 !important;
                background: white !important;
                color: black !important;
              }
              .a4-table {
                border: 1px solid #000000 !important;
                border-collapse: collapse !important;
                width: 100% !important;
              }
              .a4-table th {
                background-color: #f1f5f9 !important;
                color: #0f172a !important;
                border: 1px solid #334155 !important;
                padding: 6px 8px !important;
                font-size: 10px !important;
                font-weight: bold !important;
              }
              .a4-table td {
                border: 1px solid #cbd5e1 !important;
                padding: 6px 8px !important;
                font-size: 10px !important;
              }
            }
          `}</style>

          <div className="w-full max-w-[900px] bg-slate-900 text-text-primary rounded-xl shadow-2xl overflow-hidden print:bg-white print:text-black print:shadow-none print:rounded-none print:w-full print:max-w-none">
            
            {/* Modal Header Controls */}
            <div className="bg-[#0c0c18] border-b border-glass-border p-4 flex justify-between items-center print:hidden">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <FileText size={20} />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-extrabold text-white uppercase tracking-wide">A4 Sales Audit Report Sheet</span>
                  <span className="text-xs text-text-muted">Exact 1:1 preview for A4 print, PDF, & Styled Download</span>
                </div>
              </div>
              <button 
                onClick={() => setShowA4ReportModal(false)}
                className="text-text-muted hover:text-white p-1 rounded-lg hover:bg-white/10"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            {/* A4 Printable Sheet Area (Exact A4 Ratio Preview) */}
            <div className="p-6 overflow-y-auto max-h-[75vh] flex justify-center bg-slate-950/80 print:p-0 print:max-h-none print:bg-white">
              
              {/* Actual A4 Sheet Card Container */}
              <div 
                id="a4-sales-report-sheet"
                className="w-full max-w-[800px] bg-white text-slate-900 p-8 shadow-xl font-sans text-xs flex flex-col gap-5 border border-slate-300 print:border-none print:p-0 print:shadow-none print:w-full print:max-w-none"
              >
                {/* 1. Header: Logo & Company Address */}
                <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-900 flex items-center justify-center text-emerald-400 shrink-0 shadow-md">
                      <Building2 size={24} />
                    </div>
                    <div className="flex flex-col">
                      <h1 className="text-base font-extrabold tracking-wide text-slate-900 uppercase">
                        GODOWN MATERIALS & HARDWARE HUB (P) LTD
                      </h1>
                      <p className="text-[0.7rem] text-slate-600 font-medium">
                        Interior Design & Wholesale Raw Material Distribution
                      </p>
                      <span className="text-[0.65rem] text-slate-500 font-mono mt-0.5">
                        Katras Road, Beside Matkuria Home, Matkuria, Dhanbad, Jharkhand - 826001
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-0.5 text-right font-mono text-[0.68rem]">
                    <span className="font-extrabold text-slate-900 uppercase">A4 SALES AUDIT STATEMENT</span>
                    <span className="text-slate-600">GSTIN: 20BDNPS5835A1ZQ</span>
                    <span className="text-slate-600">Tel: +91 98351 23456</span>
                    <span className="text-slate-600">Date: {new Date().toLocaleDateString('en-IN')}</span>
                  </div>
                </div>

                {/* 2. Report Parameters & Filter Metadata */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-100 p-3 rounded-lg border border-slate-300 font-mono text-[0.7rem]">
                  <div className="flex flex-col">
                    <span className="text-slate-500 uppercase font-bold text-[0.62rem]">Report Period</span>
                    <span className="font-bold text-slate-900">{getDateDisplayRangeLabel()}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-slate-500 uppercase font-bold text-[0.62rem]">Total Invoices</span>
                    <span className="font-bold text-slate-900">{totalInvoices} Invoices Billed</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-slate-500 uppercase font-bold text-[0.62rem]">GST Collected (18%)</span>
                    <span className="font-bold text-slate-900">{formatCurrency(totalTax)}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-slate-500 uppercase font-bold text-[0.62rem]">Grand Revenue</span>
                    <span className="font-bold text-emerald-700">{formatCurrency(totalGrand)}</span>
                  </div>
                </div>

                {/* 3. Itemized Sales Table */}
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900 uppercase text-[0.7rem]">Itemized Sales Transactions Ledger</span>
                    <span className="text-[0.65rem] text-slate-500 font-mono">Currency: INR (₹)</span>
                  </div>

                  <table className="a4-table w-full text-left font-mono text-[0.68rem] border-collapse">
                    <thead>
                      <tr className="bg-slate-200 text-slate-900 border-b border-slate-400 font-bold">
                        <th className="p-2 text-center w-8 border-r border-slate-300">#</th>
                        <th className="p-2 border-r border-slate-300">INVOICE NO</th>
                        <th className="p-2 border-r border-slate-300">CUSTOMER NAME</th>
                        <th className="p-2 border-r border-slate-300">DATE</th>
                        <th className="p-2 border-r border-slate-300">BRANCH</th>
                        <th className="p-2 border-r border-slate-300">PAYMENT</th>
                        <th className="p-2 text-right border-r border-slate-300">SUBTOTAL (₹)</th>
                        <th className="p-2 text-right border-r border-slate-300">GST (18%)</th>
                        <th className="p-2 text-right">TOTAL AMOUNT (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedSales.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="p-6 text-center text-slate-500">
                            No sales records found matching the selected parameters.
                          </td>
                        </tr>
                      ) : (
                        sortedSales.map((sale, idx) => (
                          <tr key={sale.id} className="border-b border-slate-200 hover:bg-slate-50">
                            <td className="p-2 text-center text-slate-500 border-r border-slate-200">{idx + 1}</td>
                            <td className="p-2 font-bold text-slate-900 border-r border-slate-200">{sale.invoiceNo}</td>
                            <td className="p-2 font-medium text-slate-800 border-r border-slate-200">{sale.customerName}</td>
                            <td className="p-2 text-slate-600 border-r border-slate-200">{sale.date}</td>
                            <td className="p-2 text-slate-700 border-r border-slate-200 font-bold">{sale.branch}</td>
                            <td className="p-2 text-slate-600 border-r border-slate-200">{sale.paymentMethod}</td>
                            <td className="p-2 text-right text-slate-700 border-r border-slate-200">{formatCurrency(sale.subtotal)}</td>
                            <td className="p-2 text-right text-slate-600 border-r border-slate-200">{formatCurrency(sale.tax)}</td>
                            <td className="p-2 text-right font-bold text-slate-900">{formatCurrency(sale.total)}</td>
                          </tr>
                        ))
                      )}
                      {sortedSales.length > 0 && (
                        <tr className="bg-slate-100 border-t-2 border-b-2 border-slate-900 font-bold">
                          <td colSpan={6} className="p-2.5 text-right text-slate-900 border-r border-slate-300 uppercase text-[0.68rem]">
                            GRAND TOTAL AUDIT SUM
                          </td>
                          <td className="p-2.5 text-right text-slate-900 border-r border-slate-300">{formatCurrency(totalRevenue)}</td>
                          <td className="p-2.5 text-right text-slate-900 border-r border-slate-300">{formatCurrency(totalTax)}</td>
                          <td className="p-2.5 text-right text-emerald-800 text-xs underline underline-offset-2">{formatCurrency(totalGrand)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* 4. Sign-off Authorization Footer */}
                <div className="pt-6 mt-4 border-t border-slate-300 flex justify-between items-end text-[0.65rem] font-mono">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-bold text-slate-900 uppercase">Prepared & Checked By:</span>
                    <span className="text-slate-600">Godown Billing & Accounts Desk</span>
                    <span className="text-slate-400">System Verified Electronic Audit Statement</span>
                  </div>

                  <div className="flex flex-col items-end gap-0.5">
                    <span className="font-bold text-slate-900 uppercase">Authorised Signatory:</span>
                    <div className="w-36 border-b border-slate-800 my-1"></div>
                    <span className="text-slate-700 font-bold">Godown Management</span>
                  </div>
                </div>

              </div>

            </div>

            {/* Action Control Buttons in Modal Footer */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-3 p-4 bg-slate-950 border-t border-glass-border print:hidden">
              <div className="flex items-center gap-2">
                <button 
                  onClick={handleDownloadA4ReportHTML}
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center gap-1.5 cursor-pointer shadow-lg active:scale-95 transition-all"
                >
                  <Download size={15} />
                  Download A4 Report (HTML/PDF)
                </button>

                <button 
                  onClick={handleDownloadSalesReportCSV}
                  className="px-3 py-2 rounded-lg text-xs font-semibold bg-white/5 hover:bg-white/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5 cursor-pointer transition-all"
                  title="Download Raw CSV Data"
                >
                  <Download size={14} />
                  Raw CSV
                </button>
              </div>

              <div className="flex items-center gap-3">
                <button 
                  onClick={handlePrint}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-5 rounded-lg text-xs transition-all flex items-center gap-2 cursor-pointer shadow-lg active:scale-95"
                >
                  <Printer size={16} />
                  Print / Save PDF (A4)
                </button>

                <button 
                  onClick={() => setShowA4ReportModal(false)}
                  className="bg-white/10 hover:bg-white/20 text-white font-semibold py-2 px-4 rounded-lg text-xs transition-all cursor-pointer"
                >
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
