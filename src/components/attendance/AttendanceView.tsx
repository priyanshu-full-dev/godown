'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Users, 
  UserCheck, 
  Calendar, 
  Search, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  AlertTriangle,
  Edit3, 
  Trash2,
  X,
  Phone,
  Sun,
  Sunset,
  Moon,
  CheckCheck,
  UserPlus,
  FileSpreadsheet
} from 'lucide-react';
import { 
  Employee, 
  AttendanceRecord, 
  AttendanceStatus 
} from '../../lib/data';
import { useAuth } from '@/context/AuthContext';
import EmployeeDetailView from './EmployeeDetailView';

interface AttendanceViewProps {
  employees: Employee[];
  attendanceRecords: AttendanceRecord[];
  initialEmployeeId?: string | null;
  onUpdateAttendance: (updatedRecord: AttendanceRecord) => void;
  onAddEmployee: (newEmployee: Omit<Employee, 'id'>) => void;
  onDeleteEmployee?: (employeeId: string) => Promise<{ success: boolean; error?: string } | boolean>;
  onRecordAttendance: (newRecord: Omit<AttendanceRecord, 'id'>) => void;
  onMarkAllPresent?: (date: string) => Promise<void>;
  onDateChange?: (date: string) => void;
}

// Crisp, vibrant avatar color palettes matching the reference design (no washed-out opacity)
const EMPLOYEE_AVATAR_STYLES: Record<string, string> = {
  'RS': 'bg-[#dcfce7] text-[#15803d] border-[#bbf7d0] dark:bg-[#064e3b]/70 dark:text-[#6ee7b7] dark:border-[#059669]/40',
  'AK': 'bg-[#ede9fe] text-[#6d28d9] border-[#ddd6fe] dark:bg-[#3b0764]/70 dark:text-[#c4b5fd] dark:border-[#7c3aed]/40',
  'SV': 'bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd] dark:bg-[#0c4a6e]/70 dark:text-[#7dd3fc] dark:border-[#0284c7]/40',
  'MY': 'bg-[#ffe4e6] text-[#be123c] border-[#fecdd3] dark:bg-[#881337]/70 dark:text-[#fda4af] dark:border-[#e11d48]/40',
  'PS': 'bg-[#f3e8ff] text-[#7e22ce] border-[#e9d5ff] dark:bg-[#581c87]/70 dark:text-[#d8b4fe] dark:border-[#9333ea]/40',
  'VM': 'bg-[#ccfbf1] text-[#0f766e] border-[#99f6e4] dark:bg-[#134e4a]/70 dark:text-[#5eead4] dark:border-[#0d9488]/40',
  'SP': 'bg-[#fef3c7] text-[#b45309] border-[#fde68a] dark:bg-[#78350f]/70 dark:text-[#fcd34d] dark:border-[#d97706]/40',
  'DK': 'bg-[#dbeafe] text-[#1d4ed8] border-[#bfdbfe] dark:bg-[#1e3a8a]/70 dark:text-[#93c5fd] dark:border-[#2563eb]/40',
  'PR': 'bg-[#d1fae5] text-[#047857] border-[#a7f3d0] dark:bg-[#064e3b]/70 dark:text-[#6ee7b7] dark:border-[#059669]/40',
  'SG': 'bg-[#e0e7ff] text-[#4338ca] border-[#c7d2fe] dark:bg-[#312e81]/70 dark:text-[#a5b4fc] dark:border-[#4f46e5]/40',
  'RB': 'bg-[#ffedd5] text-[#c2410c] border-[#fed7aa] dark:bg-[#7c2d12]/70 dark:text-[#fdba74] dark:border-[#ea580c]/40',
};

const DEFAULT_AVATAR_STYLES = [
  'bg-[#dcfce7] text-[#15803d] border-[#bbf7d0] dark:bg-[#064e3b]/70 dark:text-[#6ee7b7] dark:border-[#059669]/40',
  'bg-[#ede9fe] text-[#6d28d9] border-[#ddd6fe] dark:bg-[#3b0764]/70 dark:text-[#c4b5fd] dark:border-[#7c3aed]/40',
  'bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd] dark:bg-[#0c4a6e]/70 dark:text-[#7dd3fc] dark:border-[#0284c7]/40',
  'bg-[#ffe4e6] text-[#be123c] border-[#fecdd3] dark:bg-[#881337]/70 dark:text-[#fda4af] dark:border-[#e11d48]/40',
  'bg-[#f3e8ff] text-[#7e22ce] border-[#e9d5ff] dark:bg-[#581c87]/70 dark:text-[#d8b4fe] dark:border-[#9333ea]/40',
];

function getAvatarStyle(initials: string, name: string): string {
  if (EMPLOYEE_AVATAR_STYLES[initials]) {
    return EMPLOYEE_AVATAR_STYLES[initials];
  }
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return DEFAULT_AVATAR_STYLES[Math.abs(hash) % DEFAULT_AVATAR_STYLES.length];
}

