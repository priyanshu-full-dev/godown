'use client';

import React, { useState, useEffect, useCallback } from 'react';
import AppLayout from '../components/layout/AppLayout';
import AttendanceView from '../components/attendance/AttendanceView';
import ProductsView from '../components/products/ProductsView';

import { 
  Product, 
  Employee, 
  AttendanceRecord, 
  INITIAL_PRODUCTS 
} from '../lib/data';

export default function Home() {
  const [activeTab, setActiveTab] = useState<string>('attendance');
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);

  // Employee & Attendance State (populated 100% from MongoDB Atlas API)
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Load products, employees and initial month attendance records from MongoDB API on mount
  useEffect(() => {
    let isCancelled = false;

    async function initializeData() {
      setIsLoading(true);

      try {
        const prodRes = await fetch('/api/products');
        const prodData = await prodRes.json();
        if (!isCancelled && Array.isArray(prodData.data) && prodData.data.length > 0) {
          setProducts(prodData.data);
        }
      } catch (err) {
        console.error('Failed to load products from MongoDB:', err);
      }

      try {
        const empRes = await fetch('/api/employees');
        const empData = await empRes.json();
        if (!isCancelled && Array.isArray(empData.data) && empData.data.length > 0) {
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
    const optimisticEmp: Employee = {
      ...newEmployee,
      id: tempId
    };

    setEmployees(prev => [...prev, optimisticEmp]);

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
      console.error('Failed to save new employee to MongoDB:', err);
    }
  }, []);

  // Products Handlers with MongoDB sync
  const handleAddProduct = useCallback(async (newProduct: Omit<Product, 'id'>) => {
    const tempId = `prod-${Date.now()}`;
    const optimisticProd: Product = {
      ...newProduct,
      id: tempId
    };

    setProducts(prev => [optimisticProd, ...prev]);

    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProduct)
      });
      const data = await res.json();
      if (data.success && data.data?.id) {
        setProducts(prev => 
          prev.map(p => p.id === tempId ? data.data : p)
        );
      }
    } catch (err) {
      console.error('Failed to create product in MongoDB:', err);
    }
  }, []);

  const handleUpdateProduct = useCallback(async (updatedProduct: Product) => {
    setProducts(prev => 
      prev.map(p => (p.id === updatedProduct.id || (p.code && p.code === updatedProduct.code)) ? updatedProduct : p)
    );

    try {
      const res = await fetch('/api/products', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedProduct)
      });
      const data = await res.json();
      if (data.success && data.data) {
        setProducts(prev => 
          prev.map(p => (p.id === updatedProduct.id || (p.code && p.code === updatedProduct.code)) ? data.data : p)
        );
      }
    } catch (err) {
      console.error('Failed to update product in MongoDB:', err);
    }
  }, []);

  const handleDeleteProduct = useCallback(async (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));

    try {
      await fetch(`/api/products?id=${id}`, {
        method: 'DELETE'
      });
    } catch (err) {
      console.error('Failed to delete product in MongoDB:', err);
    }
  }, []);

  return (
    <AppLayout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab}
    >
      {isLoading && employees.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[300px] gap-3 text-text-muted">
          <div className="w-8 h-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
          <span className="text-xs font-medium">Connecting to MongoDB Atlas...</span>
        </div>
      ) : activeTab === 'products' ? (
        <ProductsView 
          products={products}
          onAddProduct={handleAddProduct}
          onUpdateProduct={handleUpdateProduct}
          onDeleteProduct={handleDeleteProduct}
        />
      ) : (
        <AttendanceView 
          employees={employees}
          attendanceRecords={attendanceRecords}
          onUpdateAttendance={handleUpdateAttendance}
          onAddEmployee={handleAddEmployee}
          onRecordAttendance={handleRecordAttendance}
          onMarkAllPresent={handleMarkAllPresent}
          onDateChange={handleDateChange}
        />
      )}
    </AppLayout>
  );
}
