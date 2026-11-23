'use client';

import React, { useState, useEffect, useCallback } from 'react';
import AttendanceView from '@/components/attendance/AttendanceView';
import { Employee, AttendanceRecord } from '@/lib/data';

interface AttendancePageContainerProps {
  initialEmployeeId?: string;
}

export default function AttendancePageContainer({ initialEmployeeId }: AttendancePageContainerProps) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load employees and initial month attendance records from MongoDB Atlas API on mount
  useEffect(() => {
    let isCancelled = false;

    async function initializeData() {
      setIsLoading(true);

      try {
        const empRes = await fetch('/api/employees');
        const empData = await empRes.json();
        if (!isCancelled && Array.isArray(empData.data)) {
          setEmployees(empData.data);
        }
      } catch (err) {
        console.error('Failed to load employees from MongoDB:', err);
      }

      try {
        const currentMonth = new Date().toISOString().slice(0, 7);
        const attRes = await fetch(`/api/attendance/month?month=${currentMonth}`);
        const attData = await attRes.json();
        if (!isCancelled && Array.isArray(attData.data)) {
          setAttendanceRecords(attData.data);
        }
      } catch (err) {
        console.error('Failed to load attendance from MongoDB:', err);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    initializeData();

    return () => {
      isCancelled = true;
    };
  }, []);

  // Fetch attendance records for a specific date on demand
  const handleDateChange = useCallback(async (date: string) => {
    try {
      const attRes = await fetch(`/api/attendance?date=${date}`);
      const attData = await attRes.json();
      if (attData.success && Array.isArray(attData.data)) {
        setAttendanceRecords(prev => {
          const others = prev.filter(r => r.date !== date);
          return [...attData.data, ...others];
        });
      }
    } catch (err) {
      console.error('Failed to load attendance for date:', err);
    }
  }, []);

  // Bulk mark all staff present for date via API
  const handleMarkAllPresent = useCallback(async (date: string) => {
    try {
      const res = await fetch('/api/attendance/mark-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date })
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setAttendanceRecords(prev => {
          const others = prev.filter(r => r.date !== date);
          return [...data.data, ...others];
        });
      }
    } catch (err) {
      console.error('Failed to mark all present in MongoDB:', err);
    }
  }, []);

  // Attendance Handlers with MongoDB sync
  const handleUpdateAttendance = useCallback(async (updatedRecord: AttendanceRecord) => {
    setAttendanceRecords(prev => 
      prev.map(r => r.id === updatedRecord.id ? updatedRecord : r)
    );

    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedRecord)
      });
      const data = await res.json();
      if (data.success && data.data) {
        setAttendanceRecords(prev => 
          prev.map(r => (r.id === updatedRecord.id || (r.employeeId === updatedRecord.employeeId && r.date === updatedRecord.date)) ? data.data : r)
        );
      }
    } catch (err) {
      console.error('Failed to sync updated attendance to MongoDB:', err);
    }
  }, []);

  const handleRecordAttendance = useCallback(async (newRecord: Omit<AttendanceRecord, 'id'>) => {
    const tempId = `att-${Date.now()}`;
    const optimisticRecord: AttendanceRecord = {
      ...newRecord,
      id: tempId
    };

    setAttendanceRecords(prev => [optimisticRecord, ...prev]);

    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRecord)
      });
      const data = await res.json();
      if (data.success && data.data?.id) {
        setAttendanceRecords(prev => 
          prev.map(r => r.id === tempId ? data.data : r)
        );
      }
    } catch (err) {
      console.error('Failed to save attendance to MongoDB:', err);
    }
  }, []);

  const handleAddEmployee = useCallback(async (newEmployee: Omit<Employee, 'id'>) => {
    const tempId = `emp-${Date.now()}`;
    const optimisticEmployee: Employee = {
      ...newEmployee,
      id: tempId
    };

    setEmployees(prev => [optimisticEmployee, ...prev]);

    try {
      const res = await fetch('/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEmployee)
      });
      const data = await res.json();
      if (data.success && data.data?.id) {
        setEmployees(prev => 
          prev.map(e => e.id === tempId ? data.data : e)
        );
      }
    } catch (err) {
      console.error('Failed to create employee in MongoDB:', err);
    }
  }, []);

  const handleDeleteEmployee = useCallback(async (employeeId: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/employees/${encodeURIComponent(employeeId)}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to delete employee' };
      }

      setEmployees(prev => prev.filter(e => e.id !== employeeId && e.employeeCode !== employeeId));
      setAttendanceRecords(prev => prev.filter(r => r.employeeId !== employeeId && r.employeeCode !== employeeId));
      return { success: true };
    } catch (err: unknown) {
      console.error('Delete employee error:', err);
      const msg = err instanceof Error ? err.message : 'Network error deleting employee';
      return { success: false, error: msg };
    }
  }, []);

  if (isLoading && employees.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] gap-3 text-text-muted">
        <div className="w-8 h-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
        <span className="text-xs font-medium">Connecting to MongoDB Atlas...</span>
      </div>
    );
  }

  return (
    <AttendanceView 
      employees={employees}
      attendanceRecords={attendanceRecords}
      initialEmployeeId={initialEmployeeId}
      onUpdateAttendance={handleUpdateAttendance}
      onAddEmployee={handleAddEmployee}
      onDeleteEmployee={handleDeleteEmployee}
      onRecordAttendance={handleRecordAttendance}
      onMarkAllPresent={handleMarkAllPresent}
      onDateChange={handleDateChange}
    />
  );
}

