'use client';

import React, { useState, useEffect } from 'react';
import UsersView, { UserItem } from './UsersView';
import { ChallanRecord } from '../billing/BillingView';

export default function UsersPageContainer() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [challans, setChallans] = useState<ChallanRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      try {
        const [usersRes, challansRes] = await Promise.allSettled([
          fetch('/api/users'),
          fetch('/api/challans')
        ]);

        if (usersRes.status === 'fulfilled') {
          const data = await usersRes.value.json();
          if (!isCancelled && data.success && Array.isArray(data.data)) {
            setUsers(data.data);
          }
        }

        if (challansRes.status === 'fulfilled') {
          const chData = await challansRes.value.json();
          if (!isCancelled && chData.success && Array.isArray(chData.data)) {
            setChallans(chData.data);
          }
        }
      } catch (err) {
        console.error('Failed to load users or challans:', err);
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

  if (isLoading && users.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-purple-500/20 border-t-purple-500 animate-spin" />
        <span className="text-xs text-text-muted">Loading warehouse users & accounts...</span>
      </div>
    );
  }

  return <UsersView initialUsers={users} initialChallans={challans} />;
}
