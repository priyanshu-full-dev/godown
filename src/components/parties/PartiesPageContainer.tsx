'use client';

import React, { useState, useEffect } from 'react';
import PartiesView, { PartyRecord } from './PartiesView';

export default function PartiesPageContainer() {
  const [parties, setParties] = useState<PartyRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isCancelled = false;

    async function loadParties() {
      try {
        const res = await fetch('/api/parties');
        if (res.ok) {
          const data = await res.json();
          if (!isCancelled && data.success && Array.isArray(data.data)) {
            setParties(data.data);
          }
        }
      } catch (err) {
        console.error('Failed to load parties:', err);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadParties();

    return () => {
      isCancelled = true;
    };
  }, []);

  if (isLoading && parties.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-blue-500/20 border-t-blue-500 animate-spin" />
        <span className="text-xs text-text-muted">Loading warehouse parties...</span>
      </div>
    );
  }

  return <PartiesView initialParties={parties} />;
}

