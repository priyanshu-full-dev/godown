'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardView from './DashboardView';
import { Product } from '@/lib/data';
import { ChallanRecord } from '../billing/BillingView';
import { useAuth } from '@/context/AuthContext';

export interface DailyExpenseItem {
  id: string;
  expenseNo: string;
  date: string;
  title: string;
  category: string;
  amount: number;
  paymentMode: string;
  spentBy: string;
  branch: string;
  notes?: string;
  voucherNo?: string;
  createdAt?: string;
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
  branch?: string;
  items: Array<{
    productId: string;
    productName: string;
    productCode: string;
    category?: string;
    color?: string;
    size?: string;
    quantity: number;
    unit?: string;
    rate?: number;
    amount?: number;
  }>;
  totalPieces: number;
  totalAmount: number;
  notes?: string;
  status: string;
  createdAt?: string;
}

export default function OverviewContainer() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [challans, setChallans] = useState<ChallanRecord[]>([]);
  const [expenses, setExpenses] = useState<DailyExpenseItem[]>([]);
  const [stockIntakes, setStockIntakes] = useState<StockIntakeRecord[]>([]);
  const [expenseStats, setExpenseStats] = useState<{
    dailyTotal: number;
    monthlyTotal: number;
    categoryTotals: Record<string, { total: number; count: number }>;
  } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Restrict Overview strictly to Admin and Manager (and Super Admin)
  useEffect(() => {
    if (!isAuthLoading && user && user.role !== 'admin' && user.role !== 'manager' && user.role !== 'super_admin') {
      router.replace('/billing');
    }
  }, [user, isAuthLoading, router]);

  useEffect(() => {
    if (!isAuthLoading && user && user.role !== 'admin' && user.role !== 'manager' && user.role !== 'super_admin') {
      return;
    }
    let isCancelled = false;

    async function loadData() {
      try {
        const [prodRes, chRes, expRes, intakeRes] = await Promise.allSettled([
          fetch('/api/products'),
          fetch('/api/challans'),
          fetch('/api/daily-expenses'),
          fetch('/api/stock-intake')
        ]);

        if (prodRes.status === 'fulfilled') {
          const prodData = await prodRes.value.json();
          if (!isCancelled && prodData.success && Array.isArray(prodData.data)) {
            setProducts(prodData.data);
          }
        }

        if (chRes.status === 'fulfilled') {
          const chData = await chRes.value.json();
          if (!isCancelled && chData.success && Array.isArray(chData.data)) {
            setChallans(chData.data);
          }
        }

        if (expRes.status === 'fulfilled') {
          const expData = await expRes.value.json();
          if (!isCancelled && expData.success) {
            if (Array.isArray(expData.expenses)) {
              setExpenses(expData.expenses);
            }
            if (expData.stats) {
              setExpenseStats({
                dailyTotal: expData.stats.dailyTotal || 0,
                monthlyTotal: expData.stats.monthlyTotal || 0,
                categoryTotals: expData.stats.categoryTotals || {}
              });
            }
          }
        }

        if (intakeRes.status === 'fulfilled') {
          const intakeData = await intakeRes.value.json();
          if (!isCancelled && intakeData.success && Array.isArray(intakeData.data)) {
            setStockIntakes(intakeData.data);
          }
        }
      } catch (err) {
        console.error('Failed to load overview data:', err);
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
  }, [user, isAuthLoading]);

  if (!isAuthLoading && user && user.role !== 'admin' && user.role !== 'manager' && user.role !== 'super_admin') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-3 text-text-muted">
        <span className="text-xs font-medium">Access Restricted. Overview is only accessible to Admin and Manager.</span>
      </div>
    );
  }

  if (isLoading && products.length === 0 && challans.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-3 text-text-muted">
        <div className="w-8 h-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
        <span className="text-xs font-medium">Loading warehouse overview...</span>
      </div>
    );
  }

  return (
    <DashboardView 
      products={products} 
      challans={challans}
      expenses={expenses}
      stockIntakes={stockIntakes}
      expenseStats={expenseStats}
    />
  );
}
