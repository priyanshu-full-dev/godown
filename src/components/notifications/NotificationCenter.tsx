'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Bell, 
  RotateCcw, 
  Check, 
  FolderPlus, 
  Trash2, 
  FileText, 
  Package, 
  X, 
  CheckCheck,
  Clock,
  Crown
} from 'lucide-react';

export interface AuditNotificationItem {
  id: string;
  title: string;
  description: string;
  type: string;
  actor: {
    id?: string;
    name: string;
    phone?: string;
    role: string;
  };
  payload: Record<string, unknown>;
  isUndone: boolean;
  undoneAt?: string;
  undoneBy?: string;
  isRead: boolean;
  createdAt: string;
}

interface NotificationCenterProps {
  userRole?: string;
}

// Relative time formatter
function formatTimeAgo(dateStr: string): string {
  try {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    if (diffSecs < 60) return 'Just now';
    const diffMins = Math.floor(diffSecs / 60);
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  } catch {
    return 'Recently';
  }
}

export default function NotificationCenter({ userRole = 'super_admin' }: NotificationCenterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AuditNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [undoingId, setUndoingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'categories' | 'products' | 'challans'>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Fetch notifications from server
  const fetchNotifications = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const res = await fetch('/api/notifications?limit=50');
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setNotifications(data.data);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (err) {
      console.warn('Failed to fetch notifications:', err);
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  // Poll for new notifications every 20 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchNotifications(true);
    }, 0);
    const interval = setInterval(() => {
      fetchNotifications(true);
    }, 20000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [fetchNotifications]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  // Mark all as read
  const handleMarkAllRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true })
      });
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  // Perform Undo action
  const handleUndo = async (item: AuditNotificationItem) => {
    if (item.isUndone || undoingId) return;
    setUndoingId(item.id);

    try {
      const res = await fetch('/api/notifications/undo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId: item.id })
      });
      const data = await res.json();

      if (data.success) {
        setNotifications(prev =>
          prev.map(n => (n.id === item.id ? { ...n, isUndone: true, undoneBy: userRole === 'super_admin' ? 'Super Admin' : 'Admin' } : n))
        );
        setToastMessage(data.message || 'Action undone successfully!');
        setTimeout(() => setToastMessage(null), 4000);
      } else {
        setToastMessage(data.error || 'Failed to undo action');
        setTimeout(() => setToastMessage(null), 4000);
      }
    } catch (err) {
      console.error('Error undoing action:', err);
      setToastMessage('Network error while performing undo');
      setTimeout(() => setToastMessage(null), 4000);
    } finally {
      setUndoingId(null);
    }
  };

  // Filtered notifications list
  const filteredNotifications = notifications.filter(item => {
    if (activeTab === 'categories') return item.type.startsWith('category');
    if (activeTab === 'products') return item.type.startsWith('product');
    if (activeTab === 'challans') return item.type.startsWith('challan');
    return true;
  });

  return (
    <div className="relative" ref={containerRef}>
      {/* Toast confirmation */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-3 sm:p-4 rounded-2xl bg-emerald-600 text-white shadow-2xl flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-bottom-3">
          <Check size={16} className="shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Bell Icon Trigger */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen && unreadCount > 0) {
            handleMarkAllRead();
          }
        }}
        className={`glass-button p-2 text-text-secondary hover:text-text-primary rounded-xl flex items-center justify-center cursor-pointer active:scale-95 transition-all relative ${
          isOpen ? 'bg-bg-tertiary text-blue-500 border-blue-500/40 shadow-xs' : ''
        }`}
        title="Super Admin Activity & Undo Notifications"
        aria-label="Activity Notifications"
      >
        <Bell size={18} className={unreadCount > 0 ? 'text-amber-400 animate-[wiggle_1s_ease-in-out_infinite]' : ''} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-rose-500 text-white font-mono font-bold text-[0.62rem] min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center shadow-md animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Flyout Panel */}
      {isOpen && (
        <div className="fixed inset-x-2 top-16 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2 w-auto sm:w-[420px] max-w-[440px] rounded-2xl bg-bg-secondary/95 backdrop-blur-2xl border border-glass-border shadow-2xl z-50 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-3 sm:p-4 border-b border-glass-border flex items-center justify-between gap-2 bg-gradient-to-r from-blue-500/10 via-purple-500/5 to-transparent">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-blue-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Crown size={16} />
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs sm:text-sm font-bold text-text-primary truncate">
                    Audit & Activity Center
                  </h3>
                  <span className="px-1.5 py-0.2 rounded-full text-[0.58rem] font-bold bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30">
                    {userRole === 'super_admin' ? 'Super Admin' : userRole === 'manager' ? 'Manager' : 'Admin'}
                  </span>
                </div>
                <span className="text-[0.65rem] text-text-muted truncate">
                  Live user changes with instant one-click Undo
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="p-1.5 text-text-muted hover:text-blue-500 rounded-lg hover:bg-bg-tertiary transition-colors"
                  title="Mark all as read"
                >
                  <CheckCheck size={16} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-text-muted hover:text-text-primary rounded-lg hover:bg-bg-tertiary transition-colors"
                title="Close"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 px-3 py-2 border-b border-glass-border bg-bg-tertiary/40 overflow-x-auto text-[0.68rem] font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer shrink-0 ${
                activeTab === 'all' 
                  ? 'bg-blue-600 text-white font-bold shadow-xs' 
                  : 'text-text-muted hover:text-text-primary hover:bg-bg-secondary'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer shrink-0 ${
                activeTab === 'categories' 
                  ? 'bg-blue-600 text-white font-bold shadow-xs' 
                  : 'text-text-muted hover:text-text-primary hover:bg-bg-secondary'
              }`}
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer shrink-0 ${
                activeTab === 'products' 
                  ? 'bg-blue-600 text-white font-bold shadow-xs' 
                  : 'text-text-muted hover:text-text-primary hover:bg-bg-secondary'
              }`}
            >
              Products
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('challans')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer shrink-0 ${
                activeTab === 'challans' 
                  ? 'bg-blue-600 text-white font-bold shadow-xs' 
                  : 'text-text-muted hover:text-text-primary hover:bg-bg-secondary'
              }`}
            >
              Challans
            </button>
          </div>

          {/* Notifications Scroll List */}
          <div className="max-h-[380px] overflow-y-auto divide-y divide-glass-border/40 p-2 flex flex-col gap-1.5">
            {isLoading && notifications.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-text-muted">
                <div className="w-5 h-5 rounded-full border-2 border-blue-500/30 border-t-blue-500 animate-spin" />
                <span className="text-xs">Loading audit logs...</span>
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="py-12 px-4 flex flex-col items-center justify-center text-center gap-2 text-text-muted">
                <div className="w-10 h-10 rounded-2xl bg-bg-tertiary flex items-center justify-center text-text-muted/60">
                  <Check size={20} />
                </div>
                <span className="text-xs font-semibold text-text-secondary">No recent activities</span>
                <span className="text-[0.68rem] text-text-muted max-w-[240px]">
                  When any user adds a category, deletes a product, or issues a challan, it will appear here with an instant Undo option.
                </span>
              </div>
            ) : (
              filteredNotifications.map(item => {
                const isCat = item.type.startsWith('category');
                const isChallan = item.type.startsWith('challan');
                const isDelete = item.type.includes('delete');

                const icon = isCat ? (
                  <FolderPlus size={15} className="text-cyan-400" />
                ) : isDelete ? (
                  <Trash2 size={15} className="text-rose-400" />
                ) : isChallan ? (
                  <FileText size={15} className="text-amber-400" />
                ) : (
                  <Package size={15} className="text-emerald-400" />
                );

                const iconBg = isDelete
                  ? 'bg-rose-500/15 border-rose-500/25'
                  : isCat
                    ? 'bg-cyan-500/15 border-cyan-500/25'
                    : isChallan
                      ? 'bg-amber-500/15 border-amber-500/25'
                      : 'bg-emerald-500/15 border-emerald-500/25';

                return (
                  <div
                    key={item.id}
                    className={`p-2.5 sm:p-3 rounded-xl transition-all border ${
                      item.isUndone
                        ? 'bg-bg-tertiary/30 border-glass-border/30 opacity-70'
                        : !item.isRead
                          ? 'bg-blue-500/5 hover:bg-blue-500/10 border-blue-500/25'
                          : 'bg-bg-tertiary/50 hover:bg-bg-tertiary border-glass-border/40'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {/* Icon */}
                      <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs ${iconBg}`}>
                        {icon}
                      </div>

                      {/* Content */}
                      <div className="flex flex-col min-w-0 flex-1 gap-1">
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-bold text-text-primary truncate">
                              {item.title}
                            </span>
                            {/* Actor Badge */}
                            <span className="inline-flex items-center px-1.5 py-0.2 rounded-md bg-bg-secondary text-[0.62rem] font-semibold text-text-secondary border border-glass-border truncate max-w-[130px]">
                              👤 {item.actor.name}
                            </span>
                          </div>
                          <span className="text-[0.62rem] text-text-muted font-mono shrink-0 flex items-center gap-1">
                            <Clock size={10} />
                            <span>{formatTimeAgo(item.createdAt)}</span>
                          </span>
                        </div>

                        {/* Description */}
                        <p className="text-[0.72rem] text-text-secondary leading-snug">
                          {item.description}
                        </p>

                        {/* Undo Action Bar */}
                        <div className="flex items-center justify-between gap-2 mt-1 pt-1.5 border-t border-glass-border/30">
                          {item.isUndone ? (
                            <span className="inline-flex items-center gap-1 text-[0.65rem] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                              <Check size={11} />
                              <span>Undone by {item.undoneBy || 'Super Admin'}</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleUndo(item)}
                              disabled={undoingId === item.id}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-500/30 text-[0.68rem] font-bold cursor-pointer transition-all shadow-xs active:scale-95 disabled:opacity-50"
                              title="Revert this action in database"
                            >
                              <RotateCcw size={12} className={undoingId === item.id ? 'animate-spin' : ''} />
                              <span>{undoingId === item.id ? 'Undoing...' : 'Undo Changes'}</span>
                            </button>
                          )}

                          <span className="text-[0.58rem] text-text-muted font-mono uppercase">
                            {item.type.replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-2.5 border-t border-glass-border bg-bg-secondary/90 flex items-center justify-between text-[0.65rem] text-text-muted">
            <span>Audit log tracked in real-time</span>
            <button
              type="button"
              onClick={() => fetchNotifications(false)}
              className="text-blue-500 hover:underline font-semibold cursor-pointer"
            >
              Refresh
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
