'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import UsersView, { UserItem } from './UsersView';
import { ChallanRecord } from '../billing/BillingView';

interface UsersPageContainerProps {
  initialUserId?: string;
}

export default function UsersPageContainer({ initialUserId }: UsersPageContainerProps = {}) {
  const router = useRouter();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [challans, setChallans] = useState<ChallanRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const canAccessUsers = Boolean(
    user && (user.role === 'admin' || user.role === 'super_admin' || user.allowedMenus?.includes('users'))
  );

  // If user lacks permission, redirect immediately to their first allowed module or overview
  useEffect(() => {
    if (!isAuthLoading && user && !canAccessUsers) {
      const fallback = (Array.isArray(user.allowedMenus) && user.allowedMenus[0]) || 'overview';
      router.replace(`/${fallback}`);
    }
  }, [isAuthLoading, user, canAccessUsers, router]);

  useEffect(() => {
    if (!canAccessUsers) return;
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
  }, [canAccessUsers]);

  if (!isAuthLoading && user && !canAccessUsers) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-3 text-center p-6">
        <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center font-bold">
          <ShieldAlert size={24} />
        </div>
        <h2 className="text-base font-bold text-text-primary">Access Restricted</h2>
        <p className="text-xs text-text-muted max-w-sm">
          You do not have permission to view or manage warehouse user credentials. Redirecting to your assigned modules...
        </p>
      </div>
    );
  }

  if (isLoading && users.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-purple-500/20 border-t-purple-500 animate-spin" />
        <span className="text-xs text-text-muted">Loading warehouse users & accounts...</span>
      </div>
    );
  }

  return (
    <UsersView 
      initialUsers={users} 
      initialChallans={challans} 
      initialUserId={initialUserId}
    />
  );
}
