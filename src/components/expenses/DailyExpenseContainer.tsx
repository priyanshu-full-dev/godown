'use client';

import React, { useState, useEffect } from 'react';
import DailyExpenseView, { DailyExpenseItem } from './DailyExpenseView';
import { Loader2, Receipt } from 'lucide-react';

export default function DailyExpenseContainer() {
  const [expenses, setExpenses] = useState<DailyExpenseItem[]>([]);
  const [stats, setStats] = useState({
    activeDate: new Date().toISOString().slice(0, 10),
    activeMonth: new Date().toISOString().slice(0, 7),
    dailyTotal: 0,
    dailyCount: 0,
    monthlyTotal: 0,
    monthlyCount: 0,
    categoryTotals: {},
    dailyBreakdown: {}
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      try {
        const res = await fetch('/api/daily-expenses');
        const data = await res.json();
        if (!isCancelled && data.success) {
          setExpenses(data.expenses || []);
          if (data.stats) {
            setStats(data.stats);
          }
        }
      } catch (err) {
        console.error('Failed to load daily expenses:', err);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadData();

    return () => {
      isCancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3 text-text-muted">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
          <Receipt size={24} className="animate-pulse" />
        </div>
        <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
          <Loader2 size={16} className="animate-spin text-blue-500" />
          <span>Loading Daily Expenses & Ledger...</span>
        </div>
      </div>
    );
  }

  return <DailyExpenseView initialExpenses={expenses} initialStats={stats} />;
}
