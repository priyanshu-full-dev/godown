import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { EmployeeModel, IEmployee } from '@/models/Employee';
import { INITIAL_EMPLOYEES } from '@/lib/data';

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

    let employees = await EmployeeModel.find({}).sort({ employeeCode: 1 }).lean<IEmployee[]>();

    // Auto-seed with default employees if collection is completely empty
    if (!employees || employees.length === 0) {
      const seedData = INITIAL_EMPLOYEES.map((emp) => ({
        name: emp.name,
        employeeCode: emp.employeeCode,
        role: emp.role,
        phone: emp.phone,
        branch: emp.branch || 'Delhi',
        shift: emp.shift || 'Morning (8AM - 4PM)',
        joiningDate: emp.joiningDate
      }));

      await EmployeeModel.insertMany(seedData);
      employees = await EmployeeModel.find({}).sort({ employeeCode: 1 }).lean<IEmployee[]>();
    }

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
    // Return fallback to INITIAL_EMPLOYEES if DB is offline, ensuring zero crash
    return NextResponse.json(
      { 
        success: false, 
        error: message, 
        data: INITIAL_EMPLOYEES 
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
      branch: branch || 'Delhi',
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