export default function AttendanceView({
  employees,
  attendanceRecords,
  initialEmployeeId,
  onUpdateAttendance,
  onAddEmployee,
  onDeleteEmployee,
  onRecordAttendance,
  onMarkAllPresent,
  onDateChange
}: AttendanceViewProps) {
  const router = useRouter();
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'super_admin' || user?.role === 'admin';

  // Custom Delete Modal & Toast State (no native browser popups!)
  const [employeeToDelete, setEmployeeToDelete] = useState<{ id: string; name: string; code: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  const handleRequestDelete = (empId: string, empName: string, empCode: string) => {
    if (!isSuperAdmin) {
      showToast('Only Super Admin is authorized to delete employees.', 'error');
      return;
    }
    setEmployeeToDelete({ id: empId, name: empName, code: empCode });
  };

  const handleConfirmDelete = async () => {
    if (!employeeToDelete) return;
    setIsDeleting(true);
    try {
      if (onDeleteEmployee) {
        const result = await onDeleteEmployee(employeeToDelete.id);
        if (typeof result === 'object' && result?.success === false) {
          showToast(result.error || 'Failed to delete employee.', 'error');
        } else {
          showToast(`Employee "${employeeToDelete.name}" (${employeeToDelete.code}) was deleted successfully.`, 'success');
          setEmployeeToDelete(null);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete employee.';
      showToast(msg, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | AttendanceStatus>('All');
  const [selectedDate, setSelectedDate] = useState<string>(
    () => new Date().toISOString().split('T')[0]
  );

  const handleDateSelect = (newDate: string) => {
    setSelectedDate(newDate);
    if (onDateChange) {
      onDateChange(newDate);
    }
  };

  const [internalEmployeeForDetail, setInternalEmployeeForDetail] = useState<Employee | null>(null);

  const selectedEmployeeForDetail = useMemo(() => {
    if (initialEmployeeId) {
      return employees.find(e => e.id.toLowerCase() === initialEmployeeId.toLowerCase()) || null;
    }
    return internalEmployeeForDetail;
  }, [initialEmployeeId, employees, internalEmployeeForDetail]);

  const handleOpenEmployeeDetail = (emp: Employee) => {
    setInternalEmployeeForDetail(emp);
    router.push(`/attendance/${encodeURIComponent(emp.id)}`);
  };

  const handleBackToAttendanceList = () => {
    setInternalEmployeeForDetail(null);
    router.push('/attendance');
  };

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const yesterdayStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  }, []);

  // Modals
  const [isMarkModalOpen, setIsMarkModalOpen] = useState(false);
  const [isAddEmployeeModalOpen, setIsAddEmployeeModalOpen] = useState(false);
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);

  // Export Excel Modal states
  const [downloadScope, setDownloadScope] = useState<'today' | 'month' | 'custom'>('today');
  const [exportMonth, setExportMonth] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [exportFromDate, setExportFromDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  });
  const [exportToDate, setExportToDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  // Form states for Add Employee
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpCode, setNewEmpCode] = useState('');
  const [newEmpRole, setNewEmpRole] = useState<Employee['role']>('Loading Staff');
  const [newEmpPhone, setNewEmpPhone] = useState('');
  const [newEmpShift, setNewEmpShift] = useState<Employee['shift']>('Morning (8AM - 4PM)');

  // Form states for Mark/Edit Attendance
  const [markEmpId, setMarkEmpId] = useState('');
  const [markDate, setMarkDate] = useState(selectedDate);
  const [markStatus, setMarkStatus] = useState<AttendanceStatus>('Present');
  const [markCheckIn, setMarkCheckIn] = useState('09:00 AM');
  const [markCheckOut, setMarkCheckOut] = useState('05:00 PM');
  const [markNotes, setMarkNotes] = useState('');

  // Filter records by selected date
  const dateRecords = useMemo(() => {
    return attendanceRecords.filter(r => r.date === selectedDate);
  }, [attendanceRecords, selectedDate]);

  // Aggregate stats: strictly Present & Absent
  const totalEmployeesCount = employees.length;
  const presentCount = dateRecords.filter(r => r.status === 'Present').length;
  const absentCount = dateRecords.filter(r => r.status === 'Absent' || r.status === 'Half Day' || r.status === 'On Leave').length;
  const attendancePercentage = totalEmployeesCount > 0 
    ? Math.round((presentCount / totalEmployeesCount) * 100) 
    : 0;

  // Search & filter over records or all employees with default record state (Unmarked by default)
  const displayRows = useMemo(() => {
    return employees.map(emp => {
      const existing = dateRecords.find(r => r.employeeId === emp.id);
      if (existing) {
        return existing;
      }
      return {
        id: `temp-${emp.id}-${selectedDate}`,
        employeeId: emp.id,
        employeeName: emp.name,
        employeeCode: emp.employeeCode,
        role: emp.role,
        branch: emp.branch,
        date: selectedDate,
        checkIn: '--',
        checkOut: '--',
        status: 'Unmarked' as AttendanceStatus,
        workHours: 0,
        notes: ''
      };
    }).filter(row => {
      const matchesSearch = 
        row.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        row.employeeCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        row.role.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = 
        statusFilter === 'All' 
          ? true 
          : statusFilter === 'Present' 
            ? row.status === 'Present' 
            : row.status === 'Absent' || row.status === 'Half Day' || row.status === 'On Leave';

      return matchesSearch && matchesStatus;
    });
  }, [employees, dateRecords, searchTerm, statusFilter, selectedDate]);

  // Quick toggle status for a row - once marked, locked and cannot be changed
  const handleQuickStatusChange = (row: AttendanceRecord, newStatus: AttendanceStatus) => {
    if (row.status === 'Present' || row.status === 'Absent' || row.status === 'Half Day' || row.status === 'On Leave') {
      return; // Already selected, cannot change!
    }

    let checkIn = row.checkIn;
    let checkOut = row.checkOut;
    let workHours = row.workHours;

    if (newStatus === 'Present') {
      checkIn = '08:45 AM';
      checkOut = '05:00 PM';
      workHours = 8.0;
    } else {
      checkIn = '--';
      checkOut = '--';
      workHours = 0;
    }

    if (row.id.startsWith('temp-')) {
      onRecordAttendance({
        employeeId: row.employeeId,
        employeeName: row.employeeName,
        employeeCode: row.employeeCode,
        role: row.role,
        branch: row.branch,
        date: selectedDate,
        checkIn,
        checkOut,
        status: newStatus,
        workHours,
        notes: `Marked ${newStatus}`
      });
    } else {
      onUpdateAttendance({
        ...row,
        status: newStatus,
        checkIn,
        checkOut,
        workHours
      });
    }
  };

  // Mark all unrecorded or absent workers as present for the active date
  const handleMarkAllPresent = async () => {
    if (onMarkAllPresent) {
      await onMarkAllPresent(selectedDate);
    } else {
      displayRows.forEach(row => {
        if (row.status !== 'Present') {
          handleQuickStatusChange(row, 'Present');
        }
      });
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (record: AttendanceRecord) => {
    setEditingRecord(record);
    setMarkEmpId(record.employeeId);
    setMarkDate(record.date);
    setMarkStatus(record.status);
    setMarkCheckIn(record.checkIn === '--' ? '09:00 AM' : record.checkIn);
    setMarkCheckOut(record.checkOut === '--' ? '05:00 PM' : record.checkOut);
    setMarkNotes(record.notes || '');
    setIsMarkModalOpen(true);
  };

  // Submit Mark / Edit Attendance
  const handleSaveAttendance = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find(e => e.id === markEmpId);
    if (!emp) return;

    const calcHours = markStatus === 'Present' ? 8.0 : 0;

    if (editingRecord && !editingRecord.id.startsWith('temp-')) {
      onUpdateAttendance({
        ...editingRecord,
        date: markDate,
        status: markStatus,
        checkIn: markStatus === 'Absent' ? '--' : markCheckIn,
        checkOut: markStatus === 'Absent' ? '--' : markCheckOut,
        workHours: calcHours,
        notes: markNotes
      });
    } else {
      onRecordAttendance({
        employeeId: emp.id,
        employeeName: emp.name,
        employeeCode: emp.employeeCode,
        role: emp.role,
        branch: emp.branch,
        date: markDate,
        checkIn: markStatus === 'Absent' || markStatus === 'On Leave' ? '--' : markCheckIn,
        checkOut: markStatus === 'Absent' || markStatus === 'On Leave' ? '--' : markCheckOut,
        status: markStatus,
        workHours: calcHours,
        notes: markNotes
      });
    }

    setIsMarkModalOpen(false);
    setEditingRecord(null);
  };

  // Submit Add Employee
  const handleSaveNewEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmpName.trim()) return;

    const code = newEmpCode.trim() || `EMP-${Math.floor(100 + Math.random() * 900)}`;

    onAddEmployee({
      name: newEmpName.trim(),
      employeeCode: code,
      role: newEmpRole,
      phone: newEmpPhone.trim() || '+91 98000 00000',
      branch: 'Ranchi',
      shift: newEmpShift,
      joiningDate: new Date().toISOString().split('T')[0]
    });

    setNewEmpName('');
    setNewEmpCode('');
    setNewEmpPhone('');
    setIsAddEmployeeModalOpen(false);
  };

  // Execute Download Attendance CSV / Excel based on live API data
  const executeDownload = async () => {
    // 1. MONTHLY MUSTER ROLL GRID FORMAT (S.No, Employee Code, Name, Role, 1 to 30/31, Total P, Total A)
    if (downloadScope === 'month') {
      let sourceRecords = attendanceRecords;
      try {
        const res = await fetch(`/api/attendance/month?month=${exportMonth}`);
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          sourceRecords = data.data;
        }
      } catch (err) {
        console.warn('Using loaded records for download:', err);
      }

      const [yearStr, monthStr] = exportMonth.split('-');
      const year = parseInt(yearStr, 10);
      const month = parseInt(monthStr, 10);
      const daysInMonth = new Date(year, month, 0).getDate();

      // Headers: S.No, Employee Code, Employee Name, Designation, 1, 2, ..., N, Total P, Total A
      const dayHeaders: string[] = [];
      for (let day = 1; day <= daysInMonth; day++) {
        dayHeaders.push(String(day));
      }

      const headers = [
        'S.No',
        'Employee Code',
        'Employee Name',
        'Designation',
        ...dayHeaders,
        'Total P',
        'Total A'
      ];

      const rows = employees.map((emp, index) => {
        let totalP = 0;
        let totalA = 0;

        const dayValues: string[] = [];

        for (let day = 1; day <= daysInMonth; day++) {
          const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const currentDayDate = new Date(year, month - 1, day);
          const isSunday = currentDayDate.getDay() === 0;

          const record = sourceRecords.find(r => r.employeeId === emp.id && r.date === dateStr);

          let statusSymbol = '-';

          if (record) {
            if (record.status === 'Present') {
              statusSymbol = 'P';
              totalP++;
            } else if (record.status === 'Absent' || record.status === 'On Leave' || record.status === 'Half Day') {
              statusSymbol = 'A';
              totalA++;
            }
          } else if (dateStr > todayStr) {
            statusSymbol = '-';
          } else if (isSunday) {
            statusSymbol = 'WO'; // Weekly Off
          } else {
            statusSymbol = '-'; // Unmarked in database
          }

          dayValues.push(statusSymbol);
        }

        return [
          index + 1,
          `"${emp.employeeCode}"`,
          `"${emp.name.replace(/"/g, '""')}"`,
          `"${emp.role}"`,
          ...dayValues,
          totalP,
          totalA
        ];
      });

      // Start directly with headers so S.No column is slim and doesn't stretch for title
      const csvContent = '\uFEFF' + [
        headers.join(','),
        ...rows.map(r => r.join(','))
      ].join('\r\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Monthly_Attendance_${exportMonth}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setIsDownloadModalOpen(false);
      return;
    }

    // 2. CUSTOM DATE RANGE GRID FORMAT
    if (downloadScope === 'custom') {
      let sourceRecords = attendanceRecords;
      try {
        const res = await fetch(`/api/attendance/month?from=${exportFromDate}&to=${exportToDate}`);
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          sourceRecords = data.data;
        }
      } catch (err) {
        console.warn('Using loaded records for download:', err);
      }

      const from = new Date(exportFromDate);
      const to = new Date(exportToDate);
      
      const dateList: string[] = [];
      const current = new Date(from);
      while (current <= to) {
        dateList.push(current.toISOString().split('T')[0]);
        current.setDate(current.getDate() + 1);
      }

      if (dateList.length > 1) {
        const dayHeaders = dateList.map(d => d.slice(5)); // e.g. "10-25"
        const headers = [
          'S.No',
          'Employee Code',
          'Employee Name',
          'Designation',
          ...dayHeaders,
          'Total P',
          'Total A'
        ];

        const rows = employees.map((emp, index) => {
          let totalP = 0;
          let totalA = 0;

          const dayValues = dateList.map(dStr => {
            const record = sourceRecords.find(r => r.employeeId === emp.id && r.date === dStr);
            if (record) {
              if (record.status === 'Present') { totalP++; return 'P'; }
              if (record.status === 'Absent' || record.status === 'On Leave' || record.status === 'Half Day') { totalA++; return 'A'; }
            }
            if (dStr > todayStr) return '-';
            const isSunday = new Date(dStr).getDay() === 0;
            if (isSunday) return 'WO';
            return '-';
          });

          return [
            index + 1,
            `"${emp.employeeCode}"`,
            `"${emp.name.replace(/"/g, '""')}"`,
            `"${emp.role}"`,
            ...dayValues,
            totalP,
            totalA
          ];
        });

        const csvContent = '\uFEFF' + [
          headers.join(','),
          ...rows.map(r => r.join(','))
        ].join('\r\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `Attendance_${exportFromDate}_to_${exportToDate}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setIsDownloadModalOpen(false);
        return;
      }
    }

    // 3. TODAY'S ATTENDANCE FORMAT
    const targetRecords = employees.map(emp => {
      const found = attendanceRecords.find(r => r.employeeId === emp.id && r.date === todayStr);
      return found || {
        id: `tmp-${emp.id}`,
        employeeId: emp.id,
        employeeName: emp.name,
        employeeCode: emp.employeeCode,
        role: emp.role,
        branch: emp.branch,
        date: todayStr,
        checkIn: '--',
        checkOut: '--',
        status: 'Absent' as AttendanceStatus,
        workHours: 0,
        notes: ''
      };
    });

    const headers = ['S.No', 'Date', 'Employee Code', 'Employee Name', 'Designation', 'Status', 'Check In', 'Check Out', 'Hours', 'Notes'];
    
    const rows = targetRecords.map((row, index) => [
      index + 1,
      row.date,
      `"${row.employeeCode}"`,
      `"${row.employeeName.replace(/"/g, '""')}"`,
      `"${row.role}"`,
      `"${row.status}"`,
      `"${row.checkIn}"`,
      `"${row.checkOut}"`,
      `"${row.workHours}"`,
      `"${(row.notes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = '\uFEFF' + [
      headers.join(','),
      ...rows.map(e => e.join(','))
    ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Attendance_Today_${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setIsDownloadModalOpen(false);
  };

  // If user selected an employee to view inner profile, render EmployeeDetailView
  if (selectedEmployeeForDetail) {
    return (
      <EmployeeDetailView
        employee={selectedEmployeeForDetail}
        attendanceRecords={attendanceRecords}
        onBack={handleBackToAttendanceList}
        onUpdateAttendance={onUpdateAttendance}
        onRecordAttendance={onRecordAttendance}
        onDeleteEmployee={onDeleteEmployee}
        isSuperAdmin={isSuperAdmin}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2.5 sm:gap-4">
      {/* Action Buttons */}
      <div className="grid grid-cols-3 sm:flex sm:justify-end items-center gap-1.5 sm:gap-2">
        <button
          onClick={handleMarkAllPresent}
          className="glass-button text-xs py-1.5 px-2 sm:px-3 rounded-lg font-medium justify-center"
          title="Mark all workers on roster as Present for this day"
        >
          <CheckCheck size={14} className="text-emerald-500 shrink-0" />
          <span className="truncate">
            <span className="sm:hidden">Mark All</span>
            <span className="hidden sm:inline">Mark All Present</span>
          </span>
        </button>

        <button
          onClick={() => setIsDownloadModalOpen(true)}
          className="glass-button text-xs py-1.5 px-2 sm:px-3 rounded-lg font-medium justify-center text-text-primary hover:border-emerald-500/50"
          title="Download Excel Sheet (.csv)"
        >
          <FileSpreadsheet size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="truncate">
            <span className="sm:hidden">Excel</span>
            <span className="hidden sm:inline">Download Excel</span>
          </span>
        </button>

        <button
          onClick={() => setIsAddEmployeeModalOpen(true)}
          className="glass-button primary text-xs py-1.5 px-2 sm:px-3 flex items-center justify-center gap-1.5 rounded-lg font-medium"
        >
          <UserPlus size={14} className="shrink-0" />
          <span className="truncate">Add Staff</span>
        </button>
      </div>

      {/* KPI Stats Section - Single Line, Compact Height */}
      <section className="grid grid-cols-4 gap-1.5 sm:gap-3">
        {/* Total Staff */}
        <div className="py-2 px-1.5 sm:py-2.5 sm:px-3 flex flex-col justify-center text-center sm:text-left glass-panel rounded-lg min-w-0">
          <div className="flex justify-center sm:justify-between items-center text-text-muted text-[0.62rem] sm:text-xs font-medium">
            <span className="truncate">Staff</span>
            <Users size={13} className="hidden sm:block shrink-0 opacity-70" />
          </div>
          <div className="text-sm sm:text-xl font-bold text-text-primary mt-0.5 leading-none">
            {totalEmployeesCount}
          </div>
        </div>

        {/* Present Today */}
        <div className="py-2 px-1.5 sm:py-2.5 sm:px-3 flex flex-col justify-center text-center sm:text-left glass-panel rounded-lg min-w-0">
          <div className="flex justify-center sm:justify-between items-center text-emerald-600 dark:text-emerald-400 text-[0.62rem] sm:text-xs font-medium">
            <span className="truncate">Present</span>
            <CheckCircle2 size={13} className="hidden sm:block shrink-0 opacity-70" />
          </div>
          <div className="text-sm sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 leading-none">
            {presentCount}
          </div>
        </div>

        {/* Absent */}
        <div className="py-2 px-1.5 sm:py-2.5 sm:px-3 flex flex-col justify-center text-center sm:text-left glass-panel rounded-lg min-w-0">
          <div className="flex justify-center sm:justify-between items-center text-rose-600 dark:text-rose-400 text-[0.62rem] sm:text-xs font-medium">
            <span className="truncate">Absent</span>
            <XCircle size={13} className="hidden sm:block shrink-0 opacity-70" />
          </div>
          <div className="text-sm sm:text-xl font-bold text-rose-600 dark:text-rose-400 mt-0.5 leading-none">
            {absentCount}
          </div>
        </div>

        {/* Attendance Rate */}
        <div className="py-2 px-1.5 sm:py-2.5 sm:px-3 flex flex-col justify-center text-center sm:text-left glass-panel rounded-lg min-w-0">
          <div className="flex justify-center sm:justify-between items-center text-blue-600 dark:text-blue-400 text-[0.62rem] sm:text-xs font-medium">
            <span className="truncate">Rate</span>
            <UserCheck size={13} className="hidden sm:block shrink-0 opacity-70" />
          </div>
          <div className="text-sm sm:text-xl font-bold text-text-primary mt-0.5 leading-none">
            {attendancePercentage}%
          </div>
        </div>
      </section>

      {/* Control Bar: Date Switcher + Search in one line, then Status Filter Tabs */}
      <div className="glass-panel p-2 sm:p-2.5 flex flex-col gap-1.5 sm:gap-2">
        {/* Row 1: Date Switcher on Left + Search right beside Calendar icon */}
        <div className="flex items-center gap-1.5 w-full">
          {/* Quick Date Switcher: Today, Yesterday */}
          <div className="inline-flex rounded-lg bg-bg-tertiary border border-glass-border p-0.5 text-xs shrink-0">
            <button
              onClick={() => handleDateSelect(yesterdayStr)}
              className={`px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                selectedDate === yesterdayStr 
                  ? 'bg-glass-bg text-text-primary border border-glass-border shadow-xs' 
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              Yesterday
            </button>
            <button
              onClick={() => handleDateSelect(todayStr)}
              className={`px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                selectedDate === todayStr 
                  ? 'bg-glass-bg text-text-primary border border-glass-border shadow-xs' 
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              Today
            </button>
          </div>

          {/* Custom Date Icon */}
          <label 
            className={`glass-button p-1.5 rounded-lg text-xs flex items-center justify-center cursor-pointer relative shrink-0 ${
              selectedDate !== todayStr && selectedDate !== yesterdayStr 
                ? 'border-blue-500 text-blue-600 dark:text-blue-400 font-semibold' 
                : 'text-text-muted hover:text-text-primary'
            }`}
            title="Pick a custom date"
          >
            <Calendar size={14} />
            {selectedDate !== todayStr && selectedDate !== yesterdayStr && (
              <span className="text-[0.68rem] font-mono ml-1 font-semibold">
                {selectedDate.split('-').slice(1).join('/')}
              </span>
            )}
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => handleDateSelect(e.target.value)}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
          </label>

          {/* Search Bar - right beside the Calendar icon in the available space */}
          <div className="relative min-w-0 flex-1">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              type="text"
              placeholder="Search staff..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-bg-tertiary border border-glass-border rounded-lg pl-8 pr-6 py-1 text-xs text-text-primary placeholder:text-text-muted outline-none focus:border-blue-500 transition-colors"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary p-0.5 cursor-pointer"
              >
                <X size={11} />
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Status Filter Tabs - Compact Present / Absent */}
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pt-1 border-t border-glass-border/40">
          {[
            { id: 'All', label: 'All', count: totalEmployeesCount },
            { id: 'Present', label: 'Present', count: presentCount },
            { id: 'Absent', label: 'Absent', count: absentCount }
          ].map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as 'All' | AttendanceStatus)}
                className={`px-3 py-1 rounded-md transition-colors font-medium flex items-center gap-1 text-[0.72rem] shrink-0 cursor-pointer ${
                  isActive 
                    ? 'bg-glass-bg text-text-primary border border-glass-border shadow-xs' 
                    : 'bg-transparent text-text-muted hover:text-text-primary'
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-[0.65rem] font-mono opacity-70">
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Attendance Roster Container */}
      <div className="glass-panel overflow-hidden border border-glass-border">
        {/* 1. DESKTOP TABLE: Visible on md screens and up */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-glass-border bg-bg-tertiary/70 text-[0.68rem] uppercase tracking-wider text-text-muted font-semibold">
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-3">Designation</th>
                <th className="py-3 px-3">Shift</th>
                <th className="py-3 px-3">Punch In / Out</th>
                <th className="py-3 px-3">Hours</th>
                <th className="py-3 px-4 min-w-[260px]">Attendance Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border/40 text-xs">
              {displayRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center text-text-muted">
                    No employee records found matching your filters.
                  </td>
                </tr>
              ) : (
                displayRows.map((row) => {
                  const emp = employees.find(e => e.id === row.employeeId);
                  const shift = emp?.shift || 'Morning (8AM - 4PM)';
                  const initials = row.employeeName.split(' ').map(n => n[0]).filter(Boolean).join('').substring(0, 2).toUpperCase();
                  const avatarClass = getAvatarStyle(initials, row.employeeName);

                  let ShiftIcon = Sun;
                  if (shift.includes('Evening')) ShiftIcon = Sunset;
                  if (shift.includes('Night')) ShiftIcon = Moon;

                  return (
                    <tr key={row.id}>
                      {/* Employee Info */}
                      <td className="py-3.5 px-4">
                        <div 
                          onClick={() => emp && handleOpenEmployeeDetail(emp)}
                          className="flex items-center gap-2.5 cursor-pointer group"
                          title="Click to view worker profile"
                        >
                          <div className={`w-8 h-8 rounded-full border flex items-center justify-center font-bold text-xs tracking-wider shrink-0 transition-transform group-hover:scale-105 shadow-xs ${avatarClass}`}>
                            {initials}
                          </div>

                          <div className="flex flex-col">
                            <span className="font-semibold text-text-primary text-[0.85rem] group-hover:text-blue-500 transition-colors">
                              {row.employeeName}
                            </span>
                            <span className="text-[0.68rem] font-mono text-text-muted">
                              {row.employeeCode}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Designation */}
                      <td className="py-3.5 px-3">
                        <span className="text-text-secondary font-medium">
                          {row.role}
                        </span>
                      </td>

                      {/* Work Shift */}
                      <td className="py-3.5 px-3">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[0.72rem] bg-bg-tertiary border border-glass-border text-text-secondary">
                          <ShiftIcon size={12} className="text-text-muted" />
                          <span>{shift.split(' ')[0]}</span>
                        </span>
                      </td>

                      {/* Punch In / Out */}
                      <td className="py-3.5 px-3">
                        {row.status === 'Absent' || row.status === 'On Leave' ? (
                          <span className="text-text-muted font-mono text-xs">
                            --
                          </span>
                        ) : (
                          <div className="flex items-center gap-2 font-mono text-xs text-text-secondary">
                            <span>{row.checkIn}</span>
                            <span className="text-text-muted">→</span>
                            <span>{row.checkOut}</span>
                          </div>
                        )}
                      </td>

                      {/* Duration */}
                      <td className="py-3.5 px-3 font-mono">
                        {row.workHours > 0 ? (
                          <span className="font-medium text-text-primary">
                            {row.workHours} hrs
                          </span>
                        ) : (
                          <span className="text-text-muted">0 hrs</span>
                        )}
                      </td>

                      {/* Status: Unmarked shows both deselected, Marked shows only selected badge */}
                      <td className="py-3.5 px-4">
                        {row.status === 'Present' ? (
                          <div className="inline-flex rounded-lg p-0.5">
                            <div className="px-3 py-1 rounded text-xs font-semibold flex items-center gap-1.5 bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shadow-xs select-none">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              <span>Present</span>
                            </div>
                          </div>
                        ) : row.status === 'Absent' || row.status === 'Half Day' || row.status === 'On Leave' ? (
                          <div className="inline-flex rounded-lg p-0.5">
                            <div className="px-3 py-1 rounded text-xs font-semibold flex items-center gap-1.5 bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 shadow-xs select-none">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                              <span>Absent</span>
                            </div>
                          </div>
                        ) : (
                          <div className="inline-flex rounded-lg bg-bg-tertiary border border-glass-border p-0.5 gap-1">
                            <button
                              onClick={() => handleQuickStatusChange(row, 'Present')}
                              className="px-3 py-1 rounded text-xs font-semibold transition-colors flex items-center gap-1.5 text-text-muted hover:text-emerald-600 hover:bg-emerald-500/10 cursor-pointer"
                              title="Mark Present"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-600" />
                              <span>Present</span>
                            </button>

                            <button
                              onClick={() => handleQuickStatusChange(row, 'Absent')}
                              className="px-3 py-1 rounded text-xs font-semibold transition-colors flex items-center gap-1.5 text-text-muted hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                              title="Mark Absent"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-600" />
                              <span>Absent</span>
                            </button>
                          </div>
                        )}
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(row)}
                            className="glass-button py-1 px-2 text-text-muted hover:text-text-primary rounded text-xs inline-flex items-center cursor-pointer"
                            title="Edit check-in time & remarks"
                          >
                            <Edit3 size={13} />
                          </button>
                          {isSuperAdmin && (
                            <button
                              onClick={() => handleRequestDelete(row.employeeId, row.employeeName, row.employeeCode)}
                              disabled={isDeleting && employeeToDelete?.id === row.employeeId}
                              className="glass-button py-1 px-2 text-rose-500 hover:text-rose-400 hover:bg-rose-500/10 border-rose-500/20 rounded text-xs inline-flex items-center cursor-pointer transition-colors"
                              title="Delete Employee (Super Admin Only)"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 2. MOBILE ROSTER: Strictly ONE line per employee (Name on left, Present/Absent on right) */}
        <div className="block md:hidden divide-y divide-glass-border">
          {displayRows.length === 0 ? (
            <div className="py-8 px-4 text-center text-text-muted text-xs">
              No employee records found matching your filters.
            </div>
          ) : (
            displayRows.map((row) => {
              const emp = employees.find(e => e.id === row.employeeId);
              const initials = row.employeeName.split(' ').map(n => n[0]).filter(Boolean).join('').substring(0, 2).toUpperCase();
              const avatarClass = getAvatarStyle(initials, row.employeeName);

              return (
                <div 
                  key={row.id} 
                  className="px-3.5 py-2.5 flex items-center justify-between gap-2.5 bg-glass-bg hover:bg-bg-tertiary/30 transition-colors"
                >
                  {/* Left: Employee Avatar + Name (single line, click to view inner details) */}
                  <div 
                    onClick={() => emp && handleOpenEmployeeDetail(emp)}
                    className="flex items-center gap-2.5 min-w-0 cursor-pointer group flex-1"
                    title="Click to view worker details"
                  >
                    <div className={`w-7 h-7 rounded-full border flex items-center justify-center font-bold text-[0.72rem] shrink-0 transition-transform group-hover:scale-105 shadow-xs ${avatarClass}`}>
                      {initials}
                    </div>
                    <span className="font-semibold text-text-primary text-[0.875rem] truncate group-hover:text-blue-500 transition-colors">
                      {row.employeeName}
                    </span>
                  </div>

                  {/* Right: Unmarked shows both deselected, Marked shows only selected badge */}
                  {row.status === 'Present' ? (
                    <div className="inline-flex rounded-lg p-0.5 shrink-0">
                      <div className="px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shadow-xs select-none">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>Present</span>
                      </div>
                    </div>
                  ) : row.status === 'Absent' || row.status === 'Half Day' || row.status === 'On Leave' ? (
                    <div className="inline-flex rounded-lg p-0.5 shrink-0">
                      <div className="px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 shadow-xs select-none">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        <span>Absent</span>
                      </div>
                    </div>
                  ) : (
                    <div className="inline-flex rounded-lg bg-bg-tertiary border border-glass-border p-0.5 gap-1 shrink-0">
                      <button
                        onClick={() => handleQuickStatusChange(row, 'Present')}
                        className="px-3 py-1 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 text-text-muted hover:text-emerald-600 hover:bg-emerald-500/10 cursor-pointer"
                        title="Mark Present"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-600" />
                        <span>Present</span>
                      </button>

                      <button
                        onClick={() => handleQuickStatusChange(row, 'Absent')}
                        className="px-3 py-1 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 text-text-muted hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                        title="Mark Absent"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-600" />
                        <span>Absent</span>
                      </button>
                    </div>
                  )}

                  {isSuperAdmin && (
                    <button
                      onClick={() => handleRequestDelete(row.employeeId, row.employeeName, row.employeeCode)}
                      disabled={isDeleting && employeeToDelete?.id === row.employeeId}
                      className="p-1.5 text-rose-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors shrink-0"
                      title="Delete Employee (Super Admin Only)"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* MODAL 1: Edit Check-in / Check-out & Remarks */}
      {isMarkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-[fadeIn_0.15s_ease-out]">
          <div className="glass-panel w-full max-w-md max-h-[90vh] overflow-y-auto p-5 sm:p-6 flex flex-col gap-4 border border-glass-border shadow-xl relative">
            <button
              onClick={() => {
                setIsMarkModalOpen(false);
                setEditingRecord(null);
              }}
              className="absolute top-4 right-4 text-text-muted hover:text-text-primary p-1 rounded"
            >
              <X size={16} />
            </button>

            <div>
              <h3 className="font-bold text-base text-text-primary">
                {editingRecord ? 'Update Punch Timings' : 'Record Staff Punch'}
              </h3>
              <p className="text-xs text-text-muted mt-0.5">
                Adjust check-in, check-out and notes.
              </p>
            </div>

            <form onSubmit={handleSaveAttendance} className="flex flex-col gap-3.5 text-xs">
              <div className="flex flex-col gap-1">
                <label className="text-text-muted font-medium">Worker</label>
                <select
                  value={markEmpId}
                  onChange={(e) => setMarkEmpId(e.target.value)}
                  disabled={!!editingRecord}
                  className="glass-input"
                  required
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id} className="bg-bg-secondary text-text-primary">
                      {emp.name} ({emp.employeeCode}) — {emp.role}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-text-muted font-medium">Attendance Date</label>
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
                      className={`p-2 rounded-lg text-center font-medium text-xs border transition-colors ${
                        markStatus === st
                          ? 'border-blue-500 bg-blue-600/20 text-blue-500 dark:text-blue-400 font-semibold shadow-xs'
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
                      placeholder="08:45 AM"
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
                  placeholder="e.g. Approved leave..."
                  value={markNotes}
                  onChange={(e) => setMarkNotes(e.target.value)}
                  className="glass-input"
                />
              </div>

              <div className="flex justify-end gap-2 mt-2 pt-3 border-t border-glass-border">
                <button
                  type="button"
                  onClick={() => {
                    setIsMarkModalOpen(false);
                    setEditingRecord(null);
                  }}
                  className="glass-button py-1.5 px-3.5 text-text-muted hover:text-text-primary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="glass-button primary py-1.5 px-4 text-xs font-medium"
                >
                  Save Timings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Register New Worker */}
      {isAddEmployeeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4 animate-[fadeIn_0.15s_ease-out]">
          <div className="glass-panel w-full max-w-md max-h-[90vh] overflow-y-auto p-5 sm:p-6 flex flex-col gap-4 border border-glass-border shadow-xl relative">
            <button
              onClick={() => setIsAddEmployeeModalOpen(false)}
              className="absolute top-4 right-4 text-text-muted hover:text-text-primary p-1 rounded"
            >
              <X size={16} />
            </button>

            <div>
              <h3 className="font-bold text-base text-text-primary">Register Warehouse Staff</h3>
              <p className="text-xs text-text-muted mt-0.5">
                Add a new worker profile to the roster.
              </p>
            </div>

            <form onSubmit={handleSaveNewEmployee} className="flex flex-col gap-3.5 text-xs">
              <div className="flex flex-col gap-1">
                <label className="text-text-muted font-medium">Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Ramesh Kumar"
                  value={newEmpName}
                  onChange={(e) => setNewEmpName(e.target.value)}
                  className="glass-input"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Worker Code</label>
                  <input
                    type="text"
                    placeholder="e.g. EMP-106"
                    value={newEmpCode}
                    onChange={(e) => setNewEmpCode(e.target.value)}
                    className="glass-input font-mono"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Phone</label>
                  <div className="flex items-center glass-input px-2.5">
                    <Phone size={12} className="text-text-muted mr-1.5" />
                    <input
                      type="text"
                      placeholder="+91 98000 00000"
                      value={newEmpPhone}
                      onChange={(e) => setNewEmpPhone(e.target.value)}
                      className="w-full bg-transparent outline-none text-xs font-mono text-text-primary"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Designation</label>
                  <select
                    value={newEmpRole}
                    onChange={(e) => setNewEmpRole(e.target.value as Employee['role'])}
                    className="glass-input"
                  >
                    <option value="Loading Staff" className="bg-bg-secondary">Loading Staff</option>
                    <option value="Forklift Operator" className="bg-bg-secondary">Forklift Operator</option>
                    <option value="Inventory Supervisor" className="bg-bg-secondary">Inventory Supervisor</option>
                    <option value="Warehouse Manager" className="bg-bg-secondary">Warehouse Manager</option>
                    <option value="Quality Inspector" className="bg-bg-secondary">Quality Inspector</option>
                    <option value="Security" className="bg-bg-secondary">Security</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Work Shift</label>
                  <select
                    value={newEmpShift}
                    onChange={(e) => setNewEmpShift(e.target.value as Employee['shift'])}
                    className="glass-input"
                  >
                    <option value="Morning (8AM - 4PM)" className="bg-bg-secondary">Morning (8:00 AM - 4:00 PM)</option>
                    <option value="Evening (2PM - 10PM)" className="bg-bg-secondary">Evening (2:00 PM - 10:00 PM)</option>
                    <option value="Night (10PM - 6AM)" className="bg-bg-secondary">Night (10:00 PM - 6:00 AM)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-2 pt-3 border-t border-glass-border">
                <button
                  type="button"
                  onClick={() => setIsAddEmployeeModalOpen(false)}
                  className="glass-button py-1.5 px-3.5 text-text-muted hover:text-text-primary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="glass-button primary py-1.5 px-4 text-xs font-medium"
                >
                  Register Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Export Attendance Options */}
      {isDownloadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-[fadeIn_0.15s_ease-out]">
          <div className="glass-panel w-full max-w-md max-h-[90vh] overflow-y-auto p-5 sm:p-6 flex flex-col gap-4 border border-glass-border shadow-xl relative">
            <button
              onClick={() => setIsDownloadModalOpen(false)}
              className="absolute top-4 right-4 text-text-muted hover:text-text-primary p-1 rounded cursor-pointer"
            >
              <X size={16} />
            </button>

            <div>
              <h3 className="font-bold text-base text-text-primary flex items-center gap-2">
                <FileSpreadsheet size={18} className="text-emerald-500" />
                Download Excel Sheet
              </h3>
              <p className="text-xs text-text-muted mt-0.5">
                Select the attendance date range to download:
              </p>
            </div>

            <div className="flex flex-col gap-2.5 text-xs">
              {/* Option 1: Today */}
              <div 
                onClick={() => setDownloadScope('today')}
                className={`p-3 rounded-lg border cursor-pointer transition-colors flex items-center justify-between ${
                  downloadScope === 'today'
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-text-primary'
                    : 'border-glass-border bg-bg-tertiary/60 text-text-secondary hover:text-text-primary'
                }`}
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold text-sm">Today&apos;s Attendance</span>
                  <span className="text-[0.72rem] text-text-muted">Today&apos;s records ({todayStr})</span>
                </div>
                <input
                  type="radio"
                  name="downloadScope"
                  checked={downloadScope === 'today'}
                  onChange={() => setDownloadScope('today')}
                  className="accent-emerald-500 cursor-pointer"
                />
              </div>

              {/* Option 2: Full Month */}
              <div 
                onClick={() => setDownloadScope('month')}
                className={`p-3 rounded-lg border cursor-pointer transition-colors flex flex-col gap-2 ${
                  downloadScope === 'month'
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-text-primary'
                    : 'border-glass-border bg-bg-tertiary/60 text-text-secondary hover:text-text-primary'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-semibold text-sm">Entire Month</span>
                    <span className="text-[0.72rem] text-text-muted">Complete records for selected month</span>
                  </div>
                  <input
                    type="radio"
                    name="downloadScope"
                    checked={downloadScope === 'month'}
                    onChange={() => setDownloadScope('month')}
                    className="accent-emerald-500 cursor-pointer"
                  />
                </div>

                {downloadScope === 'month' && (
                  <div className="pt-2 border-t border-glass-border/40 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <span className="text-text-muted font-medium shrink-0">Month:</span>
                    <input
                      type="month"
                      value={exportMonth}
                      onChange={(e) => setExportMonth(e.target.value)}
                      className="glass-input font-mono text-xs w-full py-1"
                    />
                  </div>
                )}
              </div>

              {/* Option 3: By Date Range */}
              <div 
                onClick={() => setDownloadScope('custom')}
                className={`p-3 rounded-lg border cursor-pointer transition-colors flex flex-col gap-2 ${
                  downloadScope === 'custom'
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-text-primary'
                    : 'border-glass-border bg-bg-tertiary/60 text-text-secondary hover:text-text-primary'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-semibold text-sm">By Date Range</span>
                    <span className="text-[0.72rem] text-text-muted">Select custom start and end dates</span>
                  </div>
                  <input
                    type="radio"
                    name="downloadScope"
                    checked={downloadScope === 'custom'}
                    onChange={() => setDownloadScope('custom')}
                    className="accent-emerald-500 cursor-pointer"
                  />
                </div>

                {downloadScope === 'custom' && (
                  <div className="pt-2 border-t border-glass-border/40 grid grid-cols-2 gap-2" onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-col gap-1">
                      <span className="text-text-muted text-[0.7rem] font-medium">From Date:</span>
                      <input
                        type="date"
                        value={exportFromDate}
                        onChange={(e) => setExportFromDate(e.target.value)}
                        className="glass-input font-mono text-xs py-1"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-text-muted text-[0.7rem] font-medium">To Date:</span>
                      <input
                        type="date"
                        value={exportToDate}
                        onChange={(e) => setExportToDate(e.target.value)}
                        className="glass-input font-mono text-xs py-1"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-2 pt-3 border-t border-glass-border">
              <button
                type="button"
                onClick={() => setIsDownloadModalOpen(false)}
                className="glass-button py-1.5 px-3.5 text-text-muted hover:text-text-primary text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDownload}
                className="glass-button primary py-1.5 px-4 text-xs font-medium flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white cursor-pointer"
              >
                <FileSpreadsheet size={14} />
                <span>Download Excel (.csv)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Custom Delete Employee Confirmation Modal (No Native Alerts) */}
      {employeeToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-[fadeIn_0.15s_ease-out]">
          <div className="glass-panel w-full max-w-md p-6 flex flex-col gap-4 border border-rose-500/30 bg-bg-secondary shadow-2xl relative rounded-2xl">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-400 shrink-0">
                <AlertTriangle size={22} />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-text-primary">Delete Employee</h3>
                <p className="text-xs text-text-muted mt-1 leading-relaxed">
                  Are you sure you want to permanently delete this employee? This action cannot be undone and will permanently remove their attendance records.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-bg-tertiary/70 border border-glass-border flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-text-primary">{employeeToDelete.name}</p>
                <p className="text-xs text-text-muted font-mono">{employeeToDelete.code}</p>
              </div>
              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
                Permanent Delete
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-glass-border">
              <button
                type="button"
                onClick={() => setEmployeeToDelete(null)}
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

      {/* FLOATING TOASTER NOTIFICATION */}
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
