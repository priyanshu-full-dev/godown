'use client';

import React from 'react';
import { 
  TrendingUp, 
  DollarSign, 
  Truck, 
  AlertTriangle, 
  Package, 
  Activity,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { 
  Product, 
  Sale, 
  getMonthlyProfit,
  getYearlyProfit,
  formatCurrency
} from '../../lib/data';

interface DashboardViewProps {
  products: Product[];
  sales: Sale[];
  setActiveTab: (tab: string) => void;
  userRole?: 'superadmin' | 'branchadmin';
  selectedBranch?: 'All' | 'Delhi' | 'Mumbai' | 'Bangalore';
  allProducts: Product[];
  allSales: Sale[];
}

export default function DashboardView({ 
  products, 
  sales, 
  setActiveTab,
  userRole,
  selectedBranch,
  allProducts,
  allSales
}: DashboardViewProps) {
  // Calculations
  const monthlyProfit = getMonthlyProfit(sales);
  const yearlyProfit = getYearlyProfit(sales);
  
  const currentMonthSalesAmount = sales.reduce((sum, s) => sum + s.total, 0);

  // Alerts: Low stock items
  const lowStockItems = products.filter(p => p.stock <= p.minStock).slice(0, 4);

  // Profit trend calculations (Jan - Jun)
  const monthlyProfitTrend = [
    { name: 'Jan', profit: 48000 },
    { name: 'Feb', profit: 55000 },
    { name: 'Mar', profit: 72000 },
    { name: 'Apr', profit: 68000 },
    { name: 'May', profit: 81000 },
    { name: 'Jun', profit: monthlyProfit }
  ];

  // SVG Chart Dimensions & Computations
  const width = 600;
  const height = 180;
  const padding = 30;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  const maxProfit = 100000; // upper limit for scale

  // Compute points
  const points = monthlyProfitTrend.map((data, index) => {
    const x = padding + (index / (monthlyProfitTrend.length - 1)) * chartWidth;
    const y = padding + chartHeight - (data.profit / maxProfit) * chartHeight;
    return { x, y, ...data };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

  // Product categories stock breakdown
  const categorySummary = products.reduce((acc, p) => {
    acc[p.category] = (acc[p.category] || 0) + p.stock;
    return acc;
  }, {} as Record<string, number>);

  const maxCategoryStock = Math.max(...Object.values(categorySummary));

  return (
    <div className="flex flex-col gap-8 animate-[fadeIn_0.4s_ease-out]">
      {/* Overview Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="p-6 flex flex-col gap-2 relative overflow-hidden glass-panel">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Monthly Profit</span>
            <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white/4 border border-glass-border text-accent-cyan shadow-[0_0_15px_rgba(6,182,212,0.1)]">
              <DollarSign size={20} />
            </div>
          </div>
          <div className="text-3xl font-bold text-text-primary mt-2">{formatCurrency(monthlyProfit)}</div>
          <div className="text-xs font-medium flex items-center gap-1">
            <TrendingUp size={14} className="text-accent-emerald" />
            <span className="text-accent-emerald font-semibold">+14.2%</span>
            <span className="text-text-muted">vs last month</span>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-2 relative overflow-hidden glass-panel">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Yearly Profit (2026)</span>
            <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white/4 border border-glass-border text-accent-purple shadow-[0_0_15px_rgba(168,85,247,0.1)]">
              <TrendingUp size={20} />
            </div>
          </div>
          <div className="text-3xl font-bold text-text-primary mt-2">{formatCurrency(yearlyProfit)}</div>
          <div className="text-xs font-medium flex items-center gap-1">
            <TrendingUp size={14} className="text-accent-emerald" />
            <span className="text-accent-emerald font-semibold">+8.5%</span>
            <span className="text-text-muted">vs target</span>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-2 relative overflow-hidden glass-panel">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Monthly Sales Revenue</span>
            <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white/4 border border-glass-border text-accent-emerald shadow-[0_0_15px_rgba(16,185,129,0.1)]">
              <Package size={20} />
            </div>
          </div>
          <div className="text-3xl font-bold text-text-primary mt-2">{formatCurrency(currentMonthSalesAmount)}</div>
          <div className="text-xs font-medium flex items-center gap-1">
            <TrendingUp size={14} className="text-accent-emerald" />
            <span className="text-accent-emerald font-semibold">+11.8%</span>
            <span className="text-text-muted">vs target</span>
          </div>
        </div>
      </section>

      {/* Chart Section */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-6 flex flex-col gap-4 lg:col-span-2 glass-panel">
          <h3 className="text-[1.1rem] font-semibold text-text-primary">Profit Trend Analysis (H1 2026)</h3>
          
          <div className="w-full h-[250px] relative mt-4">
            <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%">
              <defs>
                <linearGradient id="chart-glow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-accent-cyan)" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="var(--color-accent-purple)" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="line-gradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="var(--color-accent-cyan)" />
                  <stop offset="100%" stopColor="var(--color-accent-purple)" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="rgba(255,255,255,0.05)" />
              <line x1={padding} y1={padding + chartHeight / 2} x2={width - padding} y2={padding + chartHeight / 2} stroke="rgba(255,255,255,0.05)" />
              <line x1={padding} y1={padding + chartHeight} x2={width - padding} y2={padding + chartHeight} stroke="rgba(255,255,255,0.1)" />

              {/* Grid labels */}
              <text x={padding - 5} y={padding + 5} fill="var(--color-text-muted)" fontSize={9} textAnchor="end">100K</text>
              <text x={padding - 5} y={padding + chartHeight / 2 + 5} fill="var(--color-text-muted)" fontSize={9} textAnchor="end">50K</text>
              <text x={padding - 5} y={padding + chartHeight + 5} fill="var(--color-text-muted)" fontSize={9} textAnchor="end">0</text>

              {/* Fill Area */}
              <path d={areaPath} fill="url(#chart-glow)" />

              {/* Stroke Line */}
              <path 
                d={linePath} 
                fill="none" 
                stroke="url(#line-gradient)" 
                strokeWidth="3" 
                strokeLinecap="round" 
                className="svg-path-draw"
              />

              {/* Data points */}
              {points.map((p, idx) => (
                <g key={idx}>
                  <circle 
                    cx={p.x} 
                    cy={p.y} 
                    r="4" 
                    fill="var(--color-bg-primary)" 
                    stroke={idx === points.length - 1 ? 'var(--color-accent-purple)' : 'var(--color-accent-cyan)'} 
                    strokeWidth="2" 
                  />
                  <text 
                    x={p.x} 
                    y={height - padding + 18} 
                    fill="var(--color-text-muted)" 
                    fontSize={10} 
                    textAnchor="middle"
                  >
                    {p.name}
                  </text>
                  <text 
                    x={p.x} 
                    y={p.y - 10} 
                    fill="var(--color-text-primary)" 
                    fontSize={9} 
                    fontWeight="600" 
                    textAnchor="middle"
                  >
                    {Math.round(p.profit / 1000)}k
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Category breakdown */}
        <div className="p-6 flex flex-col gap-4 glass-panel">
          <h3 className="text-[1.1rem] font-semibold text-text-primary">Stock Breakdown by Category</h3>
          <div className="flex flex-col gap-5 mt-4">
            {Object.entries(categorySummary).map(([cat, total]) => {
              const percentage = maxCategoryStock > 0 ? (total / maxCategoryStock) * 100 : 0;
              let barColor = 'var(--color-accent-cyan)';
              if (cat === 'Laminates') barColor = 'var(--color-accent-purple)';
              if (cat === 'Hardware') barColor = 'var(--color-accent-emerald)';
              if (cat === 'Adhesives') barColor = 'var(--color-accent-amber)';

              return (
                <div key={cat} className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-text-secondary font-medium">{cat}</span>
                    <span className="text-text-primary font-semibold">{total} units</span>
                  </div>
                  <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all duration-1000 ease-out" 
                      style={{ 
                        width: `${percentage}%`,
                        backgroundColor: barColor,
                        boxShadow: `0 0 8px ${barColor}` 
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Super Admin Comparative Branch Reports */}
      {userRole === 'superadmin' && selectedBranch === 'All' && (
        <section className="glass-panel p-6 flex flex-col gap-6 animate-[fadeIn_0.5s_ease-out]">
          <h3 className="text-base font-semibold text-text-primary flex items-center gap-2 border-b border-glass-border pb-3">
            <TrendingUp size={18} className="text-accent-cyan" />
            <span>Consolidated Warehouse Performance By Branch</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {['Delhi', 'Mumbai', 'Bangalore'].map((branchName) => {
              const bSales = allSales.filter(s => s.branch === branchName);
              const bProducts = allProducts.filter(p => p.branch === branchName);
              
              const bRevenue = bSales.reduce((sum, s) => sum + s.total, 0);
              const bProfit = Math.round(bSales.reduce((sum, s) => sum + s.subtotal, 0) * 0.22);
              const bStock = bProducts.reduce((sum, p) => sum + p.stock, 0);
              
              let branchThemeColor = 'text-accent-cyan';
              let branchGlow = 'rgba(6,182,212,0.08)';
              if (branchName === 'Mumbai') {
                branchThemeColor = 'text-accent-purple';
                branchGlow = 'rgba(168,85,247,0.08)';
              } else if (branchName === 'Bangalore') {
                branchThemeColor = 'text-accent-emerald';
                branchGlow = 'rgba(16,185,129,0.08)';
              }

              return (
                <div key={branchName} className="p-5 bg-white/2 border border-glass-border rounded-lg flex flex-col gap-3" style={{ boxShadow: `0 0 15px ${branchGlow}` }}>
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm tracking-wide text-text-primary">{branchName.toUpperCase()} Branch</span>
                    <span className={`text-[0.68rem] font-extrabold uppercase px-2 py-0.5 rounded bg-white/5 border border-glass-border ${branchThemeColor}`}>
                      Active
                    </span>
                  </div>
                  
                  <div className="flex flex-col gap-2 mt-2 pt-2 border-t border-glass-border/30 text-xs">
                    <div className="flex justify-between">
                      <span className="text-text-muted">Total Revenue:</span>
                      <span className="font-bold font-mono text-text-primary">{formatCurrency(bRevenue)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-muted">Net Profit Margin:</span>
                      <span className="font-bold font-mono text-text-primary">{formatCurrency(bProfit)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-muted">Current Stock:</span>
                      <span className="font-bold font-mono text-text-primary">{bStock} units</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Low Stock Alerts & Recent Shipment Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 flex flex-col gap-4 glass-panel">
          <div className="flex justify-between items-center">
            <h3 className="text-[1.1rem] font-semibold text-text-primary flex items-center gap-2">
              <AlertTriangle size={18} className="text-accent-rose" />
              Low Stock Alerts
            </h3>
            <button onClick={() => setActiveTab('inventory')} className="glass-button text-xs py-1 px-3">
              View All
            </button>
          </div>

          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="text-left p-3 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border">Product</th>
                <th className="text-left p-3 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border">Stock</th>
                <th className="text-left p-3 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border">Status</th>
              </tr>
            </thead>
            <tbody>
              {lowStockItems.length === 0 ? (
                <tr>
                  <td colSpan={3} className="p-3 text-center text-text-muted text-sm">All items adequately stocked.</td>
                </tr>
              ) : (
                lowStockItems.map((p) => {
                  const isCritical = p.stock === 0 || p.stock < p.minStock / 2;
                  return (
                    <tr key={p.id}>
                      <td className="p-3 text-sm border-b border-white/3 text-text-primary font-medium">{p.name} ({p.thickness !== 'N/A' ? p.thickness : p.size})</td>
                      <td className="p-3 text-sm border-b border-white/3 text-text-secondary">{p.stock}</td>
                      <td className="p-3 text-sm border-b border-white/3">
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          isCritical 
                            ? 'bg-accent-rose/15 text-accent-rose border border-accent-rose/20' 
                            : 'bg-accent-amber/15 text-accent-amber border border-accent-amber/20'
                        }`}>
                          {isCritical ? 'Critical' : 'Low Stock'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Category stock distribution list */}
        <div className="p-6 flex flex-col gap-4 glass-panel">
          <div className="flex justify-between items-center">
            <h3 className="text-[1.1rem] font-semibold text-text-primary flex items-center gap-2">
              <Activity size={18} className="text-accent-cyan" />
              Stock by Category
            </h3>
          </div>

          <div className="flex flex-col gap-4 mt-2">
            {(['Boards', 'Laminates', 'Hardware', 'Adhesives'] as const).map((cat) => {
              const stockVal = categorySummary[cat] || 0;
              const percent = maxCategoryStock > 0 ? Math.round((stockVal / maxCategoryStock) * 100) : 0;
              
              // Custom category text
              const displayNames = {
                Boards: 'PVC & WPC Boards',
                Laminates: 'Acrylics & Laminates',
                Hardware: 'Hardware Fittings',
                Adhesives: 'Bonding Adhesives'
              };

              return (
                <div key={cat} className="flex flex-col gap-1.5 py-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-text-primary">{displayNames[cat]}</span>
                    <span className="text-accent-cyan font-bold">{stockVal} units</span>
                  </div>
                  <div className="h-2 w-full bg-black/35 rounded-full overflow-hidden border border-glass-border">
                    <div 
                      style={{ width: `${percent}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-accent-cyan to-accent-purple"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
