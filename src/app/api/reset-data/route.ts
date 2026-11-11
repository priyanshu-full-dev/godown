import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { ProductModel } from '@/models/Product';
import { CategoryModel } from '@/models/Category';
import { EmployeeModel } from '@/models/Employee';
import { AttendanceModel } from '@/models/Attendance';

export async function POST() {
  try {
    await connectToDatabase();

    const [deletedProducts, deletedCategories, deletedEmployees, deletedAttendance] = await Promise.all([
      ProductModel.deleteMany({}),
      CategoryModel.deleteMany({}),
      EmployeeModel.deleteMany({}),
      AttendanceModel.deleteMany({})
    ]);

    return NextResponse.json({
      success: true,
      message: 'All dummy and old products, categories, employees, and attendance data cleared successfully.',
      cleared: {
        products: deletedProducts.deletedCount,
        categories: deletedCategories.deletedCount,
        employees: deletedEmployees.deletedCount,
        attendance: deletedAttendance.deletedCount
      }
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to reset database';
    console.error('Reset data error:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function GET() {
  return POST();
}

