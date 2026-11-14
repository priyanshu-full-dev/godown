'use client';

import React, { useState, useEffect } from 'react';
import PartiesView, { PartyRecord } from './PartiesView';
import { ChallanRecord } from '../billing/BillingView';

export default function PartiesPageContainer() {
  const [parties, setParties] = useState<PartyRecord[]>([]);
  const [challans, setChallans] = useState<ChallanRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      try {
        const [partiesRes, challansRes] = await Promise.allSettled([
          fetch('/api/parties'),
          fetch('/api/challans')
        ]);

        if (partiesRes.status === 'fulfilled') {
          const data = await partiesRes.value.json();
          if (!isCancelled && data.success && Array.isArray(data.data)) {
            setParties(data.data);
          }
        }

        if (challansRes.status === 'fulfilled') {
          const chData = await challansRes.value.json();
          if (!isCancelled && chData.success && Array.isArray(chData.data)) {
            setChallans(chData.data);
          }
        }
      } catch (err) {
        console.error('Failed to load parties or challans:', err);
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

  if (isLoading && parties.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-blue-500/20 border-t-blue-500 animate-spin" />
        <span className="text-xs text-text-muted">Loading warehouse parties & sales...</span>
      </div>
    );
  }

  return <PartiesView initialParties={parties} initialChallans={challans} />;
}

