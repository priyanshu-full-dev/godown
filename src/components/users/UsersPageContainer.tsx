'use client';

import React, { useState, useEffect } from 'react';
import UsersView, { UserItem } from './UsersView';

export default function UsersPageContainer() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isCancelled = false;

    async function loadUsers() {
      try {
        const res = await fetch('/api/users');
        if (res.ok) {
          const data = await res.json();
          if (!isCancelled && data.success && Array.isArray(data.data)) {
            setUsers(data.data);
          }
        }
      } catch (err) {
        console.error('Failed to load users:', err);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadUsers();

    return () => {
      isCancelled = true;
    };
  }, []);

  if (isLoading && users.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-purple-500/20 border-t-purple-500 animate-spin" />
        <span className="text-xs text-text-muted">Loading warehouse users...</span>
      </div>
    );
  }

  return <UsersView initialUsers={users} />;
}

