'use client';

import React, { useState, useMemo } from 'react';
import { 
  Receipt, 
  Plus, 
  Search, 
  Calendar as CalendarIcon, 
  Coffee, 
  Truck, 
  Boxes, 
  Package, 
  FileText, 
  Trash2, 
  Edit3, 
  Printer, 
  X, 
  CheckCircle2, 
  ChevronLeft, 
  ChevronRight, 
  CreditCard, 
  Banknote, 
  Sparkles, 
  Loader2,
  CalendarDays,
  Building2
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export interface DailyExpenseItem {
  id: string;
  expenseNo: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: string;
  amount: number;
  paymentMode: 'cash' | 'online' | 'bank_transfer' | 'cheque';
  spentBy: string;
  branch: string;
  notes?: string;
  voucherNo?: string;
  createdAt?: string;
}

interface DailyExpenseStats {
  activeDate: string;
  activeMonth: string;
  dailyTotal: number;
  dailyCount: number;
  monthlyTotal: number;
  monthlyCount: number;
  categoryTotals: Record<string, { total: number; count: number }>;
  dailyBreakdown: Record<string, number>;
  nextExpenseNo?: string;
}

interface DailyExpenseViewProps {
  initialExpenses: DailyExpenseItem[];
  initialStats: DailyExpenseStats;
}

// Category metadata with icons & colors
export const EXPENSE_CATEGORIES = [
  { id: 'tea', label: 'Tea & Refreshment', icon: Coffee, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  { id: 'cartage', label: 'Tempo Cartage', icon: Truck, color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
  { id: 'loading', label: 'Loading / Hamali', icon: Boxes, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
  { id: 'packing', label: 'Packing Material', icon: Package, color: 'text-purple-400 bg-purple-500/10 border-purple-500/20' },
  { id: 'stationery', label: 'Stationery & Office', icon: FileText, color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20' },
  { id: 'maintenance', label: 'Repairs & Fuel', icon: Building2, color: 'text-rose-400 bg-rose-500/10 border-rose-500/20' },
  { id: 'misc', label: 'Miscellaneous', icon: Receipt, color: 'text-slate-400 bg-slate-500/10 border-slate-500/20' },
];

// Quick presets as specifically requested by user!
const QUICK_PRESETS = [
  { title: 'Tea & Snacks', amount: 100, category: 'tea', icon: Coffee, label: 'Tea ₹100' },
  { title: 'Tempo Cartage', amount: 300, category: 'cartage', icon: Truck, label: 'Tempo Cartage ₹300' },
  { title: 'Loading Charge', amount: 200, category: 'loading', icon: Boxes, label: 'Loading Charge ₹200' },
  { title: 'Packaging Tape & Rolls', amount: 150, category: 'packing', icon: Package, label: 'Packing ₹150' },
  { title: 'Challan Stationery & Prints', amount: 80, category: 'stationery', icon: FileText, label: 'Stationery ₹80' },
];

function getTodayString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  const dateObj = new Date(parseInt(y, 10), parseInt(m, 10) - 1, parseInt(d, 10));
  return dateObj.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function formatMonthDisplay(monthStr: string): string {
  if (!monthStr) return '';
  const [y, m] = monthStr.split('-');
  if (!y || !m) return monthStr;
  const dateObj = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
  return dateObj.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
  });
}

export default function DailyExpenseView({ initialExpenses, initialStats }: DailyExpenseViewProps) {
  const { user } = useAuth();
  const todayStr = useMemo(() => getTodayString(), []);

  // Expenses & Stats State
  const [expenses, setExpenses] = useState<DailyExpenseItem[]>(initialExpenses);
  const [selectedDate, setSelectedDate] = useState<string>(initialStats.activeDate || todayStr);
  const [selectedMonth, setSelectedMonth] = useState<string>(initialStats.activeMonth || todayStr.slice(0, 7));
  const [viewMode, setViewMode] = useState<'day' | 'month'>('day');

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<DailyExpenseItem | null>(null);

  // Form State
  const [formTitle, setFormTitle] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formCategory, setFormCategory] = useState('tea');
  const [formDate, setFormDate] = useState(todayStr);
  const [formPaymentMode, setFormPaymentMode] = useState<'cash' | 'online' | 'bank_transfer' | 'cheque'>('cash');
  const [formSpentBy, setFormSpentBy] = useState(user?.name || 'Warehouse Staff');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Quick preset loading state
  const [quickAdding, setQuickAdding] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Show status toast
  const triggerStatus = (text: string, type: 'success' | 'error' = 'success') => {
    setStatusMsg({ text, type });
    setTimeout(() => setStatusMsg(null), 3500);
  };

  // Derived filtered expenses
  const filteredExpenses = useMemo(() => {
    return expenses.filter((item) => {
      // Date filter based on view mode
      if (viewMode === 'day') {
        if (item.date !== selectedDate) return false;
      } else {
        if (!item.date.startsWith(selectedMonth)) return false;
      }

      // Category filter
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;

      // Payment filter
      if (paymentFilter !== 'all' && item.paymentMode !== paymentFilter) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          item.title.toLowerCase().includes(q) ||
          item.spentBy.toLowerCase().includes(q) ||
          (item.notes && item.notes.toLowerCase().includes(q)) ||
          item.expenseNo.toLowerCase().includes(q) ||
          (item.voucherNo && item.voucherNo.toLowerCase().includes(q));
        if (!matches) return false;
      }

      return true;
    });
  }, [expenses, viewMode, selectedDate, selectedMonth, categoryFilter, paymentFilter, searchQuery]);

  // Totals calculations
  const displayedTotal = useMemo(() => {
    return filteredExpenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  }, [filteredExpenses]);

  // Selected date daily total (from all expenses matching selectedDate)
  const selectedDayTotal = useMemo(() => {
    return expenses
      .filter((e) => e.date === selectedDate)
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  }, [expenses, selectedDate]);

  const selectedDayCount = useMemo(() => {
    return expenses.filter((e) => e.date === selectedDate).length;
  }, [expenses, selectedDate]);

  // Selected month total
  const selectedMonthTotal = useMemo(() => {
    return expenses
      .filter((e) => e.date.startsWith(selectedMonth))
      .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  }, [expenses, selectedMonth]);

  const selectedMonthCount = useMemo(() => {
    return expenses.filter((e) => e.date.startsWith(selectedMonth)).length;
  }, [expenses, selectedMonth]);

  // Category breakdown for selectedMonth
  const monthlyCategoryTotals = useMemo(() => {
    const map: Record<string, number> = {};
    for (const exp of expenses) {
      if (exp.date.startsWith(selectedMonth)) {
        const cat = exp.category || 'misc';
        map[cat] = (map[cat] || 0) + (Number(exp.amount) || 0);
      }
    }
    return map;
  }, [expenses, selectedMonth]);

  // Date stepper handlers
  const handleStepDay = (step: number) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    dateObj.setDate(dateObj.getDate() + step);
    const newY = dateObj.getFullYear();
    const newM = String(dateObj.getMonth() + 1).padStart(2, '0');
    const newD = String(dateObj.getDate()).padStart(2, '0');
    const newDateStr = `${newY}-${newM}-${newD}`;
    setSelectedDate(newDateStr);
    setSelectedMonth(`${newY}-${newM}`);
  };

  // Open modal for new entry
  const handleOpenAddModal = (preset?: typeof QUICK_PRESETS[0]) => {
    setEditingExpense(null);
    setFormTitle(preset ? preset.title : '');
    setFormAmount(preset ? String(preset.amount) : '');
    setFormCategory(preset ? preset.category : 'tea');
    setFormDate(selectedDate || todayStr);
    setFormPaymentMode('cash');
    setFormSpentBy(user?.name || 'Warehouse Staff');
    setFormNotes('');
    setFormError(null);
    setIsModalOpen(true);
  };

  // Open modal for editing
  const handleOpenEditModal = (item: DailyExpenseItem) => {
    setEditingExpense(item);
    setFormTitle(item.title);
    setFormAmount(String(item.amount));
    setFormCategory(item.category);
    setFormDate(item.date);
    setFormPaymentMode(item.paymentMode);
    setFormSpentBy(item.spentBy);
    setFormNotes(item.notes || '');
    setFormError(null);
    setIsModalOpen(true);
  };

  // 1-Click Instant Quick Add
  const handleQuickAddInstant = async (preset: typeof QUICK_PRESETS[0]) => {
    setQuickAdding(preset.label);
    try {
      const res = await fetch('/api/daily-expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: preset.title,
          amount: preset.amount,
          category: preset.category,
          date: selectedDate || todayStr,
          paymentMode: 'cash',
          spentBy: user?.name || 'Warehouse Staff'
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to add quick expense');
      }

      setExpenses((prev) => [data.expense, ...prev]);
      triggerStatus(`Added: ${preset.title} (₹${preset.amount}) for ${selectedDate}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error adding preset';
      triggerStatus(msg, 'error');
    } finally {
      setQuickAdding(null);
    }
  };

  // Save Expense (Create or Update)
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formTitle.trim()) {
      setFormError('Expense title / description is required.');
      return;
    }

    const num = parseFloat(formAmount);
    if (isNaN(num) || num <= 0) {
      setFormError('Please enter a valid amount greater than ₹0.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingExpense) {
        // Update
        const res = await fetch(`/api/daily-expenses/${editingExpense.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: formTitle,
            amount: num,
            category: formCategory,
            date: formDate,
            paymentMode: formPaymentMode,
            spentBy: formSpentBy,
            notes: formNotes
          })
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to update expense');
        }

        setExpenses((prev) => prev.map((exp) => (exp.id === editingExpense.id ? data.expense : exp)));
        setIsModalOpen(false);
        triggerStatus(`Expense ${data.expense.expenseNo} updated successfully!`);
      } else {
        // Create
        const res = await fetch('/api/daily-expenses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: formTitle,
            amount: num,
            category: formCategory,
            date: formDate,
            paymentMode: formPaymentMode,
            spentBy: formSpentBy,
            notes: formNotes
          })
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to create expense');
        }

        setExpenses((prev) => [data.expense, ...prev]);
        setIsModalOpen(false);
        triggerStatus(`Expense recorded: ₹${data.expense.amount} (${data.expense.title})`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error saving expense';
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Expense
  const handleDeleteExpense = async (id: string, title: string, amount: number) => {
    if (!confirm(`Are you sure you want to delete expense record "${title}" (₹${amount})?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/daily-expenses/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to delete expense');
      }

      setExpenses((prev) => prev.filter((exp) => exp.id !== id));
      triggerStatus(`Expense deleted.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error deleting expense';
      triggerStatus(msg, 'error');
    }
  };

  // Handle Print Sheet
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Status Toast Alert */}
      {statusMsg && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-sm font-medium border backdrop-blur-md transition-all animate-in fade-in slide-in-from-bottom-3 ${
          statusMsg.type === 'success' 
            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' 
            : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
        }`}>
          <CheckCircle2 size={16} />
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Header & Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
              <Receipt size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight">
                Daily Expenses
              </h1>
              <p className="text-xs text-text-muted mt-0.5">
                Warehouse petty cash, tea, cartage, loading & monthly ledger management
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-2 rounded-xl bg-bg-secondary hover:bg-bg-tertiary border border-glass-border text-xs sm:text-sm font-semibold text-text-primary flex items-center gap-2 cursor-pointer transition-colors"
            title="Print daily expense report"
          >
            <Printer size={16} />
            <span className="hidden sm:inline">Print Sheet</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenAddModal()}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-md shadow-blue-600/20 active:scale-95 transition-all"
          >
            <Plus size={16} />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* KPI Cards: Daily Total vs Monthly Total */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 print:hidden">
        {/* Card 1: Selected Day Total */}
        <div className="p-5 rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <CalendarIcon size={14} className="text-amber-400" />
                {selectedDate === todayStr ? "Today's Total" : `Daily Total (${selectedDate})`}
              </span>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-amber-400 mt-2 flex items-center">
                <span>₹</span>
                <span>{selectedDayTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-mono font-semibold">
              {selectedDayCount} entries
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-glass-border/60 flex items-center justify-between text-xs text-text-muted">
            <span className="truncate">{formatDateDisplay(selectedDate)}</span>
            {selectedDate !== todayStr && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(todayStr);
                  setSelectedMonth(todayStr.slice(0, 7));
                }}
                className="text-blue-400 hover:underline font-medium cursor-pointer"
              >
                Go to Today
              </button>
            )}
          </div>
        </div>

        {/* Card 2: Monthly Total */}
        <div className="p-5 rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <CalendarDays size={14} className="text-blue-400" />
                Monthly Total
              </span>
              <div className="text-2xl sm:text-3xl font-bold font-mono text-blue-400 mt-2 flex items-center">
                <span>₹</span>
                <span>{selectedMonthTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-mono font-semibold">
              {selectedMonthCount} total items
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-glass-border/60 flex items-center justify-between text-xs text-text-muted">
            <span className="font-medium text-text-primary">{formatMonthDisplay(selectedMonth)}</span>
            <span className="text-[11px] text-text-muted">Full month summary</span>
          </div>
        </div>

        {/* Card 3: Top Categories Breakdown */}
        <div className="p-5 rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
              <Sparkles size={14} className="text-emerald-400" />
              Month Breakdown
            </span>
            <span className="text-[11px] text-text-muted">{selectedMonth}</span>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
            <div className="p-2 rounded-lg bg-bg-primary/50 border border-glass-border flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-text-muted truncate">
                <Coffee size={13} className="text-amber-400 shrink-0" /> Tea:
              </span>
              <span className="font-mono font-semibold text-text-primary">
                ₹{(monthlyCategoryTotals['tea'] || 0).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-bg-primary/50 border border-glass-border flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-text-muted truncate">
                <Truck size={13} className="text-blue-400 shrink-0" /> Cartage:
              </span>
              <span className="font-mono font-semibold text-text-primary">
                ₹{(monthlyCategoryTotals['cartage'] || 0).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-bg-primary/50 border border-glass-border flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-text-muted truncate">
                <Boxes size={13} className="text-emerald-400 shrink-0" /> Loading:
              </span>
              <span className="font-mono font-semibold text-text-primary">
                ₹{(monthlyCategoryTotals['loading'] || 0).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-bg-primary/50 border border-glass-border flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-text-muted truncate">
                <Package size={13} className="text-purple-400 shrink-0" /> Other:
              </span>
              <span className="font-mono font-semibold text-text-primary">
                ₹{((selectedMonthTotal - (monthlyCategoryTotals['tea'] || 0) - (monthlyCategoryTotals['cartage'] || 0) - (monthlyCategoryTotals['loading'] || 0)) || 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 1-Click Quick Add Presets Bar (Directly matching user prompt!) */}
      <div className="p-4 rounded-2xl bg-bg-secondary/50 border border-glass-border backdrop-blur-md space-y-3 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-1.5">
              <Sparkles size={14} className="text-amber-400" />
              1-Click Quick Add Presets:
            </span>
            <span className="text-[11px] text-text-muted">
              (Direct add for {selectedDate === todayStr ? 'Today' : selectedDate})
            </span>
          </div>
          <span className="text-[11px] text-text-muted">
            Click to record instantly or click &apos;+&apos; to edit before adding
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {QUICK_PRESETS.map((preset) => {
            const Icon = preset.icon;
            const isAdding = quickAdding === preset.label;
            return (
              <div 
                key={preset.label}
                className="flex items-center rounded-xl bg-bg-primary/80 border border-glass-border hover:border-blue-500/40 transition-all shadow-xs group"
              >
                <button
                  type="button"
                  onClick={() => handleQuickAddInstant(preset)}
                  disabled={Boolean(quickAdding)}
                  className="px-3 py-2 text-xs font-semibold text-text-primary hover:text-blue-400 flex items-center gap-2 cursor-pointer transition-colors"
                  title={`1-Click log ${preset.title} (₹${preset.amount})`}
                >
                  {isAdding ? (
                    <Loader2 size={14} className="animate-spin text-blue-400" />
                  ) : (
                    <Icon size={14} className="text-amber-400 group-hover:scale-110 transition-transform" />
                  )}
                  <span>+ {preset.label}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenAddModal(preset)}
                  className="px-2 py-2 text-text-muted hover:text-text-primary border-l border-glass-border hover:bg-white/5 rounded-r-xl cursor-pointer"
                  title="Customize amount / date before adding"
                >
                  <Edit3 size={12} />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Date Navigation & Filter Bar */}
      <div className="p-4 rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
        {/* Left: View Mode Toggle & Date Stepper */}
        <div className="flex flex-wrap items-center gap-3">
          {/* View Toggle */}
          <div className="flex items-center p-1 rounded-xl bg-bg-primary/80 border border-glass-border">
            <button
              type="button"
              onClick={() => setViewMode('day')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                viewMode === 'day' 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              Day View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                viewMode === 'month' 
                  ? 'bg-blue-600 text-white shadow-xs' 
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              Month Ledger
            </button>
          </div>

          {/* If Day View: Date Stepper & Picker */}
          {viewMode === 'day' ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStepDay(-1)}
                className="p-1.5 rounded-lg bg-bg-primary border border-glass-border text-text-muted hover:text-text-primary cursor-pointer transition-colors"
                title="Previous Day"
              >
                <ChevronLeft size={16} />
              </button>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setSelectedMonth(e.target.value.slice(0, 7));
                }}
                className="px-2.5 py-1.5 rounded-lg bg-bg-primary border border-glass-border text-xs font-semibold text-text-primary outline-none focus:border-blue-500 cursor-pointer"
              />
              <button
                type="button"
                onClick={() => handleStepDay(1)}
                className="p-1.5 rounded-lg bg-bg-primary border border-glass-border text-text-muted hover:text-text-primary cursor-pointer transition-colors"
                title="Next Day"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          ) : (
            /* Month Picker */
            <div className="flex items-center gap-2">
              <span className="text-xs text-text-muted">Select Month:</span>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-bg-primary border border-glass-border text-xs font-semibold text-text-primary outline-none focus:border-blue-500 cursor-pointer"
              />
            </div>
          )}
        </div>

        {/* Right: Filters & Search */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Category Dropdown */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-bg-primary border border-glass-border text-xs font-medium text-text-primary outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="all">All Categories</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>

          {/* Payment Mode Dropdown */}
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-bg-primary border border-glass-border text-xs font-medium text-text-primary outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="all">All Modes</option>
            <option value="cash">Cash Only</option>
            <option value="online">Online / UPI</option>
            <option value="bank_transfer">Bank Transfer</option>
          </select>

          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={14} />
            <input
              type="text"
              placeholder="Search expenses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-xl bg-bg-primary border border-glass-border text-xs text-text-primary placeholder:text-text-muted outline-none focus:border-blue-500 w-36 sm:w-48"
            />
          </div>
        </div>
      </div>

      {/* Printable Header (Visible only when printing) */}
      <div className="hidden print:block space-y-2 border-b pb-4 mb-4">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-black">GODOWN WAREHOUSE MANAGEMENT</h1>
            <p className="text-sm text-gray-600">Daily Petty Cash & Expense Statement</p>
          </div>
          <div className="text-right text-xs text-gray-700">
            <div><strong>Period:</strong> {viewMode === 'day' ? formatDateDisplay(selectedDate) : formatMonthDisplay(selectedMonth)}</div>
            <div><strong>Printed On:</strong> {new Date().toLocaleString('en-IN')}</div>
          </div>
        </div>
      </div>

      {/* Main Expenses Table */}
      <div className="rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-glass-border bg-bg-primary/50 text-text-muted text-[11px] sm:text-xs uppercase font-semibold tracking-wider">
                <th className="py-3 px-4"># No</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Expense Item</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Paid By</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4 text-right">Amount (₹)</th>
                <th className="py-3 px-4 text-center print:hidden">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border/40">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-text-muted">
                    <Receipt size={32} className="mx-auto mb-2 opacity-30 text-amber-400" />
                    <p className="font-medium text-sm text-text-primary">No expense records found</p>
                    <p className="text-xs text-text-muted mt-1">
                      {viewMode === 'day' 
                        ? `No expenses recorded for ${selectedDate}.` 
                        : `No expense entries recorded for ${selectedMonth}.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleOpenAddModal()}
                      className="mt-3.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Plus size={14} />
                      <span>Add New Expense</span>
                    </button>
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((item, idx) => {
                  const catMeta = EXPENSE_CATEGORIES.find((c) => c.id === item.category) || EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];
                  const CatIcon = catMeta.icon;

                  return (
                    <tr key={item.id} className="hover:bg-white/[0.02] transition-colors group">
                      <td className="py-3 px-4 font-mono text-xs text-text-muted">
                        {item.expenseNo || `EXP-${idx + 1}`}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-text-secondary whitespace-nowrap">
                        {item.date}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-text-primary">{item.title}</div>
                        {item.notes && (
                          <div className="text-[11px] text-text-muted truncate max-w-xs">{item.notes}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${catMeta.color}`}>
                          <CatIcon size={12} />
                          <span>{catMeta.label}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-text-secondary text-xs">
                        {item.spentBy}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 text-xs text-text-muted capitalize">
                          {item.paymentMode === 'cash' ? (
                            <Banknote size={13} className="text-emerald-400" />
                          ) : (
                            <CreditCard size={13} className="text-blue-400" />
                          )}
                          <span>{item.paymentMode}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-amber-400 text-sm whitespace-nowrap">
                        ₹{item.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-center print:hidden">
                        <div className="flex items-center justify-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(item)}
                            className="p-1.5 rounded-lg text-text-muted hover:text-blue-400 hover:bg-blue-500/10 cursor-pointer transition-colors"
                            title="Edit Expense"
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(item.id, item.title, item.amount)}
                            className="p-1.5 rounded-lg text-text-muted hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors"
                            title="Delete Expense"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {/* Total Footer Row */}
            {filteredExpenses.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-glass-border bg-bg-primary/80 font-bold text-xs sm:text-sm">
                  <td colSpan={6} className="py-3.5 px-4 text-right text-text-primary uppercase tracking-wider font-semibold">
                    {viewMode === 'day' ? `Daily Total (${selectedDate}):` : `Monthly Ledger Total (${selectedMonth}):`}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-base font-extrabold text-amber-400 whitespace-nowrap">
                    ₹{displayedTotal.toLocaleString('en-IN')}
                  </td>
                  <td className="print:hidden"></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Printable Signatures (Visible only when printing) */}
      <div className="hidden print:grid grid-cols-3 gap-8 pt-12 mt-12 border-t border-gray-300 text-xs text-center text-black">
        <div>
          <div className="border-t border-black pt-2 font-semibold">Prepared By (Staff)</div>
        </div>
        <div>
          <div className="border-t border-black pt-2 font-semibold">Verified By (Manager)</div>
        </div>
        <div>
          <div className="border-t border-black pt-2 font-semibold">Approved By (Admin)</div>
        </div>
      </div>

      {/* Modal: Create or Edit Expense */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div 
            className="w-full max-w-lg rounded-2xl bg-bg-secondary border border-glass-border p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-glass-border pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-sm">
                  <Receipt size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-text-primary">
                    {editingExpense ? 'Edit Daily Expense' : 'Add Daily Expense'}
                  </h3>
                  <p className="text-xs text-text-muted mt-0.5">
                    Enter petty cash, tea, tempo, loading or miscellaneous details
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmitForm} className="space-y-4">
              {/* Quick Title Chips */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-text-secondary block">
                  Quick Select or Custom Title:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PRESETS.map((p) => (
                    <button
                      key={p.title}
                      type="button"
                      onClick={() => {
                        setFormTitle(p.title);
                        setFormCategory(p.category);
                        if (!formAmount) setFormAmount(String(p.amount));
                      }}
                      className="px-2.5 py-1 rounded-lg bg-bg-primary border border-glass-border text-[11px] text-text-secondary hover:text-text-primary hover:border-blue-500/50 cursor-pointer"
                    >
                      {p.title}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title & Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-semibold text-text-secondary block">
                    Expense Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tea for staff, Tempo cartage"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-glass-border text-xs sm:text-sm text-text-primary outline-none focus:border-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-text-secondary block">
                    Amount (₹) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted font-bold">₹</span>
                    <input
                      type="number"
                      required
                      min="1"
                      step="any"
                      placeholder="100"
                      value={formAmount}
                      onChange={(e) => setFormAmount(e.target.value)}
                      className="w-full pl-7 pr-3 py-2 rounded-xl bg-bg-primary border border-glass-border text-xs sm:text-sm font-mono font-bold text-amber-400 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Category & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-text-secondary block">
                    Category *
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-glass-border text-xs sm:text-sm text-text-primary outline-none focus:border-blue-500 cursor-pointer"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-text-secondary block">
                    Expense Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-glass-border text-xs sm:text-sm text-text-primary outline-none focus:border-blue-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Payment Mode & Spent By */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-text-secondary block">
                    Payment Mode
                  </label>
                  <select
                    value={formPaymentMode}
                    onChange={(e) => setFormPaymentMode(e.target.value as 'cash' | 'online' | 'bank_transfer' | 'cheque')}
                    className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-glass-border text-xs sm:text-sm text-text-primary outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="cash">Cash</option>
                    <option value="online">Online / UPI (Paytm/GPay)</option>
                    <option value="bank_transfer">Bank Transfer / NEFT</option>
                    <option value="cheque">Cheque</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-text-secondary block">
                    Spent / Paid By
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ramesh, Warehouse Admin"
                    value={formSpentBy}
                    onChange={(e) => setFormSpentBy(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-glass-border text-xs sm:text-sm text-text-primary outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-text-secondary block">
                  Notes / Remarks (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 5 cups tea + biscuits"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-bg-primary border border-glass-border text-xs sm:text-sm text-text-primary outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-glass-border">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-bg-primary hover:bg-white/5 border border-glass-border text-xs sm:text-sm text-text-muted hover:text-text-primary cursor-pointer transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-md shadow-blue-600/20 disabled:opacity-50 transition-all"
                >
                  {isSubmitting && <Loader2 size={15} className="animate-spin" />}
                  <span>{editingExpense ? 'Save Changes' : 'Record Expense'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
