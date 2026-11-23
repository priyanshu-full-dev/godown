'use client';

import React, { useState, useEffect, useCallback } from 'react';
import StockIntakeView, { StockIntakeRecord } from './StockIntakeView';
import { Product } from '@/lib/data';

export default function StockIntakePageContainer() {
  const [intakes, setIntakes] = useState<StockIntakeRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [nextSuggestedNumber, setNextSuggestedNumber] = useState<string>('IN-01');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load stock intakes and products from MongoDB API on mount
  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      try {
        const [intakeRes, prodRes] = await Promise.allSettled([
          fetch('/api/stock-intake'),
          fetch('/api/products')
        ]);

        if (intakeRes.status === 'fulfilled') {
          const iData = await intakeRes.value.json();
          if (!isCancelled && iData.success && Array.isArray(iData.data)) {
            setIntakes(iData.data);
            if (iData.nextNumber) {
              setNextSuggestedNumber(iData.nextNumber);
            }
          }
        }

        if (prodRes.status === 'fulfilled') {
          const pData = await prodRes.value.json();
          if (!isCancelled && Array.isArray(pData.data)) {
            setProducts(pData.data);
          }
        }
      } catch (err) {
        console.error('Failed to load stock intakes or products:', err);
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

  // Handle saving new stock intake (+ increasing stock)
  const handleSaveIntake = useCallback(async (newIntakeData: Omit<StockIntakeRecord, 'id'>) => {
    try {
      const res = await fetch('/api/stock-intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newIntakeData)
      });
      const data = await res.json();

      if (data.success && data.data) {
        // Optimistically add to intake list
        const createdIntake: StockIntakeRecord = {
          ...newIntakeData,
          id: data.data.id || `intake-${Date.now()}`
        };
        setIntakes(prev => [createdIntake, ...prev]);

        // Refresh products to get updated stock counts across godown
        try {
          const pRes = await fetch('/api/products');
          const pData = await pRes.json();
          if (Array.isArray(pData.data)) {
            setProducts(pData.data);
          }
        } catch (e) {
          console.warn('Silent refresh products error:', e);
        }

        return { success: true, message: data.message };
      } else {
        return { success: false, error: data.error || 'Failed to save stock intake' };
      }
    } catch (err) {
      console.error('Save stock intake error:', err);
      return { success: false, error: 'Network error while recording stock intake' };
    }
  }, []);

  // Handle deleting intake
  const handleDeleteIntake = useCallback(async (id: string, rollback: boolean) => {
    try {
      const res = await fetch(`/api/stock-intake?id=${id}&rollback=${rollback}`, {
        method: 'DELETE'
      });
      const data = await res.json();

      if (data.success) {
        setIntakes(prev => prev.filter(it => it.id !== id));
        if (rollback) {
          // Refresh products
          const pRes = await fetch('/api/products');
          const pData = await pRes.json();
          if (Array.isArray(pData.data)) {
            setProducts(pData.data);
          }
        }
        return { success: true };
      } else {
        return { success: false, error: data.error || 'Failed to delete' };
      }
    } catch (err) {
      console.error('Delete stock intake error:', err);
      return { success: false, error: 'Network error while deleting intake' };
    }
  }, []);

  if (isLoading && intakes.length === 0 && products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-3 text-text-muted">
        <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
        <span className="text-xs font-medium">Loading stock intake records & inventory...</span>
      </div>
    );
  }

  return (
    <StockIntakeView 
      initialIntakes={intakes}
      products={products}
      nextSuggestedNumber={nextSuggestedNumber}
      onSaveIntake={handleSaveIntake}
      onDeleteIntake={handleDeleteIntake}
    />
  );
}
