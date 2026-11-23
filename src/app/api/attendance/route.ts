import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { AttendanceModel, IAttendance } from '@/models/Attendance';
import { EmployeeModel, IEmployee } from '@/models/Employee';

export async function GET(req: Request) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0];

    const records = await AttendanceModel.find({ date }).lean<IAttendance[]>();

    const formatted = records.map((doc) => ({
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

    return NextResponse.json({ success: true, data: formatted });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    console.error('Error fetching attendance by date:', error);
    return NextResponse.json(
      { success: false, error: message, data: [] },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    await connectToDatabase();

    const body = await req.json();
    const { 
      employeeId, 
      date, 
      status, 
      checkIn, 
      checkOut, 
      workHours, 
      notes 
    } = body;

    if (!employeeId || !date || !status) {
      return NextResponse.json(
        { success: false, error: 'Employee ID, date, and status are required' },
        { status: 400 }
      );
    }

    // Rule: Once attendance is marked for a day, it remains locked and cannot be changed.
    // Check if an existing record already has an active status for this date
    const existing = await AttendanceModel.findOne({ employeeId, date });

    if (existing && existing.status !== 'Unmarked') {
      return NextResponse.json(
        { 
          success: false, 
          error: `Attendance is already locked as ${existing.status} for this date and cannot be changed.` 
        },
        { status: 400 }
      );
    }

    // Fetch employee details to ensure name, code, role are fresh
    const empById = await EmployeeModel.findById(employeeId).lean<IEmployee>();
    const empByCode = !empById ? await EmployeeModel.findOne({ employeeCode: body.employeeCode }).lean<IEmployee>() : null;
    const emp = empById || empByCode;

    const employeeName = emp?.name || body.employeeName || 'Staff';
    const employeeCode = emp?.employeeCode || body.employeeCode || 'EMP-100';
    const role = emp?.role || body.role || 'Staff';
    const branch = emp?.branch || body.branch || 'Ranchi';

    let calcWorkHours = workHours ?? 0;
    let finalCheckIn = checkIn ?? '--';
    let finalCheckOut = checkOut ?? '--';

    if (status === 'Present') {
      calcWorkHours = calcWorkHours > 0 ? calcWorkHours : 8.0;
      finalCheckIn = finalCheckIn !== '--' ? finalCheckIn : '08:45 AM';
      finalCheckOut = finalCheckOut !== '--' ? finalCheckOut : '05:00 PM';
    } else {
      calcWorkHours = 0;
      finalCheckIn = '--';
      finalCheckOut = '--';
    }

    let record;
    if (existing) {
      existing.status = status;
      existing.checkIn = finalCheckIn;
      existing.checkOut = finalCheckOut;
      existing.workHours = calcWorkHours;
      existing.notes = notes || `Marked ${status}`;
      await existing.save();
      record = existing;
    } else {
      record = await AttendanceModel.create({
        employeeId: employeeId.toString(),
        employeeName,
        employeeCode,
        role,
        branch,
        date,
        checkIn: finalCheckIn,
        checkOut: finalCheckOut,
        status,
        workHours: calcWorkHours,
        notes: notes || `Marked ${status}`
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: record._id.toString(),
        employeeId: record.employeeId,
        employeeName: record.employeeName,
        employeeCode: record.employeeCode,
        role: record.role,
        branch: record.branch,
        date: record.date,
        checkIn: record.checkIn,
        checkOut: record.checkOut,
        status: record.status,
        workHours: record.workHours,
        notes: record.notes
      }
    }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to record attendance';
    console.error('Error marking attendance:', error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
