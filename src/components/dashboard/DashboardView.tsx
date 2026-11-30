'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { 
  TrendingUp, 
  IndianRupee, 
  AlertTriangle, 
  Package, 
  Activity, 
  Layers, 
  CheckCircle2, 
  Boxes,
  ArrowRight,
  ArrowDownToLine,
  Receipt,
  Wallet,
  Calculator,
  PlusCircle,
  FileText
} from 'lucide-react';
import { 
  Product, 
  Sale, 
  formatCurrency
} from '../../lib/data';
import { ChallanRecord } from '../billing/BillingView';
import { DailyExpenseItem, StockIntakeRecord } from './OverviewContainer';

interface DashboardViewProps {
  products?: Product[];
  sales?: Sale[];
  challans?: ChallanRecord[];
  expenses?: DailyExpenseItem[];
  stockIntakes?: StockIntakeRecord[];
  expenseStats?: {
    dailyTotal: number;
    monthlyTotal: number;
    categoryTotals: Record<string, { total: number; count: number }>;
  } | null;
}

export default function DashboardView({ 
  products = [], 
  sales = [],
  challans = [],
  expenses = [],
  stockIntakes = [],
  expenseStats
}: DashboardViewProps) {
  const [profitCalculationBasis, setProfitCalculationBasis] = useState<'cogs' | 'inward'>('cogs');

  // 1. Total Selling Price (Revenue from Delivery Challans & Invoices)
  const totalChallanRevenue = useMemo(() => {
    return challans.reduce((sum, ch) => sum + (ch.totalAmount || 0), 0);
  }, [challans]);

  const totalSalesRevenue = useMemo(() => {
    return sales.reduce((sum, s) => sum + (s.total || 0), 0);
  }, [sales]);

  const totalSellingPrice = totalChallanRevenue > 0 ? totalChallanRevenue : totalSalesRevenue;

  // 2. Build Product Purchase Rate Lookup Map from Stock Intake & Catalog
  const purchaseRateMap = useMemo(() => {
    const rateMap: Record<string, number> = {};

    // Stock Intake rates have highest priority (actual inward invoice cost)
    for (const intake of stockIntakes) {
      if (Array.isArray(intake.items)) {
        for (const item of intake.items) {
          const rate = Number(item.rate) || 0;
          if (rate > 0) {
            if (item.productCode) rateMap[item.productCode.toUpperCase()] = rate;
            if (item.productName) rateMap[item.productName.toLowerCase()] = rate;
            if (item.productId) rateMap[item.productId] = rate;
          }
        }
      }
    }

    // Catalog base price fallback (e.g. 70% of unit price if wholesale acquisition rate)
    for (const prod of products) {
      const codeKey = prod.code?.toUpperCase();
      if (codeKey && !rateMap[codeKey] && prod.unitPrice) {
        rateMap[codeKey] = Math.round(prod.unitPrice * 0.70);
      }
    }

    return rateMap;
  }, [stockIntakes, products]);

  // 3. Purchase Price / Cost Calculation:
  // Option A: Cost of Goods Sold (COGS) for dispatched items
  const totalCogsCost = useMemo(() => {
    return challans.reduce((sum, ch) => {
      const chCost = (ch.items || []).reduce((itemSum, item) => {
        const itemCode = (item.code || '').toUpperCase();
        const purchaseRate = purchaseRateMap[itemCode] || (item.rate ? item.rate * 0.70 : 0);
        return itemSum + ((item.pc || 0) * purchaseRate);
      }, 0);
      return sum + chCost;
    }, 0);
  }, [challans, purchaseRateMap]);

  // Option B: Total Inward Stock Purchases recorded in Godown
  const totalIntakePurchaseValue = useMemo(() => {
    return stockIntakes.reduce((sum, intake) => sum + (intake.totalAmount || 0), 0);
  }, [stockIntakes]);

  // Active purchase price based on selected mode
  const totalPurchaseCost = profitCalculationBasis === 'cogs' ? totalCogsCost : totalIntakePurchaseValue;

  // 4. Daily Operating Expenses Cut (Petty Cash, Cartage, Loading, Tea, Packing)
  const totalExpensesCut = useMemo(() => {
    if (expenses.length > 0) {
      return expenses.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);
    }
    return expenseStats?.monthlyTotal || 0;
  }, [expenses, expenseStats]);

  // 5. Net Profit Formula:
  // Net Profit = Total Selling Price - Total Purchase Cost - Total Expenses Cut
  const grossProfit = totalSellingPrice - totalPurchaseCost;
  const netProfit = grossProfit - totalExpensesCut;
  const profitMarginPercent = totalSellingPrice > 0 ? (netProfit / totalSellingPrice) * 100 : 0;
  const isProfitable = netProfit >= 0;

  // Additional Godown Stats
  const totalPiecesDispatched = challans.reduce((sum, ch) => sum + (ch.totalPieces || 0), 0);
  const totalStockUnits = products.reduce((sum, p) => sum + (p.stock || 0), 0);

  // Alerts: Low stock items
  const lowStockItems = products.filter(p => p.stock <= (p.minStock || 5));
  const criticalItems = lowStockItems.filter(p => p.stock === 0);

  // Category breakdown
  const categorySummary = products.reduce((acc, p) => {
    const cat = p.category || 'General';
    acc[cat] = (acc[cat] || 0) + (p.stock || 0);
    return acc;
  }, {} as Record<string, number>);

  const categoryEntries = Object.entries(categorySummary).sort((a, b) => b[1] - a[1]);

  // Monthly profit/revenue trend computed dynamically from actual Challans & Expenses
  const monthlyProfitTrend = useMemo(() => {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const result = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mName = monthNames[d.getMonth()];
      const year = d.getFullYear();
      const monthNum = d.getMonth() + 1;
      const monthStr = `${year}-${String(monthNum).padStart(2, '0')}`;
      const altMonthStr = `${String(monthNum).padStart(2, '0')}.${String(year).slice(-2)}`;

      const monthChallans = challans.filter(ch => {
        const date = ch.date || '';
        return date.includes(monthStr) || date.endsWith(altMonthStr);
      });
      const monthRev = monthChallans.reduce((sum, ch) => sum + (ch.totalAmount || 0), 0);

      const monthExps = expenses.filter(exp => {
        const date = exp.date || '';
        return date.startsWith(monthStr);
      });
      const monthExp = monthExps.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);

      result.push({
        name: mName,
        revenue: monthRev,
        expense: monthExp
      });
    }

    return result;
  }, [challans, expenses]);

  // SVG Chart Dimensions & Computations
  const width = 600;
  const height = 180;
  const padding = 30;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  const maxRevenue = Math.max(...monthlyProfitTrend.map(d => d.revenue), 1000);

  const points = monthlyProfitTrend.map((data, index) => {
    const x = padding + (index / (monthlyProfitTrend.length - 1)) * chartWidth;
    const y = padding + chartHeight - (data.revenue / maxRevenue) * chartHeight;
    return { x, y, ...data };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

  // Recent Challans sorted by date/created
  const recentChallans = [...challans].slice(0, 5);

  return (
    <div className="flex flex-col gap-5 sm:gap-6 animate-in fade-in duration-200">
      {/* Top Header with Quick Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 sm:p-6 rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight">Warehouse Overview & Financial Hub</h1>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
              Live Godown Dashboard
            </span>
          </div>
          <p className="text-xs sm:text-sm text-text-muted">
            Real-time profit calculation, delivery challan revenue, stock inward purchases, and daily operating expenses
          </p>
        </div>

        {/* Action Shortcuts */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/billing"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
            title="Create New Delivery Challan"
          >
            <PlusCircle size={14} />
            <span>+ New Challan</span>
          </Link>

          <Link
            href="/stock-intake"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
            title="Record Stock Intake"
          >
            <ArrowDownToLine size={14} />
            <span>+ Stock Intake</span>
          </Link>

          <Link
            href="/daily-expense"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600/90 hover:bg-amber-500 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
            title="Add Daily Expense"
          >
            <Receipt size={14} />
            <span>+ Add Expense</span>
          </Link>
        </div>
      </div>

      {/* CORE FINANCIAL PROFIT CARD: Selling Price - Purchase Price - Expense Cut = Net Profit */}
      <section className="p-6 rounded-2xl bg-gradient-to-br from-bg-secondary/90 via-bg-secondary/60 to-blue-950/20 border border-glass-border shadow-xl backdrop-blur-md flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-glass-border pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-blue-500/15 border border-blue-500/30 text-blue-400">
              <Calculator size={18} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-text-primary flex items-center gap-2">
                <span>Net Profit Calculation</span>
                <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                  isProfitable 
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' 
                    : 'bg-rose-500/15 text-rose-400 border border-rose-500/25'
                }`}>
                  {isProfitable ? 'Profitable' : 'Net Deficit'}
                </span>
              </h2>
              <p className="text-xs text-text-muted">
                Selling Price (Challans) − Purchase Price (COGS/Inward) − Daily Operating Expenses = Net Godown Profit
              </p>
            </div>
          </div>

          {/* Basis selector toggle */}
          <div className="inline-flex items-center p-1 rounded-xl bg-bg-primary/80 border border-glass-border self-start sm:self-auto text-xs">
            <button
              onClick={() => setProfitCalculationBasis('cogs')}
              className={`px-3 py-1 rounded-lg font-medium transition-all ${
                profitCalculationBasis === 'cogs'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-text-muted hover:text-text-primary'
              }`}
              title="Calculate cost based on goods sold in challans"
            >
              Dispatched COGS Basis
            </button>
            <button
              onClick={() => setProfitCalculationBasis('inward')}
              className={`px-3 py-1 rounded-lg font-medium transition-all ${
                profitCalculationBasis === 'inward'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-text-muted hover:text-text-primary'
              }`}
              title="Calculate cost based on total stock intake purchases"
            >
              Stock Intake Purchases Basis
            </button>
          </div>
        </div>

        {/* Formula breakdown visualization bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          {/* Step 1: Selling Price */}
          <Link
            href="/billing"
            className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/25 hover:border-blue-500/40 transition-all flex flex-col justify-between group cursor-pointer"
            title="View Challans (Selling Price)"
          >
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-blue-400 uppercase tracking-wider">1. Selling Price</span>
              <FileText size={15} className="text-blue-400 group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-xl sm:text-2xl font-bold text-text-primary mt-2">
              {formatCurrency(totalSellingPrice)}
            </div>
            <div className="text-[11px] text-text-muted mt-1 flex justify-between items-center">
              <span>{challans.length} Challans Invoiced</span>
              <span className="text-blue-400 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                Challans <ArrowRight size={10} />
              </span>
            </div>
          </Link>

          {/* Step 2: Purchase Price */}
          <Link
            href="/stock-intake"
            className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/25 hover:border-purple-500/40 transition-all flex flex-col justify-between group cursor-pointer"
            title="View Stock Intake (Purchase Price)"
          >
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-purple-400 uppercase tracking-wider">2. Purchase Price (Cost)</span>
              <ArrowDownToLine size={15} className="text-purple-400 group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-xl sm:text-2xl font-bold text-text-primary mt-2">
              − {formatCurrency(totalPurchaseCost)}
            </div>
            <div className="text-[11px] text-text-muted mt-1 flex justify-between items-center">
              <span>{profitCalculationBasis === 'cogs' ? 'Cost of Goods Sold' : `${stockIntakes.length} Inward Shipments`}</span>
              <span className="text-purple-400 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                Intakes <ArrowRight size={10} />
              </span>
            </div>
          </Link>

          {/* Step 3: Expense Cut */}
          <Link
            href="/daily-expense"
            className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 hover:border-amber-500/40 transition-all flex flex-col justify-between group cursor-pointer"
            title="View Daily Expenses (Expense Cut)"
          >
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-amber-400 uppercase tracking-wider">3. Expense Cut</span>
              <Receipt size={15} className="text-amber-400 group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-xl sm:text-2xl font-bold text-text-primary mt-2">
              − {formatCurrency(totalExpensesCut)}
            </div>
            <div className="text-[11px] text-text-muted mt-1 flex justify-between items-center">
              <span>Operating & Petty Cash</span>
              <span className="text-amber-400 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                Expenses <ArrowRight size={10} />
              </span>
            </div>
          </Link>

          {/* Step 4: Final Net Profit */}
          <div className={`p-4 rounded-xl border flex flex-col justify-between transition-all ${
            isProfitable
              ? 'bg-emerald-500/15 border-emerald-500/35 shadow-lg shadow-emerald-500/5'
              : 'bg-rose-500/15 border-rose-500/35 shadow-lg shadow-rose-500/5'
          }`}>
            <div className="flex justify-between items-center text-xs">
              <span className={`font-bold uppercase tracking-wider ${isProfitable ? 'text-emerald-400' : 'text-rose-400'}`}>
                = Net Godown Profit
              </span>
              <Wallet size={16} className={isProfitable ? 'text-emerald-400' : 'text-rose-400'} />
            </div>
            <div className={`text-2xl sm:text-3xl font-extrabold mt-2 ${isProfitable ? 'text-emerald-400' : 'text-rose-400'}`}>
              {formatCurrency(netProfit)}
            </div>
            <div className="text-[11px] font-semibold mt-1 flex justify-between items-center">
              <span className={isProfitable ? 'text-emerald-300' : 'text-rose-300'}>
                {profitMarginPercent.toFixed(1)}% Net Margin
              </span>
              <span className="text-text-muted text-[10px]">
                Gross: {formatCurrency(grossProfit)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* CORE MENU SUMMARY CARDS (Top 4 Essential Operational Pillars) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Module 1: Billing & Delivery Challans -> /billing */}
        <Link
          href="/billing"
          className="group p-5 flex flex-col justify-between rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md hover:border-blue-500/50 hover:shadow-lg transition-all cursor-pointer"
          title="Billing & Delivery Challans"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted group-hover:text-blue-400 transition-colors">
              Billing & Dispatches
            </span>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-blue-500/10 border border-blue-500/20 text-blue-400 group-hover:bg-blue-500/20 group-hover:scale-105 transition-all">
              <IndianRupee size={18} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-text-primary mt-2">
            {formatCurrency(totalSellingPrice)}
          </div>
          <div className="text-xs font-medium flex items-center justify-between mt-2 text-text-muted">
            <div className="flex items-center gap-1">
              <TrendingUp size={14} className="text-emerald-400" />
              <span className="text-emerald-400 font-semibold">{totalPiecesDispatched} PC</span>
              <span>dispatched</span>
            </div>
            <span className="text-[11px] text-blue-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
              Open <ArrowRight size={11} />
            </span>
          </div>
        </Link>

        {/* Module 2: Available Stock & Catalog -> /products */}
        <Link
          href="/products"
          className="group p-5 flex flex-col justify-between rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md hover:border-emerald-500/50 hover:shadow-lg transition-all cursor-pointer"
          title="Inventory & Catalog Products"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted group-hover:text-emerald-400 transition-colors">
              Available Stock
            </span>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 group-hover:bg-emerald-500/20 group-hover:scale-105 transition-all">
              <Package size={18} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-text-primary mt-2">
            {totalStockUnits.toLocaleString('en-IN')} <span className="text-sm font-normal text-text-muted">Units</span>
          </div>
          <div className="text-xs font-medium flex items-center justify-between mt-2 text-emerald-400">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={14} />
              <span>{products.length} Products in catalog</span>
            </div>
            <span className="text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
              Open <ArrowRight size={11} />
            </span>
          </div>
        </Link>

        {/* Module 3: Stock Intake / Inward -> /stock-intake */}
        <Link
          href="/stock-intake"
          className="group p-5 flex flex-col justify-between rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md hover:border-purple-500/50 hover:shadow-lg transition-all cursor-pointer"
          title="Stock Intake & Supplier Shipments"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted group-hover:text-purple-400 transition-colors">
              Stock Inward (Purchases)
            </span>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-purple-500/10 border border-purple-500/20 text-purple-400 group-hover:bg-purple-500/20 group-hover:scale-105 transition-all">
              <ArrowDownToLine size={18} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-text-primary mt-2">
            {formatCurrency(totalIntakePurchaseValue)}
          </div>
          <div className="text-xs font-medium flex items-center justify-between mt-2 text-text-muted">
            <div className="flex items-center gap-1">
              <Layers size={14} className="text-purple-400" />
              <span className="text-purple-400 font-semibold">{stockIntakes.length} Shipments</span>
              <span>received</span>
            </div>
            <span className="text-[11px] text-purple-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
              Open <ArrowRight size={11} />
            </span>
          </div>
        </Link>

        {/* Module 4: Daily Operating Expense -> /daily-expense */}
        <Link
          href="/daily-expense"
          className="group p-5 flex flex-col justify-between rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md hover:border-amber-500/50 hover:shadow-lg transition-all cursor-pointer"
          title="Daily Operating Expenses"
        >
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted group-hover:text-amber-400 transition-colors">
              Daily Expense Cut
            </span>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-500/10 border border-amber-500/20 text-amber-400 group-hover:bg-amber-500/20 group-hover:scale-105 transition-all">
              <Receipt size={18} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-text-primary mt-2">
            {formatCurrency(totalExpensesCut)}
          </div>
          <div className="text-xs font-medium flex items-center justify-between mt-2 text-text-muted">
            <span>{expenses.length} Expense entries</span>
            <span className="text-[11px] text-amber-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
              Ledger <ArrowRight size={11} />
            </span>
          </div>
        </Link>
      </section>

      {/* DETAILED OPERATIONAL SECTIONS */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
        {/* Left Column: Sales & Revenue Trend Analysis */}
        <div className="p-6 rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md flex flex-col gap-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-text-primary">Sales & Revenue Trend Analysis</h3>
              <p className="text-xs text-text-muted">Monthly gross challan billing trajectory vs operating expenses</p>
            </div>
            <span className="text-xs text-text-muted font-medium px-2.5 py-1 rounded-lg bg-bg-primary/50 border border-glass-border">
              Fiscal Year 2026
            </span>
          </div>
          
          <div className="w-full h-[200px] sm:h-[230px] relative mt-2">
            <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%">
              <defs>
                <linearGradient id="chart-glow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="line-gradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="rgba(255,255,255,0.06)" />
              <line x1={padding} y1={padding + chartHeight / 2} x2={width - padding} y2={padding + chartHeight / 2} stroke="rgba(255,255,255,0.06)" />
              <line x1={padding} y1={padding + chartHeight} x2={width - padding} y2={padding + chartHeight} stroke="rgba(255,255,255,0.12)" />

              {/* Grid labels */}
              <text x={padding - 5} y={padding + 5} fill="rgba(255,255,255,0.4)" fontSize={9} textAnchor="end">100K</text>
              <text x={padding - 5} y={padding + chartHeight / 2 + 5} fill="rgba(255,255,255,0.4)" fontSize={9} textAnchor="end">50K</text>
              <text x={padding - 5} y={padding + chartHeight + 5} fill="rgba(255,255,255,0.4)" fontSize={9} textAnchor="end">0</text>

              {/* Fill Area */}
              <path d={areaPath} fill="url(#chart-glow)" />

              {/* Stroke Line */}
              <path 
                d={linePath} 
                fill="none" 
                stroke="url(#line-gradient)" 
                strokeWidth="3" 
                strokeLinecap="round" 
              />

              {/* Data points */}
              {points.map((p, idx) => (
                <g key={idx}>
                  <circle 
                    cx={p.x} 
                    cy={p.y} 
                    r="4" 
                    fill="#0f172a" 
                    stroke={idx === points.length - 1 ? '#a855f7' : '#3b82f6'} 
                    strokeWidth="2" 
                  />
                  <text 
                    x={p.x} 
                    y={height - padding + 18} 
                    fill="rgba(255,255,255,0.5)" 
                    fontSize={10} 
                    textAnchor="middle"
                  >
                    {p.name}
                  </text>
                  <text 
                    x={p.x} 
                    y={p.y - 10} 
                    fill="#ffffff" 
                    fontSize={9} 
                    fontWeight="600" 
                    textAnchor="middle"
                  >
                    {p.revenue > 0 ? `${Math.round(p.revenue / 1000)}k` : '₹0'}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          {/* Quick Recent Challans List */}
          <div className="border-t border-glass-border pt-4 mt-2">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <FileText size={14} className="text-blue-400" />
                Recent Delivery Challans
              </h4>
              <Link href="/billing" className="text-xs text-blue-400 hover:underline flex items-center gap-1">
                <span>View all challans</span>
                <ArrowRight size={11} />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-glass-border text-[11px] font-semibold text-text-muted">
                    <th className="text-left py-2 px-2">Challan #</th>
                    <th className="text-left py-2 px-2">Date</th>
                    <th className="text-left py-2 px-2">Party Name</th>
                    <th className="text-center py-2 px-2">Pieces</th>
                    <th className="text-right py-2 px-2">Total Amount</th>
                    <th className="text-center py-2 px-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-glass-border text-xs">
                  {recentChallans.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-text-muted">
                        No delivery challans recorded yet.
                      </td>
                    </tr>
                  ) : (
                    recentChallans.map((ch) => (
                      <tr key={ch.id || ch.challanNo} className="hover:bg-white/5 transition-colors">
                        <td className="py-2.5 px-2 font-mono font-bold text-blue-400">
                          {ch.challanNo}
                        </td>
                        <td className="py-2.5 px-2 text-text-muted">
                          {ch.date}
                        </td>
                        <td className="py-2.5 px-2 text-text-primary font-medium max-w-[180px] truncate">
                          {ch.partyName}
                        </td>
                        <td className="py-2.5 px-2 text-center font-semibold text-text-secondary">
                          {ch.totalPieces} PC
                        </td>
                        <td className="py-2.5 px-2 text-right font-bold text-text-primary">
                          {formatCurrency(ch.totalAmount || 0)}
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <Link
                            href="/billing"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 text-[11px] font-medium transition-colors"
                          >
                            Open
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Inventory Category & Low Stock Watchlist */}
        <div className="flex flex-col gap-5">
          {/* Stock by Category */}
          <div className="p-5 sm:p-6 rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-text-primary">Stock by Category</h3>
              <Link href="/products" className="text-xs text-blue-400 hover:underline">
                {categoryEntries.length} Categories
              </Link>
            </div>

            <div className="flex flex-col gap-2 mt-1 overflow-y-auto max-h-[190px]">
              {categoryEntries.length === 0 ? (
                <div className="text-xs text-text-muted py-4 text-center">No categories recorded.</div>
              ) : (
                categoryEntries.map(([cat, total]) => {
                  return (
                    <Link
                      key={cat}
                      href={`/products/${encodeURIComponent(cat)}`}
                      className="group flex justify-between items-center p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
                      title={`View ${cat} products`}
                    >
                      <span className="text-xs font-medium text-text-secondary group-hover:text-blue-400 transition-colors flex items-center gap-1">
                        <span>{cat}</span>
                        <ArrowRight size={11} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                      </span>
                      <span className="text-xs font-bold text-text-primary">
                        {total.toLocaleString('en-IN')} units
                      </span>
                    </Link>
                  );
                })
              )}
            </div>
          </div>

          {/* Low Stock Alerts */}
          <div className="p-5 sm:p-6 rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-semibold text-text-primary flex items-center gap-2">
                <AlertTriangle size={17} className="text-amber-400" />
                <span>Low Stock Watchlist</span>
              </h3>
              <Link
                href="/products"
                className="text-xs text-blue-400 hover:underline font-medium"
              >
                {lowStockItems.length} Flagged{criticalItems.length > 0 ? ` (${criticalItems.length} Out)` : ''}
              </Link>
            </div>

            <div className="flex flex-col gap-2 overflow-y-auto max-h-[220px]">
              {lowStockItems.length === 0 ? (
                <div className="text-xs text-emerald-400 py-4 text-center flex items-center justify-center gap-1.5">
                  <CheckCircle2 size={15} />
                  <span>All products are adequately stocked!</span>
                </div>
              ) : (
                lowStockItems.slice(0, 5).map((p) => {
                  const isCritical = p.stock === 0;
                  return (
                    <Link
                      key={p.id}
                      href={`/products/${encodeURIComponent(p.category)}`}
                      className="p-2.5 rounded-xl bg-bg-primary/40 hover:bg-bg-primary/70 border border-glass-border hover:border-amber-500/30 transition-all flex items-center justify-between group"
                    >
                      <div className="space-y-0.5 max-w-[170px]">
                        <div className="text-xs font-semibold text-text-primary truncate group-hover:text-blue-400 transition-colors">
                          {p.name}
                        </div>
                        <div className="text-[11px] text-text-muted">
                          {p.category} • Code: {p.code}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isCritical 
                            ? 'bg-rose-500/15 text-rose-400 border border-rose-500/25' 
                            : 'bg-amber-500/15 text-amber-400 border border-amber-500/25'
                        }`}>
                          {p.stock} Units Left
                        </span>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      {/* QUICK GODOWN MODULES ROUTING HUB */}
      <section className="p-6 rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md flex flex-col gap-4">
        <div>
          <h3 className="text-base font-semibold text-text-primary flex items-center gap-2">
            <Activity size={18} className="text-blue-400" />
            <span>Essential Warehouse Modules Navigation</span>
          </h3>
          <p className="text-xs text-text-muted">
            Directly navigate to key godown operations from this overview dashboard
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <Link
            href="/billing"
            className="p-3.5 rounded-xl bg-bg-primary/50 hover:bg-bg-primary border border-glass-border hover:border-blue-500/40 transition-all flex flex-col items-center text-center gap-2 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-blue-500/10 text-blue-400 group-hover:bg-blue-500/20 group-hover:scale-105 transition-all">
              <FileText size={18} />
            </div>
            <span className="text-xs font-semibold text-text-primary group-hover:text-blue-400 transition-colors">Billing & Challans</span>
          </Link>

          <Link
            href="/stock-intake"
            className="p-3.5 rounded-xl bg-bg-primary/50 hover:bg-bg-primary border border-glass-border hover:border-emerald-500/40 transition-all flex flex-col items-center text-center gap-2 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500/20 group-hover:scale-105 transition-all">
              <ArrowDownToLine size={18} />
            </div>
            <span className="text-xs font-semibold text-text-primary group-hover:text-emerald-400 transition-colors">Stock Intake</span>
          </Link>

          <Link
            href="/daily-expense"
            className="p-3.5 rounded-xl bg-bg-primary/50 hover:bg-bg-primary border border-glass-border hover:border-amber-500/40 transition-all flex flex-col items-center text-center gap-2 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-amber-500/10 text-amber-400 group-hover:bg-amber-500/20 group-hover:scale-105 transition-all">
              <Receipt size={18} />
            </div>
            <span className="text-xs font-semibold text-text-primary group-hover:text-amber-400 transition-colors">Daily Expenses</span>
          </Link>

          <Link
            href="/products"
            className="p-3.5 rounded-xl bg-bg-primary/50 hover:bg-bg-primary border border-glass-border hover:border-purple-500/40 transition-all flex flex-col items-center text-center gap-2 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-purple-500/10 text-purple-400 group-hover:bg-purple-500/20 group-hover:scale-105 transition-all">
              <Boxes size={18} />
            </div>
            <span className="text-xs font-semibold text-text-primary group-hover:text-purple-400 transition-colors">Products Catalog</span>
          </Link>

          <Link
            href="/parties"
            className="p-3.5 rounded-xl bg-bg-primary/50 hover:bg-bg-primary border border-glass-border hover:border-cyan-500/40 transition-all flex flex-col items-center text-center gap-2 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-cyan-500/10 text-cyan-400 group-hover:bg-cyan-500/20 group-hover:scale-105 transition-all">
              <Activity size={18} />
            </div>
            <span className="text-xs font-semibold text-text-primary group-hover:text-cyan-400 transition-colors">Parties / Clients</span>
          </Link>

          <Link
            href="/attendance"
            className="p-3.5 rounded-xl bg-bg-primary/50 hover:bg-bg-primary border border-glass-border hover:border-rose-500/40 transition-all flex flex-col items-center text-center gap-2 group cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-rose-500/10 text-rose-400 group-hover:bg-rose-500/20 group-hover:scale-105 transition-all">
              <CheckCircle2 size={18} />
            </div>
            <span className="text-xs font-semibold text-text-primary group-hover:text-rose-400 transition-colors">Attendance</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
