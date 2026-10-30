import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { AttendanceModel, IAttendance } from '@/models/Attendance';

interface AttendanceDateFilter {
  date?: string | { $gte?: string; $lte?: string } | RegExp;
}

export async function GET(req: Request) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const month = searchParams.get('month'); // e.g. "2026-10"
    const from = searchParams.get('from');   // e.g. "2026-10-01"
    const to = searchParams.get('to');       // e.g. "2026-10-31"

    const query: AttendanceDateFilter = {};

    if (from && to) {
      query.date = { $gte: from, $lte: to };
    } else if (month) {
      query.date = new RegExp(`^${month}`);
    } else {
      const currentMonth = new Date().toISOString().slice(0, 7);
      query.date = new RegExp(`^${currentMonth}`);
    }

    const records = await AttendanceModel.find(query).sort({ date: 1 }).lean<IAttendance[]>();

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

    return NextResponse.json({ success: true, count: formatted.length, data: formatted });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    console.error('Error fetching monthly attendance:', error);
    return NextResponse.json(
      { success: false, error: message, data: [] },
      { status: 500 }
    );
  }
}
