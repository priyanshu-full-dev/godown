'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import BillingView, { ChallanRecord } from './BillingView';
import { PartyRecord } from '@/components/parties/PartiesView';
import { SalesPersonItem } from '@/components/sales-persons/SalesPersonsView';
import { Product } from '@/lib/data';

interface BillingPageContainerProps {
  initialMode?: 'list' | 'create';
}

function BillingContent({ initialMode = 'list' }: BillingPageContainerProps) {
  const searchParams = useSearchParams();
  const preselectedPartyName = searchParams.get('partyName') || '';

  const [challans, setChallans] = useState<ChallanRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [parties, setParties] = useState<PartyRecord[]>([]);
  const [salesPersons, setSalesPersons] = useState<SalesPersonItem[]>([]);
  const [nextChallanNo, setNextChallanNo] = useState<string>('101');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      try {
        const [challansRes, productsRes, partiesRes, spRes] = await Promise.allSettled([
          fetch('/api/challans'),
          fetch('/api/products'),
          fetch('/api/parties'),
          fetch('/api/sales-persons')
        ]);

        if (challansRes.status === 'fulfilled') {
          const cData = await challansRes.value.json();
          if (!isCancelled && cData.success && Array.isArray(cData.data)) {
            setChallans(cData.data);
            if (cData.nextChallanNo) {
              setNextChallanNo(cData.nextChallanNo);
            }
          }
        }

        if (productsRes.status === 'fulfilled') {
          const pData = await productsRes.value.json();
          if (!isCancelled && pData.success && Array.isArray(pData.data)) {
            setProducts(pData.data);
          }
        }

        if (partiesRes.status === 'fulfilled') {
          const partData = await partiesRes.value.json();
          if (!isCancelled && partData.success && Array.isArray(partData.data)) {
            setParties(partData.data);
          }
        }

        if (spRes.status === 'fulfilled') {
          const spData = await spRes.value.json();
          if (!isCancelled && spData.success && Array.isArray(spData.data)) {
            setSalesPersons(spData.data);
          }
        }
      } catch (err) {
        console.error('Failed to load billing data:', err);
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

  if (isLoading && challans.length === 0 && products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-blue-500/20 border-t-blue-500 animate-spin" />
        <span className="text-xs text-text-muted">Loading warehouse challans & billing...</span>
      </div>
    );
  }

  return (
    <BillingView
      initialChallans={challans}
      products={products}
      parties={parties}
      salesPersons={salesPersons}
      nextChallanNo={nextChallanNo}
      preselectedPartyName={preselectedPartyName}
      initialMode={initialMode}
    />
  );
}

export default function BillingPageContainer({ initialMode = 'list' }: BillingPageContainerProps = {}) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[350px] gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-blue-500/20 border-t-blue-500 animate-spin" />
          <span className="text-xs text-text-muted">Loading billing...</span>
        </div>
      }
    >
      <BillingContent initialMode={initialMode} />
    </Suspense>
  );
}
