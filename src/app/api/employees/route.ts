import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { EmployeeModel, IEmployee } from '@/models/Employee';

interface EmployeeResponse {
  id: string;
  name: string;
  employeeCode: string;
  role: string;
  phone: string;
  branch: string;
  shift: string;
  joiningDate: string;
}

export async function GET() {
  try {
    await connectToDatabase();

    const employees = await EmployeeModel.find({}).sort({ employeeCode: 1 }).lean<IEmployee[]>();

    // Format response to match frontend Employee interface with string `id`
    const formatted: EmployeeResponse[] = employees.map((doc) => ({
      id: doc._id ? doc._id.toString() : '',
      name: doc.name,
      employeeCode: doc.employeeCode,
      role: doc.role,
      phone: doc.phone,
      branch: doc.branch,
      shift: doc.shift,
      joiningDate: doc.joiningDate
    }));

    return NextResponse.json({ success: true, data: formatted });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    console.error('Error fetching employees:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: message, 
        data: [] 
      }, 
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    await connectToDatabase();

    const body = await req.json();
    const { name, employeeCode, role, phone, branch, shift, joiningDate } = body;

    if (!name || !employeeCode || !role) {
      return NextResponse.json(
        { success: false, error: 'Name, employee code, and role are required' },
        { status: 400 }
      );
    }

    // Check if code already exists
    const existing = await EmployeeModel.findOne({ 
      employeeCode: employeeCode.trim().toUpperCase() 
    });

    if (existing) {
      return NextResponse.json(
        { success: false, error: `Employee code ${employeeCode} already exists` },
        { status: 409 }
      );
    }

    const created = await EmployeeModel.create({
      name: name.trim(),
      employeeCode: employeeCode.trim().toUpperCase(),
      role,
      phone: phone?.trim() || '+91 98000 00000',
      branch: branch || 'Ranchi',
      shift: shift || 'Morning (8AM - 4PM)',
      joiningDate: joiningDate || new Date().toISOString().split('T')[0]
    });

    return NextResponse.json({
      success: true,
      data: {
        id: created._id.toString(),
        name: created.name,
        employeeCode: created.employeeCode,
        role: created.role,
        phone: created.phone,
        branch: created.branch,
        shift: created.shift,
        joiningDate: created.joiningDate
      }
    }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create employee';
    console.error('Error creating employee:', error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { getAuthUser } = await import('@/lib/api-auth');
    const { AttendanceModel } = await import('@/models/Attendance');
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

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Employee ID is required.' },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const employee = await EmployeeModel.findById(id) || 
      await EmployeeModel.findOne({ employeeCode: id.toUpperCase() });

    if (!employee) {
      return NextResponse.json(
        { success: false, error: 'Employee not found.' },
        { status: 404 }
      );
    }

    const employeeCode = employee.employeeCode;
    const employeeMongoId = employee._id.toString();

    await EmployeeModel.findByIdAndDelete(employee._id);
    await AttendanceModel.deleteMany({
      $or: [
        { employeeId: employeeMongoId },
        { employeeId: id },
        { employeeCode: employeeCode }
      ]
    });

    return NextResponse.json({
      success: true,
      message: `Employee "${employee.name}" (${employeeCode}) deleted successfully.`
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete employee';
    console.error('Delete employee error:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
