'use client';

import React, { useState, useMemo } from 'react';
import { 
  ArrowLeft, 
  MoreVertical, 
  Phone, 
  Mail, 
  Calendar, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  AlertTriangle,
  Edit3, 
  Trash2,
  X
} from 'lucide-react';
import { 
  Employee, 
  AttendanceRecord, 
  AttendanceStatus 
} from '../../lib/data';
import { useAuth } from '@/context/AuthContext';

interface EmployeeDetailViewProps {
  employee: Employee;
  attendanceRecords: AttendanceRecord[];
  onBack: () => void;
  onUpdateAttendance: (record: AttendanceRecord) => void;
  onRecordAttendance: (record: Omit<AttendanceRecord, 'id'>) => void;
  onDeleteEmployee?: (employeeId: string) => Promise<{ success: boolean; error?: string } | boolean>;
  isSuperAdmin?: boolean;
}

export default function EmployeeDetailView({
  employee,
  attendanceRecords,
  onBack,
  onUpdateAttendance,
  onRecordAttendance,
  onDeleteEmployee,
  isSuperAdmin: propIsSuperAdmin
}: EmployeeDetailViewProps) {
  const { user } = useAuth();
  const isSuperAdmin = propIsSuperAdmin || user?.role === 'super_admin' || user?.role === 'admin';
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  
  // Modal for marking attendance / editing timing
  const [isMarkModalOpen, setIsMarkModalOpen] = useState(false);
  const [markDate, setMarkDate] = useState(todayStr);
  const [markStatus, setMarkStatus] = useState<AttendanceStatus>('Present');
  const [markCheckIn, setMarkCheckIn] = useState('09:00 AM');
  const [markCheckOut, setMarkCheckOut] = useState('05:00 PM');
  const [markNotes, setMarkNotes] = useState('');
  const [historyRange, setHistoryRange] = useState<'7days' | 'month'>('7days');

  // Get all attendance history for this employee, sorted by date descending
  const empRecords = useMemo(() => {
    const list = attendanceRecords.filter(r => r.employeeId === employee.id);
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }, [attendanceRecords, employee.id]);

  // Aggregate real monthly counts directly from database records
  const stats = useMemo(() => {
    const present = empRecords.filter(r => r.status === 'Present').length;
    const absent = empRecords.filter(r => r.status === 'Absent').length;
    const halfDay = empRecords.filter(r => r.status === 'Half Day').length;
    const leave = empRecords.filter(r => r.status === 'On Leave').length;

    return {
      present,
      absent,
      halfDay,
      leave
    };
  }, [empRecords]);

  // Generate recent history list based on historyRange ('7days' | 'month')
  const historyList = useMemo(() => {
    const pastDays: { date: string; dayName: string; formattedDate: string; record?: AttendanceRecord }[] = [];
    const count = historyRange === '7days' ? 7 : Math.max(new Date().getDate(), 30);
    
    for (let i = 0; i < count; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en-US', { weekday: 'long' });
      const formattedDate = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      
      const record = empRecords.find(r => r.date === dateStr);
      pastDays.push({ date: dateStr, dayName, formattedDate, record });
    }

    return pastDays;
  }, [empRecords, historyRange]);

  const initials = employee.name
    .split(' ')
    .map(n => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const employeeEmail = `${employee.name.toLowerCase().replace(/\s+/g, '.')}@company.com`;

  // Format joining date
  const formattedJoining = useMemo(() => {
    if (!employee.joiningDate) return 'N/A';
    try {
      const d = new Date(employee.joiningDate);
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return employee.joiningDate;
    }
  }, [employee.joiningDate]);

  // Handle Mark Attendance submit
  const handleSaveAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    const existing = attendanceRecords.find(r => r.employeeId === employee.id && r.date === markDate);

    const workHours = (markStatus === 'Present') ? 8 : 0;

    if (existing) {
      onUpdateAttendance({
        ...existing,
        status: markStatus,
        checkIn: markStatus === 'Absent' ? '--' : markCheckIn,
        checkOut: markStatus === 'Absent' ? '--' : markCheckOut,
        workHours,
        notes: markNotes
      });
    } else {
      onRecordAttendance({
        employeeId: employee.id,
        employeeName: employee.name,
        employeeCode: employee.employeeCode,
        role: employee.role,
        branch: employee.branch,
        date: markDate,
        checkIn: markStatus === 'Absent' || markStatus === 'On Leave' ? '--' : markCheckIn,
        checkOut: markStatus === 'Absent' || markStatus === 'On Leave' ? '--' : markCheckOut,
        status: markStatus,
        workHours,
        notes: markNotes
      });
    }

    setIsMarkModalOpen(false);
  };

  const handleDeleteEmployeeInDetail = () => {
    if (!isSuperAdmin) {
      showToast('Only Super Admin is authorized to delete employees.', 'error');
      return;
    }
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    if (!isSuperAdmin) {
      showToast('Only Super Admin is authorized to delete employees.', 'error');
      return;
    }
    setIsDeleting(true);
    try {
      if (onDeleteEmployee) {
        const result = await onDeleteEmployee(employee.id);
        if (typeof result === 'object' && result?.success === false) {
          showToast(result.error || 'Failed to delete employee.', 'error');
          setIsDeleting(false);
          return;
        }
        showToast(`Employee "${employee.name}" (${employee.employeeCode}) was deleted successfully.`, 'success');
        setShowDeleteConfirm(false);
        setTimeout(() => {
          onBack();
        }, 600);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete employee.';
      showToast(msg, 'error');
      setIsDeleting(false);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col gap-3.5 lg:gap-4 animate-[fadeIn_0.25s_ease-out] pb-6 lg:pb-0">
      {/* Top Header / Back Nav */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="glass-button px-3 py-1.5 text-text-primary rounded-xl flex items-center gap-1.5 text-xs font-medium cursor-pointer hover:bg-bg-tertiary"
          title="Back to Attendance List"
        >
          <ArrowLeft size={15} />
          <span>Back to List</span>
        </button>

        <span className="text-xs font-semibold text-text-muted uppercase tracking-wider">
          Worker Profile
        </span>

        <div className="flex items-center gap-2">
          {isSuperAdmin && (
            <button
              onClick={handleDeleteEmployeeInDetail}
              disabled={isDeleting}
              className="py-1.5 px-3 rounded-xl font-semibold text-xs text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-600 border border-rose-500/30 flex items-center gap-1.5 cursor-pointer transition-all shadow-xs"
              title="Delete Employee"
            >
              <Trash2 size={13} />
              <span>Delete Employee</span>
            </button>
          )}

          <button
            onClick={() => {
              setMarkDate(todayStr);
              setMarkStatus('Present');
              setIsMarkModalOpen(true);
            }}
            className="hidden sm:flex glass-button primary py-1.5 px-3 items-center gap-1.5 rounded-xl font-medium text-xs bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-xs"
          >
            <Calendar size={13} />
            <span>Mark Punch</span>
          </button>
          <button 
            onClick={() => {
              setMarkDate(todayStr);
              setMarkStatus('Present');
              setIsMarkModalOpen(true);
            }}
            className="glass-button p-2 text-text-muted hover:text-text-primary rounded-xl cursor-pointer"
            title="Options"
          >
            <MoreVertical size={16} />
          </button>
        </div>
      </div>

      {/* 2-Column Responsive Layout for Desktop Single Screen Fit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-4 items-start">
        
        {/* LEFT COLUMN: Profile + Details + Quick Actions (4 cols on lg) */}
        <div className="lg:col-span-4 flex flex-col gap-3.5">
          {/* Profile Header Card */}
          <div className="glass-panel p-5 flex flex-col items-center text-center relative overflow-hidden">
            {/* Avatar */}
            <div className="w-18 h-18 rounded-full bg-emerald-500/15 border-2 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xl tracking-wider shadow-xs">
              {initials}
            </div>

            {/* Name & Designation */}
            <h2 className="text-lg font-bold text-text-primary mt-2.5">
              {employee.name}
            </h2>
            <span className="text-xs text-text-muted mt-0.5 font-medium">
              {employee.role}
            </span>
            <span className="text-[0.68rem] text-text-muted font-mono mt-1 px-2 py-0.5 rounded-md bg-bg-tertiary border border-glass-border">
              {employee.employeeCode} • {employee.branch}
            </span>
          </div>

          {/* Contact & Info Details Card */}
          <div className="glass-panel p-3.5 flex flex-col gap-2.5 text-xs">
            <div className="flex items-center gap-2.5 text-text-secondary">
              <div className="w-7 h-7 rounded-lg bg-bg-tertiary flex items-center justify-center text-text-muted shrink-0">
                <Phone size={13} />
              </div>
              <span className="font-medium text-text-primary truncate">{employee.phone || 'N/A'}</span>
            </div>

            <div className="flex items-center gap-2.5 text-text-secondary border-t border-glass-border/40 pt-2.5">
              <div className="w-7 h-7 rounded-lg bg-bg-tertiary flex items-center justify-center text-text-muted shrink-0">
                <Mail size={13} />
              </div>
              <span className="font-medium text-text-primary truncate">{employeeEmail}</span>
            </div>

            <div className="flex items-center gap-2.5 text-text-secondary border-t border-glass-border/40 pt-2.5">
              <div className="w-7 h-7 rounded-lg bg-bg-tertiary flex items-center justify-center text-text-muted shrink-0">
                <Calendar size={13} />
              </div>
              <span className="font-medium text-text-primary truncate">Joining: {formattedJoining}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              onClick={() => {
                setMarkDate(todayStr);
                setMarkStatus('Present');
                setIsMarkModalOpen(true);
              }}
              className="glass-button primary py-2 px-3 flex items-center justify-center gap-1.5 rounded-xl font-medium text-xs bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-xs"
            >
              <Calendar size={13} />
              <span>Mark Punch</span>
            </button>

            <button
              onClick={() => {
                setMarkDate(todayStr);
                setIsMarkModalOpen(true);
              }}
              className="glass-button py-2 px-3 flex items-center justify-center gap-1.5 rounded-xl font-medium text-xs text-text-primary hover:border-slate-400 cursor-pointer"
            >
              <Edit3 size={13} />
              <span>Edit Timing</span>
            </button>

            {isSuperAdmin && (
              <button
                onClick={handleDeleteEmployeeInDetail}
                disabled={isDeleting}
                className="col-span-2 py-2 px-3 flex items-center justify-center gap-1.5 rounded-xl font-medium text-xs text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-600 border border-rose-500/30 cursor-pointer transition-all shadow-xs"
                title="Permanently Delete Employee (Super Admin Only)"
              >
                <Trash2 size={13} />
                <span>Delete Employee</span>
              </button>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Overview KPIs + Attendance History (8 cols on lg) */}
        <div className="lg:col-span-8 flex flex-col gap-3.5">
          {/* Attendance Overview (Single horizontal row of KPI Cards) */}
          <div className="glass-panel p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <Calendar size={14} className="text-blue-500" />
              <h3 className="font-semibold text-xs text-text-primary uppercase tracking-wider">
                Attendance Overview
              </h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {/* Present */}
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={15} />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[0.65rem] font-medium text-emerald-600 dark:text-emerald-400 truncate">Present</span>
                  <span className="text-base font-bold text-emerald-600 dark:text-emerald-400 leading-tight">{stats.present}</span>
                </div>
              </div>

              {/* Absent */}
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <XCircle size={15} />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[0.65rem] font-medium text-rose-600 dark:text-rose-400 truncate">Absent</span>
                  <span className="text-base font-bold text-rose-600 dark:text-rose-400 leading-tight">{stats.absent}</span>
                </div>
              </div>

              {/* Half Day */}
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <AlertCircle size={15} />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[0.65rem] font-medium text-amber-600 dark:text-amber-400 truncate">Half Day</span>
                  <span className="text-base font-bold text-amber-600 dark:text-amber-400 leading-tight">{stats.halfDay}</span>
                </div>
              </div>

              {/* Leave */}
              <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                  <Calendar size={15} />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[0.65rem] font-medium text-purple-600 dark:text-purple-400 truncate">Leave</span>
                  <span className="text-base font-bold text-purple-600 dark:text-purple-400 leading-tight">{stats.leave}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Attendance History Section */}
          <div className="glass-panel p-3.5 flex flex-col gap-2.5 flex-1 min-h-0">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-xs text-text-primary uppercase tracking-wider">
                Attendance History
              </h3>
              <div className="inline-flex items-center p-0.5 rounded-lg bg-bg-tertiary border border-glass-border">
                <button
                  type="button"
                  onClick={() => setHistoryRange('7days')}
                  className={`px-2.5 py-0.5 rounded-md text-[0.68rem] font-semibold transition-all cursor-pointer ${
                    historyRange === '7days'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-text-muted hover:text-text-primary'
                  }`}
                >
                  7 Days
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryRange('month')}
                  className={`px-2.5 py-0.5 rounded-md text-[0.68rem] font-semibold transition-all cursor-pointer ${
                    historyRange === 'month'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-text-muted hover:text-text-primary'
                  }`}
                >
                  Month
                </button>
              </div>
            </div>

            <div className="divide-y divide-glass-border/40 text-xs max-h-[300px] lg:max-h-[340px] overflow-y-auto pr-1">
              {historyList.map((item) => {
                const record = item.record;
                const status: AttendanceStatus = record ? record.status : 'Unmarked';
                const checkIn = record && record.checkIn !== '--' ? record.checkIn : '--';
                const checkOut = record && record.checkOut !== '--' ? record.checkOut : '--';

                const isPresent = status === 'Present';
                const isAbsent = status === 'Absent';

                const badgeColor = isPresent
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                  : isAbsent
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20'
                    : 'bg-slate-500/15 text-slate-500 dark:text-slate-400 border-slate-500/20';
                const dotColor = isPresent ? 'bg-emerald-500' : isAbsent ? 'bg-rose-500' : 'bg-slate-400';

                return (
                  <div key={item.date} className="py-2 flex items-center justify-between first:pt-1 last:pb-1">
                    <div className="flex flex-col">
                      <span className="font-semibold text-text-primary text-xs">
                        {item.formattedDate}
                      </span>
                      <span className="text-[0.68rem] text-text-muted">
                        {item.dayName}
                      </span>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.68rem] font-medium border ${badgeColor}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                        <span>{status}</span>
                      </span>

                      {isPresent && checkIn !== '--' && (
                        <span className="text-[0.65rem] font-mono text-text-muted">
                          {checkIn} - {checkOut}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>

      {/* Mark / Edit Attendance Modal */}
      {isMarkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-[fadeIn_0.15s_ease-out]">
          <div className="glass-panel w-full max-w-md max-h-[90vh] overflow-y-auto p-5 sm:p-6 flex flex-col gap-4 border border-glass-border shadow-xl relative">
            <button
              onClick={() => setIsMarkModalOpen(false)}
              className="absolute top-4 right-4 text-text-muted hover:text-text-primary p-1 rounded cursor-pointer"
            >
              <X size={16} />
            </button>

            <div>
              <h3 className="font-bold text-base text-text-primary flex items-center gap-2">
                <Calendar size={18} className="text-blue-500" />
                Record Attendance — {employee.name}
              </h3>
              <p className="text-xs text-text-muted mt-0.5">
                Mark status and timings for this worker.
              </p>
            </div>

            <form onSubmit={handleSaveAttendance} className="flex flex-col gap-3.5 text-xs">
              <div className="flex flex-col gap-1">
                <label className="text-text-muted font-medium">Date</label>
                <input
                  type="date"
                  value={markDate}
                  onChange={(e) => setMarkDate(e.target.value)}
                  className="glass-input font-mono"
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-text-muted font-medium">Status</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Present', 'Absent'] as const).map((st) => (
                    <button
                      type="button"
                      key={st}
                      onClick={() => setMarkStatus(st)}
                      className={`p-2 rounded-lg text-center font-medium text-xs border transition-colors cursor-pointer ${
                        markStatus === st
                          ? 'border-blue-500 bg-blue-600/20 text-blue-600 dark:text-blue-400 font-semibold'
                          : 'border-glass-border bg-bg-tertiary text-text-muted hover:text-text-primary'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {markStatus === 'Present' && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-text-muted font-medium">Punch-In Time</label>
                    <input
                      type="text"
                      placeholder="09:00 AM"
                      value={markCheckIn}
                      onChange={(e) => setMarkCheckIn(e.target.value)}
                      className="glass-input font-mono"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-text-muted font-medium">Punch-Out Time</label>
                    <input
                      type="text"
                      placeholder="05:00 PM"
                      value={markCheckOut}
                      onChange={(e) => setMarkCheckOut(e.target.value)}
                      className="glass-input font-mono"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label className="text-text-muted font-medium">Notes (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Regular arrival..."
                  value={markNotes}
                  onChange={(e) => setMarkNotes(e.target.value)}
                  className="glass-input"
                />
              </div>

              <div className="flex justify-end gap-2 mt-2 pt-3 border-t border-glass-border">
                <button
                  type="button"
                  onClick={() => setIsMarkModalOpen(false)}
                  className="glass-button py-1.5 px-3.5 text-text-muted hover:text-text-primary text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="glass-button primary py-1.5 px-4 text-xs font-medium cursor-pointer"
                >
                  Save Attendance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-[fadeIn_0.15s_ease-out]">
          <div className="glass-panel w-full max-w-md p-6 flex flex-col gap-4 border border-rose-500/30 bg-bg-secondary shadow-2xl relative rounded-2xl">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-400 shrink-0">
                <AlertTriangle size={22} />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-text-primary">Delete Employee</h3>
                <p className="text-xs text-text-muted mt-1 leading-relaxed">
                  Are you sure you want to permanently delete employee <strong className="text-text-primary">&ldquo;{employee.name}&rdquo; ({employee.employeeCode})</strong>? This action cannot be undone and will permanently remove their profile and all attendance records.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-bg-tertiary/70 border border-glass-border flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-text-primary">{employee.name}</p>
                <p className="text-xs text-text-muted font-mono">{employee.employeeCode} &bull; {employee.role}</p>
              </div>
              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
                Permanent Delete
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-glass-border">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="glass-button px-4 py-2 text-xs font-medium text-text-muted hover:text-text-primary rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-2 cursor-pointer shadow-lg shadow-rose-900/30 transition-all disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    <span>Delete Employee</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toaster Notification */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-sm font-medium border backdrop-blur-md transition-all animate-in fade-in slide-in-from-top-3 ${
          toast.type === 'success' 
            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' 
            : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
