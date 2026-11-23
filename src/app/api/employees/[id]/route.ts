import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { EmployeeModel } from '@/models/Employee';
import { AttendanceModel } from '@/models/Attendance';
import { getAuthUser } from '@/lib/api-auth';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getAuthUser(req);

    // Strictly restrict delete employee permission to Super Admin / Admin
    if (!authUser || (authUser.role !== 'super_admin' && authUser.role !== 'admin')) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Forbidden. Only Super Admin has permission to delete employees.' 
        }, 
        { status: 403 }
      );
    }

    await connectToDatabase();
    const { id } = await params;
    const decodedId = decodeURIComponent(id);

    // Find employee by MongoDB _id or employeeCode
    const employee = await EmployeeModel.findById(decodedId) || 
      await EmployeeModel.findOne({ employeeCode: decodedId.toUpperCase() });

    if (!employee) {
      return NextResponse.json(
        { success: false, error: 'Employee not found.' },
        { status: 404 }
      );
    }

    const employeeCode = employee.employeeCode;
    const employeeMongoId = employee._id.toString();

    // Remove employee record from database
    await EmployeeModel.findByIdAndDelete(employee._id);

    // Clean up associated attendance records
    await AttendanceModel.deleteMany({
      $or: [
        { employeeId: employeeMongoId },
        { employeeId: decodedId },
        { employeeCode: employeeCode }
      ]
    });

    return NextResponse.json({
      success: true,
      message: `Employee "${employee.name}" (${employeeCode}) deleted successfully.`
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    console.error('Delete employee error:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
