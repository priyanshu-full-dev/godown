import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { AttendanceModel, IAttendance } from '@/models/Attendance';
import { EmployeeModel, IEmployee } from '@/models/Employee';

export async function POST(req: Request) {
  try {
    await connectToDatabase();

    const body = await req.json();
    const date = body.date || new Date().toISOString().split('T')[0];

    const employees = await EmployeeModel.find({}).lean<IEmployee[]>();
    if (!employees || employees.length === 0) {
      return NextResponse.json({ success: true, count: 0 });
    }

    // Find who is already recorded for this date
    const existingRecords = await AttendanceModel.find({ date }).lean<IAttendance[]>();
    const recordedEmpIds = new Set(existingRecords.map((r) => r.employeeId));

    // Only mark workers who are NOT yet recorded
    const toInsert = employees
      .filter((emp) => emp._id && !recordedEmpIds.has(emp._id.toString()))
      .map((emp) => ({
        employeeId: emp._id ? emp._id.toString() : '',
        employeeName: emp.name,
        employeeCode: emp.employeeCode,
        role: emp.role,
        branch: emp.branch || 'Ranchi',
        date,
        checkIn: '08:45 AM',
        checkOut: '05:00 PM',
        status: 'Present',
        workHours: 8.0,
        notes: 'Bulk marked Present'
      }));

    if (toInsert.length > 0) {
      await AttendanceModel.insertMany(toInsert);
    }

    // Return the updated full list for this date
    const allRecordsForDate = await AttendanceModel.find({ date }).lean<IAttendance[]>();
    const formatted = allRecordsForDate.map((doc) => ({
      id: doc._id ? doc._id.toString() : '',
      employeeId: doc.employeeId,
      employeeName: doc.employeeName,
      employeeCode: doc.employeeCode,
      role: doc.role,
      branch: doc.branch,
      date: doc.date,
      checkIn: doc.checkIn,
      checkOut: doc.checkOut,
      status: doc.status,
      workHours: doc.workHours,
      notes: doc.notes || ''
    }));

    return NextResponse.json({ 
      success: true, 
      count: toInsert.length,
      data: formatted 
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to mark all present';
    console.error('Error in mark-all attendance:', error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
