'use client';

import React, { useState, useEffect } from 'react';
import SalesPersonsView, { SalesPersonItem } from './SalesPersonsView';

export default function SalesPersonsPageContainer() {
  const [salesPersons, setSalesPersons] = useState<SalesPersonItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      try {
        const res = await fetch('/api/sales-persons');
        if (res.ok) {
          const data = await res.json();
          if (!isCancelled && data.success && Array.isArray(data.data)) {
            setSalesPersons(data.data);
          }
        }
      } catch (err) {
        console.error('Failed to load sales persons:', err);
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
        <span className="text-xs text-text-muted">Loading sales persons...</span>
      </div>
    );
  }

  return <SalesPersonsView initialSalesPersons={salesPersons} />;
}

