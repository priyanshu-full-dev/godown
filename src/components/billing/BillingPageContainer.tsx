'use client';

import React, { useState, useEffect } from 'react';
import BillingView, { ChallanRecord } from './BillingView';
import { Product } from '@/lib/data';

export default function BillingPageContainer() {
  const [challans, setChallans] = useState<ChallanRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [nextChallanNo, setNextChallanNo] = useState<string>('1');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      try {
        const [challansRes, productsRes] = await Promise.allSettled([
          fetch('/api/challans'),
          fetch('/api/products')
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
      nextChallanNo={nextChallanNo}
    />
  );
}

