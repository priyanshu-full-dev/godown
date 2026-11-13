'use client';

import React, { useState, useEffect } from 'react';
import SalesPersonsView, { SalesPersonItem } from './SalesPersonsView';
import { ChallanRecord } from '../billing/BillingView';

export default function SalesPersonsPageContainer() {
  const [salesPersons, setSalesPersons] = useState<SalesPersonItem[]>([]);
  const [challans, setChallans] = useState<ChallanRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      try {
        const [spRes, chRes] = await Promise.allSettled([
          fetch('/api/sales-persons'),
          fetch('/api/challans')
        ]);

        if (spRes.status === 'fulfilled') {
          const data = await spRes.value.json();
          if (!isCancelled && data.success && Array.isArray(data.data)) {
            setSalesPersons(data.data);
          }
        }

        if (chRes.status === 'fulfilled') {
          const chData = await chRes.value.json();
          if (!isCancelled && chData.success && Array.isArray(chData.data)) {
            setChallans(chData.data);
          }
        }
      } catch (err) {
        console.error('Failed to load sales persons or challans:', err);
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

  if (isLoading && salesPersons.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-amber-500/20 border-t-amber-500 animate-spin" />
        <span className="text-xs text-text-muted">Loading sales persons & sales...</span>
      </div>
    );
  }

  return (
    <SalesPersonsView 
      initialSalesPersons={salesPersons} 
      initialChallans={challans}
    />
  );
}

